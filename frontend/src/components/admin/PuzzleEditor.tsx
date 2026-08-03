import { useState, useEffect } from 'react';
import { X, Save, Layers, ListOrdered, PlayCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BoardEditor } from '../chess/BoardEditor';
import { describeFenProblem, EMPTY_FEN } from '../chess/boardEditorFen';
import { SolutionRecorder } from '../chess/SolutionRecorder';
import { PuzzleSolvePreview } from './PuzzleSolvePreview';
import { Select } from '../Select';
import { apiService } from '../../services/api.service';
import { LocalizedField } from './LocalizedField';
import {
  PUZZLE_DIFFICULTIES,
  PUZZLE_GOALS,
  resolveLocalized,
  type Level,
  type LocalizedText,
  type Puzzle,
  type PuzzleDifficulty,
  type PuzzleGoal,
  type PuzzleMoveInput,
  type SavePuzzleRequest,
} from '../../types/puzzle.types';

interface PuzzleEditorProps {
  /** Existing puzzle to edit, or null to create a new one. */
  puzzle: Puzzle | null;
  onSave: (data: SavePuzzleRequest) => Promise<void>;
  onClose: () => void;
}

type Step = 'position' | 'solution' | 'details';

export function PuzzleEditor({ puzzle, onSave, onClose }: PuzzleEditorProps) {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState<Step>('position');

  const [title, setTitle] = useState<LocalizedText>(puzzle?.title ?? {});
  const [description, setDescription] = useState<LocalizedText>(puzzle?.description ?? {});
  const [fen, setFen] = useState(puzzle?.fen ?? EMPTY_FEN);
  const [solution, setSolution] = useState<PuzzleMoveInput[]>(
    puzzle?.solution.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion })) ?? []
  );
  const [goal, setGoal] = useState<PuzzleGoal>(puzzle?.goal ?? 'best_move');
  const [difficulty, setDifficulty] = useState<PuzzleDifficulty>(puzzle?.difficulty ?? 'beginner');
  const [hint, setHint] = useState<LocalizedText>(puzzle?.hint ?? {});
  const [levelId, setLevelId] = useState(puzzle?.levelId ?? '');
  const [levels, setLevels] = useState<Level[]>([]);
  const [isPublished, setIsPublished] = useState(puzzle?.isPublished ?? false);

  // A puzzle is only reachable by learners once it sits inside a level, so the
  // editor loads the list up front rather than making that a separate trip.
  useEffect(() => {
    void (async () => {
      try {
        const response = await apiService.getLevels();
        if (response.success && response.data) setLevels(response.data);
      } catch {
        // Non-fatal: the puzzle can still be saved unassigned.
      }
    })();
  }, []);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [isPreviewing, setIsPreviewing] = useState(false);

  const fenProblem = describeFenProblem(fen, t);
  // The backend enforces this too; checking here keeps the admin from making a
  // round trip to learn the line is unusable.
  const solutionComplete = solution.length > 0 && solution.length % 2 === 1;
  // English is the fallback every other locale falls back to, so it's the one
  // translation a puzzle cannot ship without.
  const hasEnglishTitle = Boolean(title.en?.trim());
  const canSave = !fenProblem && solutionComplete && hasEnglishTitle;

  async function handleSubmit() {
    if (!canSave) return;
    setIsSaving(true);
    setError('');

    try {
      await onSave({
        title,
        description,
        fen,
        solution,
        goal,
        difficulty,
        hint,
        levelId: levelId || undefined,
        isPublished,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('puzzles.failedToSave'));
      setIsSaving(false);
    }
  }

  const steps: { id: Step; label: string; icon: typeof Layers }[] = [
    { id: 'position', label: t('puzzles.stepPosition'), icon: Layers },
    { id: 'solution', label: t('puzzles.stepSolution'), icon: ListOrdered },
    { id: 'details', label: t('puzzles.stepDetails'), icon: Save },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/85 backdrop-blur-sm" onClick={onClose} />

      <div className="relative glass-card rounded-3xl max-w-5xl w-full my-8 animate-scale-in">
        <header className="flex items-center justify-between gap-4 px-7 py-5 border-b border-ink-800/60">
          <h2 className="font-serif text-2xl font-semibold text-ink-50">
            {puzzle ? t('puzzles.editPuzzle') : t('puzzles.newPuzzle')}
          </h2>
          <button
            onClick={onClose}
            title={t('common.close')}
            className="w-9 h-9 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:bg-ink-800/60 hover:text-ink-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <nav className="flex gap-2 px-7 pt-5 overflow-x-auto">
          {steps.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-all duration-200 ${
                step === s.id
                  ? 'bg-accent-500/15 text-accent-300'
                  : 'text-ink-400 hover:text-ink-100 hover:bg-ink-800/40'
              }`}
            >
              <s.icon className="w-4 h-4" />
              {s.label}
            </button>
          ))}
        </nav>

        <div className="px-7 py-6">
          {error && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-5">
              <span>{error}</span>
              <button onClick={() => setError('')} className="text-crimson-300 hover:text-crimson-100">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'position' && (
            <>
              <p className="text-sm text-ink-400 mb-5">{t('puzzles.positionIntro')}</p>
              <BoardEditor fen={fen} onChange={setFen} />
              {fenProblem && (
                <p className="mt-4 text-sm text-crimson-300">{fenProblem}</p>
              )}
            </>
          )}

          {step === 'solution' && (
            <>
              <p className="text-sm text-ink-400 mb-5">{t('puzzles.solutionIntro')}</p>
              {fenProblem ? (
                <p className="text-sm text-crimson-300">{t('puzzles.fixPositionFirst')}</p>
              ) : (
                <SolutionRecorder startFen={fen} moves={solution} onChange={setSolution} />
              )}
            </>
          )}

          {step === 'details' && (
            <div className="space-y-5 max-w-xl">
              <LocalizedField
                id="puzzleTitle"
                required
                label={t('puzzles.title')}
                value={title}
                onChange={setTitle}
                maxLength={120}
                placeholder={t('puzzles.titlePlaceholder')}
              />

              <LocalizedField
                id="puzzleDesc"
                multiline
                label={t('puzzles.description')}
                value={description}
                onChange={setDescription}
                maxLength={1000}
                placeholder={t('puzzles.descriptionPlaceholder')}
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="puzzleGoal" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                    {t('puzzles.goal')}
                  </label>
                  <Select
                    id="puzzleGoal"
                    value={goal}
                    onChange={setGoal}
                    ariaLabel={t('puzzles.goal')}
                    options={PUZZLE_GOALS.map((g) => ({ value: g, label: t(`puzzles.goal_${g}`) }))}
                  />
                </div>

                <div>
                  <label htmlFor="puzzleDifficulty" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                    {t('puzzles.difficulty')}
                  </label>
                  <Select
                    id="puzzleDifficulty"
                    value={difficulty}
                    onChange={setDifficulty}
                    ariaLabel={t('puzzles.difficulty')}
                    options={PUZZLE_DIFFICULTIES.map((d) => ({
                      value: d,
                      label: t(`puzzles.difficulty_${d}`),
                    }))}
                  />
                </div>
              </div>

              <LocalizedField
                id="puzzleHint"
                label={t('puzzles.hint')}
                value={hint}
                onChange={setHint}
                maxLength={300}
                placeholder={t('puzzles.hintPlaceholder')}
              />

              <div>
                <label htmlFor="puzzleLevel" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                  {t('levels.level')}
                </label>
                <Select
                  id="puzzleLevel"
                  value={levelId}
                  onChange={setLevelId}
                  ariaLabel={t('levels.level')}
                  options={[
                    { value: '', label: t('levels.unassigned') },
                    ...levels.map((l) => ({
                      value: l.id,
                      label: `${l.order}. ${resolveLocalized(l.title, i18n.language)}`,
                    })),
                  ]}
                />
                <p className="text-xs text-ink-500 mt-1.5">{t('levels.assignHint')}</p>
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-accent-400 shrink-0"
                />
                <span className="text-sm text-ink-200">{t('puzzles.publishLabel')}</span>
              </label>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-7 py-5 border-t border-ink-800/60">
          <div className="text-xs text-ink-500">
            {!canSave && (
              <span>
                {fenProblem
                  ? fenProblem
                  : !solutionComplete
                    ? t('puzzles.needCompleteLine')
                    : t('puzzles.needEnglishTitle')}
              </span>
            )}
          </div>

          <div className="flex gap-3 ml-auto">
            <button
              type="button"
              onClick={() => setIsPreviewing(true)}
              disabled={!!fenProblem || !solutionComplete}
              className="btn-ghost px-4 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <PlayCircle className="w-4 h-4" />
              {t('puzzles.testSolve')}
            </button>
            <button type="button" onClick={onClose} className="btn-ghost px-4 py-2.5 text-sm">
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!canSave || isSaving}
              className="btn-gold px-5 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {isSaving ? t('common.saving') : t('puzzles.savePuzzle')}
            </button>
          </div>
        </footer>
      </div>

      {isPreviewing && (
        <PuzzleSolvePreview
          startFen={fen}
          solution={solution}
          // Preview shows the hint as a learner in this language would see it,
          // falling back to English when untranslated.
          hint={resolveLocalized(hint, i18n.language)}
          onClose={() => setIsPreviewing(false)}
        />
      )}
    </div>
  );
}
