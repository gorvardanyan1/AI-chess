import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  port: number;
  nodeEnv: string;
  corsOrigin: string[];
  mongoUri: string;
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
  };
  gemini: {
    /** Empty when unconfigured — AI features degrade to unavailable rather
     * than crashing the boot, since the rest of the app works without them. */
    apiKey: string;
    model: string;
    /** Hard ceiling on a single generateContent call, so a hung upstream
     * cannot pin a request handler open indefinitely. */
    timeoutMs: number;
  };
}

const getEnvConfig = (): EnvConfig => {
  const mongoUri = process.env.MONGODB_URI;
  const jwtSecret = process.env.JWT_SECRET;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  if (!jwtSecret || !jwtRefreshSecret) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be defined in environment variables');
  }

  if (jwtSecret === jwtRefreshSecret) {
    throw new Error(
      'JWT_SECRET and JWT_REFRESH_SECRET must differ — sharing one key lets a ' +
        'refresh token be presented as an access token'
    );
  }

  // The checked-in dev values are public knowledge; anyone could mint an admin
  // token against them. Fail the boot rather than serve production traffic with
  // a guessable signing key.
  if ((process.env.NODE_ENV || 'development') === 'production') {
    const tooShort = jwtSecret.length < 32 || jwtRefreshSecret.length < 32;
    const isPlaceholder = [jwtSecret, jwtRefreshSecret].some(
      (secret) => secret.includes('dev-only') || secret.includes('change-this')
    );
    if (tooShort || isPlaceholder) {
      throw new Error(
        'Refusing to start in production with weak JWT secrets. Set JWT_SECRET and ' +
          'JWT_REFRESH_SECRET to distinct random values of at least 32 characters.'
      );
    }
  }

  return {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    mongoUri,
    jwt: {
      secret: jwtSecret,
      // Access tokens cannot be revoked individually, so they are kept short —
      // the refresh token (below) is what provides session continuity, and the
      // client refreshes transparently on 401.
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
      refreshSecret: jwtRefreshSecret,
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY?.trim() || '',
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
      timeoutMs: parseInt(process.env.GEMINI_TIMEOUT_MS || '30000', 10),
    },
  };
};

export const config = getEnvConfig();
