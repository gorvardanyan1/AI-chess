import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';

export interface DashboardStatsDTO {
  totalUsers: number;
  activeUsers: number;
  totalGames: number;
  activeGames: number;
  avgRating: number;
  newUsersToday: number;
}

const ACTIVE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // active in the last 30 days

export class GetDashboardStatsUseCase {
  constructor(
    private userRepository: IUserRepository,
    private gameRepository: IGameRepository
  ) {}

  async execute(): Promise<DashboardStatsDTO> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const activeSince = new Date(Date.now() - ACTIVE_WINDOW_MS);

    const [{ total: totalUsers }, activeUsers, newUsersToday, avgRating, totalGames, activeGames] =
      await Promise.all([
        this.userRepository.findAll(1, 1),
        this.userRepository.countActiveSince(activeSince),
        this.userRepository.countCreatedSince(startOfToday),
        this.userRepository.averageRating(),
        this.gameRepository.countAll(),
        this.gameRepository.countByStatus('active'),
      ]);

    return {
      totalUsers,
      activeUsers,
      totalGames,
      activeGames,
      avgRating,
      newUsersToday,
    };
  }
}
