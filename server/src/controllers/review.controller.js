import { asyncHandler } from '../utils/asyncHandler.js';
import * as reviewService from '../services/review.service.js';

/** POST /api/reviews - 201 { review } (core flow) */
export const create = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.userId, req.body);
  res.status(201).json({ review });
});

/** GET /api/reviews?projectId=&page=&limit= - 200 { reviews, total, page, pages } */
export const list = asyncHandler(async (req, res) => {
  const result = await reviewService.listReviews(req.userId, req.query);
  res.json(result);
});

/** GET /api/reviews/:id - 200 { review } */
export const getById = asyncHandler(async (req, res) => {
  const review = await reviewService.getReview(req.userId, req.params.id);
  res.json({ review });
});

/** DELETE /api/reviews/:id - 204 */
export const remove = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(req.userId, req.params.id);
  res.status(204).end();
});
