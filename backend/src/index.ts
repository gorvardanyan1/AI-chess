import express, { Application } from 'express';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env';
import { database } from './config/database';
import { SocketService } from './services/socket.service';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from './types/socket.types';
import authRoutes from './infrastructure/http/routes/auth.routes';
import usersRoutes from './infrastructure/http/routes/users.routes';
import settingsRoutes from './infrastructure/http/routes/settings.routes';
import gamesRoutes from './infrastructure/http/routes/games.routes';
import statsRoutes from './infrastructure/http/routes/stats.routes';
import blockedEmailsRoutes from './infrastructure/http/routes/blockedEmails.routes';
import puzzlesRoutes from './infrastructure/http/routes/puzzles.routes';
import levelsRoutes from './infrastructure/http/routes/levels.routes';
import tutorialRoutes from './infrastructure/http/routes/tutorial.routes';

class App {
  private app: Application;
  private server: ReturnType<typeof createServer>;
  private io: SocketServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >;
  private socketService: SocketService;

  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    this.io = new SocketServer(this.server, {
      cors: {
        origin: config.corsOrigin,
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });
    this.socketService = new SocketService(this.io);

    this.setupMiddleware();
    this.setupRoutes();
    this.setupSocketIO();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // Sets the standard defensive response headers (HSTS, nosniff, frameguard,
    // referrer policy, and friends). This is a JSON API with no HTML of its
    // own, so the default CSP would only ever apply to error pages.
    this.app.use(helmet());

    this.app.use(
      cors({
        origin: config.corsOrigin,
        credentials: true,
      })
    );
    // Bounded so an oversized body can't be used to pressure memory — every
    // endpoint here takes small JSON documents.
    this.app.use(express.json({ limit: '100kb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  }

  private setupRoutes(): void {
    // Health check route
    this.app.get('/health', (_req, res) => {
      res.json({
        success: true,
        message: 'Server is running',
        connectedUsers: this.socketService.getConnectedUsersCount(),
        database: database.isConnected() ? 'connected' : 'disconnected',
      });
    });

    // Root route
    this.app.get('/', (_req, res) => {
      res.json({
        success: true,
        message: 'AI Chess Backend API',
        version: '1.0.0',
      });
    });

    // API routes
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/users', usersRoutes);
    this.app.use('/api/settings', settingsRoutes);
    this.app.use('/api/games', gamesRoutes);
    this.app.use('/api/stats', statsRoutes);
    this.app.use('/api/blocked-emails', blockedEmailsRoutes);
    this.app.use('/api/puzzles', puzzlesRoutes);
    this.app.use('/api/levels', levelsRoutes);
    this.app.use('/api/tutorial', tutorialRoutes);
  }

  private setupSocketIO(): void {
    this.socketService.initialize();
  }

  private setupErrorHandling(): void {
    this.app.use(notFoundHandler);
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Connect to database first
      await database.connect();

      // Then start the server
      this.server.listen(config.port, () => {
        console.log(`
╔═══════════════════════════════════════╗
║   AI Chess Backend Server Started     ║
╠═══════════════════════════════════════╣
║ Environment: ${config.nodeEnv.padEnd(23)} ║
║ Port:        ${config.port.toString().padEnd(23)} ║
║ CORS Origin: ${config.corsOrigin.join(', ').padEnd(23)} ║
╚═══════════════════════════════════════╝
        `);
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }
}

const app = new App();
void app.start();
