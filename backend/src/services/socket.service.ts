import { Server as SocketServer, Socket } from 'socket.io';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '../types/socket.types';
import { verifySession } from '../application/services/sessionVerifier.service';
import { recordGameResult } from '../application/services/gameResult.service';
import { Game } from '../domain/entities/Game.entity';
import { GameRepository } from '../infrastructure/database/repositories/GameRepository';
import { SiteSettingsRepository } from '../infrastructure/database/repositories/SiteSettingsRepository';
import { UserRepository } from '../infrastructure/database/repositories/UserRepository';

type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

interface QueueEntry {
  userId: string;
  socketId: string;
  timeControl?: { initial: number; increment: number };
}

interface ActiveGameEntry {
  game: Game;
  /** Serializes moves for this game so two near-simultaneous emits can't interleave. */
  writeLock: Promise<unknown>;
  /** Timer that forfeits the game if a disconnected participant doesn't return in time. */
  disconnectTimers: Partial<Record<'white' | 'black', ReturnType<typeof setTimeout>>>;
  /** Fires when the side to move would run out of time, even if they never
   * send another move — re-armed after every move for whoever is now to move. */
  clockTimer?: ReturnType<typeof setTimeout>;
}

const gameRoom = (gameId: string): string => `game:${gameId}`;

const MOVE_RATE_LIMIT = 8; // max moves per window — well above any legitimate play rate
const MOVE_RATE_WINDOW_MS = 10_000;
const RESIGN_RATE_LIMIT = 3;
const RESIGN_RATE_WINDOW_MS = 10_000;
const MATCHMAKING_RATE_LIMIT = 10;
const MATCHMAKING_RATE_WINDOW_MS = 10_000;
const RECONNECT_GRACE_MS = 30_000;
const RATE_LIMIT_SWEEP_INTERVAL_MS = 5 * 60_000;

export class SocketService {
  private io: SocketServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >;
  private connectedUsers: Set<string> = new Set();
  private userSockets: Map<string, string> = new Map();
  private matchQueue: QueueEntry[] = [];
  private gameRepository = new GameRepository();
  private settingsRepository = new SiteSettingsRepository();
  private userRepository = new UserRepository();

  /** Authoritative, low-latency copy of every in-progress PvP game. Mongo is
   * the durable record but is written asynchronously so it never sits on the
   * hot path of a move. */
  private activeGames: Map<string, ActiveGameEntry> = new Map();
  private moveTimestamps: Map<string, number[]> = new Map();
  private resignTimestamps: Map<string, number[]> = new Map();
  private matchmakingTimestamps: Map<string, number[]> = new Map();

  constructor(
    io: SocketServer<
      ClientToServerEvents,
      ServerToClientEvents,
      InterServerEvents,
      SocketData
    >
  ) {
    this.io = io;

    // Periodically drop rate-limit entries for users who haven't triggered
    // that limiter recently, so the maps don't grow unbounded over the
    // server's lifetime as distinct users come and go.
    setInterval(() => this.sweepStaleRateLimitEntries(), RATE_LIMIT_SWEEP_INTERVAL_MS).unref();
  }

  public initialize(): void {
    this.io.use((socket: TypedSocket, next) => {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.substring(7)
          : undefined);

      if (!token) {
        next(new Error('Authentication required'));
        return;
      }

      void (async (): Promise<void> => {
        try {
          // Same live check the HTTP layer performs: a socket outlives the
          // request that opened it, so a banned account must be refused here
          // too rather than trusting the claims inside the token.
          const payload = await verifySession(token);
          socket.data.userId = payload.userId;
          socket.data.email = payload.email;
          socket.data.role = payload.role;
          next();
        } catch (error) {
          next(new Error(error instanceof Error ? error.message : 'Invalid or expired token'));
        }
      })();
    });

