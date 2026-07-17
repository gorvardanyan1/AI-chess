# AI Chess Backend

Express.js server with Socket.IO for real-time communication.

## Features

- Express.js REST API
- Socket.IO for real-time bidirectional communication
- TypeScript for type safety
- Structured architecture with services, controllers, and middleware
- Environment-based configuration
- Error handling middleware
- ESLint for code quality

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   │   └── env.ts       # Environment variables configuration
│   ├── controllers/     # Business logic controllers
│   ├── middleware/      # Express middleware
│   │   └── error.middleware.ts
│   ├── services/        # Service layer
│   │   └── socket.service.ts
│   ├── types/          # TypeScript type definitions
│   │   └── socket.types.ts
│   ├── utils/          # Utility functions
│   └── index.ts        # Application entry point
├── dist/               # Compiled JavaScript (generated)
├── .env.example        # Example environment variables
├── .eslintrc.json      # ESLint configuration
├── tsconfig.json       # TypeScript configuration
└── package.json        # Dependencies and scripts
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file:

```bash
cp .env.example .env
```

3. Configure environment variables in `.env`:

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run type-check` - Check TypeScript types

## API Endpoints

### REST API

- `GET /` - API information
- `GET /health` - Health check and connected users count

### Socket.IO Events

#### Client to Server

- `message` - Send a message
  ```typescript
  socket.emit('message', { text: string });
  ```
- `joinRoom` - Join a room
  ```typescript
  socket.emit('joinRoom', roomName);
  ```
- `leaveRoom` - Leave a room
  ```typescript
  socket.emit('leaveRoom', roomName);
  ```

#### Server to Client

- `message` - Receive a message
  ```typescript
  socket.on('message', (data: { text: string; timestamp: number }) => {});
  ```
- `userConnected` - User connected event
  ```typescript
  socket.on('userConnected', (data: { userId: string; connectedUsers: number }) => {});
  ```
- `userDisconnected` - User disconnected event
  ```typescript
  socket.on('userDisconnected', (data: { userId: string; connectedUsers: number }) => {});
  ```

## Development

The server uses `tsx` for development with automatic reloading. Any changes to TypeScript files will automatically restart the server.

## Best Practices Implemented

1. **TypeScript Configuration**: Strict mode enabled with comprehensive type checking
2. **Service Layer Pattern**: Business logic separated into service classes
3. **Error Handling**: Centralized error handling middleware
4. **Environment Variables**: Configuration through environment variables
5. **Type-Safe Socket.IO**: Strongly typed Socket.IO events
6. **ESLint**: Code quality enforcement with TypeScript-specific rules
7. **Modular Structure**: Clear separation of concerns with dedicated folders

## Socket.IO Implementation

The Socket.IO implementation includes:

- Type-safe event definitions
- Connection/disconnection tracking
- User count management
- Room support for future features
- Broadcast messaging

All Socket.IO events are strongly typed using TypeScript generics to ensure type safety across client and server.
