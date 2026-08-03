import { useState, useEffect } from 'react';
import { apiService } from '../services/api.service';
import { Ban, Trash2, ChevronLeft, ChevronRight, Loader2, X, Plus, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { BlockedEmail } from '../types/admin.types';

export function BlockedEmails() {
  const { t } = useTranslation();
  const [blocked, setBlocked] = useState<BlockedEmail[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [pendingUnblock, setPendingUnblock] = useState<BlockedEmail | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    void loadBlocked();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  async function loadBlocked() {
    setIsLoading(true);
    try {
      const response = await apiService.getBlockedEmails(page, 10);
      if (response.success && response.data) {
        setBlocked(response.data.blocked);
        setTotalPages(response.data.totalPages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.failedToLoadBlocked'));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleBlock(email: string, reason: string, deactivate: boolean) {
    setError('');
    try {
      await apiService.blockEmail(email, reason || undefined, deactivate);
      setIsAdding(false);
      setSuccess(t('admin.emailBlocked'));
      // A new block lands at the top of the list, so jump back to page 1 to
      // show it rather than leaving the admin on a stale page.
      if (page === 1) {
        void loadBlocked();
      } else {
        setPage(1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.failedToBlock'));
    }
  }

  async function handleUnblock(entry: BlockedEmail) {
    setPendingUnblock(null);
    setError('');
    try {
      await apiService.unblockEmail(entry.id);
      setSuccess(t('admin.emailUnblocked'));
      void loadBlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('admin.failedToUnblock'));
    }
  }

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">{t('admin.manage')}</p>
          <h1 className="font-serif text-4xl font-semibold text-ink-50">{t('admin.blockedTitle')}</h1>
          <p className="text-ink-400 mt-1">{t('admin.blockedSubtitle')}</p>
        </div>
        <button onClick={() => setIsAdding(true)} className="btn-gold px-5 py-3 text-sm inline-flex items-center gap-2">
          <Plus className="w-4 h-4" />
          {t('admin.blockEmail')}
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
            <ShieldCheck className="w-4 h-4" />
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
          {t('admin.loadingBlocked')}
        </div>
      ) : blocked.length === 0 ? (
        <div className="glass-card rounded-2xl py-20 flex flex-col items-center gap-3 text-ink-400 animate-fade-up">
          <Ban className="w-9 h-9 text-ink-600" />
          <p>{t('admin.noBlockedEmails')}</p>
        </div>
      ) : (
        <>
          <div className="glass-card rounded-2xl overflow-hidden animate-fade-up">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-800/60 text-left">
                    {[
                      { key: 'email', label: t('admin.blockedColEmail') },
                      { key: 'reason', label: t('admin.blockedColReason') },
                      { key: 'date', label: t('admin.blockedColDate') },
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
                  {blocked.map((entry) => (
                    <tr key={entry.id} className="border-b border-ink-800/40 hover:bg-ink-800/20 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-ink-100">
                        <span className="inline-flex items-center gap-2">
                          <Ban className="w-3.5 h-3.5 text-crimson-400 shrink-0" />
                          {entry.email}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-ink-300">{entry.reason || t('admin.noReasonGiven')}</td>
                      <td className="px-5 py-3.5 font-mono text-ink-300">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => setPendingUnblock(entry)}
                          title={t('admin.unblock')}
                          className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-crimson-500/60 hover:text-crimson-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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

      {isAdding && (
        <BlockEmailModal
          onSave={(email, reason, deactivate) => void handleBlock(email, reason, deactivate)}
          onClose={() => setIsAdding(false)}
        />
      )}

      {pendingUnblock && (
        <ConfirmDialog
          title={t('admin.unblockConfirmTitle')}
          message={t('admin.unblockConfirm', { email: pendingUnblock.email })}
          confirmLabel={t('admin.confirmUnblock')}
          onConfirm={() => void handleUnblock(pendingUnblock)}
          onCancel={() => setPendingUnblock(null)}
        />
      )}
    </div>
  );
}

interface BlockEmailModalProps {
  onSave: (email: string, reason: string, deactivate: boolean) => void;
  onClose: () => void;
}

function BlockEmailModal({ onSave, onClose }: BlockEmailModalProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [deactivate, setDeactivate] = useState(true);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(email.trim(), reason.trim(), deactivate);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" />
      <div
        className="relative glass-card rounded-3xl max-w-md w-full p-8 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-serif text-2xl font-semibold text-ink-50 mb-6">{t('admin.blockEmail')}</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="blockEmail" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              {t('auth.email')}
            </label>
            <input
              id="blockEmail"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="blockReason" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              {t('admin.blockReason')}
            </label>
            <input
              id="blockReason"
              type="text"
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('admin.blockReasonPlaceholder')}
              className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
            />
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              id="deactivateExisting"
              type="checkbox"
              checked={deactivate}
              onChange={(e) => setDeactivate(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-accent-400 shrink-0"
            />
            <span className="text-sm text-ink-200">{t('admin.blockDeactivateExisting')}</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 py-3 text-sm">
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn-gold flex-1 py-3 text-sm">
              {t('admin.blockSubmit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
