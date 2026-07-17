# AI Chess Backend

Express.js server with **Clean Architecture**, JWT authentication, role-based access control, Socket.IO for real-time communication, and MongoDB database.

## Features

- **Clean Architecture** with clear separation of concerns
- **JWT Authentication** with access and refresh tokens
- **Role-Based Access Control (RBAC)** - User, Admin, Manager roles
- Express.js REST API
- Socket.IO for real-time bidirectional communication
- MongoDB with Mongoose ODM
- TypeScript for type safety
- Password hashing with bcryptjs
- Domain-driven design patterns
- Environment-based configuration
- Error handling middleware
- ESLint for code quality

## Clean Architecture Structure

```
backend/src/
├── domain/                    # Enterprise Business Rules (innermost layer)
│   ├── entities/             # Business entities with domain logic
│   │   ├── User.entity.ts
│   │   └── SiteSettings.entity.ts
│   └── repositories/         # Repository interfaces (contracts)
│       ├── IUserRepository.ts
│       └── ISiteSettingsRepository.ts
│
├── application/              # Application Business Rules
│   ├── use-cases/           # Business logic implementation
│   │   ├── auth/            # Authentication use cases
│   │   ├── user/            # User management use cases
│   │   └── settings/        # Site settings use cases
│   ├── dto/                 # Data Transfer Objects
│   │   ├── auth.dto.ts
│   │   ├── user.dto.ts
│   │   └── settings.dto.ts
│   └── services/            # Application services
│       ├── jwt.service.ts
│       └── password.service.ts
│
├── infrastructure/           # Frameworks & Drivers (outermost layer)
│   ├── database/
│   │   └── repositories/   # Repository implementations
│   │       ├── UserRepository.ts
│   │       └── SiteSettingsRepository.ts
│   └── http/
│       ├── controllers/    # HTTP request handlers
│       ├── routes/         # Express route definitions
│       └── middleware/     # Express middleware (auth, RBAC)
│
├── models/                  # MongoDB schemas
│   ├── User.model.ts
│   ├── Game.model.ts
│   ├── SiteSettings.model.ts
│   └── index.ts
│
├── config/                  # Configuration files
│   ├── env.ts
│   └── database.ts
│
├── scripts/                 # Utility scripts
│   └── createAdmin.ts
│
├── services/               # Legacy service layer
│   └── socket.service.ts
│
├── middleware/             # Legacy middleware
├── types/                  # TypeScript type definitions
└── index.ts               # Application entry point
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
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/?appName=YourApp

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-super-secret-refresh-token-key-change-this-in-production
JWT_REFRESH_EXPIRES_IN=30d
```

4. Create the first admin user:

```bash
npm run seed:admin
```

This will create an admin user with:
- Email: `admin@aichess.com`
- Password: `Admin@123`

⚠️ **IMPORTANT**: Change the admin password after first login!

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run type-check` - Check TypeScript types
- `npm run seed:admin` - Create the first admin user

## API Endpoints

For detailed API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

### Quick Overview

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh-token` - Refresh access token
- `GET /api/auth/profile` - Get current user profile (requires authentication)

#### User Management (Admin Only)
- `GET /api/users` - Get all users with pagination
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

#### Site Settings
- `GET /api/settings` - Get site settings (public)
- `PUT /api/settings` - Update site settings (admin only)

#### Health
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

## Database Models

### User Model
- username (unique, 3-20 characters)
- email (unique, validated)
- password (hashed, min 6 characters)
- rating (default: 1200)
- game statistics (gamesPlayed, gamesWon, gamesLost, gamesDrawn)
- timestamps (createdAt, updatedAt)

### Game Model
- whitePlayer (ref: User)
- blackPlayer (ref: User)
- status (waiting, active, completed, abandoned)
- result (white, black, draw)
- moves array with full move history
- currentTurn (white, black)
- timeControl configuration
- timestamps (startedAt, completedAt, createdAt, updatedAt)

## Database Connection

The application uses a singleton pattern for database connection with:
- Automatic reconnection handling
- Connection state monitoring
- Graceful shutdown on SIGINT
- Error handling and logging

## Best Practices Implemented

1. **TypeScript Configuration**: Strict mode enabled with comprehensive type checking
2. **Service Layer Pattern**: Business logic separated into service classes
3. **Error Handling**: Centralized error handling middleware
4. **Environment Variables**: Configuration through environment variables
5. **Type-Safe Socket.IO**: Strongly typed Socket.IO events
6. **MongoDB with Mongoose**: Structured data models with validation
7. **Database Indexing**: Optimized queries with proper indexes
8. **ESLint**: Code quality enforcement with TypeScript-specific rules
9. **Modular Structure**: Clear separation of concerns with dedicated folders

## Socket.IO Implementation

The Socket.IO implementation includes:

- Type-safe event definitions
- Connection/disconnection tracking
- User count management
- Room support for future features
- Broadcast messaging

All Socket.IO events are strongly typed using TypeScript generics to ensure type safety across client and server.
