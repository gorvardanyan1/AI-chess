import { Chess } from 'chess.js';
import { LocalizedText, hasLocalizedText } from './LocalizedText';

export type PuzzleDifficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';

/** What the solver is being asked to demonstrate. Purely descriptive — the
 * solution is always validated against the stored move sequence. */
export type PuzzleGoal = 'mate' | 'win_material' | 'best_move' | 'draw' | 'promotion';

export interface PuzzleSolutionMove {
  from: string;
  to: string;
  promotion?: string;
  /** SAN for the move, derived server-side so the UI can show a readable line. */
  san: string;
}

export interface PuzzleProps {
  id?: string;
  /** Author-supplied copy, keyed by locale. English is required. */
  title: LocalizedText;
  description: LocalizedText;
  /** Starting position. The side to move in this FEN is the solver's side. */
  fen: string;
  /** Full line: solver moves at even indices, opponent replies at odd ones. */
  solution: PuzzleSolutionMove[];
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  hint: LocalizedText;
  /** Level this puzzle belongs to. Unassigned puzzles are drafts that no
   * learner can reach until an admin files them under a level. */
  levelId?: string;
  /** Ordering within the level. Lower shows first. */
  order: number;
  isPublished: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export const PUZZLE_DIFFICULTIES: PuzzleDifficulty[] = [
  'beginner',
  'intermediate',
  'advanced',
  'expert',
];

export const PUZZLE_GOALS: PuzzleGoal[] = [
  'mate',
  'win_material',
  'best_move',
  'draw',
  'promotion',
];

/** Validates a FEN by round-tripping it through the rules engine. */
export function isValidFen(fen: string): boolean {
  try {
    const chess = new Chess(fen);
    return chess.fen().split(' ')[0] === fen.split(' ')[0];
  } catch {
    return false;
  }
}

export class Puzzle {
  private props: PuzzleProps;

  private constructor(props: PuzzleProps) {
    this.props = props;
  }

  static create(props: Omit<PuzzleProps, 'id' | 'createdAt' | 'updatedAt'>): Puzzle {
    const puzzle = new Puzzle({
      ...props,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    puzzle.assertPlayable();
    return puzzle;
  }

  static fromPersistence(props: PuzzleProps): Puzzle {
    return new Puzzle(props);
  }

  /** Rejects a puzzle that could never be solved — an illegal position, an
   * empty solution, or a line that doesn't actually play out on the board.
   * Guarding here means a broken puzzle can never reach a learner. */
  assertPlayable(): void {
    // A puzzle with no title in any language would render as a blank row.
    if (!hasLocalizedText(this.props.title)) {
      throw new Error('A puzzle needs a title');
    }
    if (!isValidFen(this.props.fen)) {
      throw new Error('The position is not a valid chess position');
    }
    if (this.props.solution.length === 0) {
      throw new Error('A puzzle needs at least one solution move');
    }

    const chess = new Chess(this.props.fen);
    for (const [index, move] of this.props.solution.entries()) {
      try {
        const applied = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
        if (!applied) {
          throw new Error(`Solution move ${index + 1} (${move.from}-${move.to}) is not legal`);
        }
      } catch {
        throw new Error(`Solution move ${index + 1} (${move.from}-${move.to}) is not legal`);
      }
    }

    // The line must end after the solver moves, otherwise the last opponent
    // reply would leave the solver with nothing to do.
    if (this.props.solution.length % 2 === 0) {
      throw new Error('The solution must end on the solving side\'s move');
    }
  }

  /** The FEN after `plyCount` moves of the solution have been played. Used to
   * step a solver forward without trusting a client-supplied position. */
  fenAfter(plyCount: number): string {
    const chess = new Chess(this.props.fen);
    for (const move of this.props.solution.slice(0, plyCount)) {
      chess.move({ from: move.from, to: move.to, promotion: move.promotion });
    }
    return chess.fen();
  }

  /** Solver moves live at even indices; odd indices are the opponent's replies. */
  expectedMoveAt(plyIndex: number): PuzzleSolutionMove | undefined {
    return this.props.solution[plyIndex];
  }

  get solutionLength(): number {
    return this.props.solution.length;
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get title(): LocalizedText {
    return this.props.title;
  }

  get description(): LocalizedText {
    return this.props.description;
  }

  get fen(): string {
    return this.props.fen;
  }

  get solution(): PuzzleSolutionMove[] {
    return this.props.solution;
  }

  get goal(): PuzzleGoal {
    return this.props.goal;
  }

  get difficulty(): PuzzleDifficulty {
    return this.props.difficulty;
  }

  get hint(): LocalizedText {
    return this.props.hint;
  }

  get levelId(): string | undefined {
    return this.props.levelId;
  }

  get order(): number {
    return this.props.order;
  }

  get isPublished(): boolean {
    return this.props.isPublished;
  }

  get createdBy(): string {
    return this.props.createdBy;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  /** The colour the solver plays, taken from the position's side to move. */
  get solverColor(): 'white' | 'black' {
    return this.props.fen.split(' ')[1] === 'b' ? 'black' : 'white';
  }

  update(changes: Partial<Omit<PuzzleProps, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>): void {
    this.props = { ...this.props, ...changes, updatedAt: new Date() };
    this.assertPlayable();
  }

  publish(): void {
    this.props.isPublished = true;
    this.props.updatedAt = new Date();
  }

  unpublish(): void {
    this.props.isPublished = false;
    this.props.updatedAt = new Date();
  }
}
