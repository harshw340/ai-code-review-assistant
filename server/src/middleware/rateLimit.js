import rateLimit from 'express-rate-limit';

const jsonHandler = (message) => (req, res) =>
  res.status(429).json({ success: false, message });

const standardOptions = {
  standardHeaders: 'draft-7', // RateLimit-* headers
  legacyHeaders: false,
};

/** Global limiter: generous, protects the whole API. */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  ...standardOptions,
  handler: jsonHandler('Too many requests, please slow down.'),
});

/** Stricter limiter for /auth: protects credential stuffing. Keyed by IP. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  ...standardOptions,
  handler: jsonHandler('Too many attempts, please try again in 15 minutes.'),
});

/**
 * Limiter for /reviews: keyed by USER id (falls back to IP before auth runs),
 * so users behind shared IPs do not exhaust each other's budget and heavy
 * accounts cannot burn Gemini quota.
 */
export const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  ...standardOptions,
  keyGenerator: (req) => req.userId?.toString() ?? req.ip,
  handler: jsonHandler('Too many reviews in a short time. Please wait a few minutes.'),
});
