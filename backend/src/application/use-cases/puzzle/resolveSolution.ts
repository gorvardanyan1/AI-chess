import { Chess } from 'chess.js';
import { PuzzleSolutionMove } from '../../../domain/entities/Puzzle.entity';
import { PuzzleMoveInputDTO } from '../../dto/puzzle.dto';

/**
 * Replays an admin-supplied line against the starting position to derive SAN
 * for each move. Deriving it here rather than trusting the client keeps the
 * stored notation honest and rejects an illegal line at the point of entry.
 */
export function resolveSolution(fen: string, moves: PuzzleMoveInputDTO[]): PuzzleSolutionMove[] {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    throw new Error('The position is not a valid chess position');
  }

  return moves.map((move, index) => {
    try {
      const applied = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!applied) {
        throw new Error('illegal');
      }
      return {
        from: applied.from,
        to: applied.to,
        promotion: applied.promotion,
        san: applied.san,
      };
    } catch {
      throw new Error(`Solution move ${index + 1} (${move.from}-${move.to}) is not legal in this position`);
    }
  });
}
