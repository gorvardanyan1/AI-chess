import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMove {
  from: string;
  to: string;
  piece: string;
  captured?: string;
  promotion?: string;
  san: string;
  timestamp: Date;
}

export interface IGame extends Document {
  whitePlayer?: Types.ObjectId;
  blackPlayer?: Types.ObjectId;
  isWhiteAI: boolean;
  isBlackAI: boolean;
  aiDifficulty?: number;
  status: 'waiting' | 'active' | 'completed' | 'abandoned';
  result?: 'white' | 'black' | 'draw';
  resultReason?: string;
  moves: IMove[];
  fen: string;
  pgn: string;
  currentTurn: 'white' | 'black';
  startedAt?: Date;
  completedAt?: Date;
  timeControl?: {
    initial: number; // seconds
    increment: number; // seconds
  };
  whiteTimeRemaining?: number;
  blackTimeRemaining?: number;
  /** When the side to move's clock started running — game start or the last move. */
  turnStartedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MoveSchema = new Schema<IMove>(
  {
    from: {
      type: String,
      required: true,
      match: /^[a-h][1-8]$/,
    },
    to: {
      type: String,
      required: true,
      match: /^[a-h][1-8]$/,
    },
    piece: {
      type: String,
      required: true,
      enum: ['p', 'n', 'b', 'r', 'q', 'k'],
    },
    captured: {
      type: String,
      enum: ['p', 'n', 'b', 'r', 'q'],
    },
    promotion: {
      type: String,
      enum: ['n', 'b', 'r', 'q'],
    },
    san: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const GameSchema = new Schema<IGame>(
  {
    whitePlayer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    blackPlayer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isWhiteAI: {
      type: Boolean,
      default: false,
    },
    isBlackAI: {
      type: Boolean,
      default: false,
    },
    aiDifficulty: {
      type: Number,
      min: 1,
      max: 10,
    },
    status: {
      type: String,
      enum: ['waiting', 'active', 'completed', 'abandoned'],
      default: 'waiting',
    },
    result: {
      type: String,
      enum: ['white', 'black', 'draw'],
    },
    resultReason: {
      type: String,
    },
    moves: {
      type: [MoveSchema],
      default: [],
    },
    fen: {
      type: String,
      required: true,
    },
    pgn: {
      type: String,
      default: '',
    },
    currentTurn: {
      type: String,
      enum: ['white', 'black'],
      default: 'white',
    },
    startedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    timeControl: {
      initial: {
        type: Number,
        min: 0,
      },
      increment: {
        type: Number,
        min: 0,
      },
    },
    whiteTimeRemaining: {
      type: Number,
      min: 0,
    },
    blackTimeRemaining: {
      type: Number,
      min: 0,
    },
    turnStartedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
GameSchema.index({ whitePlayer: 1, status: 1 });
GameSchema.index({ blackPlayer: 1, status: 1 });
GameSchema.index({ status: 1, createdAt: -1 });
GameSchema.index({ completedAt: -1 });

export const Game = mongoose.model<IGame>('Game', GameSchema);
