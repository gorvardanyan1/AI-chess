import { PuzzleProgress } from '../../../domain/entities/PuzzleProgress.entity';
import { IPuzzleProgressRepository } from '../../../domain/repositories/IPuzzleProgressRepository';
import { PuzzleProgress as ProgressModel, IPuzzleProgress } from '../../../models/PuzzleProgress.model';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export class PuzzleProgressRepository implements IPuzzleProgressRepository {
  private toDomain(model: IPuzzleProgress): PuzzleProgress {
    return PuzzleProgress.fromPersistence({
      id: model._id.toString(),
      userId: model.user.toString(),
      puzzleId: model.puzzle.toString(),
      levelId: model.level.toString(),
      attempts: model.attempts,
      hintUsed: model.hintUsed,
      solvedAt: model.solvedAt,
    });
  }

  async record(progress: PuzzleProgress): Promise<PuzzleProgress> {
    // upsert with $setOnInsert keeps the first solve's stats: re-solving a
    // puzzle shouldn't overwrite the attempt count from when it was learned.
    const model = await ProgressModel.findOneAndUpdate(
      { user: progress.userId, puzzle: progress.puzzleId },
      {
        $setOnInsert: {
          user: progress.userId,
          puzzle: progress.puzzleId,
          level: progress.levelId,
          attempts: progress.attempts,
          hintUsed: progress.hintUsed,
          solvedAt: progress.solvedAt,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    return this.toDomain(model);
  }

  async findByUser(userId: string): Promise<PuzzleProgress[]> {
    if (!OBJECT_ID.test(userId)) return [];
    const models = await ProgressModel.find({ user: userId });
    return models.map((m) => this.toDomain(m));
  }

  async findByUserAndPuzzle(userId: string, puzzleId: string): Promise<PuzzleProgress | null> {
    if (!OBJECT_ID.test(userId) || !OBJECT_ID.test(puzzleId)) return null;
    const model = await ProgressModel.findOne({ user: userId, puzzle: puzzleId });
    return model ? this.toDomain(model) : null;
  }

  async countSolvedInLevel(userId: string, levelId: string): Promise<number> {
    if (!OBJECT_ID.test(userId) || !OBJECT_ID.test(levelId)) return 0;
    return ProgressModel.countDocuments({ user: userId, level: levelId });
  }

  async deleteByUser(userId: string): Promise<number> {
    if (!OBJECT_ID.test(userId)) return 0;
    const result = await ProgressModel.deleteMany({ user: userId });
    return result.deletedCount ?? 0;
  }
}
