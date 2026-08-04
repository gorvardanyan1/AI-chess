import type { LanguageCode } from '../i18n/config';

/** Author-supplied copy keyed by locale. Only `en` is guaranteed present. */
export type LocalizedText = Partial<Record<LanguageCode, string>>;

/** Resolves the best available string: the active locale, then English, then
 * any translation that exists. Mirrors the backend's fallback order. */
export function resolveLocalized(text: LocalizedText | undefined, locale: string): string {
  if (!text) return '';
  return (
    text[locale as LanguageCode] ??
    text.en ??
    Object.values(text).find((v) => typeof v === 'string' && v.length > 0) ??
    ''
  );
}

export type PuzzleDifficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type PuzzleGoal = 'mate' | 'win_material' | 'best_move' | 'draw' | 'promotion';

export const PUZZLE_DIFFICULTIES: PuzzleDifficulty[] = [
  'beginner',
  'intermediate',
  'advanced',
  'expert',
];

export const PUZZLE_GOALS: PuzzleGoal[] = ['mate', 'win_material', 'best_move', 'draw', 'promotion'];

export interface PuzzleMove {
  from: string;
  to: string;
  promotion?: string;
  san: string;
}

export interface Puzzle {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  fen: string;
  solution: PuzzleMove[];
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  hint: LocalizedText;
  levelId?: string;
  order: number;
  isPublished: boolean;
  solverColor: 'white' | 'black';
  solutionLength: number;
  createdAt: string;
  updatedAt: string;
}

export interface PuzzleList {
  puzzles: Puzzle[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Level {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  order: number;
  isPublished: boolean;
  puzzleCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SaveLevelRequest {
  title: LocalizedText;
  description: LocalizedText;
  isPublished: boolean;
}

export interface PuzzleMoveInput {
  from: string;
  to: string;
  promotion?: string;
}

export interface SavePuzzleRequest {
  title: LocalizedText;
  description: LocalizedText;
  fen: string;
  solution: PuzzleMoveInput[];
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  hint: LocalizedText;
  levelId?: string;
  isPublished: boolean;
}

export interface CheckMoveResult {
  correct: boolean;
  solved: boolean;
  opponentMove?: PuzzleMove;
  fen: string;
  nextPlyIndex: number;
  message?: string;
}

/** A puzzle as a learner sees it. Locked entries omit `fen` so the position
 * can't be read ahead of time, and the solution is never sent. */
export interface TutorialPuzzle {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  order: number;
  solverColor: 'white' | 'black';
  moveCount: number;
  isSolved: boolean;
  isUnlocked: boolean;
  fen?: string;
  /** Final position of an already-solved puzzle, so reopening it keeps the
   * state it was won in. */
  solvedFen?: string;
  hasHint: boolean;
}

export interface TutorialLevel {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  order: number;
  puzzles: TutorialPuzzle[];
  solvedCount: number;
  puzzleCount: number;
  isUnlocked: boolean;
  isComplete: boolean;
}

export interface TutorialPath {
  levels: TutorialLevel[];
  totalSolved: number;
  totalPuzzles: number;
}

export interface TutorialMoveResult {
  correct: boolean;
  solved: boolean;
  opponentMove?: PuzzleMove;
  fen: string;
  nextPlyIndex: number;
  message?: string;
  unlockedNextPuzzle?: boolean;
  unlockedNextLevel?: boolean;
}
