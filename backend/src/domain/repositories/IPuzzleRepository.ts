import { Puzzle, PuzzleDifficulty } from '../entities/Puzzle.entity';

export interface PuzzleFilter {
  difficulty?: PuzzleDifficulty;
  isPublished?: boolean;
  search?: string;
  /** A level id, or '' to match puzzles not assigned to any level. */
  levelId?: string;
}

export interface IPuzzleRepository {
  create(puzzle: Puzzle): Promise<Puzzle>;
  findById(id: string): Promise<Puzzle | null>;
  findAll(page: number, limit: number, filter?: PuzzleFilter): Promise<{ puzzles: Puzzle[]; total: number }>;
  update(puzzle: Puzzle): Promise<Puzzle>;
  delete(id: string): Promise<boolean>;
  countAll(): Promise<number>;
  countPublished(): Promise<number>;
  /** Highest `order` currently in use, so a new puzzle can append to the end. */
  maxOrder(): Promise<number>;
}
