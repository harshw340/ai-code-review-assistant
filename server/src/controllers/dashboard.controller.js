import { asyncHandler } from '../utils/asyncHandler.js';
import { getStats } from '../services/dashboard.service.js';

/** GET /api/dashboard/stats - 200 { totalProjects, totalReviews, averageScore, recentReviews } */
export const stats = asyncHandler(async (req, res) => {
  const data = await getStats(req.userId);
  res.json(data);
});
