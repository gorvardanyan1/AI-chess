export interface User {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'admin' | 'manager';
  rating: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDrawn: number;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  siteDescription: string;
  maintenanceMode: boolean;
  allowRegistration: boolean;
  requireEmailVerification: boolean;
  maxConcurrentGames: number;
  defaultTimeControl: {
    initial: number;
    increment: number;
  };
  aiDifficulty: {
    min: number;
    max: number;
    default: number;
  };
}

export interface BlockedEmail {
  id: string;
  email: string;
  reason?: string;
  blockedBy: string;
  createdAt: string;
}

export interface BlockedEmailList {
  blocked: BlockedEmail[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalGames: number;
  activeGames: number;
  avgRating: number;
  newUsersToday: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  users: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PublicStats {
  totalPlayers: number;
  totalGames: number;
  gamesInProgress: number;
}
