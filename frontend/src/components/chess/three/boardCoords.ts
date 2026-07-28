import type { Square } from 'chess.js';

/** One square = 1 world unit; the board is centred on the origin. */
export const SQUARE_SIZE = 1;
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
  // +Z points towards a camera placed on White's side, so ranks have to grow in
  // -Z for rank 1 to sit nearest White rather than across the board from them.
  return [file - 3.5, 3.5 - rank];
}

export function worldToSquare(x: number, z: number): Square | null {
  const file = Math.round(x + 3.5);
  const rank = Math.round(3.5 - z);
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}` as Square;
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
