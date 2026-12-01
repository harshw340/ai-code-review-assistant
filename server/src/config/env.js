import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

/**
 * Central environment config. Fails fast in production when a critical
 * variable is missing; provides safe development defaults locally.
 */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd,
  port: Number(process.env.PORT ?? 5000),

  // Database (empty => dev-only in-memory MongoDB, see config/db.js)
  mongoUri: process.env.MONGO_URI ?? '',

  // Auth
  jwtSecret: process.env.JWT_SECRET ?? (isProd ? null : 'dev-only-insecure-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',

  // Gemini (empty key => demo mode, see services/gemini.service.js)
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS ?? 30000),

  // Guards
  reviewDailyLimit: Number(process.env.REVIEW_DAILY_LIMIT ?? 20),
  maxCodeLength: Number(process.env.MAX_CODE_LENGTH ?? 20000),

  // CORS: comma-separated whitelist; empty => reflect any origin (dev only)
  clientOrigin: (process.env.CLIENT_ORIGIN ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  // Optional: serve the built client from Express (single-server deploy)
  staticDir: process.env.STATIC_DIR ?? '',
};

if (isProd && !env.jwtSecret) {
  throw new Error('JWT_SECRET is required in production');
}
if (isProd && !env.mongoUri) {
  throw new Error('MONGO_URI is required in production');
}
