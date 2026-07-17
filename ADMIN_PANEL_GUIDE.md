# Admin Panel Guide

A comprehensive admin control panel for the AI Chess platform, designed for rapid monitoring and precise control.

## Features

### Authentication
- **Login** - Secure admin authentication
- **Registration** - User account creation
- **Protected Routes** - Admin-only access control

### Dashboard
- Platform statistics overview
- User metrics (total, active, new)
- Game statistics
- System health monitoring

### User Management
- View all users with pagination
- Edit user details (username, email, role, status)
- Activate/deactivate accounts
- Delete users
- Role management (user, admin, manager)

### Site Settings
- General configuration (site name, description)
- Access control (maintenance mode, registration, email verification)
- Game limits (max concurrent games)
- Time control defaults
- AI difficulty range

## Design Philosophy

The admin panel uses a tournament director's aesthetic:

**Color Palette:**
- Obsidian (#1A1A1D) - Primary background
- Pearl (#E8E8E8) - Light backgrounds
- Bronze (#C5A572) - Primary actions and accents
- Crimson (#8B0000) - Destructive actions
- Forest (#2D5F3F) - Success states
- Graphite (#4A4A4F) - Borders and inactive elements

**Typography:**
- Inter (400-700) - Clean, authoritative
- JetBrains Mono - Numeric data and IDs

## Getting Started

### Prerequisites
- Backend server running on `http://localhost:3001`
- MongoDB database connected
- Admin user account

### Setup

1. Configure environment:
```bash
cd frontend
cp .env.example .env
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Access the admin panel:
```
http://localhost:5173/admin
```

### Creating First Admin

Use the backend API to create an admin user:

```javascript
// Register a user
POST http://localhost:3001/api/auth/register
{
  "username": "admin",
  "email": "admin@example.com",
  "password": "SecurePass123"
}

// Then update the user role to admin in MongoDB:
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

## Routes

- `/login` - Admin login page
- `/register` - User registration
- `/admin` - Dashboard (requires admin role)
- `/admin/users` - User management (requires admin role)
- `/admin/settings` - Site settings (requires admin role)

## API Integration

The admin panel connects to these backend endpoints:

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/profile` - Get current user

### User Management
- `GET /api/users?page=1&limit=10` - List users
- `GET /api/users/:id` - Get user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Settings
- `GET /api/settings` - Get settings
- `PUT /api/settings` - Update settings

## Responsive Design

The admin panel is fully responsive:
- **Desktop** - Sidebar navigation, multi-column layouts
- **Tablet** - Adapted navigation, flexible grids
- **Mobile** - Stacked layout, horizontal navigation

## Accessibility

- Keyboard navigation support
- Focus indicators
- ARIA labels
- Reduced motion support
- Semantic HTML

## Security

- JWT-based authentication
- Admin role verification
- Protected routes
- Secure token storage in localStorage
- CSRF protection via same-origin policy

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Development

### Type Checking
```bash
npm run type-check
```

### Linting
```bash
npm run lint
npm run lint:fix
```

### Testing
```bash
npm test
npm run test:ui
npm run test:coverage
```

### Build
```bash
npm run build
```

## Architecture

```
frontend/src/
├── components/
│   ├── AdminLayout.tsx       # Main admin layout with sidebar
│   └── ProtectedRoute.tsx    # Route protection component
├── context/
│   └── AuthContext.tsx       # Authentication state management
├── pages/
│   ├── Login.tsx             # Login page
│   ├── Register.tsx          # Registration page
│   ├── Dashboard.tsx         # Admin dashboard
│   ├── Users.tsx             # User management
│   └── Settings.tsx          # Site settings
├── services/
│   └── api.service.ts        # API client
├── styles/
│   └── index.css             # Global styles and design tokens
└── types/
    └── admin.types.ts        # TypeScript type definitions
```

## Troubleshooting

### Cannot login
- Verify backend is running on port 3001
- Check MongoDB connection
- Ensure user has admin role

### Styles not loading
- Clear browser cache
- Check that `styles/index.css` is imported in `main.tsx`

### API errors
- Verify `VITE_API_URL` in `.env`
- Check CORS settings in backend
- Inspect browser console for detailed errors

## Future Enhancements

- Real-time activity feed
- Advanced analytics and charts
- Email notification settings
- Batch user operations
- Audit log
- Two-factor authentication
