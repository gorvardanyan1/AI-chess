import { Chess, Move } from 'chess.js';
import { LocalizedText } from '../domain/entities/LocalizedText';
import { PuzzleDifficulty, PuzzleGoal } from '../domain/entities/Puzzle.entity';
import { PuzzleMoveInputDTO } from '../application/dto/puzzle.dto';

/**
 * Generates tutorial puzzles by building random positions and searching for a
 * genuine tactic in each. Nothing here is hand-authored: every puzzle's goal is
 * proved against the rules engine before it is emitted, so a puzzle labelled
 * "mate in 2" really is a forced mate in 2.
 */

export interface GeneratedPuzzle {
  fen: string;
  solution: PuzzleMoveInputDTO[];
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  /** Which themed group this came from — drives the title and hint copy. */
  theme: ThemeKey;
  san: string[];
}

export type ThemeKey =
  | 'mate_in_1_queen'
  | 'mate_in_1_rook'
  | 'mate_in_1_pieces'
  | 'mate_in_2_rooks'
  | 'mate_in_2_queen'
  | 'win_material'
  | 'promotion';

/** Deterministic RNG so a given seed always produces the same puzzle set. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FILES = 'abcdefgh';

/** Positions with more legal moves than this are skipped during mate search —
 * they are slow to verify exhaustively and rarely yield a single-answer puzzle. */
const MAX_BRANCHING = 34;

type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
type PieceSpec = [PieceType, 'w' | 'b', number[]?];

export class PuzzleGenerator {
  private rnd: () => number;

  constructor(seed: number) {
    this.rnd = mulberry32(seed);
  }

  private square(file: number, rank: number): string {
    return `${FILES[file]}${rank + 1}`;
  }

  /** Scatters the given pieces on an empty board and returns a legal FEN. */
  private randomPosition(spec: PieceSpec[], turn: 'w' | 'b'): string | null {
    const chess = new Chess();
    chess.clear();
    const placed: { square: string; type: PieceType }[] = [];

    for (const [type, color, ranks] of spec) {
      let done = false;

      for (let tries = 0; tries < 80 && !done; tries++) {
        const file = Math.floor(this.rnd() * 8);
        // Pawns are confined to ranks 2-7; other pieces may go anywhere.
        const allowed = ranks ?? (type === 'p' ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6, 7]);
        const rank = allowed[Math.floor(this.rnd() * allowed.length)];
        const square = this.square(file, rank);

        if (placed.some((p) => p.square === square)) continue;

        // Kings may never stand on adjacent squares.
        if (type === 'k') {
          const touching = placed.some(
            (p) =>
              p.type === 'k' &&
              Math.abs(FILES.indexOf(p.square[0]) - file) <= 1 &&
              Math.abs(Number(p.square[1]) - 1 - rank) <= 1
          );
          if (touching) continue;
        }

        chess.put({ type, color }, square as Parameters<typeof chess.put>[1]);
        placed.push({ square, type });
        done = true;
      }

      if (!done) return null;
    }

    const fen = chess.fen().replace(/ (w|b) /, ` ${turn} `);

