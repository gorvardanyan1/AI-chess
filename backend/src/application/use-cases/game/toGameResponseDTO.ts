import { Game } from '../../../domain/entities/Game.entity';
import { GameResponseDTO } from '../../dto/game.dto';

export function toGameResponseDTO(game: Game): GameResponseDTO {
  return {
    id: game.id!,
    whitePlayerId: game.whitePlayerId,
    blackPlayerId: game.blackPlayerId,
    isWhiteAI: game.isWhiteAI,
    isBlackAI: game.isBlackAI,
    aiDifficulty: game.aiDifficulty,
    status: game.status,
    result: game.result,
    resultReason: game.resultReason,
    fen: game.fen,
    pgn: game.pgn,
    currentTurn: game.currentTurn,
    moves: game.moves,
    timeControl: game.timeControl,
    whiteTimeRemaining: game.whiteTimeRemaining,
    blackTimeRemaining: game.blackTimeRemaining,
    createdAt: game.createdAt,
    updatedAt: game.updatedAt,
  };
}
