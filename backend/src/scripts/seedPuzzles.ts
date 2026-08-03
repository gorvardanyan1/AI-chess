import { database } from '../config/database';
import { Puzzle } from '../domain/entities/Puzzle.entity';
import { UserRole } from '../domain/entities/User.entity';
import { PuzzleRepository } from '../infrastructure/database/repositories/PuzzleRepository';
import { UserRepository } from '../infrastructure/database/repositories/UserRepository';
import { Puzzle as PuzzleModel } from '../models/Puzzle.model';
import { Level as LevelModel } from '../models/Level.model';
import { Level } from '../domain/entities/Level.entity';
import { LevelRepository } from '../infrastructure/database/repositories/LevelRepository';
import { resolveSolution } from '../application/use-cases/puzzle/resolveSolution';
import { CreatePuzzleDTO } from '../application/dto/puzzle.dto';
import { normalizeLocalizedText } from '../domain/entities/LocalizedText';

/**
 * Five starter tutorial lessons, ordered easiest first. Every position and
 * line here is verified against the rules engine at seed time — a lesson that
 * doesn't play out exactly as described will abort the run rather than ship a
 * puzzle a learner can't solve.
 */
/** Levels group the lessons into an unlock sequence. A learner must finish
 * every puzzle in a level before the next one opens. */
const LEVELS = [
  {
    order: 1,
    title: { en: 'Level 1: First Mates', ru: 'Уровень 1: Первые маты', hy: 'Մակարդակ 1․ Առաջին մատերը' },
    description: {
      en: 'Deliver checkmate in a single move and learn to spot a defenceless king.',
      ru: 'Поставьте мат одним ходом и научитесь замечать беззащитного короля.',
      hy: 'Տվեք մատ մեկ քայլով և սովորեք նկատել անպաշտպան արքային։',
    },
  },
  {
    order: 2,
    title: { en: 'Level 2: Winning Material', ru: 'Уровень 2: Выигрыш материала', hy: 'Մակարդակ 2․ Նյութի շահում' },
    description: {
      en: 'Forks and promotions — win material without giving anything back.',
      ru: 'Вилки и превращения — выигрывайте материал, ничего не отдавая.',
      hy: 'Պատառաքաղներ և փոխարկումներ՝ շահեք նյութ՝ ոչինչ չտալով։',
    },
  },
  {
    order: 3,
    title: { en: 'Level 3: Forced Mates', ru: 'Уровень 3: Форсированные маты', hy: 'Մակարդակ 3․ Հարկադիր մատեր' },
    description: {
      en: 'Longer combinations where every reply is forced.',
      ru: 'Более длинные комбинации, где каждый ответ вынужден.',
      hy: 'Ավելի երկար համակցություններ, որտեղ ամեն պատասխան հարկադիր է։',
    },
  },
];

