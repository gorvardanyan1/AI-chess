import { Chess } from 'chess.js';
import { evaluatePosition, searchRoot } from './chessAI.service';
import { PlayerColor } from '../../domain/entities/Game.entity';

/**
 * How badly a move underperformed the engine's preferred move, in centipawns.
 * Thresholds follow the conventions players already know from Lichess/chess.com
 * so the labels mean what a club player expects them to mean.
 */
export type MoveQuality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

const INACCURACY_THRESHOLD = 50;
const MISTAKE_THRESHOLD = 120;
const BLUNDER_THRESHOLD = 300;

/**
 * Analysis runs in two passes, because search cost grows roughly eightfold per
 * ply and a uniform deep search of a 60-move game would take minutes.
 *
 * The screening pass runs on every move. Depth 2 is the floor that makes it
 * trustworthy: it sees the opponent's reply, so hanging a piece and allowing
 * mate-in-one — the errors that actually decide amateur games — surface here.
 * Depth 1 cannot see any reply and rates a move that walks into mate as fine.
 *
 * Any move the screening pass flags as suspect is then re-searched deeply, so
 * the severity a player is shown (and the "better move" suggested) comes from
 * real analysis rather than the shallow first look. Moves that screen clean
 * are left alone: spending seconds to confirm a quiet developing move is fine
 * buys the review nothing.
 */
const SCREENING_DEPTH = 2;
const VERIFY_DEPTH = 3;

/** Screened loss above which a move earns a deep re-search. Deliberately below
 * INACCURACY_THRESHOLD so borderline moves are verified rather than reported
 * on shallow evidence. */
const VERIFY_TRIGGER = 30;

/** Ceiling on deep re-searches per game. A game where everything looks
 * suspect (typical of two beginners) must still return promptly; the worst
 * moments are verified first, and they are the ones the review talks about. */
const MAX_VERIFICATIONS = 14;

/** Evaluations beyond this are decisive; reporting a swing from +900 to +1500
 * as a "mistake" is noise, so clamping keeps the stats meaningful. */
const EVAL_CLAMP = 1500;

export interface AnalysedMove {
  /** 0-based half-move index within the game. */
  ply: number;
  /** Full move number as shown in notation (1-based). */
  moveNumber: number;
  color: PlayerColor;
  san: string;
  from: string;
  to: string;
  /** Position evaluation after the move, in centipawns from White's view. */
  evalAfter: number;
  /** Centipawns lost relative to the engine's best move. Never negative. */
  centipawnLoss: number;
  quality: MoveQuality;
  /** The engine's preferred move in SAN, when it differed from the one played. */
  bestMoveSan?: string;
  /** FEN before the move — lets the client show the position for each mistake. */
  fenBefore: string;
}

export interface SideAccuracy {
  /** 0-100. Derived from average centipawn loss. */
  accuracy: number;
  averageCentipawnLoss: number;
  best: number;
  good: number;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
}

export interface GameAnalysis {
  moves: AnalysedMove[];
  white: SideAccuracy;
  black: SideAccuracy;
  /** Largest swings against the reviewed player, worst first. */
  criticalMoments: AnalysedMove[];
  /** Opening name when recognisable from the first few moves. */
  opening?: string;
  /** Phase the game reached, used to focus the coaching advice. */
  finalPhase: 'opening' | 'middlegame' | 'endgame';
}

function classify(centipawnLoss: number): MoveQuality {
  if (centipawnLoss >= BLUNDER_THRESHOLD) return 'blunder';
  if (centipawnLoss >= MISTAKE_THRESHOLD) return 'mistake';
  if (centipawnLoss >= INACCURACY_THRESHOLD) return 'inaccuracy';
  if (centipawnLoss > 0) return 'good';
  return 'best';
}

function clampEval(score: number): number {
  if (!Number.isFinite(score)) {
    return score > 0 ? EVAL_CLAMP : -EVAL_CLAMP;
  }
  return Math.max(-EVAL_CLAMP, Math.min(EVAL_CLAMP, score));
}

/**
 * Converts average centipawn loss to a 0-100 accuracy figure. The exponential
 * curve mirrors the familiar Lichess-style scale: ~0 ACPL reads as ~100%,
 * 50 ACPL as roughly 80%, and 300+ collapses toward the floor.
 */
function accuracyFromLoss(averageLoss: number): number {
  const accuracy = 103.1668 * Math.exp(-0.004354 * averageLoss) - 3.1669;
  return Math.round(Math.max(0, Math.min(100, accuracy)) * 10) / 10;
}

