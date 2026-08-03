import { PuzzleProgress } from '../entities/PuzzleProgress.entity';

export interface IPuzzleProgressRepository {
  /** Idempotent: re-solving an already-solved puzzle keeps the first record. */
  record(progress: PuzzleProgress): Promise<PuzzleProgress>;
  findByUser(userId: string): Promise<PuzzleProgress[]>;
  findByUserAndPuzzle(userId: string, puzzleId: string): Promise<PuzzleProgress | null>;
  countSolvedInLevel(userId: string, levelId: string): Promise<number>;
  deleteByUser(userId: string): Promise<number>;
}
