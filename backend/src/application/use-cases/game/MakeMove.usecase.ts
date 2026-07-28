import { Game } from '../../../domain/entities/Game.entity';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { MakeMoveDTO, GameResponseDTO } from '../../dto/game.dto';
import { ChessAIService } from '../../services/chessAI.service';
import { recordGameResult } from '../../services/gameResult.service';
import { toGameResponseDTO } from './toGameResponseDTO';

export class MakeMoveUseCase {
  constructor(
    private gameRepository: IGameRepository,
    private userRepository: IUserRepository
  ) {}

  async execute(gameId: string, userId: string, dto: MakeMoveDTO): Promise<GameResponseDTO> {
    const game = await this.gameRepository.findById(gameId);
    if (!game) {
      throw new Error('Game not found');
    }

    if (!game.isWhiteAI && !game.isBlackAI) {
      throw new Error('Moves in games against another player must be sent over the realtime connection');
    }

    game.applyMove(userId, dto.from, dto.to, dto.promotion);

    if (this.isGameComplete(game)) {
      await recordGameResult(game, this.userRepository);
    } else if (this.isAITurn(game)) {
      const aiMove = ChessAIService.chooseMove(game.fen, game.aiDifficulty ?? 5);
      if (aiMove) {
        game.applyMoveUnchecked(aiMove.from, aiMove.to, aiMove.promotion);
        if (this.isGameComplete(game)) {
          await recordGameResult(game, this.userRepository);
        }
      }
    }

    const saved = await this.gameRepository.update(game);
    return toGameResponseDTO(saved);
  }

  private isAITurn(game: Game): boolean {
    return (game.currentTurn === 'white' && game.isWhiteAI) || (game.currentTurn === 'black' && game.isBlackAI);
  }

  private isGameComplete(game: Game): boolean {
    const status: string = game.status;
    return status === 'completed';
  }
}
