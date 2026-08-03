import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { PuzzleSolutionMove } from '../../../domain/entities/Puzzle.entity';

export interface CheckMoveDTO {
  /** How many plies of the solution the solver has already completed. */
  plyIndex: number;
  from: string;
  to: string;
  promotion?: string;
}

export interface CheckMoveResultDTO {
  correct: boolean;
  /** True once the whole line has been played out. */
  solved: boolean;
  /** The opponent's scripted reply, when the puzzle continues. */
  opponentMove?: PuzzleSolutionMove;
  /** Position after the solver's move plus any opponent reply. */
  fen: string;
  /** Plies completed after this exchange — feed back as the next plyIndex. */
  nextPlyIndex: number;
  message?: string;
}

/**
 * Validates one solver move against the stored line. The client sends only its
 * position in the sequence, never a board state, so a solver can't skip ahead
 * or claim a position that didn't arise from the real solution.
 */
export class CheckPuzzleMoveUseCase {
  constructor(private puzzleRepository: IPuzzleRepository) {}

  async execute(puzzleId: string, dto: CheckMoveDTO): Promise<CheckMoveResultDTO> {
    const puzzle = await this.puzzleRepository.findById(puzzleId);
    if (!puzzle) {
      throw new Error('Puzzle not found');
    }

    const plyIndex = Number.isInteger(dto.plyIndex) ? dto.plyIndex : 0;
    if (plyIndex < 0 || plyIndex >= puzzle.solutionLength) {
      throw new Error('Invalid puzzle progress');
    }
    // Solver moves sit at even plies; an odd index means the client is out of
    // step with the scripted line.
    if (plyIndex % 2 !== 0) {
      throw new Error('Invalid puzzle progress');
    }

    const expected = puzzle.expectedMoveAt(plyIndex);
    if (!expected) {
      throw new Error('Invalid puzzle progress');
    }

    const matches =
      expected.from === dto.from &&
      expected.to === dto.to &&
      // Promotion only has to agree when the expected move actually promotes.
      (!expected.promotion || expected.promotion === dto.promotion);

    if (!matches) {
      return {
        correct: false,
        solved: false,
        fen: puzzle.fenAfter(plyIndex),
        nextPlyIndex: plyIndex,
        message: 'Not the move — try again',
      };
    }

    const afterSolverMove = plyIndex + 1;

    // The solver just played the final move of the line.
    if (afterSolverMove >= puzzle.solutionLength) {
      return {
        correct: true,
        solved: true,
        fen: puzzle.fenAfter(afterSolverMove),
        nextPlyIndex: afterSolverMove,
        message: 'Solved',
      };
    }

    // Otherwise the opponent's scripted reply follows immediately.
    const opponentMove = puzzle.expectedMoveAt(afterSolverMove);
    const afterReply = afterSolverMove + 1;

    return {
      correct: true,
      solved: false,
      opponentMove,
      fen: puzzle.fenAfter(afterReply),
      nextPlyIndex: afterReply,
    };
  }
}
