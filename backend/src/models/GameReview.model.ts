import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IReviewMoveHighlight {
  moveNumber: number;
  color: 'white' | 'black';
  san: string;
  quality: 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
  centipawnLoss: number;
  bestMoveSan?: string;
  fenBefore: string;
  comment: string;
}

export interface IReviewAccuracy {
  accuracy: number;
  averageCentipawnLoss: number;
  best: number;
  good: number;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
}

/** Reviews are generated in the background: engine analysis of a full game is
 * multi-second CPU work, far too long to hold a request open. The document is
 * created immediately as `pending` and filled in when the work finishes. */
export type ReviewStatus = 'pending' | 'ready' | 'failed';

export interface IGameReview extends Document {
  game: Types.ObjectId;
  user: Types.ObjectId;
  playerColor: 'white' | 'black';
  /** Reviews are written in the player's language, so the same game can hold
   * one document per locale the player has asked for. */
  locale: string;
  status: ReviewStatus;
  /** Why generation failed, for surfacing an accurate message on retry. */
  failureReason?: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  estimatedLevel?: string;
  opening?: string;
  openingAdvice?: string;
  accuracy?: IReviewAccuracy;
  opponentAccuracy?: IReviewAccuracy;
  keyMoments: IReviewMoveHighlight[];
  /** Which model produced this, so a future prompt/model change can be told
   * apart from older reviews when debugging quality complaints. Named
   * `aiModel` because `model` collides with Mongoose's Document.model(). */
  aiModel?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AccuracySchema = new Schema<IReviewAccuracy>(
  {
    accuracy: { type: Number, required: true, min: 0, max: 100 },
    averageCentipawnLoss: { type: Number, required: true, min: 0 },
    best: { type: Number, default: 0, min: 0 },
    good: { type: Number, default: 0, min: 0 },
    inaccuracies: { type: Number, default: 0, min: 0 },
    mistakes: { type: Number, default: 0, min: 0 },
    blunders: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const HighlightSchema = new Schema<IReviewMoveHighlight>(
  {
    moveNumber: { type: Number, required: true, min: 1 },
    color: { type: String, required: true, enum: ['white', 'black'] },
    san: { type: String, required: true },
    quality: {
      type: String,
      required: true,
      enum: ['best', 'good', 'inaccuracy', 'mistake', 'blunder'],
    },
    centipawnLoss: { type: Number, required: true, min: 0 },
    bestMoveSan: { type: String },
    fenBefore: { type: String, required: true },
    comment: { type: String, required: true },
  },
  { _id: false }
);

const GameReviewSchema = new Schema<IGameReview>(
  {
    game: { type: Schema.Types.ObjectId, ref: 'Game', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    playerColor: { type: String, required: true, enum: ['white', 'black'] },
    locale: { type: String, required: true, default: 'en' },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'ready', 'failed'],
      default: 'pending',
    },
    failureReason: { type: String },
    // Everything below is filled in once generation completes, so none of it
    // can be required — a pending document legitimately has none of it yet.
    summary: { type: String, default: '' },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    recommendations: { type: [String], default: [] },
    estimatedLevel: { type: String },
    opening: { type: String },
    openingAdvice: { type: String },
    accuracy: { type: AccuracySchema },
    opponentAccuracy: { type: AccuracySchema },
    keyMoments: { type: [HighlightSchema], default: [] },
    aiModel: { type: String },
  },
  { timestamps: true }
);

// One review per player per language per game. Unique so two concurrent
// requests (double-click, or a retry after a slow response) cannot both insert
// — the loser of the race reads the winner's document instead.
GameReviewSchema.index({ game: 1, user: 1, locale: 1 }, { unique: true });

export const GameReview = mongoose.model<IGameReview>('GameReview', GameReviewSchema);
