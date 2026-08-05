import { Chess, Move } from 'chess.js';

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables (white's perspective; mirrored for black) nudge the
// AI toward center control and king safety instead of purely material play.
const PAWN_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_TABLE = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_TABLE = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const QUEEN_TABLE = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const KING_TABLE = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const TABLES: Record<string, number[]> = {
  p: PAWN_TABLE,
  n: KNIGHT_TABLE,
  b: BISHOP_TABLE,
  r: ROOK_TABLE,
  q: QUEEN_TABLE,
  k: KING_TABLE,
};

function squareIndex(square: string, isWhite: boolean): number {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = parseInt(square[1], 10) - 1;
  const row = isWhite ? 7 - rank : rank;
  return row * 8 + file;
}

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    // Side to move is checkmated: very bad for them, very good for the other side.
    return chess.turn() === 'w' ? -Infinity : Infinity;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    return 0;
  }

  let score = 0;
  const board = chess.board();

  for (const row of board) {
    for (const square of row) {
      if (!square) continue;
      const isWhite = square.color === 'w';
      const value = PIECE_VALUES[square.type];
      const table = TABLES[square.type];
      const positional = table[squareIndex(square.square, isWhite)];
      const total = value + positional;
      score += isWhite ? total : -total;
    }
  }

  return score;
}

/**
 * Static evaluation of a position in centipawns, from White's perspective
 * (positive favours White). Exposed for post-game analysis, which grades
 * played moves against the same yardstick the engine plays by.
 */
export function evaluatePosition(chess: Chess): number {
  return evaluateBoard(chess);
}

/**
 * Searches `chess` to the given depth and returns the score from White's
 * perspective. Used by post-game analysis to judge a played move by the line
 * it actually leads to rather than by the static value of the position.
 */
export function scorePosition(chess: Chess, depth: number): number {
  if (depth <= 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }
  return minimax(chess, depth, -Infinity, Infinity, chess.turn() === 'w');
}

export interface RootSearchResult {
  best: { san: string; from: string; to: string; score: number };
  /** Score of every legal move at the root, keyed by SAN, all from White's
   * perspective. Lets an analyser grade the move actually played without
   * paying for a second search of the same position. */
  scoreBySan: Map<string, number>;
}

/**
 * Scores every legal move in `fen` at the given depth and reports the best.
 *
 * Note this deliberately searches each root move with a full window rather
 * than narrowing alpha/beta as it goes: a review needs a usable score for the
 * move the player actually chose, and root pruning would leave inferior moves
 * with a bound instead of a value.
 */
export function searchRoot(fen: string, depth: number): RootSearchResult | null {
  const chess = new Chess(fen);
  // SAN-only here as well; the from/to squares are resolved once at the end,
  // for the winning move alone, instead of for every legal move.
  const moves = orderSanMoves(chess.moves());
  if (moves.length === 0) return null;

  const maximizing = chess.turn() === 'w';
  let bestSan: string | null = null;
  let bestScore = maximizing ? -Infinity : Infinity;
  const scoreBySan = new Map<string, number>();

  for (const san of moves) {
    const played = chess.move(san);
    const score = minimax(chess, depth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();

    // chess.js normalises notation (e.g. a trailing '+' it did not expect), so
    // the key comes from the applied move rather than from the input string.
    scoreBySan.set(played.san, score);

    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestSan = played.san;
    }
  }

  if (!bestSan) return null;

  const bestMove = chess.move(bestSan);
  chess.undo();

  return {
    best: { san: bestMove.san, from: bestMove.from, to: bestMove.to, score: bestScore },
    scoreBySan,
  };
}

/**
 * The engine's preferred move in `fen` at the given depth, with the resulting
 * score from White's perspective. Unlike chooseMove this never blunders on
 * purpose — reviews must judge against best play, not against the difficulty
 * the opponent was set to.
 */
export function searchBestMove(
  fen: string,
  depth: number
): { san: string; from: string; to: string; score: number } | null {
  return searchRoot(fen, depth)?.best ?? null;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  // SAN strings rather than verbose move objects: chess.js builds the verbose
  // form roughly twenty times slower, and inside the search only the SAN is
  // needed to play the move. Ordering therefore works off the notation, which
  // still identifies captures ('x'), promotions ('=') and checks ('+'/'#').
  const moves = orderSanMoves(chess.moves());

  if (maximizing) {
    let best = -Infinity;
    for (const san of moves) {
      chess.move(san);
      best = Math.max(best, minimax(chess, depth - 1, alpha, beta, false));
      chess.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const san of moves) {
      chess.move(san);
      best = Math.min(best, minimax(chess, depth - 1, alpha, beta, true));
      chess.undo();
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

/** Orders by SAN alone, so the hot path never builds verbose move objects.
 * Coarser than the root ordering but enough to get forcing moves searched
 * first, which is what drives the pruning. */
function orderSanMoves(moves: string[]): string[] {
  return [...moves].sort((a, b) => sanOrderScore(b) - sanOrderScore(a));
}

function sanOrderScore(san: string): number {
  let score = 0;
  if (san.includes('#')) score += 100000;
  else if (san.includes('+')) score += 500;
  if (san.includes('=')) score += 800;
  if (san.includes('x')) {
    // The captured piece is unknown without the board, so approximate by the
    // capturing piece: a pawn capture is likelier to win material than a
    // queen capture is. A SAN starting with a file letter is a pawn move —
    // only an uppercase initial names a piece.
    const initial = san[0];
    const attacker = initial >= 'A' && initial <= 'Z' ? PIECE_VALUES[initial.toLowerCase()] : PIECE_VALUES.p;
    score += 1000 - (attacker ?? 100) / 10;
  }
  return score;
}

/**
 * Maps a 1-10 difficulty dial to search depth and a chance of the engine
 * intentionally picking a slightly-suboptimal move, so low difficulties
 * feel beatable rather than just "checkmate slower."
 */
function difficultyToParams(difficulty: number): { depth: number; blunderChance: number } {
  const clamped = Math.min(10, Math.max(1, difficulty));
  const depth = 1 + Math.floor((clamped - 1) / 2); // 1..5
  const blunderChance = Math.max(0, (10 - clamped) * 0.06); // 0 at 10, 0.54 at 1
  return { depth, blunderChance };
}

export class ChessAIService {
  /**
   * Picks a move for the side to move in `fen`, using minimax with
   * alpha-beta pruning. Returns null if no legal moves exist.
   */
  static chooseMove(fen: string, difficulty: number): { from: string; to: string; promotion?: string } | null {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) return null;

    const { depth, blunderChance } = difficultyToParams(difficulty);
    const maximizing = chess.turn() === 'w';

    if (Math.random() < blunderChance) {
      const random = moves[Math.floor(Math.random() * moves.length)];
      return { from: random.from, to: random.to, promotion: random.promotion };
    }

    let bestMove: Move | null = null;
    let bestScore = maximizing ? -Infinity : Infinity;

    for (const move of moves) {
      chess.move(move.san);
      const score = minimax(chess, depth - 1, -Infinity, Infinity, !maximizing);
      chess.undo();

      if (maximizing ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    const chosen = bestMove ?? moves[0];
    return { from: chosen.from, to: chosen.to, promotion: chosen.promotion };
  }
}