    try {
      const test = new Chess(fen);
      // If the side that just "moved" is in check, the position is unreachable.
      const other = turn === 'w' ? 'b' : 'w';
      const flipped = new Chess(fen.replace(` ${turn} `, ` ${other} `));
      if (flipped.isCheck()) return null;
      if (test.moves().length === 0) return null;
      return fen;
    } catch {
      return null;
    }
  }

  /**
   * Searches for a mate forced in `depth` solver moves. Returns the principal
   * line, or null. Every opponent reply is explored, so a returned line is
   * genuinely unavoidable rather than reliant on a cooperative defence.
   */
  private findForcedMate(fen: string, depth: number): Move[] | null {
    const chess = new Chess(fen);

    /**
     * Candidate solver moves. When a mate is still more than one move away the
     * search only considers checks: a quiet move would hand the defender a
     * free tempo, so any genuinely forced mate begins with check. This prunes
     * the tree enough to make depth-2 generation practical.
     */
    const candidates = (remaining: number): Move[] => {
      const all = chess.moves({ verbose: true });
      if (remaining <= 1) return all;

      const checking: Move[] = [];
      for (const move of all) {
        chess.move(move);
        if (chess.isCheck()) checking.push(move);
        chess.undo();
      }
      return checking;
    };

    const attack = (remaining: number): Move[] | null => {
      if (chess.isCheckmate()) return [];
      if (remaining === 0) return null;

      for (const move of candidates(remaining)) {
        chess.move(move);
        if (chess.isCheckmate()) {
          chess.undo();
          return [move];
        }
        const rest = defend(remaining - 1);
        chess.undo();
        if (rest) return [move, ...rest];
      }
      return null;
    };

    const defend = (remaining: number): Move[] | null => {
      const replies = chess.moves({ verbose: true });
      if (replies.length === 0) return null;

      let principal: Move[] | null = null;
      for (const reply of replies) {
        chess.move(reply);
        const cont = attack(remaining);
        chess.undo();
        // One escaping reply is enough to disqualify the whole line.
        if (!cont) return null;
        if (!principal) principal = [reply, ...cont];
      }
      return principal;
    };


    /**
     * Counts how many distinct first moves deliver immediate mate. Only
     * meaningful at depth 1, where a second mating move would see a learner's
     * genuinely correct answer marked wrong. Deeper puzzles are graded on the
     * stored line, which the description frames as "the" forcing sequence.
     */
    const immediateMates = (): number => {
      let count = 0;
      for (const move of chess.moves({ verbose: true })) {
        chess.move(move);
        if (chess.isCheckmate()) count += 1;
        chess.undo();
        if (count > 1) break;
      }
      return count;
    };

    // Cheap rejection: very wide positions are slow to search exhaustively.
    if (chess.moves().length > MAX_BRANCHING) return null;

    const mateNow = immediateMates();
    // Mate-in-1 must have a single answer, and the test is cheap at this depth.
    if (depth === 1 && mateNow !== 1) return null;
    // A "mate in 2" where mate is available at once is mislabelled, and the
    // learner's faster mate would be rejected by the checker.
    if (depth > 1 && mateNow > 0) return null;

    return attack(depth);
  }

  /**
   * Finds a move that wins material by a clear margin, assuming the opponent
   * answers with their best capture. The margin requirement keeps the puzzle
   * single-answer instead of "any of three moves is fine".
   */
  private findWinningTactic(fen: string): { move: Move; gain: number } | null {
    const chess = new Chess(fen);
    const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

    const material = (): number => {
      let score = 0;
      for (const row of chess.board()) {
        for (const piece of row) {
          if (piece) score += (piece.color === 'w' ? 1 : -1) * VALUE[piece.type];
        }
      }
      return score;
    };

    const side = chess.turn() === 'w' ? 1 : -1;
    const base = material() * side;
    const scored: { move: Move; gain: number }[] = [];

    for (const move of chess.moves({ verbose: true })) {
      chess.move(move);
      // A mate isn't a "win material" puzzle; the mate generator owns those.
      if (chess.isCheckmate()) {
        chess.undo();
        continue;
      }

      const replies = chess.moves({ verbose: true });
      if (replies.length === 0) {
        chess.undo();
        continue;
      }

      let worst = Infinity;
      for (const reply of replies) {
        chess.move(reply);
        worst = Math.min(worst, material() * side);
        chess.undo();
      }
      chess.undo();
      scored.push({ move, gain: worst - base });
    }

    if (scored.length < 2) return null;
    scored.sort((a, b) => b.gain - a.gain);

    const [best, second] = scored;
    if (best.gain >= 2 && best.gain - second.gain >= 2) return best;
    return null;
  }

  /** Attempts one puzzle for the given theme. Returns null if the roll failed. */
  private attempt(theme: ThemeKey): GeneratedPuzzle | null {
    const turn: 'w' | 'b' = this.rnd() < 0.5 ? 'w' : 'b';
    const me = turn;
    const you = turn === 'w' ? 'b' : 'w';

    let spec: PieceSpec[];
    let depth = 1;
    let goal: PuzzleGoal = 'mate';
    let difficulty: PuzzleDifficulty = 'beginner';

    switch (theme) {
      case 'mate_in_1_queen':
        spec = [['k', me], ['k', you], ['q', me], ['r', me]];
        break;
      case 'mate_in_1_rook':
        spec = [['k', me], ['k', you], ['r', me], ['r', me]];
        break;
      case 'mate_in_1_pieces':
        spec = [['k', me], ['k', you], ['q', me], ['n', me], ['p', you]];
        difficulty = 'intermediate';
        break;
      case 'mate_in_2_rooks':
        spec = [['k', me], ['k', you], ['r', me], ['r', me]];
        depth = 2;
        difficulty = 'intermediate';
        break;
      case 'mate_in_2_queen':
        // Kept deliberately sparse: extra material explodes the branching
        // factor of the depth-2 search for very little puzzle value.
        spec = [['k', me], ['k', you], ['q', me], ['n', me]];
        depth = 2;
        difficulty = 'advanced';
        break;
      case 'win_material':
        spec = [
          ['k', me], ['k', you], ['q', me], ['n', me],
          ['r', you], ['b', you], ['p', you], ['p', me],
        ];
        goal = 'win_material';
        difficulty = 'intermediate';
        break;
      case 'promotion':
        spec = [['k', me], ['k', you], ['p', me, me === 'w' ? [6] : [1]], ['r', me]];
        goal = 'promotion';
        difficulty = 'beginner';
        break;
    }

    const fen = this.randomPosition(spec, turn);
    if (!fen) return null;

    if (goal === 'mate') {
      const line = this.findForcedMate(fen, depth);
      // A shorter mate than requested would mislabel the puzzle.
      if (!line || line.length !== depth * 2 - 1) return null;

      return {
        fen,
        solution: line.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion })),
        goal: 'mate',
        difficulty,
        theme,
        san: line.map((m) => m.san),
      };
    }

    const tactic = this.findWinningTactic(fen);
    if (!tactic) return null;

    // Promotion puzzles must actually promote, or the label is wrong.
    if (goal === 'promotion' && !tactic.move.promotion) return null;

    return {
      fen,
      solution: [{ from: tactic.move.from, to: tactic.move.to, promotion: tactic.move.promotion }],
      goal,
      difficulty,
      theme,
      san: [tactic.move.san],
    };
  }

  /** Generates `count` distinct puzzles for a theme, or fewer if it runs dry. */
  generate(theme: ThemeKey, count: number, maxAttempts = 40000): GeneratedPuzzle[] {
    const found: GeneratedPuzzle[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < maxAttempts && found.length < count; i++) {
      const puzzle = this.attempt(theme);
      if (!puzzle) continue;
      // Deduplicate on position so the set has no repeats.
      const key = puzzle.fen.split(' ').slice(0, 2).join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      found.push(puzzle);
    }

    return found;
  }
}

