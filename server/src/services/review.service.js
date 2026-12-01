import { Review } from '../models/Review.js';
import { tooManyRequests, notFound } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { getOwnedProject } from './project.service.js';
import { reviewCode, isDemoMode } from './gemini.service.js';

/**
 * Core flow (HLD Flow B + quota control):
 * ownership check -> per-user daily cap -> AI review -> persist -> return.
 */
export async function createReview(userId, { projectId, language, code }) {
  await getOwnedProject(userId, projectId);

  // App-level daily cap per user - protects the Gemini free-tier quota.
  // (The per-minute limiter in middleware/rateLimit.js handles bursts.)
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayCount = await Review.countDocuments({
    userId,
    createdAt: { $gte: startOfDay },
  });
  if (todayCount >= env.reviewDailyLimit) {
    throw tooManyRequests(
      `Daily review limit reached (${env.reviewDailyLimit}/day). The counter resets at midnight.`
    );
  }

  const result = await reviewCode(code, language);

  return Review.create({
    userId,
    projectId,
    language,
    originalCode: code,
    ...result,
    model: isDemoMode() ? 'mock-reviewer' : env.geminiModel,
  });
}

export async function listReviews(userId, { projectId, page, limit }) {
  const filter = { userId, ...(projectId ? { projectId } : {}) };
  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('projectId', 'name')
      .lean(),
    Review.countDocuments(filter),
  ]);
  return { reviews, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** Loads a single review with ownership enforced (404 otherwise). */
export async function getReview(userId, reviewId) {
  const review = await Review.findOne({ _id: reviewId, userId })
    .populate('projectId', 'name')
    .lean();
  if (!review) throw notFound('Review not found');
  return review;
}

export async function deleteReview(userId, reviewId) {
  const review = await Review.findOne({ _id: reviewId, userId });
  if (!review) throw notFound('Review not found');
  await review.deleteOne();
}
