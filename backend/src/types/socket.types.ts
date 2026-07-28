export interface GameMoveEvent {
  gameId: string;
  fen: string;
  pgn: string;
  currentTurn: 'white' | 'black';
  status: string;
  result?: string;
  resultReason?: string;
  whiteTimeRemaining?: number;
  blackTimeRemaining?: number;
  lastMove: {
    from: string;
    to: string;
    san: string;
    promotion?: string;
  };
}

export interface ServerToClientEvents {
  userConnected: (data: { userId: string; connectedUsers: number }) => void;
  userDisconnected: (data: { userId: string; connectedUsers: number }) => void;
  matchFound: (data: { gameId: string; color: 'white' | 'black'; opponentId: string }) => void;
  inviteCreated: (data: { gameId: string }) => void;
  inviteJoined: (data: { gameId: string; color: 'white' | 'black'; opponentId: string }) => void;
  gameMove: (data: GameMoveEvent) => void;
  gameError: (data: { message: string }) => void;
  opponentDisconnected: (data: { gameId: string }) => void;
  opponentReconnected: (data: { gameId: string }) => void;
}

export interface ClientToServerEvents {
  findMatch: (data: { timeControl?: { initial: number; increment: number } }) => void;
  cancelFindMatch: () => void;
  createInvite: (data: { timeControl?: { initial: number; increment: number }; color?: 'white' | 'black' | 'random' }) => void;
  joinInvite: (data: { gameId: string }) => void;
  joinGame: (data: { gameId: string }) => void;
  makeMove: (data: { gameId: string; from: string; to: string; promotion?: string }) => void;
  resignGame: (data: { gameId: string }) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  userId: string;
  email: string;
  role: string;
}
