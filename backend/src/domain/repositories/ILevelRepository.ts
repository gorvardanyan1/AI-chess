import { Level } from '../entities/Level.entity';

export interface ILevelRepository {
  create(level: Level): Promise<Level>;
  findById(id: string): Promise<Level | null>;
  findAll(options?: { publishedOnly?: boolean }): Promise<Level[]>;
  update(level: Level): Promise<Level>;
  delete(id: string): Promise<boolean>;
  maxOrder(): Promise<number>;
}
