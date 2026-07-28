import { Request, Response } from 'express';
import { CreateGameUseCase } from '../../../application/use-cases/game/CreateGame.usecase';
import { MakeMoveUseCase } from '../../../application/use-cases/game/MakeMove.usecase';
import { GetGameUseCase } from '../../../application/use-cases/game/GetGame.usecase';
import { ResignGameUseCase } from '../../../application/use-cases/game/ResignGame.usecase';
import { GetMyGamesUseCase } from '../../../application/use-cases/game/GetMyGames.usecase';
import { GameStatus } from '../../../domain/entities/Game.entity';
import { GameRepository } from '../../database/repositories/GameRepository';
import { UserRepository } from '../../database/repositories/UserRepository';
import { SiteSettingsRepository } from '../../database/repositories/SiteSettingsRepository';

const gameRepository = new GameRepository();
const userRepository = new UserRepository();
const settingsRepository = new SiteSettingsRepository();

const VALID_STATUSES: GameStatus[] = ['waiting', 'active', 'completed', 'abandoned'];

export class GamesController {
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new CreateGameUseCase(gameRepository, settingsRepository);
      const result = await useCase.execute(req.user!.userId, req.body);

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create game',
      });
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetGameUseCase(gameRepository);
      const result = await useCase.execute(req.params.id, req.user!.userId);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Game not found',
      });
    }
  }

  static async makeMove(req: Request, res: Response): Promise<void> {
    try {
      const { from, to, promotion } = req.body;
      if (!from || !to) {
        res.status(400).json({ success: false, message: 'from and to squares are required' });
        return;
      }

      const useCase = new MakeMoveUseCase(gameRepository, userRepository);
      const result = await useCase.execute(req.params.id, req.user!.userId, { from, to, promotion });

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to make move',
      });
    }
  }

  static async resign(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new ResignGameUseCase(gameRepository, userRepository);
      const result = await useCase.execute(req.params.id, req.user!.userId);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to resign',
      });
    }
  }

  static async getMyGames(req: Request, res: Response): Promise<void> {
    try {
      const statusParam = req.query.status as string | undefined;
      const status = statusParam && VALID_STATUSES.includes(statusParam as GameStatus)
        ? (statusParam as GameStatus)
        : undefined;

      const useCase = new GetMyGamesUseCase(gameRepository);
      const result = await useCase.execute(req.user!.userId, status);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch games' });
    }
  }
}