const LESSONS: (CreatePuzzleDTO & { order: number; levelOrder: number })[] = [
  {
    order: 1,
    levelOrder: 1,
    title: {
      en: 'Back-rank mate',
      ru: 'Мат по последней горизонтали',
      hy: 'Մատ վերջին հորիզոնականով',
    },
    description: {
      en: "Black's king is trapped behind its own pawns. Find the move that ends the game at once.",
      ru: 'Король чёрных заперт за собственными пешками. Найдите ход, который сразу заканчивает партию.',
      hy: 'Սևերի արքան փակված է իր իսկ զինվորների հետևում։ Գտեք քայլը, որը միանգամից ավարտում է խաղը։',
    },
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    solution: [{ from: 'a1', to: 'a8' }],
    goal: 'mate',
    difficulty: 'beginner',
    hint: {
      en: 'The back rank is undefended — bring the rook to it.',
      ru: 'Последняя горизонталь не защищена — переведите туда ладью.',
      hy: 'Վերջին հորիզոնականը պաշտպանված չէ՝ տեղափոխեք նավակն այնտեղ։',
    },
    isPublished: true,
  },
  {
    order: 1,
    levelOrder: 2,
    title: {
      en: 'Knight fork',
      ru: 'Вилка конём',
      hy: 'Ձիու պատառաքաղ',
    },
    description: {
      en: 'One knight move attacks the king and the rook at the same time. After the king moves, the rook falls.',
      ru: 'Один ход конём атакует короля и ладью одновременно. После хода короля ладья теряется.',
      hy: 'Ձիու մեկ քայլը միաժամանակ հարձակվում է արքայի և նավակի վրա։ Արքայի քայլից հետո նավակը կորչում է։',
    },
    fen: 'r5k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1',
    solution: [{ from: 'd5', to: 'e7' }],
    goal: 'win_material',
    difficulty: 'beginner',
    hint: {
      en: 'Look for a square that hits the king and the rook together.',
      ru: 'Найдите поле, с которого конь бьёт короля и ладью сразу.',
      hy: 'Փնտրեք վանդակ, որտեղից ձին հարվածում է և՛ արքային, և՛ նավակին։',
    },
    isPublished: true,
  },
  {
    order: 1,
    levelOrder: 3,
    title: {
      en: 'Ladder mate with two rooks',
      ru: 'Линейный мат двумя ладьями',
      hy: 'Աստիճանավոր մատ երկու նավակով',
    },
    description: {
      en: 'Two rooks can drive a lone king to the edge. Cut off a rank, then deliver mate on the next one.',
      ru: 'Две ладьи оттесняют одинокого короля к краю. Отрежьте горизонталь, затем дайте мат на следующей.',
      hy: 'Երկու նավակը կարող են միայնակ արքային մղել դեպի եզրը։ Կտրեք մի հորիզոնականը, ապա մատ տվեք հաջորդի վրա։',
    },
    fen: '7k/8/8/8/8/8/R7/1R5K w - - 0 1',
    solution: [
      { from: 'a2', to: 'a7' },
      { from: 'h8', to: 'g8' },
      { from: 'b1', to: 'b8' },
    ],
    goal: 'mate',
    difficulty: 'intermediate',
    hint: {
      en: 'Take away the 7th rank first — the king has only one square.',
      ru: 'Сначала отнимите 7-ю горизонталь — у короля останется одно поле.',
      hy: 'Նախ վերցրեք 7-րդ հորիզոնականը՝ արքային կմնա միայն մեկ վանդակ։',
    },
    isPublished: true,
  },
  {
    order: 2,
    levelOrder: 2,
    title: {
      en: 'Promote to win',
      ru: 'Превращение решает',
      hy: 'Փոխարկումը որոշում է',
    },
    description: {
      en: 'The pawn is one step from the last rank. Turn it into a queen.',
      ru: 'Пешке остался один шаг до последней горизонтали. Превратите её в ферзя.',
      hy: 'Զինվորին մեկ քայլ է մնացել մինչև վերջին հորիզոնականը։ Փոխարկեք այն թագուհու։',
    },
    fen: '8/P5k1/8/8/8/8/6K1/8 w - - 0 1',
    solution: [{ from: 'a7', to: 'a8', promotion: 'q' }],
    goal: 'promotion',
    difficulty: 'beginner',
    hint: {
      en: 'The black king is too far away to stop it.',
      ru: 'Чёрный король слишком далеко, чтобы помешать.',
      hy: 'Սև արքան չափազանց հեռու է՝ խանգարելու համար։',
    },
    isPublished: true,
  },
  {
    order: 2,
    levelOrder: 1,
    title: {
      en: 'Smothered mate',
      ru: 'Спёртый мат',
      hy: 'Խեղդված մատ',
    },
    description: {
      en: "The king is boxed in by its own rook and pawns. One knight move finishes it — nothing can capture the knight.",
      ru: 'Король заперт собственной ладьёй и пешками. Один ход конём завершает партию — взять коня нечем.',
      hy: 'Արքան փակված է իր իսկ նավակով և զինվորներով։ Ձիու մեկ քայլն ավարտում է խաղը՝ ձիուն վերցնելու բան չկա։',
    },
    fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
    solution: [{ from: 'h6', to: 'f7' }],
    goal: 'mate',
    difficulty: 'advanced',
    hint: {
      en: "Every escape square is taken by Black's own pieces.",
      ru: 'Все поля для бегства заняты собственными фигурами чёрных.',
      hy: 'Փախուստի բոլոր վանդակները զբաղեցրած են սևերի իսկ խաղաքարերով։',
    },
    isPublished: true,
  },
];

