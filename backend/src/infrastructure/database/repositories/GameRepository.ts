import { Game, GameStatus } from '../../../domain/entities/Game.entity';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { Game as GameModel, IGame } from '../../../models/Game.model';

export class GameRepository implements IGameRepository {
  private toDomain(model: IGame): Game {
    return Game.fromPersistence({
      id: model._id.toString(),
      whitePlayerId: model.whitePlayer?.toString(),
      blackPlayerId: model.blackPlayer?.toString(),
      isWhiteAI: model.isWhiteAI,
      isBlackAI: model.isBlackAI,
      aiDifficulty: model.aiDifficulty,
      status: model.status,
      result: model.result,
      resultReason: model.resultReason,
      moves: model.moves.map((m) => ({
        from: m.from,
        to: m.to,
        piece: m.piece,
        captured: m.captured,
        promotion: m.promotion,
        san: m.san,
        timestamp: m.timestamp,
      })),
      fen: model.fen,
      pgn: model.pgn,
      timeControl: model.timeControl,
      whiteTimeRemaining: model.whiteTimeRemaining,
      blackTimeRemaining: model.blackTimeRemaining,
      turnStartedAt: model.turnStartedAt,
      startedAt: model.startedAt,
      completedAt: model.completedAt,
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    });
  }

  async create(game: Game): Promise<Game> {
    const props = game.toJSON();
    const model = new GameModel({
      whitePlayer: props.whitePlayerId,
      blackPlayer: props.blackPlayerId,
      isWhiteAI: props.isWhiteAI,
      isBlackAI: props.isBlackAI,
      aiDifficulty: props.aiDifficulty,
      status: props.status,
      result: props.result,
      resultReason: props.resultReason,
      moves: props.moves,
      fen: props.fen,
      pgn: props.pgn,
      currentTurn: game.currentTurn,
      timeControl: props.timeControl,
      whiteTimeRemaining: props.whiteTimeRemaining,
      blackTimeRemaining: props.blackTimeRemaining,
      turnStartedAt: props.turnStartedAt,
      startedAt: props.startedAt,
      completedAt: props.completedAt,
    });

    const saved = await model.save();
    return this.toDomain(saved);
  }

  async findById(id: string): Promise<Game | null> {
    const model = await GameModel.findById(id);
    return model ? this.toDomain(model) : null;
  }

  async update(game: Game): Promise<Game> {
    const props = game.toJSON();
    const model = await GameModel.findByIdAndUpdate(
      props.id,
      {
        whitePlayer: props.whitePlayerId,
        blackPlayer: props.blackPlayerId,
        status: props.status,
        result: props.result,
        resultReason: props.resultReason,
        moves: props.moves,
        fen: props.fen,
        pgn: props.pgn,
        currentTurn: game.currentTurn,
        whiteTimeRemaining: props.whiteTimeRemaining,
        blackTimeRemaining: props.blackTimeRemaining,
        turnStartedAt: props.turnStartedAt,
        startedAt: props.startedAt,
        completedAt: props.completedAt,
      },
      { returnDocument: 'after' }
    );

    if (!model) {
      throw new Error('Game not found');
    }

    return this.toDomain(model);
  }

  async findByPlayer(userId: string, status?: GameStatus): Promise<Game[]> {
    const query: Record<string, unknown> = {
      $or: [{ whitePlayer: userId }, { blackPlayer: userId }],
    };
    if (status) {
      query.status = status;
    }

    const models = await GameModel.find(query).sort({ createdAt: -1 });
    return models.map((m) => this.toDomain(m));
  }

  async findActiveByPlayer(userId: string): Promise<Game[]> {
    return this.findByPlayer(userId, 'active');
  }

  async countByStatus(status: GameStatus): Promise<number> {
    return GameModel.countDocuments({ status });
  }

  async countAll(): Promise<number> {
    return GameModel.countDocuments();
  }
}
