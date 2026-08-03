import mongoose, { Document, Schema } from 'mongoose';

export interface IPuzzleProgress extends Document {
  user: mongoose.Types.ObjectId;
  puzzle: mongoose.Types.ObjectId;
  level: mongoose.Types.ObjectId;
  attempts: number;
  hintUsed: boolean;
  solvedAt: Date;
}

const PuzzleProgressSchema = new Schema<IPuzzleProgress>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  puzzle: { type: Schema.Types.ObjectId, ref: 'Puzzle', required: true },
  level: { type: Schema.Types.ObjectId, ref: 'Level', required: true },
  attempts: { type: Number, default: 0, min: 0 },
  hintUsed: { type: Boolean, default: false },
  solvedAt: { type: Date, default: Date.now },
});

// One record per user per puzzle — the unique index is what makes re-solving
// idempotent rather than piling up duplicate rows.
PuzzleProgressSchema.index({ user: 1, puzzle: 1 }, { unique: true });
PuzzleProgressSchema.index({ user: 1, level: 1 });

export const PuzzleProgress = mongoose.model<IPuzzleProgress>('PuzzleProgress', PuzzleProgressSchema);
