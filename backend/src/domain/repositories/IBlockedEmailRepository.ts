import { BlockedEmail } from '../entities/BlockedEmail.entity';

export interface IBlockedEmailRepository {
  create(blocked: BlockedEmail): Promise<BlockedEmail>;
  findByEmail(email: string): Promise<BlockedEmail | null>;
  isBlocked(email: string): Promise<boolean>;
  findAll(page: number, limit: number): Promise<{ blocked: BlockedEmail[]; total: number }>;
  delete(id: string): Promise<boolean>;
  deleteByEmail(email: string): Promise<boolean>;
}
