import { Request, Response } from 'express';
import {
  GetLevelsUseCase,
  CreateLevelUseCase,
  UpdateLevelUseCase,
  DeleteLevelUseCase,
} from '../../../application/use-cases/level/LevelCrud.usecase';
import { LevelRepository } from '../../database/repositories/LevelRepository';
import { PuzzleRepository } from '../../database/repositories/PuzzleRepository';
import { CreateLevelDTO, UpdateLevelDTO } from '../../../application/dto/level.dto';

const levelRepository = new LevelRepository();
const puzzleRepository = new PuzzleRepository();

export class LevelsController {
  static async getAll(_req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetLevelsUseCase(levelRepository, puzzleRepository);
      res.status(200).json({ success: true, data: await useCase.execute() });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch levels' });
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      const useCase = new CreateLevelUseCase(levelRepository, puzzleRepository);
      const result = await useCase.execute(req.body as CreateLevelDTO, req.user.userId);

      res.status(201).json({ success: true, message: 'Level created successfully', data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create level',
      });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new UpdateLevelUseCase(levelRepository, puzzleRepository);
      const result = await useCase.execute(req.params.id, req.body as UpdateLevelDTO);

      res.status(200).json({ success: true, message: 'Level updated successfully', data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update level',
      });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new DeleteLevelUseCase(levelRepository, puzzleRepository);
      await useCase.execute(req.params.id);

      res.status(200).json({ success: true, message: 'Level deleted successfully' });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete level',
      });
    }
  }
}
