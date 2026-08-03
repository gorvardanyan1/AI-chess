import { Puzzle } from '../../../domain/entities/Puzzle.entity';
import { PuzzleResponseDTO } from '../../dto/puzzle.dto';

/** Admin-facing shape — includes the full solution. Never hand this to a
 * solver, or the answer ships with the puzzle. */
export function toPuzzleResponseDTO(puzzle: Puzzle): PuzzleResponseDTO {
  return {
    id: puzzle.id!,
    title: puzzle.title,
    description: puzzle.description,
    fen: puzzle.fen,
    solution: puzzle.solution,
    goal: puzzle.goal,
    difficulty: puzzle.difficulty,
    hint: puzzle.hint,
    levelId: puzzle.levelId,
    order: puzzle.order,
    isPublished: puzzle.isPublished,
    solverColor: puzzle.solverColor,
    solutionLength: puzzle.solutionLength,
    createdAt: puzzle.createdAt,
    updatedAt: puzzle.updatedAt,
  };
}
