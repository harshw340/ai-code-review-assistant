import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asyncHandler.js';
import { unauthorized } from '../utils/ApiError.js';
import { env } from '../config/env.js';

/**
 * Verifies the Authorization: Bearer <token> header and attaches req.userId.
 * Used on every protected route.
 */
export const auth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized();

  try {
    const payload = jwt.verify(token, env.jwtSecret); // throws on invalid or expired
    req.userId = payload.sub;
    next();
  } catch {
    throw unauthorized('Session expired or invalid. Please log in again.');
  }
});
