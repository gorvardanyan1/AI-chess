export type PlayerColor = 'white' | 'black';
export type GameStatus = 'waiting' | 'active' | 'completed' | 'abandoned';
export type GameResult = 'white' | 'black' | 'draw';

export interface GameMove {
  from: string;
  to: string;
  piece: string;
  captured?: string;
  promotion?: string;
  san: string;
  timestamp: string;
}

export interface TimeControl {
  initial: number;
  increment: number;
}

export interface Game {
  id: string;
  whitePlayerId?: string;
  blackPlayerId?: string;
  isWhiteAI: boolean;
  isBlackAI: boolean;
  aiDifficulty?: number;
  status: GameStatus;
  result?: GameResult;
  resultReason?: string;
  fen: string;
  pgn: string;
  currentTurn: PlayerColor;
  moves: GameMove[];
  timeControl?: TimeControl;
  whiteTimeRemaining?: number;
  blackTimeRemaining?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGameRequest {
  opponent: 'ai' | 'human';
  color?: 'white' | 'black' | 'random';
  aiDifficulty?: number;
  timeControl?: TimeControl;
}

export type MoveQuality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

/** Reviews are generated in the background; `pending` means keep polling. */
export type ReviewStatus = 'pending' | 'ready' | 'failed';

export interface ReviewAccuracy {
  accuracy: number;
  averageCentipawnLoss: number;
  best: number;
  good: number;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
}

export interface ReviewMoveHighlight {
  moveNumber: number;
  color: PlayerColor;
  san: string;
  quality: MoveQuality;
  centipawnLoss: number;
  bestMoveSan?: string;
  /** Position before the move, so the board can show the moment. */
  fenBefore: string;
  comment: string;
}

export interface GameReview {
  gameId: string;
  playerColor: PlayerColor;
  locale: string;
  status: ReviewStatus;
  failureReason?: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  estimatedLevel?: string;
  opening?: string;
  openingAdvice?: string;
  /** Absent until analysis completes. */
  accuracy?: ReviewAccuracy;
  opponentAccuracy?: ReviewAccuracy;
  keyMoments: ReviewMoveHighlight[];
  createdAt: string;
}
