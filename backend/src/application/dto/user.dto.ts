import { UserRole } from '../../domain/entities/User.entity';

export interface CreateUserDTO {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserDTO {
  username?: string;
  email?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface UserResponseDTO {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  rating: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDrawn: number;
  isActive: boolean;
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserListResponseDTO {
  users: UserResponseDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
