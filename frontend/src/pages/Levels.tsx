import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Edit2, Trash2, Loader2, X, Layers, Eye, EyeOff, CheckCircle2, ArrowRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../services/api.service';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LocalizedField } from '../components/admin/LocalizedField';
import {
  resolveLocalized,
  type Level,
  type LocalizedText,
  type SaveLevelRequest,
} from '../types/puzzle.types';

export function Levels() {
  const { t, i18n } = useTranslation();
  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editing, setEditing] = useState<Level | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Level | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadLevels = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await apiService.getLevels();
      if (response.success && response.data) setLevels(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('levels.failedToLoad'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadLevels();
  }, [loadLevels]);

  async function handleSave(data: SaveLevelRequest) {
    if (editing) {
      await apiService.updateLevel(editing.id, data);
      setSuccess(t('levels.updated'));
    } else {
      await apiService.createLevel(data);
      setSuccess(t('levels.created'));
    }
    setEditing(null);
    setIsCreating(false);
    void loadLevels();
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    try {
      await apiService.deleteLevel(target.id);
      setSuccess(t('levels.deleted'));
      void loadLevels();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('levels.failedToDelete'));
    }
  }

  async function togglePublished(level: Level) {
    try {
      await apiService.updateLevel(level.id, { isPublished: !level.isPublished });
      void loadLevels();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('levels.failedToSave'));
    }
  }

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">{t('puzzles.tutorial')}</p>
          <h1 className="font-serif text-4xl font-semibold text-ink-50">{t('levels.title_page')}</h1>
          <p className="text-ink-400 mt-1">{t('levels.subtitle')}</p>
        </div>
        <button onClick={() => setIsCreating(true)} className="btn-gold px-5 py-3 text-sm inline-flex items-center gap-2">
          <Plus className="w-4 h-4" />
          {t('levels.newLevel')}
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

      {isLoading ? (
        <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
          {t('levels.loading')}
        </div>
      ) : levels.length === 0 ? (
        <div className="glass-card rounded-2xl py-20 flex flex-col items-center gap-3 text-ink-400 animate-fade-up">
          <Layers className="w-9 h-9 text-ink-600" />
          <p>{t('levels.noLevels')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {levels.map((level, index) => (
            <div
              key={level.id}
              className="glass-card rounded-2xl p-5 flex flex-wrap items-center gap-4 animate-fade-up"
              style={{ animationDelay: `${0.04 * index}s` }}
            >
              <div className="w-11 h-11 rounded-xl bg-accent-500/15 flex items-center justify-center shrink-0 font-mono font-bold text-accent-300">
                {level.order}
              </div>

              <div className="flex-1 min-w-[200px]">
                <p className="font-semibold text-ink-100">{resolveLocalized(level.title, i18n.language)}</p>
                {resolveLocalized(level.description, i18n.language) && (
                  <p className="text-xs text-ink-500 mt-0.5 line-clamp-1">
                    {resolveLocalized(level.description, i18n.language)}
                  </p>
                )}
              </div>

              <span className="font-mono text-sm text-ink-300 shrink-0">
                {t('levels.puzzleCount', { count: level.puzzleCount })}
              </span>

              <span className="inline-flex items-center gap-1.5 text-sm text-ink-300 shrink-0">
                <span className={`w-2 h-2 rounded-full ${level.isPublished ? 'bg-sage-500' : 'bg-ink-600'}`} />
                {level.isPublished ? t('puzzles.published') : t('puzzles.draft')}
              </span>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => void togglePublished(level)}
                  title={level.isPublished ? t('puzzles.unpublish') : t('puzzles.publish')}
                  className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-accent-400/60 hover:text-accent-300 transition-colors"
                >
                  {level.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setEditing(level)}
                  title={t('common.edit')}
                  className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-accent-400/60 hover:text-accent-300 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPendingDelete(level)}
                  title={t('common.delete')}
                  className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-crimson-500/60 hover:text-crimson-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          <p className="text-xs text-ink-500 flex items-center gap-2 pt-2">
            <ArrowRight className="w-3.5 h-3.5" />
            {t('levels.orderHint')}
          </p>
        </div>
      )}

      {(isCreating || editing) && (
        <LevelEditor
          level={editing}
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
          title={t('levels.deleteConfirmTitle')}
          message={t('levels.deleteConfirm', {
            title: resolveLocalized(pendingDelete.title, i18n.language),
          })}
          confirmLabel={t('admin.confirmDelete')}
          onConfirm={() => void handleDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}

interface LevelEditorProps {
  level: Level | null;
  onSave: (data: SaveLevelRequest) => Promise<void>;
  onClose: () => void;
}

function LevelEditor({ level, onSave, onClose }: LevelEditorProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState<LocalizedText>(level?.title ?? {});
  const [description, setDescription] = useState<LocalizedText>(level?.description ?? {});
  const [isPublished, setIsPublished] = useState(level?.isPublished ?? false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const canSave = Boolean(title.en?.trim());

  async function handleSubmit() {
    if (!canSave) return;
    setIsSaving(true);
    setError('');
    try {
      await onSave({ title, description, isPublished });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('levels.failedToSave'));
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/85 backdrop-blur-sm" onClick={onClose} />

      <div className="relative glass-card rounded-3xl max-w-lg w-full my-8 p-7 animate-scale-in">
        <header className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-serif text-2xl font-semibold text-ink-50">
            {level ? t('levels.editLevel') : t('levels.newLevel')}
          </h2>
          <button
            onClick={onClose}
            title={t('common.close')}
            className="w-9 h-9 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:bg-ink-800/60 hover:text-ink-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {error && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-5">
            <span>{error}</span>
            <button onClick={() => setError('')} className="text-crimson-300 hover:text-crimson-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="space-y-5">
          <LocalizedField
            id="levelTitle"
            required
            label={t('puzzles.title')}
            value={title}
            onChange={setTitle}
            maxLength={120}
            placeholder={t('levels.titlePlaceholder')}
          />

          <LocalizedField
            id="levelDesc"
            multiline
            label={t('puzzles.description')}
            value={description}
            onChange={setDescription}
            maxLength={1000}
            placeholder={t('levels.descriptionPlaceholder')}
          />

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-accent-400 shrink-0"
            />
            <span className="text-sm text-ink-200">{t('levels.publishLabel')}</span>
          </label>
        </div>

        <div className="flex gap-3 pt-6">
          <button type="button" onClick={onClose} className="btn-ghost flex-1 py-3 text-sm">
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!canSave || isSaving}
            className="btn-gold flex-1 py-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSaving ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
