import { IPuzzleRepository } from '../../../domain/repositories/IPuzzleRepository';
import { IPuzzleProgressRepository } from '../../../domain/repositories/IPuzzleProgressRepository';
import { ILevelRepository } from '../../../domain/repositories/ILevelRepository';
import { PuzzleProgress } from '../../../domain/entities/PuzzleProgress.entity';
import { PuzzleSolutionMove } from '../../../domain/entities/Puzzle.entity';
import { GetTutorialPathUseCase } from './GetTutorialPath.usecase';

export interface SolveMoveDTO {
  plyIndex: number;
  from: string;
  to: string;
  promotion?: string;
  /** Whether the learner revealed the hint before this move. */
  hintUsed?: boolean;
}

export interface SolveMoveResultDTO {
  correct: boolean;
  solved: boolean;
  opponentMove?: PuzzleSolutionMove;
  fen: string;
  nextPlyIndex: number;
  message?: string;
  /** Set when finishing this puzzle opened the next one or the next level. */
  unlockedNextPuzzle?: boolean;
  unlockedNextLevel?: boolean;
}

/**
 * Validates a learner's move against the stored line and records progress when
 * the puzzle is completed. Unlike the admin preview this checks the puzzle is
 * actually reachable first, so progress can't be forged by POSTing a puzzle id
 * the learner hasn't unlocked.
 */
export class SolveTutorialPuzzleUseCase {
  constructor(
    private puzzleRepository: IPuzzleRepository,
    private progressRepository: IPuzzleProgressRepository,
    private levelRepository: ILevelRepository
  ) {}

  async execute(userId: string, puzzleId: string, dto: SolveMoveDTO): Promise<SolveMoveResultDTO> {
    const puzzle = await this.puzzleRepository.findById(puzzleId);
    if (!puzzle || !puzzle.isPublished || !puzzle.levelId) {
      throw new Error('Puzzle not found');
    }

    // Recompute the path rather than trusting the client's claim about which
    // puzzle it is on.
    const path = await new GetTutorialPathUseCase(
      this.levelRepository,
      this.puzzleRepository,
      this.progressRepository
    ).execute(userId);

    const levelIndex = path.levels.findIndex((l) => l.id === puzzle.levelId);
    const entry = path.levels[levelIndex]?.puzzles.find((p) => p.id === puzzleId);
    if (!entry?.isUnlocked) {
      throw new Error('This puzzle is locked. Finish the earlier ones first.');
    }

    const plyIndex = Number.isInteger(dto.plyIndex) ? dto.plyIndex : 0;
    if (plyIndex < 0 || plyIndex >= puzzle.solutionLength || plyIndex % 2 !== 0) {
      throw new Error('Invalid puzzle progress');
    }

    const expected = puzzle.expectedMoveAt(plyIndex);
    if (!expected) {
      throw new Error('Invalid puzzle progress');
    }

    const matches =
      expected.from === dto.from &&
      expected.to === dto.to &&
      (!expected.promotion || expected.promotion === dto.promotion);

    if (!matches) {
      return {
        correct: false,
        solved: false,
        fen: puzzle.fenAfter(plyIndex),
        nextPlyIndex: plyIndex,
        message: 'Not the move — try again',
      };
    }

    const afterSolverMove = plyIndex + 1;

    if (afterSolverMove >= puzzle.solutionLength) {
      await this.progressRepository.record(
        PuzzleProgress.create({
          userId,
          puzzleId,
          levelId: puzzle.levelId,
          attempts: 0,
          hintUsed: dto.hintUsed ?? false,
        })
      );

      // Report what this solve opened up, so the UI can celebrate correctly.
      const level = path.levels[levelIndex];
      const wasLastInLevel = level.puzzles[level.puzzles.length - 1]?.id === puzzleId;
      const solvedNow = level.solvedCount + (entry.isSolved ? 0 : 1);
      const levelNowComplete = solvedNow === level.puzzleCount;

      return {
        correct: true,
        solved: true,
        fen: puzzle.fenAfter(afterSolverMove),
        nextPlyIndex: afterSolverMove,
        message: 'Solved',
        unlockedNextPuzzle: !wasLastInLevel,
        unlockedNextLevel: levelNowComplete && levelIndex < path.levels.length - 1,
      };
    }

    const opponentMove = puzzle.expectedMoveAt(afterSolverMove);
    const afterReply = afterSolverMove + 1;

    return {
      correct: true,
      solved: false,
      opponentMove,
      fen: puzzle.fenAfter(afterReply),
      nextPlyIndex: afterReply,
    };
  }
}