    this.io.on('connection', (socket: TypedSocket) => {
      console.log(`User connected: ${socket.id} (${socket.data.userId})`);
      this.handleConnection(socket);

      socket.on('findMatch', (data) => void this.handleFindMatch(socket, data));
      socket.on('cancelFindMatch', () => this.handleCancelFindMatch(socket));
      socket.on('createInvite', (data) => void this.handleCreateInvite(socket, data));
      socket.on('joinInvite', (data) => void this.handleJoinInvite(socket, data));
      socket.on('joinGame', (data) => void this.handleJoinGame(socket, data));
      socket.on('makeMove', (data) => void this.handleMakeMove(socket, data));
      socket.on('resignGame', (data) => void this.handleResign(socket, data));
      // Socket.IO empties `socket.rooms` before the 'disconnect' event fires,
      // so the game rooms this socket was in must be captured on
      // 'disconnecting' instead — one event earlier, while rooms are intact.
      socket.on('disconnecting', () => this.handleDisconnecting(socket));
      socket.on('disconnect', () => this.handleDisconnect(socket));
    });
  }

  private handleConnection(socket: TypedSocket): void {
    this.connectedUsers.add(socket.data.userId);
    this.userSockets.set(socket.data.userId, socket.id);
    // Forfeit timers are cleared in handleJoinGame instead of here — clearing
    // on bare connection (before the client has re-joined any game room)
    // would race the opponentReconnected notification and silently swallow it.

    this.io.emit('userConnected', {
      userId: socket.data.userId,
      connectedUsers: this.connectedUsers.size,
    });
  }

  private async handleFindMatch(
    socket: TypedSocket,
    data: { timeControl?: { initial: number; increment: number } }
  ): Promise<void> {
    if (this.isMatchmakingRateLimited(socket.data.userId)) {
      socket.emit('gameError', { message: 'Too many matchmaking requests — please slow down' });
      return;
    }

    this.matchQueue = this.matchQueue.filter((entry) => entry.userId !== socket.data.userId);

    const opponent = this.matchQueue.shift();

    if (!opponent) {
      this.matchQueue.push({ userId: socket.data.userId, socketId: socket.id, timeControl: data.timeControl });
      return;
    }

    // Opponent may have disconnected while queued.
    const opponentSocket = this.io.sockets.sockets.get(opponent.socketId);
    if (!opponentSocket) {
      this.matchQueue.push({ userId: socket.data.userId, socketId: socket.id, timeControl: data.timeControl });
      return;
    }

    try {
      const settings = await this.settingsRepository.getOrCreateDefault();

      // Enforce the same concurrent-game cap that AI games respect — without
      // this, matchmaking would let a player queue into unlimited
      // simultaneous PvP games.
      const [requesterActive, opponentActive] = await Promise.all([
        this.gameRepository.findActiveByPlayer(socket.data.userId),
        this.gameRepository.findActiveByPlayer(opponent.userId),
      ]);
      if (requesterActive.length >= settings.maxConcurrentGames) {
        socket.emit('gameError', { message: `You can only have ${settings.maxConcurrentGames} concurrent games` });
        // Put the opponent back in the queue since no match was made.
        this.matchQueue.push(opponent);
        return;
      }
      if (opponentActive.length >= settings.maxConcurrentGames) {
        // Opponent is at their cap — requeue the requester and drop the opponent's stale entry.
        this.matchQueue.push({ userId: socket.data.userId, socketId: socket.id, timeControl: data.timeControl });
        return;
      }

      const timeControl = data.timeControl ?? opponent.timeControl ?? settings.defaultTimeControl;
      const userPlaysWhite = Math.random() < 0.5;

      const game = Game.createNew({
        whitePlayerId: userPlaysWhite ? socket.data.userId : opponent.userId,
        blackPlayerId: userPlaysWhite ? opponent.userId : socket.data.userId,
        timeControl,
      });

      const saved = await this.gameRepository.create(game);
      this.activeGames.set(saved.id!, { game: saved, writeLock: Promise.resolve(), disconnectTimers: {} });
      this.armClockTimer(saved.id!);

      void socket.join(gameRoom(saved.id!));
      void opponentSocket.join(gameRoom(saved.id!));

      socket.emit('matchFound', {
        gameId: saved.id!,
        color: userPlaysWhite ? 'white' : 'black',
        opponentId: opponent.userId,
      });
      opponentSocket.emit('matchFound', {
        gameId: saved.id!,
        color: userPlaysWhite ? 'black' : 'white',
        opponentId: socket.data.userId,
      });
    } catch (error) {
      socket.emit('gameError', { message: 'Failed to create match' });
    }
  }

  private handleCancelFindMatch(socket: TypedSocket): void {
    this.matchQueue = this.matchQueue.filter((entry) => entry.userId !== socket.data.userId);
  }

  private async handleCreateInvite(
    socket: TypedSocket,
    data: { timeControl?: { initial: number; increment: number }; color?: 'white' | 'black' | 'random' }
  ): Promise<void> {
    if (this.isMatchmakingRateLimited(socket.data.userId)) {
      socket.emit('gameError', { message: 'Too many requests — please slow down' });
      return;
    }

    try {
      const settings = await this.settingsRepository.getOrCreateDefault();
      const active = await this.gameRepository.findActiveByPlayer(socket.data.userId);
      if (active.length >= settings.maxConcurrentGames) {
        socket.emit('gameError', { message: `You can only have ${settings.maxConcurrentGames} concurrent games` });
        return;
      }

      const hostColor =
        data.color === 'white' || data.color === 'black' ? data.color : Math.random() < 0.5 ? 'white' : 'black';

      const game = Game.createInvite({
        hostUserId: socket.data.userId,
        hostColor,
        timeControl: data.timeControl ?? settings.defaultTimeControl,
      });

      const saved = await this.gameRepository.create(game);
      void socket.join(gameRoom(saved.id!));
      socket.emit('inviteCreated', { gameId: saved.id! });
    } catch (error) {
      socket.emit('gameError', { message: 'Failed to create invite' });
    }
  }

  private async handleJoinInvite(socket: TypedSocket, data: { gameId: string }): Promise<void> {
    if (this.isMatchmakingRateLimited(socket.data.userId)) {
      socket.emit('gameError', { message: 'Too many requests — please slow down' });
      return;
    }

    try {
      const game = await this.gameRepository.findById(data.gameId);
      if (!game || game.status !== 'waiting') {
        socket.emit('gameError', { message: 'This invite link is no longer valid' });
        return;
      }

      const settings = await this.settingsRepository.getOrCreateDefault();
      const active = await this.gameRepository.findActiveByPlayer(socket.data.userId);
      if (active.length >= settings.maxConcurrentGames) {
        socket.emit('gameError', { message: `You can only have ${settings.maxConcurrentGames} concurrent games` });
        return;
      }

      const hostUserId = game.whitePlayerId ?? game.blackPlayerId!;
      game.joinInvite(socket.data.userId);

      const saved = await this.gameRepository.update(game);
      this.activeGames.set(saved.id!, { game: saved, writeLock: Promise.resolve(), disconnectTimers: {} });
      this.armClockTimer(saved.id!);

      void socket.join(gameRoom(saved.id!));

      const joinerColor = saved.playerColor(socket.data.userId)!;
      const hostColor = joinerColor === 'white' ? 'black' : 'white';

      socket.emit('inviteJoined', { gameId: saved.id!, color: joinerColor, opponentId: hostUserId });
      const hostSocketId = this.userSockets.get(hostUserId);
      const hostSocket = hostSocketId ? this.io.sockets.sockets.get(hostSocketId) : undefined;
      hostSocket?.emit('inviteJoined', { gameId: saved.id!, color: hostColor, opponentId: socket.data.userId });
    } catch (error) {
      socket.emit('gameError', {
        message: error instanceof Error ? error.message : 'Failed to join invite',
      });
    }
  }

  /** Loads a game into the active cache on demand (e.g. after a server restart
   * or when a participant reconnects and rejoins a game already in progress). */
  private async loadActiveGame(gameId: string): Promise<ActiveGameEntry | null> {
    const cached = this.activeGames.get(gameId);
    if (cached) return cached;

    const game = await this.gameRepository.findById(gameId);
    if (!game || game.status !== 'active') return null;

    const entry: ActiveGameEntry = { game, writeLock: Promise.resolve(), disconnectTimers: {} };
    this.activeGames.set(gameId, entry);
    this.armClockTimer(gameId);
    return entry;
  }

  private async handleJoinGame(socket: TypedSocket, data: { gameId: string }): Promise<void> {
    const entry = await this.loadActiveGame(data.gameId);
    if (!entry) {
      // Not active/not found here isn't necessarily an error — the game may
      // already be completed and the client just wants history via HTTP.
      return;
    }

    if (!entry.game.isParticipant(socket.data.userId)) {
      socket.emit('gameError', { message: 'You are not a participant in this game' });
      return;
    }

    void socket.join(gameRoom(data.gameId));
    const wasAwaitingReconnect = this.clearDisconnectForfeits(socket.data.userId, data.gameId);
    if (wasAwaitingReconnect) {
      socket.to(gameRoom(data.gameId)).emit('opponentReconnected', { gameId: data.gameId });
    }
  }

  private checkRateLimit(
    store: Map<string, number[]>,
    userId: string,
    limit: number,
    windowMs: number
  ): boolean {
    const now = Date.now();
    const recent = (store.get(userId) ?? []).filter((t) => now - t < windowMs);
    recent.push(now);
    store.set(userId, recent);
    return recent.length > limit;
  }

  private isRateLimited(userId: string): boolean {
    return this.checkRateLimit(this.moveTimestamps, userId, MOVE_RATE_LIMIT, MOVE_RATE_WINDOW_MS);
  }

  private isResignRateLimited(userId: string): boolean {
    return this.checkRateLimit(this.resignTimestamps, userId, RESIGN_RATE_LIMIT, RESIGN_RATE_WINDOW_MS);
  }

  private isMatchmakingRateLimited(userId: string): boolean {
    return this.checkRateLimit(
      this.matchmakingTimestamps,
      userId,
      MATCHMAKING_RATE_LIMIT,
      MATCHMAKING_RATE_WINDOW_MS
    );
  }

  /** Drops rate-limit history for users whose most recent tracked event is
   * older than every window this service uses — they're no longer subject
   * to any active limit, so there's nothing left worth keeping. */
  private sweepStaleRateLimitEntries(): void {
    const now = Date.now();
    const maxWindow = Math.max(MOVE_RATE_WINDOW_MS, RESIGN_RATE_WINDOW_MS, MATCHMAKING_RATE_WINDOW_MS);
    for (const store of [this.moveTimestamps, this.resignTimestamps, this.matchmakingTimestamps]) {
      for (const [userId, timestamps] of store) {
        const newest = timestamps[timestamps.length - 1] ?? 0;
        if (now - newest > maxWindow) {
          store.delete(userId);
        }
      }
    }
  }

  private async handleMakeMove(
    socket: TypedSocket,
    data: { gameId: string; from: string; to: string; promotion?: string }
  ): Promise<void> {
    if (this.isRateLimited(socket.data.userId)) {
      socket.emit('gameError', { message: 'You are moving too fast' });
      return;
    }

    const entry = await this.loadActiveGame(data.gameId);
    if (!entry) {
      socket.emit('gameError', { message: 'Game not found or not active' });
      return;
    }

    if (!entry.game.isParticipant(socket.data.userId)) {
      socket.emit('gameError', { message: 'You are not a participant in this game' });
      return;
    }

    // Chain onto the game's write lock so two rapid moves on the same game
    // (double emit, retry, reconnect) can never interleave read-modify-write.
    entry.writeLock = entry.writeLock
      .catch(() => undefined)
      .then(async () => {
        let move;
        try {
          move = entry.game.applyMove(socket.data.userId, data.from, data.to, data.promotion);
        } catch (error) {
          socket.emit('gameError', {
            message: error instanceof Error ? error.message : 'Illegal move',
          });
          return;
        }

        // Broadcast immediately — the in-memory instance is already updated,
        // so opponents see the move with no DB round-trip in the critical path.
        this.emitGameMove(data.gameId, entry.game, {
          from: move.from,
          to: move.to,
          san: move.san,
          promotion: move.promotion,
        });

        try {
          await this.gameRepository.update(entry.game);
        } catch (error) {
          console.error(`Failed to persist move for game ${data.gameId}:`, error);
        }

        if (entry.game.status !== 'active') {
          this.clearClockTimer(entry);
          await recordGameResult(entry.game, this.userRepository);
          this.activeGames.delete(data.gameId);
        } else {
          this.armClockTimer(data.gameId);
        }
      });

    await entry.writeLock;
  }

  private async handleResign(socket: TypedSocket, data: { gameId: string }): Promise<void> {
    if (this.isResignRateLimited(socket.data.userId)) {
      socket.emit('gameError', { message: 'Too many requests — please slow down' });
      return;
    }

    const entry = await this.loadActiveGame(data.gameId);
    if (!entry) {
      socket.emit('gameError', { message: 'Game not found or not active' });
      return;
    }

    entry.writeLock = entry.writeLock
      .catch(() => undefined)
      .then(async () => {
        try {
          entry.game.resign(socket.data.userId);
        } catch (error) {
          socket.emit('gameError', {
            message: error instanceof Error ? error.message : 'Failed to resign',
          });
          return;
        }

        this.emitGameMove(data.gameId, entry.game, { from: '', to: '', san: '(resigned)' });

        try {
          await this.gameRepository.update(entry.game);
        } catch (error) {
          console.error(`Failed to persist resignation for game ${data.gameId}:`, error);
        }

        this.clearClockTimer(entry);
        await recordGameResult(entry.game, this.userRepository);
        this.activeGames.delete(data.gameId);
      });

    await entry.writeLock;
  }

  /** Clears any pending forfeit timers for this user and reports whether one
   * was actually pending (i.e. they were mid-disconnect and just reconnected). */
  private clearDisconnectForfeits(userId: string, onlyGameId?: string): boolean {
    let cleared = false;
    for (const [gameId, entry] of this.activeGames) {
      if (onlyGameId && gameId !== onlyGameId) continue;
      const color = entry.game.playerColor(userId);
      if (!color) continue;
      const timer = entry.disconnectTimers[color];
      if (timer) {
        clearTimeout(timer);
        delete entry.disconnectTimers[color];
        cleared = true;
      }
    }
    return cleared;
  }

  private handleDisconnecting(socket: TypedSocket): void {
    for (const room of socket.rooms) {
      if (!room.startsWith('game:')) continue;
      const gameId = room.slice('game:'.length);
      socket.to(room).emit('opponentDisconnected', { gameId });
      this.armDisconnectForfeit(gameId, socket.data.userId);
    }
  }

  private handleDisconnect(socket: TypedSocket): void {
    console.log(`User disconnected: ${socket.id} (${socket.data.userId})`);
    this.connectedUsers.delete(socket.data.userId);
    if (this.userSockets.get(socket.data.userId) === socket.id) {
      this.userSockets.delete(socket.data.userId);
    }
    this.matchQueue = this.matchQueue.filter((entry) => entry.userId !== socket.data.userId);

    this.io.emit('userDisconnected', {
      userId: socket.data.userId,
      connectedUsers: this.connectedUsers.size,
    });
  }

  /** Gives a disconnected player a grace period to reconnect before the game
   * is auto-forfeited in their opponent's favor, so a dropped connection
   * can't hang a game forever or let someone dodge a loss by rage-quitting. */
  private armDisconnectForfeit(gameId: string, userId: string): void {
    const entry = this.activeGames.get(gameId);
    if (!entry) return;
    const color = entry.game.playerColor(userId);
    if (!color) return;

    const timer = setTimeout((): void => {
      void (async (): Promise<void> => {
        const current = this.activeGames.get(gameId);
        if (!current || current.game.status !== 'active') return;
        // Reconnected in the meantime.
        if (this.userSockets.has(userId)) return;

        current.writeLock = current.writeLock
          .catch(() => undefined)
          .then(async () => {
            try {
              current.game.forfeitByDisconnect(color);
            } catch {
              return;
            }
            this.emitGameMove(gameId, current.game, { from: '', to: '', san: '(forfeit)' });
            try {
              await this.gameRepository.update(current.game);
            } catch (error) {
              console.error(`Failed to persist disconnect forfeit for game ${gameId}:`, error);
            }
            this.clearClockTimer(current);
            await recordGameResult(current.game, this.userRepository);
            this.activeGames.delete(gameId);
          });
        await current.writeLock;
      })();
    }, RECONNECT_GRACE_MS);

    entry.disconnectTimers[color] = timer;
  }

  /** Schedules a server-side timeout for whoever is currently to move, so a
   * player who simply stops moving (rather than disconnecting) still loses
   * on time — without this, a silent client could stall a clocked game
   * forever. Re-armed after every move for the new side to move. */
  private armClockTimer(gameId: string): void {
    const entry = this.activeGames.get(gameId);
    if (!entry) return;

    this.clearClockTimer(entry);

    const { game } = entry;
    if (!game.timeControl || game.status !== 'active') return;

    const color = game.currentTurn;
    const remaining = color === 'white' ? game.whiteTimeRemaining : game.blackTimeRemaining;
    if (remaining === undefined) return;

    const elapsedSinceTurnStart = game.turnStartedAt ? (Date.now() - game.turnStartedAt.getTime()) / 1000 : 0;
    const msUntilTimeout = Math.max(0, (remaining - elapsedSinceTurnStart) * 1000);

    entry.clockTimer = setTimeout((): void => {
      void (async (): Promise<void> => {
        const current = this.activeGames.get(gameId);
        if (!current || current.game.status !== 'active') return;

        current.writeLock = current.writeLock
          .catch(() => undefined)
          .then(async () => {
            const stillActiveColor = current.game.currentTurn;
            try {
              current.game.applyTimeSpent(stillActiveColor, msUntilTimeout / 1000 + 1);
            } catch {
              return;
            }
            if (current.game.status !== 'completed') return; // clock had already been topped up by a move that raced this timer

            this.emitGameMove(gameId, current.game, { from: '', to: '', san: '(time)' });
            try {
              await this.gameRepository.update(current.game);
            } catch (error) {
              console.error(`Failed to persist timeout for game ${gameId}:`, error);
            }
            await recordGameResult(current.game, this.userRepository);
            this.clearClockTimer(current);
            this.activeGames.delete(gameId);
          });
        await current.writeLock;
      })();
    }, msUntilTimeout);
  }

  private emitGameMove(
    gameId: string,
    game: Game,
    lastMove: { from: string; to: string; san: string; promotion?: string }
  ): void {
    this.io.to(gameRoom(gameId)).emit('gameMove', {
      gameId,
      fen: game.fen,
      pgn: game.pgn,
      currentTurn: game.currentTurn,
      status: game.status,
      result: game.result,
      resultReason: game.resultReason,
      whiteTimeRemaining: game.whiteTimeRemaining,
      blackTimeRemaining: game.blackTimeRemaining,
      lastMove,
    });
  }

  private clearClockTimer(entry: ActiveGameEntry): void {
    if (entry.clockTimer) {
      clearTimeout(entry.clockTimer);
      entry.clockTimer = undefined;
    }
  }

  public getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }
}
