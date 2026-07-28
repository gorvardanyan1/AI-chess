import { Game, GameStatus } from '../entities/Game.entity';

export interface IGameRepository {
  create(game: Game): Promise<Game>;
  findById(id: string): Promise<Game | null>;
  update(game: Game): Promise<Game>;
  findByPlayer(userId: string, status?: GameStatus): Promise<Game[]>;
  findActiveByPlayer(userId: string): Promise<Game[]>;
  countByStatus(status: GameStatus): Promise<number>;
  countAll(): Promise<number>;
}
