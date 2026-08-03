import {
  Puzzle,
  PuzzleDifficulty,
  PuzzleGoal,
} from '../../../domain/entities/Puzzle.entity';
import { PUZZLE_LOCALES, normalizeLocalizedText } from '../../../domain/entities/LocalizedText';
import { IPuzzleRepository, PuzzleFilter } from '../../../domain/repositories/IPuzzleRepository';
import { Puzzle as PuzzleModel, IPuzzle } from '../../../models/Puzzle.model';

/** Escapes user-supplied text so it can't act as a regex when searching. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class PuzzleRepository implements IPuzzleRepository {
  private toDomain(model: IPuzzle): Puzzle {
    return Puzzle.fromPersistence({
      id: model._id.toString(),
      // Mongoose returns embedded docs with extra prototype keys; normalizing
      // keeps the domain object a plain locale map.
      title: normalizeLocalizedText(model.title),
      description: normalizeLocalizedText(model.description),
      fen: model.fen,
      solution: model.solution.map((m) => ({
        from: m.from,
        to: m.to,
        promotion: m.promotion,
        san: m.san,
      })),
      goal: model.goal as PuzzleGoal,
      difficulty: model.difficulty as PuzzleDifficulty,
      hint: normalizeLocalizedText(model.hint),
      levelId: model.level?.toString(),
      order: model.order,
      isPublished: model.isPublished,
      createdBy: model.createdBy.toString(),
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    });
  }

  private buildQuery(filter?: PuzzleFilter): Record<string, unknown> {
    const query: Record<string, unknown> = {};
    if (filter?.difficulty) query.difficulty = filter.difficulty;
    if (filter?.isPublished !== undefined) query.isPublished = filter.isPublished;
    if (filter?.levelId !== undefined) {
      // An explicit empty string means "puzzles not yet filed under a level".
      query.level = filter.levelId === '' ? { $in: [null, undefined] } : filter.levelId;
    }
    if (filter?.search) {
      // Match the title in any locale, so an admin browsing in Armenian can
      // still find a puzzle by its English title and vice versa.
      const regex = { $regex: escapeRegex(filter.search), $options: 'i' };
      query.$or = PUZZLE_LOCALES.map((locale) => ({ [`title.${locale}`]: regex }));
    }
    return query;
  }

  async create(puzzle: Puzzle): Promise<Puzzle> {
    const model = new PuzzleModel({
      title: puzzle.title,
      description: puzzle.description,
      fen: puzzle.fen,
      solution: puzzle.solution,
      goal: puzzle.goal,
      difficulty: puzzle.difficulty,
      hint: puzzle.hint,
      level: puzzle.levelId,
      order: puzzle.order,
      isPublished: puzzle.isPublished,
      createdBy: puzzle.createdBy,
    });

    const saved = await model.save();
    return this.toDomain(saved);
  }

  async findById(id: string): Promise<Puzzle | null> {
    // An invalid ObjectId would throw a CastError; treat it as "not found".
    if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
    const model = await PuzzleModel.findById(id);
    return model ? this.toDomain(model) : null;
  }

  async findAll(
    page: number,
    limit: number,
    filter?: PuzzleFilter
  ): Promise<{ puzzles: Puzzle[]; total: number }> {
    const query = this.buildQuery(filter);
    const skip = (page - 1) * limit;

    const [models, total] = await Promise.all([
      PuzzleModel.find(query).skip(skip).limit(limit).sort({ order: 1, createdAt: -1 }),
      PuzzleModel.countDocuments(query),
    ]);

    return { puzzles: models.map((m) => this.toDomain(m)), total };
  }

  async update(puzzle: Puzzle): Promise<Puzzle> {
    const model = await PuzzleModel.findByIdAndUpdate(
      puzzle.id,
      {
        title: puzzle.title,
        description: puzzle.description,
        fen: puzzle.fen,
        solution: puzzle.solution,
        goal: puzzle.goal,
        difficulty: puzzle.difficulty,
        hint: puzzle.hint,
        level: puzzle.levelId ?? null,
        order: puzzle.order,
        isPublished: puzzle.isPublished,
      },
      { returnDocument: 'after' }
    );

    if (!model) {
      throw new Error('Puzzle not found');
    }

    return this.toDomain(model);
  }

  async delete(id: string): Promise<boolean> {
    if (!id.match(/^[0-9a-fA-F]{24}$/)) return false;
    const result = await PuzzleModel.findByIdAndDelete(id);
    return result !== null;
  }

  async countAll(): Promise<number> {
    return PuzzleModel.countDocuments();
  }

  async countPublished(): Promise<number> {
    return PuzzleModel.countDocuments({ isPublished: true });
  }

  async maxOrder(): Promise<number> {
    const [top] = await PuzzleModel.find().sort({ order: -1 }).limit(1);
    return top ? top.order : 0;
  }
}
