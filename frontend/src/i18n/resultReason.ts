import type { TFunction } from 'i18next';

/**
 * The result reasons the server can emit. Anything outside this list is passed
 * through in its raw form rather than rendered as a missing translation key —
 * a newly added backend reason should degrade to readable English, not to
 * `resultReason.some_new_code`.
 */
const KNOWN_REASONS = [
  'checkmate',
  'stalemate',
  'threefold_repetition',
  'insufficient_material',
  'fifty_move_rule',
  'resignation',
  'timeout',
  'abandonment',
  'agreement',
] as const;

const KNOWN = new Set<string>(KNOWN_REASONS);

export function translateResultReason(t: TFunction, reason: string | undefined): string {
  if (!reason) return '';
  if (KNOWN.has(reason)) return t(`resultReason.${reason}`);
  return reason.replace(/_/g, ' ');
}
