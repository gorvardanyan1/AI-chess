import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { PuzzleResponseDTO } from '../../dto/puzzle.dto';
import { toPuzzleResponseDTO } from './toPuzzleResponseDTO';

export class GetPuzzleByIdUseCase {
  constructor(private puzzleRepository: IPuzzleRepository) {}

  async execute(id: string): Promise<PuzzleResponseDTO> {
    const puzzle = await this.puzzleRepository.findById(id);
    if (!puzzle) {
      throw new Error('Puzzle not found');
    }
    return toPuzzleResponseDTO(puzzle);
  }
}
