import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { GameResponseDTO } from '../../dto/game.dto';
import { recordGameResult } from '../../services/gameResult.service';
import { toGameResponseDTO } from './toGameResponseDTO';

export class ResignGameUseCase {
  constructor(
    private gameRepository: IGameRepository,
    private userRepository: IUserRepository
  ) {}

  async execute(gameId: string, userId: string): Promise<GameResponseDTO> {
    const game = await this.gameRepository.findById(gameId);
    if (!game) {
      throw new Error('Game not found');
    }

    if (!game.isWhiteAI && !game.isBlackAI) {
      throw new Error('Resigning a game against another player must go through the realtime connection');
    }

    game.resign(userId);
    await recordGameResult(game, this.userRepository);

    const saved = await this.gameRepository.update(game);
    return toGameResponseDTO(saved);
  }
}
