import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { GameStatus } from '../../../domain/entities/Game.entity';
import { GameResponseDTO } from '../../dto/game.dto';
import { toGameResponseDTO } from './toGameResponseDTO';

export class GetMyGamesUseCase {
  constructor(private gameRepository: IGameRepository) {}

  async execute(userId: string, status?: GameStatus): Promise<GameResponseDTO[]> {
    const games = await this.gameRepository.findByPlayer(userId, status);
    return games.map(toGameResponseDTO);
  }
}
