import { Request, Response } from 'express';
import { CreateGameUseCase } from '../../../application/use-cases/game/CreateGame.usecase';
import { MakeMoveUseCase } from '../../../application/use-cases/game/MakeMove.usecase';
import { GetGameUseCase } from '../../../application/use-cases/game/GetGame.usecase';
import { ResignGameUseCase } from '../../../application/use-cases/game/ResignGame.usecase';
import { GetMyGamesUseCase } from '../../../application/use-cases/game/GetMyGames.usecase';
import {
  ReviewGameUseCase,
  ReviewUnavailableError,
} from '../../../application/use-cases/game/ReviewGame.usecase';
import { RetryGameReviewUseCase } from '../../../application/use-cases/game/RetryGameReview.usecase';
import { chessCoachService } from '../../../application/services/chessCoach.service';
import { GeminiError } from '../../ai/GeminiClient';
import { refundAiRateLimit } from '../middleware/rateLimit.middleware';
import { GameStatus } from '../../../domain/entities/Game.entity';
import { DEFAULT_LOCALE, PuzzleLocale, isPuzzleLocale } from '../../../domain/entities/LocalizedText';
import { GameRepository } from '../../database/repositories/GameRepository';
import { GameReviewRepository } from '../../database/repositories/GameReviewRepository';
import { UserRepository } from '../../database/repositories/UserRepository';
import { SiteSettingsRepository } from '../../database/repositories/SiteSettingsRepository';

const gameRepository = new GameRepository();
const userRepository = new UserRepository();
const settingsRepository = new SiteSettingsRepository();
const gameReviewRepository = new GameReviewRepository();

const VALID_STATUSES: GameStatus[] = ['waiting', 'active', 'completed', 'abandoned'];

/** Reviews are written in the caller's language; anything unrecognised falls
 * back to English rather than failing the request. */
function readLocale(req: Request): PuzzleLocale {
  const raw = typeof req.query.locale === 'string' ? req.query.locale : '';
  return isPuzzleLocale(raw) ? raw : DEFAULT_LOCALE;
}

export class GamesController {
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new CreateGameUseCase(gameRepository, settingsRepository);
      const result = await useCase.execute(req.user!.userId, req.body);

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create game',
      });
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetGameUseCase(gameRepository);
      const result = await useCase.execute(req.params.id, req.user!.userId);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Game not found',
      });
    }
  }

  static async makeMove(req: Request, res: Response): Promise<void> {
    try {
      const { from, to, promotion } = req.body;
      if (!from || !to) {
        res.status(400).json({ success: false, message: 'from and to squares are required' });
        return;
      }

      const useCase = new MakeMoveUseCase(gameRepository, userRepository);
      const result = await useCase.execute(req.params.id, req.user!.userId, { from, to, promotion });

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to make move',
      });
    }
  }

  static async resign(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new ResignGameUseCase(gameRepository, userRepository);
      const result = await useCase.execute(req.params.id, req.user!.userId);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to resign',
      });
    }
  }

  /**
   * Starts the AI coach's review of a finished game, or returns the existing
   * one. Generation runs in the background, so this answers immediately with a
   * `pending` record the client polls via `getReview`.
   */
  static async requestReview(req: Request, res: Response): Promise<void> {
    const locale = readLocale(req);

    try {
      const useCase = new ReviewGameUseCase(gameRepository, gameReviewRepository, chessCoachService);
      const result = await useCase.execute(req.params.id, req.user!.userId, locale);

      // Only a newly started job costs anything; polling an existing review
      // must not spend the caller's AI budget.
      if (result.status !== 'pending') {
        refundAiRateLimit(req);
      }

      res.status(result.status === 'pending' ? 202 : 200).json({ success: true, data: result });
    } catch (error) {
      refundAiRateLimit(req);
      GamesController.sendReviewError(res, error);
    }
  }

  /** Polls a review's status, returning the content once it is ready. */
  static async getReview(req: Request, res: Response): Promise<void> {
    try {
      const locale = readLocale(req);
      const review = await gameReviewRepository.findByGameAndUser(
        req.params.id,
        req.user!.userId,
        locale
      );

      if (!review) {
        res.status(404).json({ success: false, message: 'No review has been requested yet' });
        return;
      }

      res.status(200).json({ success: true, data: review });
    } catch (error) {
      GamesController.sendReviewError(res, error);
    }
  }

  /** Clears a failed review and starts a new attempt. */
  static async retryReview(req: Request, res: Response): Promise<void> {
    const locale = readLocale(req);

    try {
      const useCase = new RetryGameReviewUseCase(
        gameRepository,
        gameReviewRepository,
        chessCoachService
      );
      const result = await useCase.execute(req.params.id, req.user!.userId, locale);

      res.status(result.status === 'pending' ? 202 : 200).json({ success: true, data: result });
    } catch (error) {
      refundAiRateLimit(req);
      GamesController.sendReviewError(res, error);
    }
  }

  private static sendReviewError(res: Response, error: unknown): void {
    if (error instanceof ReviewUnavailableError) {
      // 503 for a server-side gap the user cannot fix; 409 for a game that
      // simply isn't reviewable.
      const status = error.reason === 'not_configured' ? 503 : 409;
      res.status(status).json({ success: false, message: error.message, reason: error.reason });
      return;
    }

    if (error instanceof GeminiError) {
      console.error('[games.review] Gemini failure:', error.message);
      res.status(502).json({
        success: false,
        message: 'The AI coach could not be reached. Please try again in a moment.',
        reason: 'upstream',
      });
      return;
    }

    const message = error instanceof Error ? error.message : 'Failed to review game';
    const notFoundOrForbidden = message.includes('not found') || message.includes('access');
    if (!notFoundOrForbidden) {
      console.error('[games.review] Unexpected failure:', error);
    }
    res.status(notFoundOrForbidden ? 404 : 500).json({
      success: false,
      message: notFoundOrForbidden ? message : 'Failed to review game',
    });
  }

  static async getMyGames(req: Request, res: Response): Promise<void> {
    try {
      const statusParam = req.query.status as string | undefined;
      const status = statusParam && VALID_STATUSES.includes(statusParam as GameStatus)
        ? (statusParam as GameStatus)
        : undefined;

      const useCase = new GetMyGamesUseCase(gameRepository);
      const result = await useCase.execute(req.user!.userId, status);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch games' });
    }
  }
}
