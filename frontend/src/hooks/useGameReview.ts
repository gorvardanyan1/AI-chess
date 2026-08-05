import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ReviewUnavailableError,
  UnauthorizedError,
  apiService,
} from '../services/api.service';
import type { GameReview } from '../types/game.types';

/** How often to re-check a review that is still generating. Analysis of a full
 * game takes tens of seconds, so polling faster only adds load. */
const POLL_INTERVAL_MS = 3000;

/** Stops a runaway poll if the server never settles the job — roughly five
 * minutes, comfortably beyond a worst-case long game. */
const MAX_POLLS = 100;

interface UseGameReviewResult {
  review: GameReview | null;
  /** True while the review is being generated, including the initial request. */
  isGenerating: boolean;
  error: string | null;
  /** Set when the server explained why a review cannot be produced. */
  unavailableReason: string | null;
  /** Starts generation. Safe to call repeatedly; the server de-duplicates. */
  start: () => void;
  /** Clears a failed review and tries again. */
  retry: () => void;
}

/**
 * Drives the asynchronous review lifecycle: request, poll until ready, expose
 * the result. Language-aware, because reviews are generated per locale.
 */
export function useGameReview(gameId: string | undefined, enabled: boolean): UseGameReviewResult {
  const { i18n, t } = useTranslation();
  const locale = i18n.language.split('-')[0] || 'en';

  const [review, setReview] = useState<GameReview | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);

  // Guards against setting state after unmount, and lets a language change
  // abandon an in-flight poll loop for the previous locale.
  const runIdRef = useRef(0);

  const applyError = useCallback(
    (err: unknown) => {
      if (err instanceof ReviewUnavailableError) {
        setUnavailableReason(err.reason);
        setError(null);
        return;
      }
      if (err instanceof UnauthorizedError) {
        // The api layer already cleared the session; the app's auth guard
        // handles the redirect, so this need not be shown as a review error.
        return;
      }
      setError(err instanceof Error ? err.message : t('review.failed'));
    },
    [t]
  );

  /** Polls until the review settles, or the run is superseded. */
  const poll = useCallback(
    async (runId: number) => {
      for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        if (runIdRef.current !== runId || !gameId) return;

        try {
          const latest = await apiService.getGameReview(gameId, locale);
          if (runIdRef.current !== runId) return;

          if (latest) {
            setReview(latest);
            if (latest.status === 'ready') {
              setIsGenerating(false);
              return;
            }
            if (latest.status === 'failed') {
              setIsGenerating(false);
              setError(latest.failureReason || t('review.failed'));
              return;
            }
          }
        } catch (err) {
          if (runIdRef.current !== runId) return;
          setIsGenerating(false);
          applyError(err);
          return;
        }
      }

      if (runIdRef.current === runId) {
        setIsGenerating(false);
        setError(t('review.timedOut'));
      }
    },
    [gameId, locale, applyError, t]
  );

  const begin = useCallback(
    async (mode: 'start' | 'retry') => {
      if (!gameId) return;

      const runId = ++runIdRef.current;
      setIsGenerating(true);
      setError(null);
      setUnavailableReason(null);

      try {
        const response =
          mode === 'retry'
            ? await apiService.retryGameReview(gameId, locale)
            : await apiService.requestGameReview(gameId, locale);

        if (runIdRef.current !== runId) return;

        const started = response.data ?? null;
        setReview(started);

        if (started?.status === 'ready') {
          setIsGenerating(false);
          return;
        }
        if (started?.status === 'failed') {
          setIsGenerating(false);
          setError(started.failureReason || t('review.failed'));
          return;
        }

        await poll(runId);
      } catch (err) {
        if (runIdRef.current !== runId) return;
        setIsGenerating(false);
        applyError(err);
      }
    },
    [gameId, locale, poll, applyError, t]
  );

  const start = useCallback(() => void begin('start'), [begin]);
  const retry = useCallback(() => void begin('retry'), [begin]);

  // Loads any review that already exists, so revisiting a reviewed game shows
  // it immediately rather than requiring the user to ask again. A review still
  // running is picked back up and polled to completion.
  useEffect(() => {
    if (!gameId || !enabled) return;

    const runId = ++runIdRef.current;
    let cancelled = false;

    void (async () => {
      try {
        const existing = await apiService.getGameReview(gameId, locale);
        if (cancelled || runIdRef.current !== runId) return;

        setReview(existing);
        if (existing?.status === 'pending') {
          setIsGenerating(true);
          await poll(runId);
        } else if (existing?.status === 'failed') {
          setError(existing.failureReason || t('review.failed'));
        }
      } catch (err) {
        if (cancelled || runIdRef.current !== runId) return;
        applyError(err);
      }
    })();

    return () => {
      cancelled = true;
    };
    // `poll` and `applyError` are stable for a given gameId/locale, and
    // re-running this effect on every render would restart the poll loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, locale, enabled]);

  return { review, isGenerating, error, unavailableReason, start, retry };
}
