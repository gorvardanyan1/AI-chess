import { Game, PlayerColor } from '../../../domain/entities/Game.entity';
import { DEFAULT_LOCALE, PuzzleLocale } from '../../../domain/entities/LocalizedText';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { IGameReviewRepository } from '../../../domain/repositories/IGameReviewRepository';
import { GameReviewDTO, ReviewMoveHighlightDTO } from '../../dto/gameReview.dto';
import { ChessCoachService } from '../../services/chessCoach.service';
import { analyseGame, selectCriticalMoments } from '../../services/gameAnalysis.service';

/** Distinguishes "can't review this" from unexpected failures, so the
 * controller can answer with an accurate status code. */
export class ReviewUnavailableError extends Error {
  constructor(
    message: string,
    readonly reason: 'not_configured' | 'not_finished' | 'too_short'
  ) {
    super(message);
    this.name = 'ReviewUnavailableError';
  }
}

/** Below this a review says nothing useful — there is no game to talk about. */
const MIN_MOVES_FOR_REVIEW = 4;

/**
 * Requests the AI coach's review of a finished game.
 *
 * Generation is deliberately not awaited: analysing a full game takes tens of
 * seconds of engine work plus an upstream call, which no HTTP request should
 * hold open. The first request claims the job and returns `pending`; the
 * client polls until the record turns `ready`.
 */
export class ReviewGameUseCase {
  constructor(
    private gameRepository: IGameRepository,
    private reviewRepository: IGameReviewRepository,
    private coach: ChessCoachService
  ) {}

  async execute(
    gameId: string,
    userId: string,
    locale: PuzzleLocale = DEFAULT_LOCALE
  ): Promise<GameReviewDTO> {
    const game = await this.gameRepository.findById(gameId);
    if (!game) {
      throw new Error('Game not found');
    }
    if (!game.isParticipant(userId)) {
      throw new Error('You do not have access to this game');
    }

    // An existing review — ready, still running, or failed — is returned as
    // is. Retrying a failure is an explicit action (see `retry`), so a polling
    // client cannot accidentally start the expensive work over and over.
    const existing = await this.reviewRepository.findByGameAndUser(gameId, userId, locale);
    if (existing) {
      return existing;
    }

    this.assertReviewable(game);

    const playerColor = game.playerColor(userId) as PlayerColor;
    const claimed = await this.reviewRepository.claim({ gameId, userId, locale, playerColor });

    if (!claimed) {
      // Lost the race to a concurrent request; theirs is the live job.
      const winner = await this.reviewRepository.findByGameAndUser(gameId, userId, locale);
      if (winner) return winner;
      throw new Error('Failed to start the review');
    }

    // Intentionally not awaited: the caller gets `pending` immediately.
    void this.generate(game, userId, playerColor, locale);

    return claimed;
  }

  /** Whether a fresh review could be started for this game. Lets the caller
   * offer the action only when it will actually work. */
  canReview(game: Game): boolean {
    try {
      this.assertReviewable(game);
      return true;
    } catch {
      return false;
    }
  }

  private assertReviewable(game: Game): void {
    if (game.status !== 'completed') {
      throw new ReviewUnavailableError('This game is not finished yet', 'not_finished');
    }
    if (game.moves.length < MIN_MOVES_FOR_REVIEW) {
      throw new ReviewUnavailableError('This game was too short to review', 'too_short');
    }
    if (!this.coach.isAvailable()) {
      throw new ReviewUnavailableError('AI review is not available right now', 'not_configured');
    }
  }

  /**
   * Runs the analysis and the coach call, then records the outcome. Never
   * throws: it runs detached, so a rejection here would be an unhandled
   * promise rejection rather than something a caller could catch.
   */
  private async generate(
    game: Game,
    userId: string,
    playerColor: PlayerColor,
    locale: PuzzleLocale
  ): Promise<void> {
    const gameId = game.id as string;

    try {
      const analysis = await analyseGame(game.pgn, game.moves);
      const criticalMoments = selectCriticalMoments(analysis, playerColor);

      const coaching = await this.coach.review({
        analysis,
        criticalMoments,
        playerColor,
        opponentIsAI: playerColor === 'white' ? game.isBlackAI : game.isWhiteAI,
        aiDifficulty: game.aiDifficulty,
        result: game.result,
        resultReason: game.resultReason,
        totalMoves: Math.ceil(game.moves.length / 2),
        locale,
      });

      const keyMoments: ReviewMoveHighlightDTO[] = criticalMoments.map((moment) => ({
        moveNumber: moment.moveNumber,
        color: moment.color,
        san: moment.san,
        quality: moment.quality,
        centipawnLoss: moment.centipawnLoss,
        bestMoveSan: moment.bestMoveSan,
        fenBefore: moment.fenBefore,
        // The engine found the moment; the model only supplies the words. A
        // missing comment leaves the moment listed with its engine facts.
        comment: coaching.moveComments.get(moment.ply) ?? '',
      }));

      await this.reviewRepository.complete(gameId, userId, locale, {
        summary: coaching.summary,
        strengths: coaching.strengths,
        weaknesses: coaching.weaknesses,
        recommendations: coaching.recommendations,
        estimatedLevel: coaching.estimatedLevel,
        opening: analysis.opening,
        openingAdvice: coaching.openingAdvice,
        accuracy: playerColor === 'white' ? analysis.white : analysis.black,
        opponentAccuracy: playerColor === 'white' ? analysis.black : analysis.white,
        keyMoments,
        aiModel: this.coach.modelName,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Review generation failed';
      console.error(`[ReviewGame] Generation failed for game ${gameId}:`, error);
      try {
        await this.reviewRepository.fail(gameId, userId, locale, reason);
      } catch (failError) {
        // Nothing further to do — the record stays pending and the retry path
        // will clear it.
        console.error(`[ReviewGame] Could not record failure for game ${gameId}:`, failError);
      }
    }
  }
}
