import type { Square } from 'chess.js';

/** One square = 1 world unit; the board is centred on the origin. */
export const BOARD_SIZE = 8;
export const BOARD_THICKNESS = 0.32;
export const BORDER_WIDTH = 0.45;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/**
 * Maps a square to its centre in world space. The board is always laid out with
 * a1 at (-3.5, -3.5) regardless of who is to move — orientation is handled by
 * moving the camera, not by rebuilding the board, so pieces never teleport when
 * the two players see the same game from opposite sides.
 */
export function squareToWorld(square: string): [number, number] {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  // Guard rather than quietly returning an off-board coordinate: a bad square
  // would otherwise park a piece outside the board with no visible cause.
  if (file < 0 || !Number.isInteger(rank) || rank < 0 || rank > 7) {
    throw new Error(`Invalid square: ${square}`);
  }
  // +Z points towards a camera placed on White's side, so ranks have to grow in
  // -Z for rank 1 to sit nearest White rather than across the board from them.
  return [file - 3.5, 3.5 - rank];
}

export function isDarkSquare(square: string): boolean {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  return (file + rank) % 2 === 0;
}

export function allSquares(): Square[] {
  const squares: Square[] = [];
  for (let rank = 8; rank >= 1; rank--) {
    for (const file of FILES) {
      squares.push(`${file}${rank}` as Square);
    }
  }
  return squares;
}
