export interface ServerToClientEvents {
  message: (data: { text: string; timestamp: number }) => void;
  userConnected: (data: { userId: string; connectedUsers: number }) => void;
  userDisconnected: (data: { userId: string; connectedUsers: number }) => void;
}

export interface ClientToServerEvents {
  message: (data: { text: string }) => void;
  joinRoom: (room: string) => void;
  leaveRoom: (room: string) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  userId: string;
  username: string;
}
