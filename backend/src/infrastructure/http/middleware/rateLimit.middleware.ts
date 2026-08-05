import rateLimit from 'express-rate-limit';
import { Request } from 'express';

/** Throttles credential-guessing endpoints (login, password change) more
 * tightly than general traffic — brute-forcing a password is the primary
 * risk these protect against. */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

/** Looser limit for registration — still bounded to blunt automated
 * account-creation abuse without punishing normal signup traffic. */
export const registerRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many accounts created from this network, please try again later' },
});

/** Identifies the caller by account rather than by IP, so one user on a shared
 * network cannot exhaust everyone else's AI budget. */
const aiRateLimitKey = (req: Request): string => req.user?.userId ?? req.ip ?? 'unknown';

/** Guards the AI endpoints, where each request costs an upstream API call. */
export const aiRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: aiRateLimitKey,
  message: {
    success: false,
    message: 'You have requested a lot of AI reviews — please try again later',
  },
});

/**
 * Gives back a counted request that turned out not to hit the model — a review
 * served from storage costs nothing upstream, so it should not spend the
 * caller's budget. Skipping up front is not an option: whether a cached review
 * exists is only known once the handler has looked.
 */
export const refundAiRateLimit = (req: Request): void => {
  try {
    aiRateLimit.resetKey(aiRateLimitKey(req));
  } catch {
    // A failed refund only means the caller keeps a consumed slot; never worth
    // failing an otherwise successful response over.
  }
};
