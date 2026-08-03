import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en';
import ru from './locales/ru';
import hy from './locales/hy';

export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'ru', label: 'RU', name: 'Русский' },
  { code: 'hy', label: 'HY', name: 'Հայերեն' },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export const SUPPORTED_LANGUAGES = LANGUAGES.map((l) => l.code);

const STORAGE_KEY = 'chess.language';

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en, ru, hy },
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES,
    // Without this a browser set to e.g. `ru-RU` would miss the `ru` bundle.
    load: 'languageOnly',
    nonExplicitSupportedLngs: true,
    detection: {
      // Explicit choice wins; otherwise fall back to the browser's own setting.
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage'],
      // The detector would otherwise cache the raw navigator value ('en-US'),
      // leaving a region-tagged code in storage that no longer matches the
      // switcher's own codes. Store what actually resolved instead.
      convertDetectedLanguage: (lng) => lng.split('-')[0],
    },
    interpolation: {
      // React escapes interpolated values already, so i18next doing it again
      // would double-encode any apostrophe in a username.
      escapeValue: false,
    },
    returnNull: false,
  });

/** Keeps `<html lang>` in step so screen readers and the browser pick the
 *  right pronunciation and hyphenation rules for the active language. */
function syncDocumentLanguage(lng: string): void {
  document.documentElement.lang = lng;
}

syncDocumentLanguage(i18n.resolvedLanguage ?? 'en');
i18n.on('languageChanged', syncDocumentLanguage);

export default i18n;
