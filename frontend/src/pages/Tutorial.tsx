import { useCallback, useEffect, useState } from 'react';
import {
  Lock, Check, Loader2, Trophy, Play, RotateCcw, X, GraduationCap, ChevronRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../services/api.service';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PuzzleSolver } from '../components/tutorial/PuzzleSolver';
import {
  resolveLocalized,
  type TutorialLevel,
  type TutorialPath,
  type TutorialPuzzle,
} from '../types/puzzle.types';

const DIFFICULTY_STYLES: Record<string, string> = {
  beginner: 'text-sage-400 border-sage-500/50 bg-sage-500/10',
  intermediate: 'text-accent-300 border-accent-400/50 bg-accent-500/10',
  advanced: 'text-amber-300 border-amber-400/50 bg-amber-400/10',
  expert: 'text-crimson-300 border-crimson-500/50 bg-crimson-500/10',
};

export function Tutorial() {
  const { t, i18n } = useTranslation();
  const [path, setPath] = useState<TutorialPath | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const loadPath = useCallback(async () => {
    try {
      const response = await apiService.getTutorialPath();
      if (response.success && response.data) setPath(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('tutorial.failedToLoad'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadPath();
  }, [loadPath]);

  async function handleReset() {
    setConfirmReset(false);
    try {
      await apiService.resetTutorialProgress();
      setActiveId(null);
      await loadPath();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('tutorial.failedToReset'));
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-24 pb-20">
        <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
          {t('tutorial.loading')}
        </div>
      </div>
    );
  }

  // Flatten in path order so "next puzzle" can cross a level boundary.
  const ordered: { puzzle: TutorialPuzzle; level: TutorialLevel }[] =
    path?.levels.flatMap((level) => level.puzzles.map((puzzle) => ({ puzzle, level }))) ?? [];

  const activeIndex = ordered.findIndex((entry) => entry.puzzle.id === activeId);
  const active = activeIndex >= 0 ? ordered[activeIndex] : null;
  const nextEntry = activeIndex >= 0 ? ordered[activeIndex + 1] : undefined;

  if (active) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-24 pb-20">
        <PuzzleSolver
          key={active.puzzle.id}
          puzzle={active.puzzle}
          level={active.level}
          hasNext={Boolean(nextEntry)}
          onSolved={() => void loadPath()}
          onBack={() => setActiveId(null)}
          onNext={() => {
            // The refreshed path is what unlocks the next puzzle, so re-read it
            // before moving on rather than trusting the stale entry.
            void loadPath().then(() => setActiveId(nextEntry?.puzzle.id ?? null));
          }}
        />
      </div>
    );
  }

  const allDone = path !== null && path.totalPuzzles > 0 && path.totalSolved === path.totalPuzzles;
  const percent = path && path.totalPuzzles > 0 ? Math.round((path.totalSolved / path.totalPuzzles) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-24 pb-20">
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">{t('puzzles.tutorial')}</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink-50">{t('tutorial.title')}</h1>
        <p className="text-ink-400 mt-2 max-w-2xl">{t('tutorial.subtitle')}</p>
      </header>

      {error && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-6">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-crimson-300 hover:text-crimson-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {path && path.totalPuzzles > 0 && (
        <div className="glass-card rounded-2xl p-5 mb-8 flex flex-wrap items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-accent-500/15 flex items-center justify-center shrink-0">
            {allDone ? (
              <Trophy className="w-6 h-6 text-accent-400" />
            ) : (
              <GraduationCap className="w-6 h-6 text-accent-400" />
            )}
          </div>

          <div className="flex-1 min-w-[200px]">
            <p className="text-sm text-ink-200 font-semibold mb-2">
              {allDone
                ? t('tutorial.allComplete')
                : t('tutorial.progress', { done: path.totalSolved, total: path.totalPuzzles })}
            </p>
            <div
              className="h-2 rounded-full bg-ink-800 overflow-hidden"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('tutorial.progressLabel')}
            >
              <div
                className="h-full bg-gradient-to-r from-accent-400 to-accent-500 transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {path.totalSolved > 0 && (
            <button
              onClick={() => setConfirmReset(true)}
              className="btn-ghost px-4 py-2 text-xs inline-flex items-center gap-2 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('tutorial.reset')}
            </button>
          )}
        </div>
      )}

      {!path || path.levels.length === 0 ? (
        <div className="glass-card rounded-2xl py-20 flex flex-col items-center gap-3 text-ink-400">
          <GraduationCap className="w-9 h-9 text-ink-600" />
          <p>{t('tutorial.noLevels')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {path.levels.map((level, levelIndex) => (
            <section
              key={level.id}
              className={`glass-card rounded-2xl p-6 animate-fade-up ${level.isUnlocked ? '' : 'opacity-60'}`}
              style={{ animationDelay: `${0.05 * levelIndex}s` }}
            >
              <header className="flex flex-wrap items-center gap-4 mb-5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-mono font-bold ${
                    level.isComplete
                      ? 'bg-sage-500/20 text-sage-300'
                      : level.isUnlocked
                        ? 'bg-accent-500/15 text-accent-300'
                        : 'bg-ink-800 text-ink-500'
                  }`}
                >
                  {level.isComplete ? <Check className="w-5 h-5" /> : level.isUnlocked ? level.order : <Lock className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-[200px]">
                  <h2 className="font-serif text-xl font-semibold text-ink-50">
                    {resolveLocalized(level.title, i18n.language)}
                  </h2>
                  {resolveLocalized(level.description, i18n.language) && (
                    <p className="text-sm text-ink-400 mt-0.5">
                      {resolveLocalized(level.description, i18n.language)}
                    </p>
                  )}
                </div>

                <span className="font-mono text-sm text-ink-400 shrink-0">
                  {level.solvedCount}/{level.puzzleCount}
                </span>
              </header>

              {!level.isUnlocked ? (
                <p className="text-sm text-ink-500 inline-flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" />
                  {t('tutorial.levelLocked')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {level.puzzles.map((puzzle) => {
                    const clickable = puzzle.isUnlocked;

                    return (
                      <li key={puzzle.id}>
                        <button
                          type="button"
                          disabled={!clickable}
                          onClick={() => setActiveId(puzzle.id)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${
                            clickable
                              ? 'glass hover:border-accent-400/60 hover:-translate-y-0.5 cursor-pointer'
                              : 'bg-ink-900/30 border border-ink-800/60 cursor-not-allowed'
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              puzzle.isSolved
                                ? 'bg-sage-500/20 text-sage-300'
                                : clickable
                                  ? 'bg-accent-500/15 text-accent-300'
                                  : 'bg-ink-800 text-ink-600'
                            }`}
                          >
                            {puzzle.isSolved ? (
                              <Check className="w-4 h-4" />
                            ) : clickable ? (
                              <Play className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </span>

                          <span className="flex-1 min-w-0">
                            <span
                              className={`block font-medium truncate ${clickable ? 'text-ink-100' : 'text-ink-500'}`}
                            >
                              {clickable
                                ? resolveLocalized(puzzle.title, i18n.language)
                                : t('tutorial.lockedPuzzle')}
                            </span>
                            {clickable && (
                              <span className="block text-xs text-ink-500 mt-0.5">
                                {t('tutorial.movesToFind')}: {puzzle.moveCount}
                              </span>
                            )}
                          </span>

                          {clickable && (
                            <span
                              className={`hidden sm:inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border shrink-0 ${
                                DIFFICULTY_STYLES[puzzle.difficulty]
                              }`}
                            >
                              {t(`puzzles.difficulty_${puzzle.difficulty}`)}
                            </span>
                          )}

                          {clickable && <ChevronRight className="w-4 h-4 text-ink-500 shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {confirmReset && (
        <ConfirmDialog
          destructive
          title={t('tutorial.resetConfirmTitle')}
          message={t('tutorial.resetConfirm')}
          confirmLabel={t('tutorial.reset')}
          onConfirm={() => void handleReset()}
          onCancel={() => setConfirmReset(false)}
        />
      )}
    </div>
  );
}
