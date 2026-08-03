import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Edit2, Trash2, ChevronLeft, ChevronRight, Loader2, X, Puzzle as PuzzleIcon,
  Eye, EyeOff, CheckCircle2, Search,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../services/api.service';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Select } from '../components/Select';
import { PuzzleEditor } from '../components/admin/PuzzleEditor';
import {
  PUZZLE_DIFFICULTIES,
  resolveLocalized,
  type Puzzle,
  type PuzzleDifficulty,
  type SavePuzzleRequest,
} from '../types/puzzle.types';

const DIFFICULTY_STYLES: Record<PuzzleDifficulty, string> = {
  beginner: 'text-sage-400 border-sage-500/50 bg-sage-500/10',
  intermediate: 'text-accent-300 border-accent-400/50 bg-accent-500/10',
  advanced: 'text-amber-300 border-amber-400/50 bg-amber-400/10',
  expert: 'text-crimson-300 border-crimson-500/50 bg-crimson-500/10',
};

export function Puzzles() {
  const { t, i18n } = useTranslation();
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [difficultyFilter, setDifficultyFilter] = useState<PuzzleDifficulty | ''>('');
  const [search, setSearch] = useState('');

  const [editing, setEditing] = useState<Puzzle | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Puzzle | null>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadPuzzles = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await apiService.getPuzzles(page, 10, {
        difficulty: difficultyFilter || undefined,
        search: search.trim() || undefined,
      });
      if (response.success && response.data) {
        setPuzzles(response.data.puzzles);
        setTotalPages(response.data.totalPages);
        setTotal(response.data.total);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('puzzles.failedToLoad'));
    } finally {
      setIsLoading(false);
    }
  }, [page, difficultyFilter, search, t]);

  useEffect(() => {
    void loadPuzzles();
  }, [loadPuzzles]);

  // Filter changes must restart paging, otherwise a narrow filter can land on
  // a page that no longer exists and render an empty list.
  useEffect(() => {
    setPage(1);
  }, [difficultyFilter, search]);

  async function handleSave(data: SavePuzzleRequest) {
    if (editing) {
      await apiService.updatePuzzle(editing.id, data);
      setSuccess(t('puzzles.updated'));
    } else {
      await apiService.createPuzzle(data);
      setSuccess(t('puzzles.created'));
    }
    setEditing(null);
    setIsCreating(false);
    void loadPuzzles();
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);

    try {
      await apiService.deletePuzzle(target.id);
      setSuccess(t('puzzles.deleted'));
      void loadPuzzles();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('puzzles.failedToDelete'));
    }
  }

  /** Publishing is a one-field update, so it skips the full editor. */
  async function togglePublished(puzzle: Puzzle) {
    try {
      await apiService.updatePuzzle(puzzle.id, { isPublished: !puzzle.isPublished });
      void loadPuzzles();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('puzzles.failedToSave'));
    }
  }

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">{t('puzzles.tutorial')}</p>
          <h1 className="font-serif text-4xl font-semibold text-ink-50">{t('puzzles.title_page')}</h1>
          <p className="text-ink-400 mt-1">{t('puzzles.subtitle', { count: total })}</p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="btn-gold px-5 py-3 text-sm inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          {t('puzzles.newPuzzle')}
        </button>
      </header>

      {error && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-6">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-crimson-300 hover:text-crimson-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-400 text-sm mb-6">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {success}
          </span>
          <button onClick={() => setSuccess('')} className="text-sage-300 hover:text-sage-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('puzzles.searchPlaceholder')}
            className="w-full glass rounded-xl pl-10 pr-4 py-2.5 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
          />
        </div>
        <Select
          value={difficultyFilter}
          onChange={setDifficultyFilter}
          ariaLabel={t('puzzles.difficulty')}
          className="w-full sm:w-52"
          options={[
            { value: '' as const, label: t('puzzles.allDifficulties') },
            ...PUZZLE_DIFFICULTIES.map((d) => ({ value: d, label: t(`puzzles.difficulty_${d}`) })),
          ]}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
          {t('puzzles.loading')}
        </div>
      ) : puzzles.length === 0 ? (
        <div className="glass-card rounded-2xl py-20 flex flex-col items-center gap-3 text-ink-400 animate-fade-up">
          <PuzzleIcon className="w-9 h-9 text-ink-600" />
          <p>{t('puzzles.noPuzzles')}</p>
        </div>
      ) : (
        <>
          <div className="glass-card rounded-2xl overflow-hidden animate-fade-up">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-800/60 text-left">
                    {[
                      { key: 'title', label: t('puzzles.colTitle') },
                      { key: 'difficulty', label: t('puzzles.difficulty') },
                      { key: 'goal', label: t('puzzles.goal') },
                      { key: 'moves', label: t('puzzles.colMoves') },
                      { key: 'side', label: t('puzzles.colSide') },
                      { key: 'status', label: t('admin.colStatus') },
                      { key: 'actions', label: t('admin.colActions') },
                    ].map((h) => (
                      <th
                        key={h.key}
                        className="px-5 py-3.5 text-[11px] uppercase tracking-wider font-semibold text-ink-400"
                      >
                        {h.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {puzzles.map((puzzle) => (
                    <tr key={puzzle.id} className="border-b border-ink-800/40 hover:bg-ink-800/20 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-100">
                          {resolveLocalized(puzzle.title, i18n.language)}
                        </p>
                        {resolveLocalized(puzzle.description, i18n.language) && (
                          <p className="text-xs text-ink-500 mt-0.5 line-clamp-1">
                            {resolveLocalized(puzzle.description, i18n.language)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                            DIFFICULTY_STYLES[puzzle.difficulty]
                          }`}
                        >
                          {t(`puzzles.difficulty_${puzzle.difficulty}`)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-ink-300">{t(`puzzles.goal_${puzzle.goal}`)}</td>
                      <td className="px-5 py-3.5 font-mono text-ink-200">
                        {Math.ceil(puzzle.solutionLength / 2)}
                      </td>
                      <td className="px-5 py-3.5 text-ink-300">
                        {puzzle.solverColor === 'white' ? t('play.white') : t('play.black')}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-sm text-ink-300">
                          <span
                            className={`w-2 h-2 rounded-full ${puzzle.isPublished ? 'bg-sage-500' : 'bg-ink-600'}`}
                          />
                          {puzzle.isPublished ? t('puzzles.published') : t('puzzles.draft')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => void togglePublished(puzzle)}
                            title={puzzle.isPublished ? t('puzzles.unpublish') : t('puzzles.publish')}
                            className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-accent-400/60 hover:text-accent-300 transition-colors"
                          >
                            {puzzle.isPublished ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => setEditing(puzzle)}
                            title={t('common.edit')}
                            className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-accent-400/60 hover:text-accent-300 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setPendingDelete(puzzle)}
                            title={t('common.delete')}
                            className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-crimson-500/60 hover:text-crimson-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-6 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-ghost px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                {t('admin.previous')}
              </button>
              <span className="font-mono text-sm text-ink-400">{t('admin.page', { page, total: totalPages })}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-ghost px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {t('admin.next')}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {(isCreating || editing) && (
        <PuzzleEditor
          puzzle={editing}
          onSave={handleSave}
          onClose={() => {
            setIsCreating(false);
            setEditing(null);
          }}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          destructive
          title={t('puzzles.deleteConfirmTitle')}
          message={t('puzzles.deleteConfirm', { title: resolveLocalized(pendingDelete.title, i18n.language) })}
          confirmLabel={t('admin.confirmDelete')}
          onConfirm={() => void handleDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
