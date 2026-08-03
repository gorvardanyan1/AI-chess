import { Puzzle } from '../../../domain/entities/Puzzle.entity';
import { normalizeLocalizedText } from '../../../domain/entities/LocalizedText';
import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { CreatePuzzleDTO, PuzzleResponseDTO } from '../../dto/puzzle.dto';
import { resolveSolution } from './resolveSolution';
import { toPuzzleResponseDTO } from './toPuzzleResponseDTO';

export class CreatePuzzleUseCase {
  constructor(private puzzleRepository: IPuzzleRepository) {}

  async execute(dto: CreatePuzzleDTO, createdBy: string): Promise<PuzzleResponseDTO> {
    const solution = resolveSolution(dto.fen, dto.solution ?? []);

    // Unspecified order appends to the end of the tutorial sequence.
    const order = dto.order ?? (await this.puzzleRepository.maxOrder()) + 1;

    const puzzle = Puzzle.create({
      title: normalizeLocalizedText(dto.title),
      description: normalizeLocalizedText(dto.description),
      fen: dto.fen,
      solution,
      goal: dto.goal ?? 'best_move',
      difficulty: dto.difficulty ?? 'beginner',
      hint: normalizeLocalizedText(dto.hint),
      levelId: dto.levelId || undefined,
      order,
      isPublished: dto.isPublished ?? false,
      createdBy,
    });

    const saved = await this.puzzleRepository.create(puzzle);
    return toPuzzleResponseDTO(saved);
  }
}
