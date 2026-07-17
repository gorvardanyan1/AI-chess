# AI Chess Backend API Documentation

## Clean Architecture Structure

This backend follows **Clean Architecture** principles with clear separation of concerns:

```
backend/src/
├── domain/              # Enterprise Business Rules
│   ├── entities/       # User, SiteSettings entities
│   └── repositories/   # Repository interfaces
├── application/        # Application Business Rules
│   ├── use-cases/     # Business logic implementation
│   ├── dto/           # Data Transfer Objects
│   └── services/      # Application services (JWT, Password)
├── infrastructure/     # Frameworks & Drivers
│   ├── database/      # MongoDB repositories implementation
│   └── http/          # Express routes, controllers, middleware
├── models/            # MongoDB schemas
└── config/            # Configuration files
```

## Authentication & Authorization

### Roles
- **user**: Regular users (default)
- **admin**: Full system access
- **manager**: Future role (not implemented yet)

### Endpoints

#### POST `/api/auth/register`
Register a new user.

**Request Body:**
```json
{
  "username": "string (3-20 chars)",
  "email": "valid email",
  "password": "string (min 8 chars, 1 uppercase, 1 lowercase, 1 number)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "string",
      "username": "string",
      "email": "string",
      "role": "user",
      "rating": 1200,
      "isActive": true,
      "isEmailVerified": false
    },
    "accessToken": "JWT token",
    "refreshToken": "JWT refresh token"
  }
}
```

#### POST `/api/auth/login`
Login with email and password.

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response:** Same as register

#### POST `/api/auth/refresh-token`
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "string"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "new JWT token",
    "refreshToken": "new refresh token"
  }
}
```

#### GET `/api/auth/profile`
Get current user profile.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "string",
    "username": "string",
    "email": "string",
    "role": "user|admin|manager",
    "rating": 1200,
    "gamesPlayed": 0,
    "gamesWon": 0,
    "gamesLost": 0,
    "gamesDrawn": 0,
    "isActive": true,
    "isEmailVerified": false,
    "createdAt": "date",
    "updatedAt": "date"
  }
}
```

## User Management (Admin Only)

All user management routes require `admin` role.

#### GET `/api/users?page=1&limit=10`
Get all users with pagination.

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [...],
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

#### GET `/api/users/:id`
Get user by ID.

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

#### PUT `/api/users/:id`
Update user.

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Request Body:**
```json
{
  "username": "string (optional)",
  "email": "string (optional)",
  "role": "user|admin|manager (optional)",
  "isActive": "boolean (optional)"
}
```

#### DELETE `/api/users/:id`
Delete user (cannot delete self).

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

## Site Settings

#### GET `/api/settings`
Get site settings (public).

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "string",
    "siteName": "AI Chess",
    "siteDescription": "Play chess against AI and other players",
    "maintenanceMode": false,
    "allowRegistration": true,
    "requireEmailVerification": false,
    "maxConcurrentGames": 5,
    "defaultTimeControl": {
      "initial": 600,
      "increment": 5
    },
    "aiDifficulty": {
      "min": 1,
      "max": 10,
      "default": 5
    }
  }
}
```

#### PUT `/api/settings`
Update site settings (admin only).

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Request Body:** (all fields optional)
```json
{
  "siteName": "string",
  "siteDescription": "string",
  "maintenanceMode": "boolean",
  "allowRegistration": "boolean",
  "requireEmailVerification": "boolean",
  "maxConcurrentGames": "number",
  "defaultTimeControl": {
    "initial": "number",
    "increment": "number"
  },
  "aiDifficulty": {
    "min": "number",
    "max": "number",
    "default": "number"
  }
}
```

## Environment Variables

Create a `.env` file in the backend directory:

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

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `500`: Internal Server Error

## Usage Example

```javascript
// Register a new user
const response = await fetch('http://localhost:3001/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'john',
    email: 'john@example.com',
    password: 'SecurePass123'
  })
});

const { data } = await response.json();
const { accessToken } = data;

// Get profile
const profile = await fetch('http://localhost:3001/api/auth/profile', {
  headers: { 'Authorization': `Bearer ${accessToken}` }
});
```
