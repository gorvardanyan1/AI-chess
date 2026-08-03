import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';

export class DeletePuzzleUseCase {
  constructor(private puzzleRepository: IPuzzleRepository) {}

  async execute(id: string): Promise<void> {
    const deleted = await this.puzzleRepository.delete(id);
    if (!deleted) {
      throw new Error('Puzzle not found');
    }
  }
}