/** Title and hint copy per theme, in all three supported locales. */
export const THEME_COPY: Record<
  ThemeKey,
  { title: LocalizedText; description: LocalizedText; hint: LocalizedText }
> = {
  mate_in_1_queen: {
    title: { en: 'Queen delivers mate', ru: 'Ферзь ставит мат', hy: 'Թագուհին մատ է տալիս' },
    description: {
      en: 'One queen move ends the game. Find the square that leaves the king no escape.',
      ru: 'Один ход ферзём заканчивает партию. Найдите поле, с которого королю некуда бежать.',
      hy: 'Թագուհու մեկ քայլն ավարտում է խաղը։ Գտեք վանդակը, որտեղից արքան փախուստի ելք չունի։',
    },
    hint: {
      en: 'Look for a square your rook or king already defends.',
      ru: 'Ищите поле, которое уже защищает ваша ладья или король.',
      hy: 'Փնտրեք վանդակ, որն արդեն պաշտպանում է ձեր նավակը կամ արքան։',
    },
  },
  mate_in_1_rook: {
    title: { en: 'Rook delivers mate', ru: 'Ладья ставит мат', hy: 'Նավակը մատ է տալիս' },
    description: {
      en: 'Your rooks control the board. One move finishes it.',
      ru: 'Ваши ладьи контролируют доску. Один ход завершает партию.',
      hy: 'Ձեր նավակները վերահսկում են տախտակը։ Մեկ քայլն ավարտում է այն։',
    },
    hint: {
      en: 'Cut off the last rank or file the king can reach.',
      ru: 'Отрежьте последнюю горизонталь или вертикаль, доступную королю.',
      hy: 'Կտրեք վերջին հորիզոնականը կամ ուղղահայացը, որին հասնում է արքան։',
    },
  },
  mate_in_1_pieces: {
    title: { en: 'Find the mate', ru: 'Найдите мат', hy: 'Գտեք մատը' },
    description: {
      en: 'Your pieces work together. One move gives checkmate.',
      ru: 'Ваши фигуры работают вместе. Один ход даёт мат.',
      hy: 'Ձեր խաղաքարերը գործում են միասին։ Մեկ քայլը մատ է տալիս։',
    },
    hint: {
      en: 'Check every square the king could run to before you move.',
      ru: 'Проверьте все поля, куда мог бы уйти король, прежде чем ходить.',
      hy: 'Նախքան քայլելը ստուգեք բոլոր վանդակները, ուր կարող է փախչել արքան։',
    },
  },
  mate_in_2_rooks: {
    title: { en: 'Mate in two with rooks', ru: 'Мат в два хода ладьями', hy: 'Մատ երկու քայլով նավակներով' },
    description: {
      en: 'Drive the king to the edge, then finish on the next move.',
      ru: 'Оттесните короля к краю, затем завершите следующим ходом.',
      hy: 'Մղեք արքային դեպի եզրը, ապա ավարտեք հաջորդ քայլով։',
    },
    hint: {
      en: 'Take away an escape rank first — the reply is forced.',
      ru: 'Сначала отнимите горизонталь для бегства — ответ вынужден.',
      hy: 'Նախ վերցրեք փախուստի հորիզոնականը՝ պատասխանը հարկադիր է։',
    },
  },
  mate_in_2_queen: {
    title: { en: 'Mate in two', ru: 'Мат в два хода', hy: 'Մատ երկու քայլով' },
    description: {
      en: 'Every black reply loses. Find the move that forces mate next turn.',
      ru: 'Любой ответ чёрных проигрывает. Найдите ход, форсирующий мат следующим ходом.',
      hy: 'Սևերի ցանկացած պատասխան պարտվում է։ Գտեք քայլը, որը հարկադրում է մատ հաջորդ քայլին։',
    },
    hint: {
      en: 'Look for a check the king cannot answer well.',
      ru: 'Ищите шах, на который у короля нет хорошего ответа.',
      hy: 'Փնտրեք շախ, որին արքան լավ պատասխան չունի։',
    },
  },
  win_material: {
    title: { en: 'Win material', ru: 'Выиграйте материал', hy: 'Շահեք նյութ' },
    description: {
      en: 'One move wins a piece outright. Find it and count the exchange.',
      ru: 'Один ход выигрывает фигуру. Найдите его и посчитайте размен.',
      hy: 'Մեկ քայլը շահում է խաղաքար։ Գտեք այն և հաշվեք փոխանակումը։',
    },
    hint: {
      en: 'Count what you get back after every recapture.',
      ru: 'Посчитайте, что получите обратно после каждого взятия.',
      hy: 'Հաշվեք, թե ինչ եք ստանում յուրաքանչյուր հակագրավումից հետո։',
    },
  },
  promotion: {
    title: { en: 'Promote the pawn', ru: 'Проведите пешку', hy: 'Փոխարկեք զինվորին' },
    description: {
      en: 'The pawn is one step from the last rank. Turn it into a queen.',
      ru: 'Пешке остался один шаг до последней горизонтали. Превратите её в ферзя.',
      hy: 'Զինվորին մեկ քայլ է մնացել մինչև վերջին հորիզոնականը։ Փոխարկեք այն թագուհու։',
    },
    hint: {
      en: 'Promote to the strongest piece unless it stalemates.',
      ru: 'Превращайте в сильнейшую фигуру, если это не пат.',
      hy: 'Փոխարկեք ամենաուժեղ խաղաքարին, եթե դա պատ չի ստեղծում։',
    },
  },
};
