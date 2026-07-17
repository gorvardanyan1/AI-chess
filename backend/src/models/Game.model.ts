import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMove {
  from: string;
  to: string;
  piece: string;
  captured?: string;
  promotion?: string;
  timestamp: Date;
}

export interface IGame extends Document {
  whitePlayer: Types.ObjectId;
  blackPlayer: Types.ObjectId;
  status: 'waiting' | 'active' | 'completed' | 'abandoned';
  result?: 'white' | 'black' | 'draw';
  moves: IMove[];
  currentTurn: 'white' | 'black';
  startedAt?: Date;
  completedAt?: Date;
  timeControl?: {
    initial: number; // seconds
    increment: number; // seconds
  };
  whiteTimeRemaining?: number;
  blackTimeRemaining?: number;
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
      enum: ['p', 'n', 'b', 'r', 'q', 'k', 'P', 'N', 'B', 'R', 'Q', 'K'],
    },
    captured: {
      type: String,
      enum: ['p', 'n', 'b', 'r', 'q', 'P', 'N', 'B', 'R', 'Q'],
    },
    promotion: {
      type: String,
      enum: ['n', 'b', 'r', 'q', 'N', 'B', 'R', 'Q'],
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
      required: true,
    },
    blackPlayer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
    moves: {
      type: [MoveSchema],
      default: [],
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
