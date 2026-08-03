import { PuzzleDifficulty, PuzzleGoal, PuzzleSolutionMove } from '../../domain/entities/Puzzle.entity';
import { LocalizedText } from '../../domain/entities/LocalizedText';

/** A solution move as submitted by an admin — SAN is derived server-side. */
export interface PuzzleMoveInputDTO {
  from: string;
  to: string;
  promotion?: string;
}

export interface CreatePuzzleDTO {
  /** Keyed by locale; `en` is required and used as the fallback. */
  title: LocalizedText;
  description?: LocalizedText;
  fen: string;
  solution: PuzzleMoveInputDTO[];
  goal?: PuzzleGoal;
  difficulty?: PuzzleDifficulty;
  hint?: LocalizedText;
  levelId?: string;
  order?: number;
  isPublished?: boolean;
}

export type UpdatePuzzleDTO = Partial<CreatePuzzleDTO>;

/** Admin-facing shape: every locale, so the editor can show all translations. */
export interface PuzzleResponseDTO {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  fen: string;
  solution: PuzzleSolutionMove[];
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  hint: LocalizedText;
  levelId?: string;
  order: number;
  isPublished: boolean;
  solverColor: 'white' | 'black';
  solutionLength: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PuzzleListResponseDTO {
  puzzles: PuzzleResponseDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
