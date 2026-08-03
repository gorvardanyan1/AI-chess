import { Request, Response } from 'express';
import { GetTutorialPathUseCase } from '../../../application/use-cases/tutorial/GetTutorialPath.usecase';
import {
  SolveTutorialPuzzleUseCase,
  SolveMoveDTO,
} from '../../../application/use-cases/tutorial/SolveTutorialPuzzle.usecase';
import { LevelRepository } from '../../database/repositories/LevelRepository';
import { PuzzleRepository } from '../../database/repositories/PuzzleRepository';
import { PuzzleProgressRepository } from '../../database/repositories/PuzzleProgressRepository';

const levelRepository = new LevelRepository();
const puzzleRepository = new PuzzleRepository();
const progressRepository = new PuzzleProgressRepository();

export class TutorialController {
  static async getPath(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      const useCase = new GetTutorialPathUseCase(levelRepository, puzzleRepository, progressRepository);
      res.status(200).json({ success: true, data: await useCase.execute(req.user.userId) });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to load tutorial' });
    }
  }

  static async solveMove(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      const useCase = new SolveTutorialPuzzleUseCase(
        puzzleRepository,
        progressRepository,
        levelRepository
      );
      const result = await useCase.execute(req.user.userId, req.params.id, req.body as SolveMoveDTO);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to check move',
      });
    }
  }

  /** Returns a puzzle's hint on demand. Kept out of the path payload so the
   * learner has to ask for it, and gated on the puzzle being unlocked. */
  static async getHint(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      const puzzle = await puzzleRepository.findById(req.params.id);
      if (!puzzle || !puzzle.isPublished) {
        res.status(404).json({ success: false, message: 'Puzzle not found' });
        return;
      }

      const path = await new GetTutorialPathUseCase(
        levelRepository,
        puzzleRepository,
        progressRepository
      ).execute(req.user.userId);

      const unlocked = path.levels
        .flatMap((l) => l.puzzles)
        .some((p) => p.id === req.params.id && p.isUnlocked);

      if (!unlocked) {
        res.status(403).json({ success: false, message: 'This puzzle is locked.' });
        return;
      }

      res.status(200).json({ success: true, data: { hint: puzzle.hint } });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to load hint' });
    }
  }

  /** Lets a learner start the tutorial over from the first level. */
  static async resetProgress(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      const removed = await progressRepository.deleteByUser(req.user.userId);
      res.status(200).json({ success: true, message: 'Progress reset', data: { removed } });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to reset progress' });
    }
  }
}
