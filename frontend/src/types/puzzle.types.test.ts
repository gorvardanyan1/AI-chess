import { describe, expect, it } from 'vitest';
import { resolveLocalized } from './puzzle.types';

describe('resolveLocalized', () => {
  const full = { en: 'Back-rank mate', ru: 'Мат по последней', hy: 'Մատ' };

  it('returns the requested locale when it exists', () => {
    expect(resolveLocalized(full, 'hy')).toBe('Մատ');
    expect(resolveLocalized(full, 'ru')).toBe('Мат по последней');
  });

  it('falls back to English when the locale is untranslated', () => {
    expect(resolveLocalized({ en: 'Only English' }, 'hy')).toBe('Only English');
  });

  it('falls back to any available translation when English is missing', () => {
    expect(resolveLocalized({ ru: 'Только русский' }, 'hy')).toBe('Только русский');
  });

  it('returns an empty string for an empty or missing map', () => {
    expect(resolveLocalized({}, 'en')).toBe('');
    expect(resolveLocalized(undefined, 'en')).toBe('');
  });

  it('ignores a region-tagged locale it does not have', () => {
    // i18next may report 'en-US'; the map is keyed by base code.
    expect(resolveLocalized(full, 'en-US')).toBe('Back-rank mate');
  });
});
