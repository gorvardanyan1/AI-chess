import { useMemo } from 'react';
import { Chess } from 'chess.js';
import { Undo2, Trash2, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChessBoard } from './ChessBoard';
import type { PuzzleMoveInput } from '../../types/puzzle.types';

interface SolutionRecorderProps {
  startFen: string;
  moves: PuzzleMoveInput[];
  onChange: (moves: PuzzleMoveInput[]) => void;
}

/**
 * Lets an admin record the winning line by playing it on the board. Moves
 * alternate: even plies are the solver's, odd plies the opponent's scripted
 * reply — the same convention the backend validates against.
 */
export function SolutionRecorder({ startFen, moves, onChange }: SolutionRecorderProps) {
  const { t } = useTranslation();

  // Replay the recorded line so the board shows the current position and we
  // can render SAN. A line that no longer fits the position (because the
  // position was edited underneath it) surfaces as an error instead of throwing.
  const { fen, sanList, replayError } = useMemo(() => {
    const san: string[] = [];
    try {
      const chess = new Chess(startFen);
      for (const move of moves) {
        const applied = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
        if (!applied) throw new Error('illegal');
        san.push(applied.san);
      }
      return { fen: chess.fen(), sanList: san, replayError: false };
    } catch {
      return { fen: startFen, sanList: san, replayError: true };
    }
  }, [startFen, moves]);

  const solverToMove = moves.length % 2 === 0;
  // A complete line ends on the solver's move, i.e. an odd number of plies.
  const isComplete = moves.length > 0 && moves.length % 2 === 1;

  function handleMove(from: string, to: string, promotion?: string) {
    onChange([...moves, { from, to, promotion }]);
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* The board sizes itself from the viewport and won't shrink, so it must
          not be a flex item the side panel competes with for width. */}
      <div className="shrink-0 mx-auto lg:mx-0">
        <ChessBoard
          fen={fen}
          orientation={startFen.split(' ')[1] === 'b' ? 'black' : 'white'}
          interactive={!replayError}
          onMove={handleMove}
          maxSquarePx={58}
        />
      </div>

      <div className="w-full lg:w-56 shrink-0 space-y-4">
        {replayError ? (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-300 text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{t('puzzles.lineNoLongerValid')}</span>
          </div>
        ) : (
          <div
            className={`px-4 py-3 rounded-xl border text-sm ${
              solverToMove
                ? 'bg-accent-500/10 border-accent-400/40 text-accent-200'
                : 'bg-ink-800/40 border-ink-700 text-ink-300'
            }`}
          >
            {solverToMove ? t('puzzles.recordSolverMove') : t('puzzles.recordOpponentReply')}
          </div>
        )}

        <div>
          <p className="text-xs uppercase tracking-wider text-ink-400 mb-2">
            {t('puzzles.solutionLine')} ({moves.length})
          </p>

          {moves.length === 0 ? (
            <p className="text-sm text-ink-500">{t('puzzles.noMovesRecorded')}</p>
          ) : (
            <ol className="space-y-1.5">
              {moves.map((move, index) => (
                <li
                  key={`${index}-${move.from}${move.to}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="font-mono text-xs text-ink-500 w-6 shrink-0">{index + 1}.</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold shrink-0 ${
                      index % 2 === 0
                        ? 'bg-accent-500/15 text-accent-300'
                        : 'bg-ink-700/50 text-ink-400'
                    }`}
                  >
                    {index % 2 === 0 ? t('puzzles.solver') : t('puzzles.opponent')}
                  </span>
                  <span className="font-mono text-ink-100">
                    {sanList[index] ?? `${move.from}-${move.to}`}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {!isComplete && moves.length > 0 && !replayError && (
          <p className="text-xs text-amber-300/90">{t('puzzles.mustEndOnSolverMove')}</p>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onChange(moves.slice(0, -1))}
            disabled={moves.length === 0}
            className="btn-ghost w-full px-3 py-2.5 text-xs flex items-center justify-center gap-2 text-center disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            {t('puzzles.undoMove')}
          </button>
          <button
            type="button"
            onClick={() => onChange([])}
            disabled={moves.length === 0}
            className="btn-ghost w-full px-3 py-2.5 text-xs flex items-center justify-center gap-2 text-center disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            {t('puzzles.clearLine')}
          </button>
        </div>
      </div>
    </div>
  );
}
