# AI Chess

A full-stack application with React + TypeScript + Vitest frontend and Express.js + Socket.IO backend.

## Project Structure

```
AI-Chess/
├── backend/          # Express.js + Socket.IO server
└── frontend/         # React + TypeScript + Vitest app
```

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies for both frontend and backend:

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Configuration

#### Backend

Create a `.env` file in the `backend` directory:

```bash
cd backend
cp .env.example .env
```

Edit the `.env` file as needed (default values should work for local development).

#### Frontend

Create a `.env` file in the `frontend` directory:

```bash
cd frontend
cp .env.example .env
```

Edit the `.env` file as needed (default values should work for local development).

### Running the Application

#### Development Mode

1. Start the backend server:

```bash
cd backend
npm run dev
```

The backend will start on http://localhost:3001

2. In a new terminal, start the frontend:

```bash
cd frontend
npm run dev
```

The frontend will start on http://localhost:5173

### Testing

#### Frontend Tests

```bash
cd frontend
npm test              # Run tests in watch mode
npm run test:ui       # Run tests with UI
npm run test:coverage # Run tests with coverage report
```

### Building for Production

#### Backend

```bash
cd backend
npm run build
npm start
```

#### Frontend

```bash
cd frontend
npm run build
npm run preview  # Preview the production build
```

## Features

- Real-time bidirectional communication using Socket.IO
- Type-safe TypeScript implementation on both frontend and backend
- Modern React with hooks
- Comprehensive test setup with Vitest
- ESLint configuration for code quality
- Development and production builds

## Technology Stack

### Frontend

- React 18.3
- TypeScript
- Vite
- Vitest + Testing Library
- Socket.IO Client
- ESLint

### Backend

- Node.js
- Express.js
- Socket.IO
- TypeScript
- ESLint

## License

MIT
