export interface PuzzleProgressProps {
  id?: string;
  userId: string;
  puzzleId: string;
  levelId: string;
  /** Wrong attempts before the puzzle was first solved. */
  attempts: number;
  hintUsed: boolean;
  solvedAt: Date;
}

/** A solved puzzle. Rows only exist for completed puzzles, so the absence of a
 * row means "not solved yet" — there is no in-progress state to keep in sync. */
export class PuzzleProgress {
  private props: PuzzleProgressProps;

  private constructor(props: PuzzleProgressProps) {
    this.props = props;
  }

  static create(props: Omit<PuzzleProgressProps, 'id' | 'solvedAt'>): PuzzleProgress {
    return new PuzzleProgress({ ...props, solvedAt: new Date() });
  }

  static fromPersistence(props: PuzzleProgressProps): PuzzleProgress {
    return new PuzzleProgress(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get puzzleId(): string {
    return this.props.puzzleId;
  }

  get levelId(): string {
    return this.props.levelId;
  }

  get attempts(): number {
    return this.props.attempts;
  }

  get hintUsed(): boolean {
    return this.props.hintUsed;
  }

  get solvedAt(): Date {
    return this.props.solvedAt;
  }
}
