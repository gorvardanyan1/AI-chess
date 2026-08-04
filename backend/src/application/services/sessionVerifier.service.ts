import { JwtPayload, JwtService } from './jwt.service';
import { UserRepository } from '../../infrastructure/database/repositories/UserRepository';
import { UserRole } from '../../domain/entities/User.entity';

/**
 * A JWT proves only that *we* issued it — not that the account behind it is
 * still in good standing. Between issue and expiry an account can be banned,
 * demoted, or have its sessions revoked, and a signature check alone would
 * happily keep honouring the stale claims baked into the token.
 *
 * Every authenticated entry point (HTTP and socket) therefore resolves the
 * token against current user state. Verified results are cached briefly so the
 * common case costs no database round-trip: with short-lived access tokens the
 * cache TTL bounds how long a revocation can take effect.
 */

/** How long a successful verification is trusted before re-reading the user. */
const CACHE_TTL_MS = 30_000;

export class RevokedSessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RevokedSessionError';
  }
}

interface CacheEntry {
  payload: JwtPayload;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const userRepository = new UserRepository();

/** Drops expired cache entries so the map can't grow without bound. */
function sweep(): void {
  const now = Date.now();
  for (const [token, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(token);
  }
}
setInterval(sweep, CACHE_TTL_MS).unref();

/**
 * Verifies the token's signature *and* that the account is still active, still
 * holds the role the token claims, and has not revoked this session.
 *
 * @throws Error on a bad/expired signature, RevokedSessionError otherwise.
 */
export async function verifySession(token: string): Promise<JwtPayload> {
  const cached = cache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  // Throws on signature/expiry failure — an unsigned token never reaches the DB.
  const payload = JwtService.verifyAccessToken(token);

  const user = await userRepository.findById(payload.userId);
  if (!user) {
    throw new RevokedSessionError('Account no longer exists');
  }
  if (!user.isActive) {
    throw new RevokedSessionError('Account has been deactivated');
  }
  if ((payload.tokenVersion ?? 0) !== user.tokenVersion) {
    throw new RevokedSessionError('Session has been revoked, please sign in again');
  }

  // Prefer live role over the token's copy so a demotion takes effect without
  // waiting for expiry — a stale `admin` claim must never outrank the database.
  const fresh: JwtPayload = {
    userId: payload.userId,
    email: user.email,
    role: user.role as UserRole,
    tokenVersion: user.tokenVersion,
  };

  cache.set(token, { payload: fresh, expiresAt: Date.now() + CACHE_TTL_MS });
  return fresh;
}

/** Drops cached verifications for a user so a ban or role change takes effect
 * immediately rather than after the TTL. */
export function invalidateSessionCache(userId: string): void {
  for (const [token, entry] of cache) {
    if (entry.payload.userId === userId) cache.delete(token);
  }
}
