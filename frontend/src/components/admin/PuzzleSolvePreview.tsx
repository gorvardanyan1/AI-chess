import { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { X, RotateCcw, Lightbulb, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChessBoard } from '../chess/ChessBoard';
import type { PuzzleMoveInput } from '../../types/puzzle.types';

interface PuzzleSolvePreviewProps {
  startFen: string;
  solution: PuzzleMoveInput[];
  hint?: string;
  onClose: () => void;
}

/**
 * Lets the admin solve a puzzle exactly as a learner would, before saving it.
 * Because a draft has no id yet, this mirrors the backend's rule (match the
 * expected move, then auto-play the scripted reply) client-side. The saved
 * puzzle is still validated server-side when a real player solves it.
 */
export function PuzzleSolvePreview({ startFen, solution, hint, onClose }: PuzzleSolvePreviewProps) {
  const { t } = useTranslation();
  const [plyIndex, setPlyIndex] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'wrong' | 'right' | 'solved'>('idle');
  const [showHint, setShowHint] = useState(false);

  const fen = useMemo(() => {
    const chess = new Chess(startFen);
    for (const move of solution.slice(0, plyIndex)) {
      chess.move({ from: move.from, to: move.to, promotion: move.promotion });
    }
    return chess.fen();
  }, [startFen, solution, plyIndex]);

  const solved = plyIndex >= solution.length;

  function handleMove(from: string, to: string, promotion?: string) {
    if (solved) return;

    const expected = solution[plyIndex];
    const matches =
      expected.from === from &&
      expected.to === to &&
      (!expected.promotion || expected.promotion === promotion);

    if (!matches) {
      setFeedback('wrong');
      return;
    }

    // Correct: advance past the solver's move and any scripted reply.
    const afterSolver = plyIndex + 1;
    if (afterSolver >= solution.length) {
      setPlyIndex(afterSolver);
      setFeedback('solved');
      return;
    }
    setPlyIndex(afterSolver + 1);
    setFeedback('right');
  }

  function reset() {
    setPlyIndex(0);
    setFeedback('idle');
    setShowHint(false);
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/90 backdrop-blur-sm" onClick={onClose} />

      <div className="relative glass-card rounded-3xl max-w-4xl w-full my-8 p-7 animate-scale-in">
        <header className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-1">{t('puzzles.preview')}</p>
            <h2 className="font-serif text-2xl font-semibold text-ink-50">{t('puzzles.testSolve')}</h2>
          </div>
          <button
            onClick={onClose}
            title={t('common.close')}
            className="w-9 h-9 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:bg-ink-800/60 hover:text-ink-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* The board sizes itself from the viewport and won't shrink, so it
              must not be a flex item that the sidebar competes with. */}
          <div className="shrink-0 mx-auto lg:mx-0">
            <ChessBoard
              fen={fen}
              orientation={startFen.split(' ')[1] === 'b' ? 'black' : 'white'}
              interactive={!solved}
              onMove={handleMove}
              maxSquarePx={58}
            />
          </div>

          <div className="w-full lg:w-56 shrink-0 space-y-4">
            <div className="text-sm text-ink-300">
              {t('puzzles.progress', {
                done: Math.ceil(plyIndex / 2),
                total: Math.ceil(solution.length / 2),
              })}
            </div>

            {feedback === 'solved' && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-300 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {t('puzzles.solvedMessage')}
              </div>
            )}
            {feedback === 'right' && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-300 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {t('puzzles.correctKeepGoing')}
              </div>
            )}
            {feedback === 'wrong' && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-300 text-sm">
                <XCircle className="w-4 h-4 shrink-0" />
                {t('puzzles.wrongMove')}
              </div>
            )}

            {hint && (
              <div>
                {showHint ? (
                  <p className="px-4 py-3 rounded-xl bg-accent-500/10 border border-accent-400/30 text-accent-200 text-sm">
                    {hint}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="btn-ghost w-full px-3 py-2.5 text-xs flex items-center justify-center gap-2 text-center"
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    {t('puzzles.showHint')}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={reset}
              className="btn-ghost w-full px-3 py-2.5 text-xs flex items-center justify-center gap-2 text-center"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              {t('puzzles.restart')}
            </button>

            <p className="text-xs text-ink-500 leading-relaxed">{t('puzzles.previewNote')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
