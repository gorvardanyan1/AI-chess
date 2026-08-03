import { describe, expect, it } from 'vitest';
import en from './locales/en';
import ru from './locales/ru';
import hy from './locales/hy';

type Nested = { [key: string]: string | Nested };

/** Flattens a locale to dotted key paths so two locales can be compared directly. */
function flatten(value: Nested, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof entry === 'string') {
      out[path] = entry;
    } else {
      Object.assign(out, flatten(entry, path));
    }
  }
  return out;
}

/** Placeholders like {{count}} must survive translation, or the value silently vanishes. */
function placeholders(value: string): string[] {
  return (value.match(/\{\{\s*\w+\s*\}\}/g) ?? []).map((p) => p.replace(/\s/g, '')).sort();
}

const english = flatten(en.translation as unknown as Nested);
const locales: Record<string, Record<string, string>> = {
  ru: flatten(ru.translation as unknown as Nested),
  hy: flatten(hy.translation as unknown as Nested),
};

describe('locale parity', () => {
  it('English defines a non-trivial set of keys', () => {
    expect(Object.keys(english).length).toBeGreaterThan(200);
  });

  for (const [code, locale] of Object.entries(locales)) {
    describe(code, () => {
      it('defines every key English defines', () => {
        const missing = Object.keys(english).filter((key) => !(key in locale));
        expect(missing).toEqual([]);
      });

      it('defines no keys English does not', () => {
        const extra = Object.keys(locale).filter((key) => !(key in english));
        expect(extra).toEqual([]);
      });

      it('has no empty translations', () => {
        const empty = Object.entries(locale)
          .filter(([, value]) => value.trim() === '')
          .map(([key]) => key);
        expect(empty).toEqual([]);
      });

      it('keeps the same interpolation placeholders as English', () => {
        const mismatched = Object.keys(english)
          .filter((key) => key in locale)
          .filter((key) => placeholders(english[key]).join() !== placeholders(locale[key]).join())
          .map((key) => `${key}: EN[${placeholders(english[key]).join()}] vs ${code.toUpperCase()}[${placeholders(locale[key]).join()}]`);
        expect(mismatched).toEqual([]);
      });

      it('is actually translated rather than copied from English', () => {
        // Proper nouns, acronyms and the 2D/3D labels are legitimately identical,
        // so only flag a locale that is overwhelmingly untranslated.
        const identical = Object.keys(english).filter(
          (key) => key in locale && english[key] === locale[key]
        );
        expect(identical.length).toBeLessThan(Object.keys(english).length * 0.15);
      });
    });
  }
});
