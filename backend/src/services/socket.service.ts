import { Server as SocketServer, Socket } from 'socket.io';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '../types/socket.types';

type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export class SocketService {
  private io: SocketServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >;
  private connectedUsers: Set<string> = new Set();

  constructor(
    io: SocketServer<
      ClientToServerEvents,
      ServerToClientEvents,
      InterServerEvents,
      SocketData
    >
  ) {
    this.io = io;
  }

  public initialize(): void {
    this.io.on('connection', (socket: TypedSocket) => {
      console.log(`User connected: ${socket.id}`);
      this.handleConnection(socket);

      socket.on('message', (data) => this.handleMessage(socket, data));
      socket.on('joinRoom', (room) => this.handleJoinRoom(socket, room));
      socket.on('leaveRoom', (room) => this.handleLeaveRoom(socket, room));
      socket.on('disconnect', () => this.handleDisconnect(socket));
    });
  }

  private handleConnection(socket: TypedSocket): void {
    this.connectedUsers.add(socket.id);
    socket.data.userId = socket.id;

    this.io.emit('userConnected', {
      userId: socket.id,
      connectedUsers: this.connectedUsers.size,
    });
  }

  private handleMessage(socket: TypedSocket, data: { text: string }): void {
    console.log(`Message from ${socket.id}:`, data.text);

    // Broadcast message to all clients
    this.io.emit('message', {
      text: data.text,
      timestamp: Date.now(),
    });
  }

  private handleJoinRoom(socket: TypedSocket, room: string): void {
    void socket.join(room);
    console.log(`User ${socket.id} joined room: ${room}`);
  }

  private handleLeaveRoom(socket: TypedSocket, room: string): void {
    void socket.leave(room);
    console.log(`User ${socket.id} left room: ${room}`);
  }

  private handleDisconnect(socket: TypedSocket): void {
    console.log(`User disconnected: ${socket.id}`);
    this.connectedUsers.delete(socket.id);

    this.io.emit('userDisconnected', {
      userId: socket.id,
      connectedUsers: this.connectedUsers.size,
    });
  }

  public getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }
}
