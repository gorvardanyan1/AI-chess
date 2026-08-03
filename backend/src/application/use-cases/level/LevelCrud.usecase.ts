import { Level } from '../../../domain/entities/Level.entity';
import { normalizeLocalizedText } from '../../../domain/entities/LocalizedText';
import { ILevelRepository } from '../../../domain/repositories/ILevelRepository';
import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { CreateLevelDTO, UpdateLevelDTO, LevelResponseDTO } from '../../dto/level.dto';

async function toDTO(level: Level, puzzleRepository: IPuzzleRepository): Promise<LevelResponseDTO> {
  const { total } = await puzzleRepository.findAll(1, 1, { levelId: level.id! });
  return {
    id: level.id!,
    title: level.title,
    description: level.description,
    order: level.order,
    isPublished: level.isPublished,
    puzzleCount: total,
    createdAt: level.createdAt,
    updatedAt: level.updatedAt,
  };
}

export class GetLevelsUseCase {
  constructor(
    private levelRepository: ILevelRepository,
    private puzzleRepository: IPuzzleRepository
  ) {}

  async execute(): Promise<LevelResponseDTO[]> {
    const levels = await this.levelRepository.findAll();
    return Promise.all(levels.map((l) => toDTO(l, this.puzzleRepository)));
  }
}

export class CreateLevelUseCase {
  constructor(
    private levelRepository: ILevelRepository,
    private puzzleRepository: IPuzzleRepository
  ) {}

  async execute(dto: CreateLevelDTO, createdBy: string): Promise<LevelResponseDTO> {
    const order = dto.order ?? (await this.levelRepository.maxOrder()) + 1;

    const level = Level.create({
      title: normalizeLocalizedText(dto.title),
      description: normalizeLocalizedText(dto.description),
      order,
      isPublished: dto.isPublished ?? false,
      createdBy,
    });

    return toDTO(await this.levelRepository.create(level), this.puzzleRepository);
  }
}

export class UpdateLevelUseCase {
  constructor(
    private levelRepository: ILevelRepository,
    private puzzleRepository: IPuzzleRepository
  ) {}

  async execute(id: string, dto: UpdateLevelDTO): Promise<LevelResponseDTO> {
    const level = await this.levelRepository.findById(id);
    if (!level) throw new Error('Level not found');

    level.update({
      title: dto.title ? normalizeLocalizedText(dto.title) : level.title,
      description: dto.description ? normalizeLocalizedText(dto.description) : level.description,
      order: dto.order ?? level.order,
      isPublished: dto.isPublished ?? level.isPublished,
    });

    return toDTO(await this.levelRepository.update(level), this.puzzleRepository);
  }
}

export class DeleteLevelUseCase {
  constructor(
    private levelRepository: ILevelRepository,
    private puzzleRepository: IPuzzleRepository
  ) {}

  async execute(id: string): Promise<void> {
    // Deleting a level that still holds puzzles would orphan them out of every
    // learner's path with no warning, so require it to be emptied first.
    const { total } = await this.puzzleRepository.findAll(1, 1, { levelId: id });
    if (total > 0) {
      throw new Error(`This level still has ${total} puzzle(s). Move or delete them first.`);
    }

    const deleted = await this.levelRepository.delete(id);
    if (!deleted) throw new Error('Level not found');
  }
}
