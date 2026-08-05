import { GameReviewDTO } from '../../application/dto/gameReview.dto';

/** The content produced once generation succeeds. */
export type CompletedReview = Omit<
  GameReviewDTO,
  'gameId' | 'playerColor' | 'locale' | 'status' | 'failureReason' | 'createdAt'
> & { aiModel: string };

/**
 * Persisted AI reviews, stored rather than regenerated: generation costs both
 * seconds of engine analysis and an upstream API call, and the verdict on a
 * finished game never changes.
 *
 * Doubles as the job record — a review is created `pending`, then completed or
 * failed by the background worker.
 */
export interface IGameReviewRepository {
  findByGameAndUser(gameId: string, userId: string, locale: string): Promise<GameReviewDTO | null>;

  /**
   * Atomically claims the right to generate this review. Returns the new
   * pending record, or null if a review already exists for this
   * game/user/locale — in which case the caller should read that one instead
   * of starting duplicate work.
   */
  claim(params: {
    gameId: string;
    userId: string;
    locale: string;
    playerColor: 'white' | 'black';
  }): Promise<GameReviewDTO | null>;

  complete(gameId: string, userId: string, locale: string, review: CompletedReview): Promise<void>;

  fail(gameId: string, userId: string, locale: string, reason: string): Promise<void>;

  /** Clears one review so it can be regenerated (used by the retry path). */
  deleteByGameAndUser(gameId: string, userId: string, locale: string): Promise<void>;

  deleteByGame(gameId: string): Promise<void>;
}