function summarise(moves: AnalysedMove[]): SideAccuracy {
  if (moves.length === 0) {
    return {
      accuracy: 100,
      averageCentipawnLoss: 0,
      best: 0,
      good: 0,
      inaccuracies: 0,
      mistakes: 0,
      blunders: 0,
    };
  }

  const totalLoss = moves.reduce((sum, move) => sum + move.centipawnLoss, 0);
  const averageLoss = totalLoss / moves.length;

  return {
    accuracy: accuracyFromLoss(averageLoss),
    averageCentipawnLoss: Math.round(averageLoss),
    best: moves.filter((m) => m.quality === 'best').length,
    good: moves.filter((m) => m.quality === 'good').length,
    inaccuracies: moves.filter((m) => m.quality === 'inaccuracy').length,
    mistakes: moves.filter((m) => m.quality === 'mistake').length,
    blunders: moves.filter((m) => m.quality === 'blunder').length,
  };
}

/** A small book covering the openings most likely to appear in casual games.
 * Matched on the SAN prefix, longest first, so C-something specific wins over
 * its own parent line. */
const OPENING_BOOK: { moves: string[]; name: string }[] = [
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], name: 'Ruy López' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], name: 'Italian Game' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'], name: 'Scotch Game' },
  { moves: ['e4', 'e5', 'Nf3', 'd6'], name: 'Philidor Defence' },
  { moves: ['e4', 'e5', 'Nf3', 'Nf6'], name: 'Petrov Defence' },
  { moves: ['e4', 'e5', 'f4'], name: "King's Gambit" },
  { moves: ['e4', 'e5', 'Nc3'], name: 'Vienna Game' },
  { moves: ['e4', 'c5', 'Nf3', 'd6'], name: 'Sicilian Defence, Najdorf-style' },
  { moves: ['e4', 'c5'], name: 'Sicilian Defence' },
  { moves: ['e4', 'e6'], name: 'French Defence' },
  { moves: ['e4', 'c6'], name: 'Caro-Kann Defence' },
  { moves: ['e4', 'd5'], name: 'Scandinavian Defence' },
  { moves: ['e4', 'd6'], name: 'Pirc Defence' },
  { moves: ['e4', 'Nf6'], name: 'Alekhine Defence' },
  { moves: ['e4', 'e5'], name: 'Open Game' },
  { moves: ['d4', 'd5', 'c4', 'e6'], name: 'Queen’s Gambit Declined' },
  { moves: ['d4', 'd5', 'c4', 'dxc4'], name: 'Queen’s Gambit Accepted' },
  { moves: ['d4', 'd5', 'c4', 'c6'], name: 'Slav Defence' },
  { moves: ['d4', 'd5', 'c4'], name: 'Queen’s Gambit' },
  { moves: ['d4', 'Nf6', 'c4', 'g6'], name: "King's Indian / Grünfeld complex" },
  { moves: ['d4', 'Nf6', 'c4', 'e6'], name: 'Indian Defence' },
  { moves: ['d4', 'Nf6'], name: 'Indian Game' },
  { moves: ['d4', 'd5'], name: 'Closed Game' },
  { moves: ['d4', 'f5'], name: 'Dutch Defence' },
  { moves: ['c4'], name: 'English Opening' },
  { moves: ['Nf3'], name: 'Réti Opening' },
  { moves: ['e4'], name: "King's Pawn Opening" },
  { moves: ['d4'], name: "Queen's Pawn Opening" },
];

function detectOpening(sanMoves: string[]): string | undefined {
  const sorted = [...OPENING_BOOK].sort((a, b) => b.moves.length - a.moves.length);
  for (const entry of sorted) {
    if (entry.moves.every((san, i) => sanMoves[i] === san)) {
      return entry.name;
    }
  }
  return undefined;
}

/** Rough phase classification from remaining material, used only to aim the
 * coaching advice at the right part of the game. */
function detectPhase(fen: string, moveCount: number): 'opening' | 'middlegame' | 'endgame' {
  const chess = new Chess(fen);
  const majorAndMinor = chess
    .board()
    .flat()
    .filter((sq) => sq && sq.type !== 'p' && sq.type !== 'k').length;

  if (majorAndMinor <= 4) return 'endgame';
  if (moveCount <= 20) return 'opening';
  return 'middlegame';
}

/** Minimax is synchronous and CPU-bound. Without yielding, analysing a long
 * game would block the event loop and stall every other request — including
 * live games' socket traffic — for the whole analysis. */
