import { Chess } from 'chess.js';

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Board layout only — chess.js rejects positions with no king, so the editor
 * keeps its own placement map and emits a FEN string directly. */
export type BoardMap = Record<string, { type: string; color: 'w' | 'b' }>;

export function fenToBoard(fen: string): BoardMap {
  const board: BoardMap = {};
  const placement = fen.split(' ')[0];
  const rows = placement.split('/');

  rows.forEach((row, rowIndex) => {
    let fileIndex = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        fileIndex += parseInt(ch, 10);
        continue;
      }
      const square = `${FILES[fileIndex]}${RANKS[rowIndex]}`;
      board[square] = {
        type: ch.toLowerCase(),
        color: ch === ch.toUpperCase() ? 'w' : 'b',
      };
      fileIndex += 1;
    }
  });

  return board;
}

export function boardToFen(board: BoardMap, turn: 'w' | 'b'): string {
  const rows = RANKS.map((rank) => {
    let row = '';
    let empty = 0;

    for (const file of FILES) {
      const piece = board[`${file}${rank}`];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        row += String(empty);
        empty = 0;
      }
      row += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
    }

    if (empty > 0) row += String(empty);
    return row;
  });

  // Castling rights are dropped: puzzle positions are fragments, and claiming
  // rights the position can't support produces a FEN chess.js won't load.
  return `${rows.join('/')} ${turn} - - 0 1`;
}

/** Human-readable reason the position can't be used as a puzzle, or null when
 * it's fine. Checks run cheapest-first so the message points at the most
 * obvious problem. */
export function describeFenProblem(fen: string, t: (key: string) => string): string | null {
  const board = fenToBoard(fen);
  const pieces = Object.values(board);

  if (pieces.length === 0) return t('puzzles.errEmptyBoard');

  const whiteKings = pieces.filter((p) => p.type === 'k' && p.color === 'w').length;
  const blackKings = pieces.filter((p) => p.type === 'k' && p.color === 'b').length;
  if (whiteKings !== 1 || blackKings !== 1) return t('puzzles.errNeedOneKingEach');

  // Pawns on the back ranks are illegal and would break move generation.
  const badPawn = Object.entries(board).some(
    ([sq, p]) => p.type === 'p' && (sq[1] === '1' || sq[1] === '8')
  );
  if (badPawn) return t('puzzles.errPawnOnBackRank');

  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return t('puzzles.errInvalidPosition');
  }

  // A position that is already decided leaves the learner nothing to play, and
  // the board would silently render uninteractive with no explanation.
  if (chess.isCheckmate()) return t('puzzles.errAlreadyCheckmate');
  if (chess.isStalemate()) return t('puzzles.errAlreadyStalemate');
  if (chess.moves().length === 0) return t('puzzles.errNoLegalMoves');

  return null;
}
