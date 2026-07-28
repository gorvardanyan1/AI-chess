import { User, UserRole } from '../entities/User.entity';

export interface IUserRepository {
  create(user: User): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  findAll(page: number, limit: number): Promise<{ users: User[]; total: number }>;
  findByRole(role: UserRole, page: number, limit: number): Promise<{ users: User[]; total: number }>;
  update(user: User): Promise<User>;
  delete(id: string): Promise<boolean>;
  exists(email: string, username: string): Promise<boolean>;
  countActiveSince(since: Date): Promise<number>;
  countCreatedSince(since: Date): Promise<number>;
  averageRating(): Promise<number>;
}