function yieldToEventLoop(): Promise<void> {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

/** The grading fields derived from a root search, shared by both passes so a
 * screened move and a verified move are scored by identical rules. */
type MoveGrade = Pick<AnalysedMove, 'evalAfter' | 'centipawnLoss' | 'quality' | 'bestMoveSan'>;

function gradeMove(
  root: ReturnType<typeof searchRoot>,
  playedSan: string,
  mover: PlayerColor,
  boardAfter: Chess
): MoveGrade {
  // Falls back to a static read only when the root search found nothing,
  // which means there were no legal moves and the game was already over.
  const playedScore = clampEval(root?.scoreBySan.get(playedSan) ?? evaluatePosition(boardAfter));
  const bestEval = root ? clampEval(root.best.score) : playedScore;

  // Both evaluations are from White's perspective, so the loss is the drop
  // for whichever side just moved.
  const rawLoss = mover === 'white' ? bestEval - playedScore : playedScore - bestEval;
  const centipawnLoss = Math.max(0, Math.round(rawLoss));

  return {
    evalAfter: playedScore,
    centipawnLoss,
    quality: classify(centipawnLoss),
    bestMoveSan: root && root.best.san !== playedSan ? root.best.san : undefined,
  };
}

/**
 * Replays a game move by move and grades every move against the engine's
 * preference.
 *
 * This runs locally rather than being delegated to the language model on
 * purpose: an LLM cannot reliably evaluate a chess position, so the numbers it
 * would invent would be confidently wrong. The engine supplies the facts and
 * the model is left to do the explaining.
 */
export async function analyseGame(
  pgn: string,
  movesFallback?: { from: string; to: string }[]
): Promise<GameAnalysis> {
  const replay = new Chess();

  if (pgn.trim()) {
    replay.loadPgn(pgn);
  } else if (movesFallback) {
    // Games persisted before PGN was stored, or PGN that failed to parse.
    for (const move of movesFallback) {
      replay.move({ from: move.from, to: move.to });
    }
  }

  const history = replay.history({ verbose: true });
  const board = new Chess();
  const analysed: AnalysedMove[] = [];

  // ── Pass 1: cheap screening of every move ───────────────────────────────
  for (const [index, played] of history.entries()) {
    const fenBefore = board.fen();
    const mover: PlayerColor = board.turn() === 'w' ? 'white' : 'black';

    // One search scores every legal move here, including the one played — so
    // the engine's preference and the player's choice are graded on exactly
    // the same footing, for the price of a single search.
    const root = searchRoot(fenBefore, SCREENING_DEPTH);

    board.move(played.san);

    analysed.push({
      ply: index,
      moveNumber: Math.floor(index / 2) + 1,
      color: mover,
      san: played.san,
      from: played.from,
      to: played.to,
      fenBefore,
      ...gradeMove(root, played.san, mover, board),
    });

    await yieldToEventLoop();
  }

  // ── Pass 2: re-search the moves that screened as suspect ────────────────
  const suspects = analysed
    .filter((move) => move.centipawnLoss >= VERIFY_TRIGGER)
    .sort((a, b) => b.centipawnLoss - a.centipawnLoss)
    .slice(0, MAX_VERIFICATIONS);

  for (const move of suspects) {
    const root = searchRoot(move.fenBefore, VERIFY_DEPTH);
    if (!root) continue;

    const verified = new Chess(move.fenBefore);
    verified.move(move.san);
    Object.assign(move, gradeMove(root, move.san, move.color, verified));

    await yieldToEventLoop();
  }

  const whiteMoves = analysed.filter((m) => m.color === 'white');
  const blackMoves = analysed.filter((m) => m.color === 'black');

  return {
    moves: analysed,
    white: summarise(whiteMoves),
    black: summarise(blackMoves),
    criticalMoments: [],
    opening: detectOpening(history.map((m) => m.san)),
    finalPhase: detectPhase(board.fen(), history.length),
  };
}

/** The reviewed player's worst moves, worst first — the moments a coach would
 * actually talk about. Capped so the prompt stays small and the advice stays
 * focused rather than turning into an exhaustive move list. */
export function selectCriticalMoments(
  analysis: GameAnalysis,
  color: PlayerColor,
  limit = 5
): AnalysedMove[] {
  return analysis.moves
    .filter((move) => move.color === color && move.centipawnLoss >= INACCURACY_THRESHOLD)
    .sort((a, b) => b.centipawnLoss - a.centipawnLoss)
    .slice(0, limit)
    .sort((a, b) => a.ply - b.ply);
}
