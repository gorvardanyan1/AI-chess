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
