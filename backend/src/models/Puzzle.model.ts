import mongoose, { Document, Schema } from 'mongoose';
import { PUZZLE_DIFFICULTIES, PUZZLE_GOALS } from '../domain/entities/Puzzle.entity';
import { LocalizedText } from '../domain/entities/LocalizedText';

/** Author-supplied copy stored per locale. `_id: false` keeps it a plain
 * embedded object rather than a subdocument with its own id. */
const LocalizedTextSchema = new Schema<LocalizedText>(
  {
    en: { type: String, trim: true },
    ru: { type: String, trim: true },
    hy: { type: String, trim: true },
  },
  { _id: false }
);

export interface IPuzzleMove {
  from: string;
  to: string;
  promotion?: string;
  san: string;
}

export interface IPuzzle extends Document {
  title: LocalizedText;
  description: LocalizedText;
  fen: string;
  solution: IPuzzleMove[];
  goal: string;
  difficulty: string;
  hint: LocalizedText;
  level?: mongoose.Types.ObjectId;
  order: number;
  isPublished: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PuzzleMoveSchema = new Schema<IPuzzleMove>(
  {
    from: { type: String, required: true },
    to: { type: String, required: true },
    promotion: { type: String },
    san: { type: String, required: true },
  },
  { _id: false }
);

const PuzzleSchema = new Schema<IPuzzle>(
  {
    title: {
      type: LocalizedTextSchema,
      required: [true, 'Title is required'],
      validate: {
        validator: (v: LocalizedText): boolean => Boolean(v?.en?.trim()),
        message: 'An English title is required',
      },
    },
    description: {
      type: LocalizedTextSchema,
      default: (): LocalizedText => ({}),
    },
    fen: {
      type: String,
      required: [true, 'Starting position is required'],
      trim: true,
    },
    solution: {
      type: [PuzzleMoveSchema],
      required: true,
      validate: {
        validator: (moves: IPuzzleMove[]): boolean => moves.length > 0,
        message: 'A puzzle needs at least one solution move',
      },
    },
    goal: {
      type: String,
      enum: PUZZLE_GOALS,
      default: 'best_move',
    },
    difficulty: {
      type: String,
      enum: PUZZLE_DIFFICULTIES,
      default: 'beginner',
    },
    hint: {
      type: LocalizedTextSchema,
      default: (): LocalizedText => ({}),
    },
    level: {
      type: Schema.Types.ObjectId,
      ref: 'Level',
    },
    order: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Listing sorts by order then recency; published filtering is the common query.
PuzzleSchema.index({ isPublished: 1, order: 1 });
// Learners fetch a level's puzzles in order; admins filter the list by level.
PuzzleSchema.index({ level: 1, order: 1 });

export const Puzzle = mongoose.model<IPuzzle>('Puzzle', PuzzleSchema);
