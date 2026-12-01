import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { Review } from '../models/Review.js';

/** Aggregated numbers for the dashboard page. */
export async function getStats(userId) {
  const [totalProjects, totalReviews, avgResult, recentReviews] = await Promise.all([
    Project.countDocuments({ userId }),
    Review.countDocuments({ userId }),
    Review.aggregate([
      { $match: { userId: toObjectId(userId) } },
      { $group: { _id: null, avg: { $avg: '$score' } } },
    ]),
    Review.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('projectId', 'name')
      .lean(),
  ]);

  return {
    totalProjects,
    totalReviews,
    // LLM scores vary between runs - present the average as directional.
    averageScore: avgResult.length ? Math.round(avgResult[0].avg) : null,
    recentReviews,
  };
}

const toObjectId = (id) => new mongoose.Types.ObjectId(id);
