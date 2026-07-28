import { io, Socket } from 'socket.io-client';
import {
  ServerToClientEvents,
  ClientToServerEvents,
} from '../types/socket.types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

class SocketService {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
  private listeners: Map<string, Set<(...args: unknown[]) => void>> = new Map();

  connect(): Socket<ServerToClientEvents, ClientToServerEvents> {
    if (this.socket) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
      // Read fresh on every (re)connect attempt, not just the first — a
      // refreshed access token must be picked up automatically so a dropped
      // connection during play can always re-authenticate and resume.
      auth: (cb) => {
        const token = localStorage.getItem('accessToken');
        cb(token ? { token } : {});
      },
    });

    this.socket.on('connect', () => {
      console.log('Connected to server:', this.socket?.id);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Disconnected from server:', reason);
    });

    this.socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
    }
  }

  emit<K extends keyof ClientToServerEvents>(
    event: K,
    ...args: Parameters<ClientToServerEvents[K]>
  ): boolean {
    if (!this.socket?.connected) {
      console.warn(`Cannot emit "${String(event)}" — socket is not connected`);
      return false;
    }
    this.socket.emit(event, ...args);
    return true;
  }

  on<K extends keyof ServerToClientEvents>(
    event: K,
    callback: ServerToClientEvents[K]
  ): void {
    if (!this.socket) {
      throw new Error('Socket not initialized. Call connect() first.');
    }

    this.socket.on(event, callback as never);

    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback as never);
  }

  off<K extends keyof ServerToClientEvents>(
    event: K,
    callback?: ServerToClientEvents[K]
  ): void {
    if (!this.socket) return;

    if (callback) {
      this.socket.off(event, callback as never);
      this.listeners.get(event)?.delete(callback as never);
    } else {
      this.socket.off(event);
      this.listeners.delete(event);
    }
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  getId(): string | undefined {
    return this.socket?.id;
  }
}

export const socketService = new SocketService();
