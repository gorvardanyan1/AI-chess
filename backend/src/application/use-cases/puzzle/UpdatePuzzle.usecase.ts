import { normalizeLocalizedText } from '../../../domain/entities/LocalizedText';
import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { UpdatePuzzleDTO, PuzzleResponseDTO } from '../../dto/puzzle.dto';
import { resolveSolution } from './resolveSolution';
import { toPuzzleResponseDTO } from './toPuzzleResponseDTO';

export class UpdatePuzzleUseCase {
  constructor(private puzzleRepository: IPuzzleRepository) {}

  async execute(id: string, dto: UpdatePuzzleDTO): Promise<PuzzleResponseDTO> {
    const puzzle = await this.puzzleRepository.findById(id);
    if (!puzzle) {
      throw new Error('Puzzle not found');
    }

    // The position and the line are validated together: changing either one
    // alone can invalidate the other, so re-resolve against the final pairing.
    const nextFen = dto.fen ?? puzzle.fen;
    const solution =
      dto.solution !== undefined || dto.fen !== undefined
        ? resolveSolution(nextFen, dto.solution ?? puzzle.solution)
        : puzzle.solution;

    puzzle.update({
      // A supplied map replaces the old one wholesale, so clearing a
      // translation in the editor actually removes it.
      title: dto.title ? normalizeLocalizedText(dto.title) : puzzle.title,
      description: dto.description ? normalizeLocalizedText(dto.description) : puzzle.description,
      fen: nextFen,
      solution,
      goal: dto.goal ?? puzzle.goal,
      difficulty: dto.difficulty ?? puzzle.difficulty,
      hint: dto.hint ? normalizeLocalizedText(dto.hint) : puzzle.hint,
      // '' clears the assignment; undefined leaves it untouched.
      levelId: dto.levelId === undefined ? puzzle.levelId : dto.levelId || undefined,
      order: dto.order ?? puzzle.order,
      isPublished: dto.isPublished ?? puzzle.isPublished,
    });

    const saved = await this.puzzleRepository.update(puzzle);
    return toPuzzleResponseDTO(saved);
  }
}
