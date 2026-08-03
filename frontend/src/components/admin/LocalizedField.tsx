import { useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, type LanguageCode } from '../../i18n/config';
import type { LocalizedText } from '../../types/puzzle.types';

interface LocalizedFieldProps {
  id: string;
  label: string;
  value: LocalizedText;
  onChange: (value: LocalizedText) => void;
  placeholder?: string;
  /** Renders a textarea instead of a single-line input. */
  multiline?: boolean;
  maxLength?: number;
  /** Marks English as required and shows the hint under the tabs. */
  required?: boolean;
}

/**
 * One text field per language, behind tabs. Only the active language's input
 * is mounted, and a dot on each tab shows which languages already have text so
 * an admin can see at a glance what still needs translating.
 */
export function LocalizedField({
  id,
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  maxLength,
  required = false,
}: LocalizedFieldProps) {
  const { t } = useTranslation();
  const [activeLang, setActiveLang] = useState<LanguageCode>('en');

  function setLanguageValue(lang: LanguageCode, text: string) {
    const next = { ...value };
    if (text.trim().length === 0) {
      delete next[lang];
    } else {
      next[lang] = text;
    }
    onChange(next);
  }

  const current = value[activeLang] ?? '';
  const inputClass =
    'w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <label htmlFor={`${id}-${activeLang}`} className="text-xs uppercase tracking-wider text-ink-400">
          {label}
          {required && <span className="text-accent-400 ml-1">*</span>}
        </label>

        <div className="flex gap-1 rounded-full glass p-1">
          {LANGUAGES.map((lang) => {
            const isActive = activeLang === lang.code;
            const hasText = Boolean(value[lang.code]?.trim());

            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setActiveLang(lang.code)}
                title={lang.name}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-accent-400 to-accent-500 text-ink-950'
                    : 'text-ink-400 hover:text-ink-100'
                }`}
              >
                {lang.label}
                {hasText && (
                  <Check className={`w-3 h-3 ${isActive ? 'text-ink-950' : 'text-sage-500'}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {multiline ? (
        <textarea
          id={`${id}-${activeLang}`}
          rows={3}
          maxLength={maxLength}
          value={current}
          onChange={(e) => setLanguageValue(activeLang, e.target.value)}
          placeholder={placeholder}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          id={`${id}-${activeLang}`}
          type="text"
          maxLength={maxLength}
          value={current}
          onChange={(e) => setLanguageValue(activeLang, e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      )}

      <p className="text-xs text-ink-500 mt-1.5">
        {required ? t('puzzles.localizedRequiredHint') : t('puzzles.localizedOptionalHint')}
      </p>
    </div>
  );
}
