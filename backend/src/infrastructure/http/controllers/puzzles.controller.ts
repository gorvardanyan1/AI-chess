import { Request, Response } from 'express';
import { CreatePuzzleUseCase } from '../../../application/use-cases/puzzle/CreatePuzzle.usecase';
import { UpdatePuzzleUseCase } from '../../../application/use-cases/puzzle/UpdatePuzzle.usecase';
import { DeletePuzzleUseCase } from '../../../application/use-cases/puzzle/DeletePuzzle.usecase';
import { GetPuzzlesUseCase } from '../../../application/use-cases/puzzle/GetPuzzles.usecase';
import { GetPuzzleByIdUseCase } from '../../../application/use-cases/puzzle/GetPuzzleById.usecase';
import { CheckPuzzleMoveUseCase } from '../../../application/use-cases/puzzle/CheckPuzzleMove.usecase';
import { PuzzleRepository } from '../../database/repositories/PuzzleRepository';
import { PuzzleDifficulty } from '../../../domain/entities/Puzzle.entity';
import { CreatePuzzleDTO, UpdatePuzzleDTO } from '../../../application/dto/puzzle.dto';
import { CheckMoveDTO } from '../../../application/use-cases/puzzle/CheckPuzzleMove.usecase';

const puzzleRepository = new PuzzleRepository();

export class PuzzlesController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const difficulty = req.query.difficulty as PuzzleDifficulty | undefined;
      const search = req.query.search as string | undefined;
      const levelId = req.query.levelId as string | undefined;

      const published = req.query.published as string | undefined;
      const isPublished = published === undefined ? undefined : published === 'true';

      const useCase = new GetPuzzlesUseCase(puzzleRepository);
      const result = await useCase.execute(page, limit, { difficulty, isPublished, search, levelId });

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch puzzles' });
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetPuzzleByIdUseCase(puzzleRepository);
      const result = await useCase.execute(req.params.id);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Puzzle not found',
      });
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      // Shape is already enforced by validateCreatePuzzle; the cast just
      // recovers the type Express erases on req.body.
      const dto = req.body as CreatePuzzleDTO;

      const useCase = new CreatePuzzleUseCase(puzzleRepository);
      const result = await useCase.execute(dto, req.user.userId);

      res.status(201).json({
        success: true,
        message: 'Puzzle created successfully',
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create puzzle',
      });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const dto = req.body as UpdatePuzzleDTO;

      const useCase = new UpdatePuzzleUseCase(puzzleRepository);
      const result = await useCase.execute(req.params.id, dto);

      res.status(200).json({
        success: true,
        message: 'Puzzle updated successfully',
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update puzzle',
      });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const useCase = new DeletePuzzleUseCase(puzzleRepository);
      await useCase.execute(req.params.id);

      res.status(200).json({ success: true, message: 'Puzzle deleted successfully' });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete puzzle',
      });
    }
  }

  static async checkMove(req: Request, res: Response): Promise<void> {
    try {
      const { plyIndex, from, to, promotion } = req.body as CheckMoveDTO;

      const useCase = new CheckPuzzleMoveUseCase(puzzleRepository);
      const result = await useCase.execute(req.params.id, { plyIndex, from, to, promotion });

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to check move',
      });
    }
  }
}
