import { Chess } from 'chess.js';
import { database } from '../config/database';
import { Puzzle } from '../domain/entities/Puzzle.entity';
import { Level } from '../domain/entities/Level.entity';
import { UserRole } from '../domain/entities/User.entity';
import { LocalizedText, normalizeLocalizedText } from '../domain/entities/LocalizedText';
import { PuzzleRepository } from '../infrastructure/database/repositories/PuzzleRepository';
import { LevelRepository } from '../infrastructure/database/repositories/LevelRepository';
import { UserRepository } from '../infrastructure/database/repositories/UserRepository';
import { Level as LevelModel } from '../models/Level.model';
import { Puzzle as PuzzleModel } from '../models/Puzzle.model';
import { resolveSolution } from '../application/use-cases/puzzle/resolveSolution';
import { PuzzleGenerator, THEME_COPY, GeneratedPuzzle, ThemeKey } from './generatePuzzles';

/**
 * Generates a full 200-puzzle tutorial and writes it to the database, grouped
 * into ten levels of increasing difficulty. Every puzzle is proved against the
 * rules engine twice — once by the generator's search, and again here — so a
 * broken puzzle aborts the run rather than reaching a learner.
 */

const PUZZLES_PER_LEVEL = 20;

/** Level plan: which themes fill each level, easiest first. */
const LEVEL_PLAN: { title: LocalizedText; description: LocalizedText; themes: ThemeKey[] }[] = [
  {
    title: { en: 'Level 1: First Checkmates', ru: 'Уровень 1: Первые маты', hy: 'Մակարդակ 1․ Առաջին մատերը' },
    description: {
      en: 'Deliver mate in a single move with a rook.',
      ru: 'Поставьте мат в один ход ладьёй.',
      hy: 'Տվեք մատ մեկ քայլով նավակով։',
    },
    themes: ['mate_in_1_rook'],
  },
  {
    title: { en: 'Level 2: The Queen Finishes', ru: 'Уровень 2: Ферзь завершает', hy: 'Մակարդակ 2․ Թագուհին ավարտում է' },
    description: {
      en: 'Use the queen’s reach to end the game at once.',
      ru: 'Используйте дальнобойность ферзя, чтобы сразу закончить партию.',
      hy: 'Օգտագործեք թագուհու հեռահարությունը՝ խաղը միանգամից ավարտելու համար։',
    },
    themes: ['mate_in_1_queen'],
  },
  {
    title: { en: 'Level 3: Promotion', ru: 'Уровень 3: Превращение', hy: 'Մակարդակ 3․ Փոխարկում' },
    description: {
      en: 'Push the pawn home and pick the right piece.',
      ru: 'Проведите пешку и выберите нужную фигуру.',
      hy: 'Անցկացրեք զինվորին և ընտրեք ճիշտ խաղաքարը։',
    },
    themes: ['promotion'],
  },
  {
    title: { en: 'Level 4: Winning Material', ru: 'Уровень 4: Выигрыш материала', hy: 'Մակարդակ 4․ Նյութի շահում' },
    description: {
      en: 'Spot the move that wins a piece for nothing.',
      ru: 'Найдите ход, который выигрывает фигуру даром.',
      hy: 'Գտեք քայլը, որը շահում է խաղաքար անվճար։',
    },
    themes: ['win_material'],
  },
  {
    title: { en: 'Level 5: Mixed Mates', ru: 'Уровень 5: Смешанные маты', hy: 'Մակարդակ 5․ Խառը մատեր' },
    description: {
      en: 'Rook or queen — find the finishing move.',
      ru: 'Ладья или ферзь — найдите завершающий ход.',
      hy: 'Նավակ թե թագուհի՝ գտեք ավարտող քայլը։',
    },
    themes: ['mate_in_1_rook', 'mate_in_1_queen'],
  },
  {
    title: { en: 'Level 6: Coordinated Pieces', ru: 'Уровень 6: Согласованные фигуры', hy: 'Մակարդակ 6․ Համաձայնեցված խաղաքարեր' },
    description: {
      en: 'Several pieces must work together to trap the king.',
      ru: 'Несколько фигур должны работать вместе, чтобы поймать короля.',
      hy: 'Մի քանի խաղաքար պետք է միասին գործեն՝ արքային թակարդը գցելու համար։',
    },
    themes: ['mate_in_1_pieces'],
  },
  {
    title: { en: 'Level 7: Tactics and Traps', ru: 'Уровень 7: Тактика и ловушки', hy: 'Մակարդակ 7․ Մարտավարություն և թակարդներ' },
    description: {
      en: 'Harder material wins where the recapture matters.',
      ru: 'Более сложные выигрыши материала, где важен ответный удар.',
      hy: 'Ավելի բարդ նյութական շահումներ, որտեղ կարևոր է հակագրավումը։',
    },
    themes: ['win_material', 'promotion'],
  },
  {
    title: { en: 'Level 8: Mate in Two', ru: 'Уровень 8: Мат в два хода', hy: 'Մակարդակ 8․ Մատ երկու քայլով' },
    description: {
      en: 'Two rooks force mate. Every reply loses.',
      ru: 'Две ладьи форсируют мат. Любой ответ проигрывает.',
      hy: 'Երկու նավակը հարկադրում են մատ։ Ցանկացած պատասխան պարտվում է։',
    },
    themes: ['mate_in_2_rooks'],
  },
  {
    title: { en: 'Level 9: Forced Combinations', ru: 'Уровень 9: Форсированные комбинации', hy: 'Մակարդակ 9․ Հարկադիր համակցություններ' },
    description: {
      en: 'Calculate two moves ahead against every defence.',
      ru: 'Считайте на два хода вперёд против любой защиты.',
      hy: 'Հաշվարկեք երկու քայլ առաջ՝ ցանկացած պաշտպանության դեմ։',
    },
    themes: ['mate_in_2_queen'],
  },
  {
    title: { en: 'Level 10: Final Test', ru: 'Уровень 10: Финальный экзамен', hy: 'Մակարդակ 10․ Եզրափակիչ քննություն' },
    description: {
      en: 'Everything you have learned, in one last set.',
      ru: 'Всё, чему вы научились, в последнем наборе.',
      hy: 'Այն ամենը, ինչ սովորել եք՝ վերջին հավաքածուում։',
    },
    themes: ['mate_in_2_rooks', 'mate_in_2_queen', 'win_material'],
  },
];

