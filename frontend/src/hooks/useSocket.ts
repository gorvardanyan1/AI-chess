import { useEffect, useState, useCallback } from 'react';
import { socketService } from '../services/socket.service';
import {
  ServerToClientEvents,
  ClientToServerEvents,
} from '../types/socket.types';

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | undefined>();

  useEffect(() => {
    const socket = socketService.connect();

    const handleConnect = () => {
      setIsConnected(true);
      setSocketId(socketService.getId());
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      setSocketId(undefined);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  const emit = useCallback(
    <K extends keyof ClientToServerEvents>(
      event: K,
      ...args: Parameters<ClientToServerEvents[K]>
    ): boolean => {
      return socketService.emit(event, ...args);
    },
    []
  );

  const on = useCallback(
    <K extends keyof ServerToClientEvents>(
      event: K,
      callback: ServerToClientEvents[K]
    ) => {
      socketService.on(event, callback);
    },
    []
  );

  const off = useCallback(
    <K extends keyof ServerToClientEvents>(
      event: K,
      callback?: ServerToClientEvents[K]
    ) => {
      socketService.off(event, callback);
    },
    []
  );

  return {
    isConnected,
    socketId,
    emit,
    on,
    off,
  };
};
