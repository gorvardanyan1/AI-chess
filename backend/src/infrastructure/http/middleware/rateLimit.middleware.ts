import rateLimit from 'express-rate-limit';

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
