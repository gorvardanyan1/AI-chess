import { GameReviewDTO } from '../../../application/dto/gameReview.dto';
import {
  CompletedReview,
  IGameReviewRepository,
} from '../../../domain/repositories/IGameReviewRepository';
import { GameReview, IGameReview } from '../../../models/GameReview.model';

/** Mongo duplicate-key error, raised when the unique game/user/locale index
 * rejects a second concurrent claim. */
const DUPLICATE_KEY = 11000;

function hasErrorCode(error: unknown, code: number): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === code;
}

export class GameReviewRepository implements IGameReviewRepository {
  private toDTO(model: IGameReview): GameReviewDTO {
    return {
      gameId: model.game.toString(),
      playerColor: model.playerColor,
      locale: model.locale,
      status: model.status,
      failureReason: model.failureReason,
      summary: model.summary,
      strengths: model.strengths,
      weaknesses: model.weaknesses,
      recommendations: model.recommendations,
      estimatedLevel: model.estimatedLevel,
      opening: model.opening,
      openingAdvice: model.openingAdvice,
      accuracy: model.accuracy,
      opponentAccuracy: model.opponentAccuracy,
      keyMoments: model.keyMoments.map((moment) => ({
        moveNumber: moment.moveNumber,
        color: moment.color,
        san: moment.san,
        quality: moment.quality,
        centipawnLoss: moment.centipawnLoss,
        bestMoveSan: moment.bestMoveSan,
        fenBefore: moment.fenBefore,
        comment: moment.comment,
      })),
      createdAt: model.createdAt,
    };
  }

  async findByGameAndUser(
    gameId: string,
    userId: string,
    locale: string
  ): Promise<GameReviewDTO | null> {
    const model = await GameReview.findOne({ game: gameId, user: userId, locale });
    return model ? this.toDTO(model) : null;
  }

  async claim(params: {
    gameId: string;
    userId: string;
    locale: string;
    playerColor: 'white' | 'black';
  }): Promise<GameReviewDTO | null> {
    try {
      const created = await GameReview.create({
        game: params.gameId,
        user: params.userId,
        locale: params.locale,
        playerColor: params.playerColor,
        status: 'pending',
      });
      return this.toDTO(created);
    } catch (error) {
      if (hasErrorCode(error, DUPLICATE_KEY)) {
        // Someone already claimed this review. The unique index is what makes
        // the claim atomic across concurrent requests and across processes.
        return null;
      }
      throw error;
    }
  }

  async complete(
    gameId: string,
    userId: string,
    locale: string,
    review: CompletedReview
  ): Promise<void> {
    await GameReview.updateOne(
      { game: gameId, user: userId, locale },
      {
        $set: {
          status: 'ready',
          summary: review.summary,
          strengths: review.strengths,
          weaknesses: review.weaknesses,
          recommendations: review.recommendations,
          estimatedLevel: review.estimatedLevel,
          opening: review.opening,
          openingAdvice: review.openingAdvice,
          accuracy: review.accuracy,
          opponentAccuracy: review.opponentAccuracy,
          keyMoments: review.keyMoments,
          aiModel: review.aiModel,
        },
        $unset: { failureReason: '' },
      }
    );
  }

  async fail(gameId: string, userId: string, locale: string, reason: string): Promise<void> {
    await GameReview.updateOne(
      { game: gameId, user: userId, locale },
      { $set: { status: 'failed', failureReason: reason } }
    );
  }

  async deleteByGameAndUser(gameId: string, userId: string, locale: string): Promise<void> {
    await GameReview.deleteOne({ game: gameId, user: userId, locale });
  }

  async deleteByGame(gameId: string): Promise<void> {
    await GameReview.deleteMany({ game: gameId });
  }
}
