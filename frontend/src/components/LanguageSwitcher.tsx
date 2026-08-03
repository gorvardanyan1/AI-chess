import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { LANGUAGES } from '../i18n/config';

interface LanguageSwitcherProps {
  /** Mobile menus lay the options out in a row with a leading icon. */
  variant?: 'compact' | 'wide';
}

export function LanguageSwitcher({ variant = 'compact' }: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation();
  const active = i18n.resolvedLanguage;

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full glass p-1 ${variant === 'wide' ? 'w-full justify-center' : ''}`}
      role="group"
      aria-label={t('common.language')}
    >
      {variant === 'wide' && <Globe className="w-3.5 h-3.5 text-ink-400 ml-2 mr-1" />}
      {LANGUAGES.map((lang) => {
        const isActive = active === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => void i18n.changeLanguage(lang.code)}
            aria-pressed={isActive}
            title={lang.name}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide transition-all duration-300 ${
              isActive
                ? 'bg-gradient-to-r from-accent-400 to-accent-500 text-ink-950'
                : 'text-ink-400 hover:text-ink-100'
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}
