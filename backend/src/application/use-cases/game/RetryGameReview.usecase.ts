import { DEFAULT_LOCALE, PuzzleLocale } from '../../../domain/entities/LocalizedText';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { IGameReviewRepository } from '../../../domain/repositories/IGameReviewRepository';
import { GameReviewDTO } from '../../dto/gameReview.dto';
import { ChessCoachService } from '../../services/chessCoach.service';
import { ReviewGameUseCase } from './ReviewGame.usecase';

/**
 * Discards a failed review so it can be generated again.
 *
 * Only failed records are cleared: a ready review is final, and a pending one
 * is still running — dropping it would orphan the work in flight and let a
 * second job start alongside it.
 */
export class RetryGameReviewUseCase {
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

    const existing = await this.reviewRepository.findByGameAndUser(gameId, userId, locale);
    if (existing && existing.status === 'failed') {
      await this.reviewRepository.deleteByGameAndUser(gameId, userId, locale);
    }

    const useCase = new ReviewGameUseCase(this.gameRepository, this.reviewRepository, this.coach);
    return useCase.execute(gameId, userId, locale);
  }
}
