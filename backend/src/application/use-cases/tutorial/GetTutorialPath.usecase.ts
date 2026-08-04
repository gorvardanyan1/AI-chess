import { ILevelRepository } from '../../../domain/repositories/ILevelRepository';
import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { IPuzzleProgressRepository } from '../../../domain/repositories/IPuzzleProgressRepository';
import { LocalizedText } from '../../../domain/entities/LocalizedText';
import { PuzzleDifficulty, PuzzleGoal } from '../../../domain/entities/Puzzle.entity';

/** A puzzle as a learner sees it — no solution, and locked entries carry only
 * enough to render a placeholder. */
export interface TutorialPuzzleDTO {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  goal: PuzzleGoal;
  difficulty: PuzzleDifficulty;
  order: number;
  solverColor: 'white' | 'black';
  moveCount: number;
  isSolved: boolean;
  isUnlocked: boolean;
  /** Only present once unlocked; the position would otherwise leak ahead. */
  fen?: string;
  /** The final position, sent only for puzzles already solved, so reopening one
   * shows how it ended instead of resetting to the start. */
  solvedFen?: string;
  hasHint: boolean;
}

export interface TutorialLevelDTO {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  order: number;
  puzzles: TutorialPuzzleDTO[];
  solvedCount: number;
  puzzleCount: number;
  isUnlocked: boolean;
  isComplete: boolean;
}

export interface TutorialPathDTO {
  levels: TutorialLevelDTO[];
  totalSolved: number;
  totalPuzzles: number;
}

/**
 * Builds the learner's whole tutorial path with unlock state resolved
 * server-side. Two rules drive it:
 *   - a level unlocks when every previous level is complete;
 *   - within an unlocked level, a puzzle unlocks when the one before it is
 *     solved (the first is always open).
 * Locked puzzles are returned without their FEN so a learner can't read ahead
 * by inspecting the response.
 */
export class GetTutorialPathUseCase {
  constructor(
    private levelRepository: ILevelRepository,
    private puzzleRepository: IPuzzleRepository,
    private progressRepository: IPuzzleProgressRepository
  ) {}

  async execute(userId: string): Promise<TutorialPathDTO> {
    const levels = await this.levelRepository.findAll({ publishedOnly: true });
    const progress = await this.progressRepository.findByUser(userId);
    const solvedIds = new Set(progress.map((p) => p.puzzleId));

    const result: TutorialLevelDTO[] = [];
    let previousLevelsComplete = true;
    let totalSolved = 0;
    let totalPuzzles = 0;

    for (const level of levels) {
      const { puzzles } = await this.puzzleRepository.findAll(1, 200, {
        levelId: level.id!,
        isPublished: true,
      });
      const ordered = [...puzzles].sort((a, b) => a.order - b.order);

      const levelUnlocked = previousLevelsComplete;
      let previousSolved = true;
      let solvedCount = 0;

      const puzzleDtos: TutorialPuzzleDTO[] = ordered.map((puzzle) => {
        const isSolved = solvedIds.has(puzzle.id!);
        // The first puzzle of an unlocked level is always available; the rest
        // wait on the puzzle before them.
        const isUnlocked = levelUnlocked && previousSolved;
        previousSolved = isSolved;
        if (isSolved) solvedCount += 1;

        return {
          id: puzzle.id!,
          title: puzzle.title,
          description: puzzle.description,
          goal: puzzle.goal,
          difficulty: puzzle.difficulty,
          order: puzzle.order,
          solverColor: puzzle.solverColor,
          moveCount: Math.ceil(puzzle.solutionLength / 2),
          isSolved,
          isUnlocked,
          fen: isUnlocked ? puzzle.fen : undefined,
          // Replaying the stored line is only a solution leak for a puzzle the
          // learner has already finished, so it is gated on isSolved.
          solvedFen: isSolved ? puzzle.fenAfter(puzzle.solutionLength) : undefined,
          hasHint: Object.keys(puzzle.hint).length > 0,
        };
      });

      const isComplete = ordered.length > 0 && solvedCount === ordered.length;

      result.push({
        id: level.id!,
        title: level.title,
        description: level.description,
        order: level.order,
        puzzles: puzzleDtos,
        solvedCount,
        puzzleCount: ordered.length,
        isUnlocked: levelUnlocked,
        isComplete,
      });

      totalSolved += solvedCount;
      totalPuzzles += ordered.length;

      // An empty level would otherwise never be "complete" and would block the
      // whole path behind it.
      previousLevelsComplete = previousLevelsComplete && (isComplete || ordered.length === 0);
    }

    return { levels: result, totalSolved, totalPuzzles };
  }
}
