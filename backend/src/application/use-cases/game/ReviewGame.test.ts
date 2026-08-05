import { describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { ReviewGameUseCase, ReviewUnavailableError } from './ReviewGame.usecase';
import { Game, GameProps } from '../../../domain/entities/Game.entity';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import {
  CompletedReview,
  IGameReviewRepository,
} from '../../../domain/repositories/IGameReviewRepository';
import { GameReviewDTO } from '../../dto/gameReview.dto';
import { ChessCoachService, CoachReviewResult } from '../../services/chessCoach.service';

const WHITE_ID = 'user-white';
const BLACK_ID = 'user-black';
const GAME_ID = 'game-1';

function completedGame(overrides: Partial<GameProps> = {}): Game {
  const chess = new Chess();
  for (const san of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']) {
    chess.move(san);
  }

  const moves = chess.history({ verbose: true }).map((move) => ({
    from: move.from,
    to: move.to,
    piece: move.piece,
    captured: move.captured,
    promotion: move.promotion,
    san: move.san,
    timestamp: new Date(),
  }));

  return Game.fromPersistence({
    id: GAME_ID,
    whitePlayerId: WHITE_ID,
    blackPlayerId: BLACK_ID,
    isWhiteAI: false,
    isBlackAI: true,
    aiDifficulty: 4,
    status: 'completed',
    result: 'white',
    resultReason: 'checkmate',
    moves,
    fen: chess.fen(),
    pgn: chess.pgn(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

class FakeGameRepository implements IGameRepository {
  constructor(private game: Game | null) {}
  findById = (id: string): Promise<Game | null> =>
    Promise.resolve(this.game && this.game.id === id ? this.game : null);
  create = (): Promise<Game> => Promise.reject(new Error('not used'));
  update = (): Promise<Game> => Promise.reject(new Error('not used'));
  findByPlayer = (): Promise<Game[]> => Promise.resolve([]);
  findActiveByPlayer = (): Promise<Game[]> => Promise.resolve([]);
  countByStatus = (): Promise<number> => Promise.resolve(0);
  countAll = (): Promise<number> => Promise.resolve(0);
}

/** In-memory stand-in that keeps the unique game/user/locale semantics of the
 * real store, since the claim race is what this use case depends on. */
class FakeReviewRepository implements IGameReviewRepository {
  readonly store = new Map<string, GameReviewDTO>();

  private key(gameId: string, userId: string, locale: string): string {
    return `${gameId}|${userId}|${locale}`;
  }

  findByGameAndUser = (
    gameId: string,
    userId: string,
    locale: string
  ): Promise<GameReviewDTO | null> =>
    Promise.resolve(this.store.get(this.key(gameId, userId, locale)) ?? null);

  claim = (params: {
    gameId: string;
    userId: string;
    locale: string;
    playerColor: 'white' | 'black';
  }): Promise<GameReviewDTO | null> => {
    const key = this.key(params.gameId, params.userId, params.locale);
    if (this.store.has(key)) return Promise.resolve(null);

    const pending: GameReviewDTO = {
      gameId: params.gameId,
      playerColor: params.playerColor,
      locale: params.locale,
      status: 'pending',
      summary: '',
      strengths: [],
      weaknesses: [],
      recommendations: [],
      keyMoments: [],
      createdAt: new Date(),
    };
    this.store.set(key, pending);
    return Promise.resolve(pending);
  };

  complete = (
    gameId: string,
    userId: string,
    locale: string,
    review: CompletedReview
  ): Promise<void> => {
    const key = this.key(gameId, userId, locale);
    const existing = this.store.get(key);
    if (existing) {
      this.store.set(key, { ...existing, ...review, status: 'ready' });
    }
    return Promise.resolve();
  };

  fail = (gameId: string, userId: string, locale: string, reason: string): Promise<void> => {
    const key = this.key(gameId, userId, locale);
    const existing = this.store.get(key);
    if (existing) {
      this.store.set(key, { ...existing, status: 'failed', failureReason: reason });
    }
    return Promise.resolve();
  };

  deleteByGameAndUser = (gameId: string, userId: string, locale: string): Promise<void> => {
    this.store.delete(this.key(gameId, userId, locale));
    return Promise.resolve();
  };

  deleteByGame = (): Promise<void> => Promise.resolve();
}

function fakeCoach(
  overrides: { available?: boolean; result?: Partial<CoachReviewResult>; fail?: Error } = {}
): ChessCoachService {
  return {
    isAvailable: () => overrides.available ?? true,
    modelName: 'gemini-test',
    review: vi.fn(() => {
      if (overrides.fail) return Promise.reject(overrides.fail);
      return Promise.resolve({
        summary: 'You played the opening well but missed the mate threat.',
        strengths: ['Quick development.'],
        weaknesses: ['Missed the threat to f7.'],
        recommendations: ['Scan for checks each move.'],
        moveComments: new Map<number, string>(),
        ...overrides.result,
      } as CoachReviewResult);
    }),
  } as unknown as ChessCoachService;
}

/** Waits for the detached generation promise to settle. */
async function flushGeneration(
  reviews: FakeReviewRepository,
  userId = WHITE_ID,
  locale = 'en'
): Promise<void> {
  for (let i = 0; i < 200; i++) {
    const current = reviews.store.get(`${GAME_ID}|${userId}|${locale}`);
    if (current && current.status !== 'pending') return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Review did not settle in time');
}

describe('ReviewGameUseCase', () => {
  it('returns a pending review immediately rather than waiting for generation', async () => {
    const reviews = new FakeReviewRepository();
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      reviews,
      fakeCoach()
    );

    const result = await useCase.execute(GAME_ID, WHITE_ID, 'en');

    expect(result.status).toBe('pending');
    await flushGeneration(reviews);
  });

  it('fills in the review once generation finishes', async () => {
    const reviews = new FakeReviewRepository();
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      reviews,
      fakeCoach()
    );

    await useCase.execute(GAME_ID, WHITE_ID, 'en');
    await flushGeneration(reviews);

    const stored = await reviews.findByGameAndUser(GAME_ID, WHITE_ID, 'en');
    expect(stored?.status).toBe('ready');
    expect(stored?.summary).toContain('opening');
    expect(stored?.accuracy?.accuracy).toBeGreaterThan(0);
    expect(stored?.playerColor).toBe('white');
  });

  it('reviews from the requesting player’s side', async () => {
    const reviews = new FakeReviewRepository();
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      reviews,
      fakeCoach()
    );

    const result = await useCase.execute(GAME_ID, BLACK_ID, 'en');
    expect(result.playerColor).toBe('black');
    await flushGeneration(reviews, BLACK_ID);

    const stored = await reviews.findByGameAndUser(GAME_ID, BLACK_ID, 'en');
    // Black was mated here, so black's accuracy must be the weaker of the two.
    expect(stored?.accuracy?.blunders).toBe(1);
  });

  it('does not start a second job when one already exists', async () => {
    const reviews = new FakeReviewRepository();
    const coach = fakeCoach();
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      reviews,
      coach
    );

    await useCase.execute(GAME_ID, WHITE_ID, 'en');
    await flushGeneration(reviews);
    await useCase.execute(GAME_ID, WHITE_ID, 'en');

    // The second call must serve the stored review, not re-run the analysis.
    expect(coach.review).toHaveBeenCalledTimes(1);
  });

  it('records a failure when the coach cannot produce a review', async () => {
    const reviews = new FakeReviewRepository();
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      reviews,
      fakeCoach({ fail: new Error('upstream exploded') })
    );

    await useCase.execute(GAME_ID, WHITE_ID, 'en');
    await flushGeneration(reviews);

    const stored = await reviews.findByGameAndUser(GAME_ID, WHITE_ID, 'en');
    expect(stored?.status).toBe('failed');
    expect(stored?.failureReason).toContain('upstream exploded');
  });

  it('refuses to review a game that is still running', async () => {
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame({ status: 'active' })),
      new FakeReviewRepository(),
      fakeCoach()
    );

    await expect(useCase.execute(GAME_ID, WHITE_ID, 'en')).rejects.toMatchObject({
      reason: 'not_finished',
    });
  });

  it('refuses to review a game with almost no moves', async () => {
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame({ moves: [] })),
      new FakeReviewRepository(),
      fakeCoach()
    );

    await expect(useCase.execute(GAME_ID, WHITE_ID, 'en')).rejects.toMatchObject({
      reason: 'too_short',
    });
  });

  it('reports the feature as unconfigured when no API key is set', async () => {
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      new FakeReviewRepository(),
      fakeCoach({ available: false })
    );

    await expect(useCase.execute(GAME_ID, WHITE_ID, 'en')).rejects.toBeInstanceOf(
      ReviewUnavailableError
    );
  });

  it('refuses to review a game the user did not play in', async () => {
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      new FakeReviewRepository(),
      fakeCoach()
    );

    // Reviews expose full move-by-move analysis, so access must be limited to
    // the participants.
    await expect(useCase.execute(GAME_ID, 'stranger', 'en')).rejects.toThrow(/access/);
  });

  it('reports a missing game rather than starting work', async () => {
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(null),
      new FakeReviewRepository(),
      fakeCoach()
    );

    await expect(useCase.execute('nope', WHITE_ID, 'en')).rejects.toThrow(/not found/);
  });

  it('keeps reviews for different languages separate', async () => {
    const reviews = new FakeReviewRepository();
    const coach = fakeCoach();
    const useCase = new ReviewGameUseCase(
      new FakeGameRepository(completedGame()),
      reviews,
      coach
    );

    await useCase.execute(GAME_ID, WHITE_ID, 'en');
    await flushGeneration(reviews);
    const russian = await useCase.execute(GAME_ID, WHITE_ID, 'ru');
    await flushGeneration(reviews, WHITE_ID, 'ru');

    expect(russian.locale).toBe('ru');
    // A different language is a genuinely different review, so it runs again
    // rather than reusing the English one.
    expect(coach.review).toHaveBeenCalledTimes(2);
  });
});
