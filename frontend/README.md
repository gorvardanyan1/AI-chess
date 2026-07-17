# AI Chess Frontend

Modern, responsive admin panel and real-time chess platform built with React, TypeScript, and Vite.

## Features

### Admin Panel
- **Authentication:** Secure login/registration with JWT
- **Dashboard:** Platform statistics and system health monitoring
- **User Management:** CRUD operations, role management, pagination
- **Site Settings:** Configuration for access control, game limits, AI difficulty

### Technical Stack
- React 18 with TypeScript
- Vite for fast development and building
- React Router v7 for navigation
- Vitest for unit testing
- Socket.IO client for real-time communication
- CSS Modules for component styling
- Lucide React for icons
- Custom React hooks
- ESLint for code quality

## Project Structure

```
frontend/
├── src/
│   ├── components/      # React components
│   │   ├── SocketDemo.tsx
│   │   └── SocketDemo.test.tsx
│   ├── hooks/          # Custom React hooks
│   │   └── useSocket.ts
│   ├── services/       # Service layer
│   │   └── socket.service.ts
│   ├── types/          # TypeScript type definitions
│   │   └── socket.types.ts
│   ├── utils/          # Utility functions
│   ├── test/           # Test setup and utilities
│   │   └── setup.ts
│   ├── App.tsx         # Main App component
│   ├── App.test.tsx    # App tests
│   ├── main.tsx        # Application entry point
│   ├── index.css       # Global styles
│   └── vite-env.d.ts   # Vite environment types
├── index.html          # HTML template
├── vite.config.ts      # Vite configuration
├── vitest.config.ts    # Vitest configuration
├── tsconfig.json       # TypeScript configuration
├── .eslintrc.cjs       # ESLint configuration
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
VITE_SOCKET_URL=http://localhost:3001
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm test` - Run tests in watch mode
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Generate test coverage report
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run type-check` - Check TypeScript types

## Development

The development server runs on http://localhost:5173 with hot module replacement (HMR). Changes to files will automatically update in the browser.

## Testing

This project uses Vitest with React Testing Library:

```bash
# Run tests in watch mode
npm test

# Run tests with UI
npm run test:ui

# Generate coverage report
npm run test:coverage
```

Tests are co-located with their components (e.g., `SocketDemo.test.tsx` next to `SocketDemo.tsx`).

## Socket.IO Integration

### Socket Service

The `socket.service.ts` provides a singleton service for managing Socket.IO connections:

```typescript
import { socketService } from '@/services/socket.service';

// Connect to server
const socket = socketService.connect();

// Emit events
socketService.emit('message', { text: 'Hello' });

// Listen to events
socketService.on('message', (data) => {
  console.log(data);
});

// Disconnect
socketService.disconnect();
```

### useSocket Hook

The `useSocket` hook provides a React-friendly interface:

```typescript
import { useSocket } from '@/hooks/useSocket';

function MyComponent() {
  const { isConnected, socketId, emit, on, off } = useSocket();

  useEffect(() => {
    const handleMessage = (data) => {
      console.log(data);
    };

    on('message', handleMessage);

    return () => {
      off('message', handleMessage);
    };
  }, [on, off]);

  return (
    <div>
      {isConnected ? 'Connected' : 'Disconnected'}
      <button onClick={() => emit('message', { text: 'Hello' })}>
        Send Message
      </button>
    </div>
  );
}
```

## Path Aliases

The project uses path aliases for cleaner imports:

```typescript
// Instead of
import { useSocket } from '../../../hooks/useSocket';

// Use
import { useSocket } from '@/hooks/useSocket';
```

## Best Practices Implemented

1. **TypeScript Configuration**: Strict mode with comprehensive type checking
2. **Component Testing**: Test files co-located with components
3. **Custom Hooks**: Reusable logic extracted into hooks
4. **Service Layer**: Socket.IO logic encapsulated in a service
5. **Type Safety**: Strong typing for Socket.IO events
6. **Path Aliases**: Clean imports using @ prefix
7. **ESLint**: Code quality with React-specific rules
8. **Vitest**: Fast, modern testing framework

## Component Architecture

### SocketDemo Component

A demonstration component showing Socket.IO integration:

- Displays connection status
- Shows connected users count
- Sends and receives messages
- Real-time message display

This component serves as a reference for building more complex features.

## Building for Production

```bash
# Build the application
npm run build

# Preview the production build locally
npm run preview
```

The production build is optimized and includes:

- Minified JavaScript
- Tree-shaking for smaller bundle size
- Source maps for debugging
- Optimized assets
