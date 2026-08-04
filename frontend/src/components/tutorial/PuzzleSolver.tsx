import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft, ArrowRight, CheckCircle2, XCircle, Lightbulb, RotateCcw, Loader2, Trophy,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChessBoard } from '../chess/ChessBoard';
import { apiService } from '../../services/api.service';
import { resolveLocalized, type TutorialLevel, type TutorialPuzzle } from '../../types/puzzle.types';

interface PuzzleSolverProps {
  puzzle: TutorialPuzzle;
  level: TutorialLevel;
  /** Called after a solve so the parent can refresh unlock state. */
  onSolved: () => void;
  onBack: () => void;
  onNext: () => void;
  /** The next puzzle in the path, if this isn't the last one. */
  hasNext: boolean;
}

type Feedback =
  | { kind: 'idle' }
  | { kind: 'wrong' }
  | { kind: 'right' }
  | { kind: 'solved'; unlockedNextLevel: boolean };

export function PuzzleSolver({ puzzle, level, onSolved, onBack, onNext, hasNext }: PuzzleSolverProps) {
  const { t, i18n } = useTranslation();

  const startFen = puzzle.fen ?? '';
  // A puzzle solved earlier reopens on the position it was won in, not the
  // start, so the board matches the "Solved!" panel beside it.
  const [fen, setFen] = useState(puzzle.isSolved ? (puzzle.solvedFen ?? startFen) : startFen);
  const [plyIndex, setPlyIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(
    // A puzzle already solved in a previous session opens in its solved state.
    puzzle.isSolved ? { kind: 'solved', unlockedNextLevel: false } : { kind: 'idle' }
  );
  const [showHint, setShowHint] = useState(false);
  const [hintText, setHintText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | undefined>();

  // Switching puzzles must reset every bit of per-puzzle state, or the new
  // board inherits the previous puzzle's progress and feedback.
  useEffect(() => {
    setFen(puzzle.isSolved ? (puzzle.solvedFen ?? puzzle.fen ?? '') : (puzzle.fen ?? ''));
    setPlyIndex(0);
    setFeedback(puzzle.isSolved ? { kind: 'solved', unlockedNextLevel: false } : { kind: 'idle' });
    setShowHint(false);
    setHintText('');
    setError('');
    setAttempts(0);
    setLastMove(undefined);
  }, [puzzle.id, puzzle.fen, puzzle.isSolved, puzzle.solvedFen]);

  const solved = feedback.kind === 'solved';
  const orientation = puzzle.solverColor;

  // The learner only moves on their own turn; between their move and the
  // opponent's scripted reply the board is briefly read-only.
  const isMyTurn = useMemo(() => {
    if (!fen || solved) return false;
    try {
      const turn = new Chess(fen).turn();
      return (turn === 'w' ? 'white' : 'black') === orientation;
    } catch {
      return false;
    }
  }, [fen, solved, orientation]);

  async function handleMove(from: string, to: string, promotion?: string) {
    if (isSubmitting || solved) return;

    setIsSubmitting(true);
    setError('');

    try {
      const response = await apiService.submitTutorialMove(
        puzzle.id,
        plyIndex,
        from,
        to,
        promotion,
        showHint
      );

      if (!response.success || !response.data) {
        setError(response.message || t('tutorial.moveFailed'));
        return;
      }

      const result = response.data;

      if (!result.correct) {
        setAttempts((a) => a + 1);
        setFeedback({ kind: 'wrong' });
        // The server returns the position unchanged, so the board simply
        // stays put and the learner can try again.
        setFen(result.fen);
        return;
      }

      setLastMove({ from, to });
      setFen(result.fen);
      setPlyIndex(result.nextPlyIndex);

      if (result.solved) {
        setFeedback({ kind: 'solved', unlockedNextLevel: Boolean(result.unlockedNextLevel) });
        onSolved();
      } else {
        setFeedback({ kind: 'right' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('tutorial.moveFailed'));
    } finally {
      setIsSubmitting(false);
    }
  }

  function restart() {
    setFen(startFen);
    setPlyIndex(0);
    setFeedback({ kind: 'idle' });
    setShowHint(false);
    setError('');
    setLastMove(undefined);
  }

  /** The hint text is not in the path payload, so it is fetched on demand. */
  async function revealHint() {
    setShowHint(true);
    if (hintText) return;
    try {
      const response = await apiService.getTutorialHint(puzzle.id);
      if (response.success && response.data) {
        setHintText(resolveLocalized(response.data.hint, i18n.language));
      }
    } catch {
      setHintText('');
    }
  }

  const description = resolveLocalized(puzzle.description, i18n.language);

  return (
    <div>
      <header className="mb-6">
        <button
          onClick={onBack}
          className="btn-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1.5 mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          {t('tutorial.backToPath')}
        </button>

        <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">
          {resolveLocalized(level.title, i18n.language)}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-50">
          {resolveLocalized(puzzle.title, i18n.language)}
        </h1>
        {description && <p className="text-ink-400 mt-2 max-w-2xl">{description}</p>}
      </header>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="shrink-0 mx-auto lg:mx-0">
          <ChessBoard
            fen={fen}
            orientation={orientation}
            interactive={isMyTurn && !isSubmitting}
            lastMove={lastMove}
            onMove={(from, to, promotion) => void handleMove(from, to, promotion)}
            maxSquarePx={64}
          />
        </div>

        <aside className="w-full lg:w-64 shrink-0 space-y-4">
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-400">{t('tutorial.yourSide')}</span>
              <span className="text-ink-100 font-semibold">
                {orientation === 'white' ? t('play.white') : t('play.black')}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-400">{t('tutorial.movesToFind')}</span>
              <span className="font-mono text-ink-100">{puzzle.moveCount}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-400">{t('puzzles.goal')}</span>
              <span className="text-ink-100">{t(`puzzles.goal_${puzzle.goal}`)}</span>
            </div>
            {attempts > 0 && !solved && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-400">{t('tutorial.attempts')}</span>
                <span className="font-mono text-ink-300">{attempts}</span>
              </div>
            )}
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-300 text-sm">
              {error}
            </div>
          )}

          {feedback.kind === 'solved' && (
            <div className="px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-300 text-sm space-y-2">
              <p className="inline-flex items-center gap-2 font-semibold">
                <Trophy className="w-4 h-4 shrink-0" />
                {t('tutorial.solved')}
              </p>
              {feedback.unlockedNextLevel && (
                <p className="text-accent-300">{t('tutorial.levelUnlocked')}</p>
              )}
            </div>
          )}

          {feedback.kind === 'right' && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-300 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {t('puzzles.correctKeepGoing')}
            </div>
          )}

          {feedback.kind === 'wrong' && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-300 text-sm">
              <XCircle className="w-4 h-4 shrink-0" />
              {t('puzzles.wrongMove')}
            </div>
          )}

          {isSubmitting && (
            <div className="flex items-center gap-2.5 px-4 py-3 text-ink-400 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t('common.pleaseWait')}
            </div>
          )}

          {puzzle.hasHint && !solved && (
            showHint ? (
              <p className="px-4 py-3 rounded-xl bg-accent-500/10 border border-accent-400/30 text-accent-200 text-sm">
                {hintText || t('common.loading')}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => void revealHint()}
                className="btn-ghost w-full px-3 py-2.5 text-xs flex items-center justify-center gap-2"
              >
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                {t('puzzles.showHint')}
              </button>
            )
          )}

          {/* Primary action first, replay underneath it — a solved puzzle can
              still be played again from the start. */}
          {solved &&
            (hasNext ? (
              <button
                type="button"
                onClick={onNext}
                className="btn-gold w-full px-4 py-3 text-sm flex items-center justify-center gap-2"
              >
                {t('tutorial.nextPuzzle')}
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onBack}
                className="btn-gold w-full px-4 py-3 text-sm flex items-center justify-center gap-2"
              >
                {t('tutorial.backToPath')}
              </button>
            ))}

          <button
            type="button"
            onClick={restart}
            className="btn-ghost w-full px-3 py-2.5 text-xs flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            {t('puzzles.restart')}
          </button>
        </aside>
      </div>
    </div>
  );
}
