import { Request, Response } from 'express';
import { GetPublicStatsUseCase } from '../../../application/use-cases/user/GetPublicStats.usecase';
import { UserRepository } from '../../database/repositories/UserRepository';
import { GameRepository } from '../../database/repositories/GameRepository';

const userRepository = new UserRepository();
const gameRepository = new GameRepository();

export class StatsController {
  static async getPublic(_req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetPublicStatsUseCase(userRepository, gameRepository);
      const result = await useCase.execute();

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch stats' });
    }
  }
}
