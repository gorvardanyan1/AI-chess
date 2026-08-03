/** Locales the tutorial content can be authored in. English is required and
 * acts as the fallback when a translation is missing. */
export const PUZZLE_LOCALES = ['en', 'ru', 'hy'] as const;

export type PuzzleLocale = (typeof PUZZLE_LOCALES)[number];

export const DEFAULT_LOCALE: PuzzleLocale = 'en';

/** Author-supplied text keyed by locale. Only `en` is guaranteed present. */
export type LocalizedText = Partial<Record<PuzzleLocale, string>>;

/** Strips empty/whitespace-only entries and unknown locales so the stored map
 * only ever holds real translations. */
export function normalizeLocalizedText(input: LocalizedText | undefined): LocalizedText {
  const result: LocalizedText = {};
  if (!input) return result;

  for (const locale of PUZZLE_LOCALES) {
    const value = input[locale];
    if (typeof value === 'string' && value.trim().length > 0) {
      result[locale] = value.trim();
    }
  }

  return result;
}

/** Resolves the best available string: the requested locale, else English,
 * else any translation that exists. Returns '' when the map is empty. */
export function resolveLocalizedText(text: LocalizedText, locale: PuzzleLocale): string {
  return text[locale] ?? text[DEFAULT_LOCALE] ?? Object.values(text)[0] ?? '';
}

export function hasLocalizedText(text: LocalizedText): boolean {
  return Object.values(text).some((v) => typeof v === 'string' && v.trim().length > 0);
}

export function isPuzzleLocale(value: string): value is PuzzleLocale {
  return (PUZZLE_LOCALES as readonly string[]).includes(value);
}