async function seedPuzzles(): Promise<void> {
  try {
    console.log('Connecting to database...');
    await database.connect();

    const puzzleRepository = new PuzzleRepository();
    const userRepository = new UserRepository();

    // Puzzles are attributed to an admin, matching what the API requires.
    const { users } = await userRepository.findAll(1, 100);
    const admin = users.find((u) => u.role === UserRole.ADMIN);

    if (!admin) {
      console.error('❌ No admin user found. Run `npm run seed:admin` first.');
      await database.disconnect();
      process.exit(1);
    }

    console.log(`Seeding as admin: ${admin.email}\n`);

    // Levels first — puzzles reference them, so they have to exist up front.
    const levelRepository = new LevelRepository();
    const levelIdByOrder = new Map<number, string>();

    for (const spec of LEVELS) {
      const existing = await LevelModel.findOne({ 'title.en': spec.title.en });
      if (existing) {
        levelIdByOrder.set(spec.order, existing._id.toString());
        console.log(`  ⏭  ${spec.title.en} — already exists`);
        continue;
      }

      const level = await levelRepository.create(
        Level.create({
          title: normalizeLocalizedText(spec.title),
          description: normalizeLocalizedText(spec.description),
          order: spec.order,
          isPublished: true,
          createdBy: admin.id!,
        })
      );
      levelIdByOrder.set(spec.order, level.id!);
      console.log(`  ✓  ${spec.title.en}`);
    }
    console.log('');

    let created = 0;
    let skipped = 0;

    for (const lesson of LESSONS) {
      // The English title identifies a lesson across runs.
      const englishTitle = lesson.title.en ?? '';

      // Re-running the seeder shouldn't duplicate lessons.
      const existing = await PuzzleModel.findOne({ 'title.en': englishTitle });
      if (existing) {
        console.log(`  ⏭  ${englishTitle} — already exists, skipping`);
        skipped += 1;
        continue;
      }

      // resolveSolution replays the line and derives SAN; Puzzle.create then
      // re-validates. Either one throwing means the lesson is broken.
      const solution = resolveSolution(lesson.fen, lesson.solution);

      const puzzle = Puzzle.create({
        title: normalizeLocalizedText(lesson.title),
        description: normalizeLocalizedText(lesson.description),
        fen: lesson.fen,
        solution,
        goal: lesson.goal ?? 'best_move',
        difficulty: lesson.difficulty ?? 'beginner',
        hint: normalizeLocalizedText(lesson.hint),
        levelId: levelIdByOrder.get(lesson.levelOrder),
        order: lesson.order,
        isPublished: lesson.isPublished ?? true,
        createdBy: admin.id!,
      });

      await puzzleRepository.create(puzzle);
      const locales = Object.keys(normalizeLocalizedText(lesson.title)).join('/');
      console.log(
        `  ✓  L${lesson.levelOrder}.${lesson.order}  ${englishTitle.padEnd(28)} ${solution.map((m) => m.san).join(' ').padEnd(18)} [${locales}]`
      );
      created += 1;
    }

    console.log('');
    console.log('=================================');
    console.log(`   Created: ${created}   Skipped: ${skipped}`);
    console.log('=================================');
    console.log('');
    console.log('View them at /admin/puzzles');

    await database.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to seed puzzles:', error instanceof Error ? error.message : error);
    await database.disconnect();
    process.exit(1);
  }
}

void seedPuzzles();
