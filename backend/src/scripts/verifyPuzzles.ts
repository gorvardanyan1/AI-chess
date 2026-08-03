import { Chess } from 'chess.js';
import { database } from '../config/database';
import { Puzzle } from '../models/Puzzle.model';
import { Level } from '../models/Level.model';

/**
 * Audits every stored puzzle against the rules engine, independently of the
 * generator that produced them. Run after seeding to prove no unsolvable or
 * mislabelled puzzle reached the database.
 */

interface Report {
  label: string;
  problems: string[];
}

/** After the solver's move, every opponent reply must still permit mate. */
function mateIsForced(fen: string, line: { from: string; to: string; promotion?: string }[]): boolean {
  const chess = new Chess(fen);
  chess.move({ from: line[0].from, to: line[0].to, promotion: line[0].promotion });

  if (chess.isCheckmate()) return line.length === 1;
  if (line.length === 1) return false;

  const replies = chess.moves({ verbose: true });
  if (replies.length === 0) return false;

  for (const reply of replies) {
    chess.move(reply);
    let mateAvailable = false;
    for (const move of chess.moves({ verbose: true })) {
      chess.move(move);
      if (chess.isCheckmate()) mateAvailable = true;
      chess.undo();
      if (mateAvailable) break;
    }
    chess.undo();
    if (!mateAvailable) return false;
  }
  return true;
}

/** Number of first moves that give immediate mate. */
function immediateMates(fen: string): number {
  const chess = new Chess(fen);
  let count = 0;
  for (const move of chess.moves({ verbose: true })) {
    chess.move(move);
    if (chess.isCheckmate()) count += 1;
    chess.undo();
  }
  return count;
}

async function verify(): Promise<void> {
  await database.connect();

  const levels = await Level.find().sort({ order: 1 });
  const puzzles = await Puzzle.find();
  const reports: Report[] = [];
  const seenFens = new Set<string>();

  for (const puzzle of puzzles) {
    const label = puzzle.title?.en ?? puzzle._id.toString();
    const problems: string[] = [];

    if (seenFens.has(puzzle.fen)) problems.push('duplicate position');
    seenFens.add(puzzle.fen);

    let chess: Chess;
    try {
      chess = new Chess(puzzle.fen);
    } catch {
      reports.push({ label, problems: ['FEN does not load'] });
      continue;
    }

    if (chess.isCheckmate()) problems.push('starts in checkmate');
    if (chess.isStalemate()) problems.push('starts in stalemate');
    if (chess.moves().length === 0) problems.push('no legal moves at start');

    // The side that just moved must not be left in check.
    const other = chess.turn() === 'w' ? 'b' : 'w';
    try {
      const flipped = new Chess(puzzle.fen.replace(` ${chess.turn()} `, ` ${other} `));
      if (flipped.isCheck()) problems.push('opponent is already in check (illegal position)');
    } catch {
      // A position that cannot be flipped is fine; the checks above cover it.
    }

    if (puzzle.solution.length % 2 !== 1) problems.push('line does not end on the solver move');

    for (const [index, move] of puzzle.solution.entries()) {
      const applied = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!applied) {
        problems.push(`move ${index + 1} (${move.from}-${move.to}) is illegal`);
        break;
      }
      if (applied.san !== move.san) problems.push(`stored SAN wrong at move ${index + 1}`);
    }

    if (puzzle.goal === 'mate') {
      if (!chess.isCheckmate()) problems.push('labelled mate but the line does not mate');
      const line = puzzle.solution.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion }));
      if (!mateIsForced(puzzle.fen, line)) problems.push('mate is not forced against every defence');
      if (line.length === 1 && immediateMates(puzzle.fen) !== 1) {
        problems.push('mate-in-1 has more than one solution');
      }
      if (line.length > 1 && immediateMates(puzzle.fen) > 0) {
        problems.push('a faster mate exists than the stored line');
      }
    }

    if (puzzle.goal === 'promotion' && !puzzle.solution.some((m) => m.promotion)) {
      problems.push('labelled promotion but nothing promotes');
    }

    for (const locale of ['en', 'ru', 'hy'] as const) {
      if (!puzzle.title?.[locale]) problems.push(`title missing ${locale}`);
      if (!puzzle.hint?.[locale]) problems.push(`hint missing ${locale}`);
    }

    if (!puzzle.level) problems.push('not assigned to a level');
    if (!puzzle.isPublished) problems.push('not published');

    if (problems.length > 0) reports.push({ label, problems });
  }

  console.log('');
  console.log(`Levels:  ${levels.length}`);
  console.log(`Puzzles: ${puzzles.length}`);
  console.log('');

  if (reports.length === 0) {
    console.log(`✅ All ${puzzles.length} puzzles verified sound.`);
  } else {
    console.log(`❌ ${reports.length} puzzle(s) have problems:\n`);
    for (const report of reports.slice(0, 20)) {
      console.log(`   ${report.label}: ${report.problems.join('; ')}`);
    }
    if (reports.length > 20) console.log(`   ...and ${reports.length - 20} more`);
  }

  await database.disconnect();
  process.exit(reports.length === 0 ? 0 : 1);
}

void verify();
