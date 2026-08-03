import { LocalizedText, hasLocalizedText } from './LocalizedText';

export interface LevelProps {
  id?: string;
  title: LocalizedText;
  description: LocalizedText;
  /** Position in the tutorial sequence, 1-based. Lower unlocks first. */
  order: number;
  isPublished: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export class Level {
  private props: LevelProps;

  private constructor(props: LevelProps) {
    this.props = props;
  }

  static create(props: Omit<LevelProps, 'id' | 'createdAt' | 'updatedAt'>): Level {
    const level = new Level({ ...props, createdAt: new Date(), updatedAt: new Date() });
    level.assertValid();
    return level;
  }

  static fromPersistence(props: LevelProps): Level {
    return new Level(props);
  }

  assertValid(): void {
    if (!hasLocalizedText(this.props.title)) {
      throw new Error('A level needs a title');
    }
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

  update(changes: Partial<Omit<LevelProps, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>): void {
    this.props = { ...this.props, ...changes, updatedAt: new Date() };
    this.assertValid();
  }
}
