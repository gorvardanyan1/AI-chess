import { LocalizedText } from '../../domain/entities/LocalizedText';

export interface CreateLevelDTO {
  title: LocalizedText;
  description?: LocalizedText;
  order?: number;
  isPublished?: boolean;
}

export type UpdateLevelDTO = Partial<CreateLevelDTO>;

export interface LevelResponseDTO {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  order: number;
  isPublished: boolean;
  /** How many puzzles are filed under this level. */
  puzzleCount: number;
  createdAt: Date;
  updatedAt: Date;
}
