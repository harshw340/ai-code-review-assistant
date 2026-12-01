import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

/** POST /api/auth/register - 201 { token, user } */
export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

/** POST /api/auth/login - 200 { token, user } */
export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
});

/** GET /api/auth/me - 200 { user } */
export const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.userId);
  res.json({ user });
});
