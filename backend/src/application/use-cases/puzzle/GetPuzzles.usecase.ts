import { IPuzzleRepository, PuzzleFilter } from '../../../domain/repositories/IPuzzleRepository';
import { PuzzleListResponseDTO } from '../../dto/puzzle.dto';
import { toPuzzleResponseDTO } from './toPuzzleResponseDTO';

export class GetPuzzlesUseCase {
  constructor(private puzzleRepository: IPuzzleRepository) {}

  async execute(page: number = 1, limit: number = 10, filter?: PuzzleFilter): Promise<PuzzleListResponseDTO> {
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    const result = await this.puzzleRepository.findAll(page, limit, filter);

    return {
      puzzles: result.puzzles.map(toPuzzleResponseDTO),
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}
