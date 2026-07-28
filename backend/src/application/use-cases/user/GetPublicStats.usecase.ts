import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';

export interface PublicStatsDTO {
  totalPlayers: number;
  totalGames: number;
  gamesInProgress: number;
}

/** Aggregate counts safe to expose to unauthenticated visitors (e.g. the
 * marketing homepage) — no per-user data, just totals. */
export class GetPublicStatsUseCase {
  constructor(
    private userRepository: IUserRepository,
    private gameRepository: IGameRepository
  ) {}

  async execute(): Promise<PublicStatsDTO> {
    const [{ total: totalPlayers }, totalGames, gamesInProgress] = await Promise.all([
      this.userRepository.findAll(1, 1),
      this.gameRepository.countAll(),
      this.gameRepository.countByStatus('active'),
    ]);

    return { totalPlayers, totalGames, gamesInProgress };
  }
}
