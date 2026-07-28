import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { GameResponseDTO } from '../../dto/game.dto';
import { toGameResponseDTO } from './toGameResponseDTO';

export class GetGameUseCase {
  constructor(private gameRepository: IGameRepository) {}

  async execute(gameId: string, userId: string): Promise<GameResponseDTO> {
    const game = await this.gameRepository.findById(gameId);
    if (!game) {
      throw new Error('Game not found');
    }
    if (!game.isParticipant(userId)) {
      throw new Error('You do not have access to this game');
    }
    return toGameResponseDTO(game);
  }
}
