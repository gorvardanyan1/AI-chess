export interface CreateGameDTO {
  opponent: 'ai' | 'human';
  color?: 'white' | 'black' | 'random';
  aiDifficulty?: number;
  timeControl?: {
    initial: number;
    increment: number;
  };
}

export interface MakeMoveDTO {
  from: string;
  to: string;
  promotion?: string;
}

export interface GameResponseDTO {
  id: string;
  whitePlayerId?: string;
  blackPlayerId?: string;
  isWhiteAI: boolean;
  isBlackAI: boolean;
  aiDifficulty?: number;
  status: string;
  result?: string;
  resultReason?: string;
  fen: string;
  pgn: string;
  currentTurn: string;
  moves: Array<{
    from: string;
    to: string;
    piece: string;
    captured?: string;
    promotion?: string;
    san: string;
    timestamp: Date;
  }>;
  timeControl?: { initial: number; increment: number };
  whiteTimeRemaining?: number;
  blackTimeRemaining?: number;
  createdAt: Date;
  updatedAt: Date;
}