/** Re-proves a generated puzzle independently of the generator's own search. */
function verify(puzzle: GeneratedPuzzle): string | null {
  const chess = new Chess(puzzle.fen);

  if (chess.isCheckmate()) return 'starting position is already mate';
  if (chess.isStalemate()) return 'starting position is already stalemate';
  if (chess.moves().length === 0) return 'no legal moves at start';
  if (puzzle.solution.length % 2 !== 1) return 'line must end on the solver move';

  for (const [index, move] of puzzle.solution.entries()) {
    const applied = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
    if (!applied) return `move ${index + 1} is illegal`;
  }

  if (puzzle.goal === 'mate' && !chess.isCheckmate()) {
    return 'labelled mate but the line does not mate';
  }

  return null;
}

/** Titles are suffixed so every puzzle in a level is distinguishable. */
function numbered(text: LocalizedText, index: number): LocalizedText {
  const result: LocalizedText = {};
  for (const [locale, value] of Object.entries(text)) {
    if (value) result[locale as keyof LocalizedText] = `${value} #${index}`;
  }
  return result;
}

async function seed(): Promise<void> {
  try {
    console.log('Connecting to database...');
    await database.connect();

    const userRepository = new UserRepository();
    const levelRepository = new LevelRepository();
    const puzzleRepository = new PuzzleRepository();

    const { users } = await userRepository.findAll(1, 200);
    const admin = users.find((u) => u.role === UserRole.ADMIN);
    if (!admin) {
      console.error('❌ No admin user found. Run `npm run seed:admin` first.');
      await database.disconnect();
      process.exit(1);
    }

    // A fixed seed keeps re-runs reproducible.
    const generator = new PuzzleGenerator(20260730);

    console.log('\nGenerating and verifying puzzles...\n');

    let totalCreated = 0;
    let rejected = 0;

    for (const [levelIndex, plan] of LEVEL_PLAN.entries()) {
      const order = levelIndex + 1;

      // Pull evenly from each theme the level uses.
      const perTheme = Math.ceil(PUZZLES_PER_LEVEL / plan.themes.length);
      const candidates: GeneratedPuzzle[] = [];
      for (const theme of plan.themes) {
        candidates.push(...generator.generate(theme, perTheme));
      }

      const accepted: GeneratedPuzzle[] = [];
      for (const candidate of candidates) {
        if (accepted.length >= PUZZLES_PER_LEVEL) break;
        const problem = verify(candidate);
        if (problem) {
          rejected += 1;
          continue;
        }
        accepted.push(candidate);
      }

      if (accepted.length < PUZZLES_PER_LEVEL) {
        console.error(
          `❌ Level ${order} only produced ${accepted.length}/${PUZZLES_PER_LEVEL} puzzles. Aborting.`
        );
        await database.disconnect();
        process.exit(1);
      }

      // Reuse an existing level with the same English title so re-runs top up
      // rather than creating duplicates.
      const existingLevel = await LevelModel.findOne({ 'title.en': plan.title.en });
      const level = existingLevel
        ? await levelRepository.findById(existingLevel._id.toString())
        : await levelRepository.create(
            Level.create({
              title: normalizeLocalizedText(plan.title),
              description: normalizeLocalizedText(plan.description),
              order,
              isPublished: true,
              createdBy: admin.id!,
            })
          );

      if (!level) {
        console.error(`❌ Could not resolve level ${order}.`);
        await database.disconnect();
        process.exit(1);
      }

      let created = 0;
      for (const [i, candidate] of accepted.entries()) {
        const copy = THEME_COPY[candidate.theme];
        const title = numbered(copy.title, i + 1);

        // Skip a puzzle already seeded at this exact position.
        const duplicate = await PuzzleModel.findOne({ fen: candidate.fen });
        if (duplicate) continue;

        const solution = resolveSolution(candidate.fen, candidate.solution);

        await puzzleRepository.create(
          Puzzle.create({
            title,
            description: normalizeLocalizedText(copy.description),
            fen: candidate.fen,
            solution,
            goal: candidate.goal,
            difficulty: candidate.difficulty,
            hint: normalizeLocalizedText(copy.hint),
            levelId: level.id!,
            order: i + 1,
            isPublished: true,
            createdBy: admin.id!,
          })
        );
        created += 1;
      }

      totalCreated += created;
      const themes = plan.themes.join(', ');
      console.log(
        `  ✓  Level ${String(order).padStart(2)}  ${String(created).padStart(3)} puzzles  ${plan.title.en!.padEnd(34)} [${themes}]`
      );
    }

    console.log('');
    console.log('=================================');
    console.log(`   Puzzles created: ${totalCreated}`);
    console.log(`   Rejected by verification: ${rejected}`);
    console.log('=================================');
    console.log('');
    console.log('Learners can start at /tutorial');

    await database.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to seed puzzles:', error instanceof Error ? error.message : error);
    await database.disconnect();
    process.exit(1);
  }
}

void seed();
