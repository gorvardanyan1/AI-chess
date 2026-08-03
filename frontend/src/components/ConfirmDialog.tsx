import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  /** Destructive actions get the crimson treatment; anything else stays gold. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Focus the confirm button so the dialog is operable from the keyboard the
    // moment it opens, and let Escape dismiss it like a native dialog would.
    confirmRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 animate-fade-in"
      onClick={onCancel}
    >
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="relative glass-card rounded-3xl max-w-sm w-full p-7 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center text-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              destructive ? 'bg-crimson-500/15' : 'bg-accent-500/15'
            }`}
          >
            <AlertTriangle className={`w-6 h-6 ${destructive ? 'text-crimson-400' : 'text-accent-400'}`} />
          </div>

          <div>
            <h2 id="confirm-title" className="font-serif text-2xl font-semibold text-ink-50">
              {title}
            </h2>
            <p id="confirm-message" className="text-sm text-ink-300 mt-2 leading-relaxed break-words">
              {message}
            </p>
          </div>

          <div className="flex gap-3 w-full pt-1">
            <button type="button" onClick={onCancel} className="btn-ghost flex-1 py-3 text-sm">
              {t('common.cancel')}
            </button>
            <button
              ref={confirmRef}
              type="button"
              onClick={onConfirm}
              className={`flex-1 py-3 text-sm rounded-xl font-semibold transition-all duration-200 ${
                destructive
                  ? 'bg-crimson-500/20 border border-crimson-500/50 text-crimson-200 hover:bg-crimson-500/30 hover:border-crimson-500/70'
                  : 'btn-gold'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
