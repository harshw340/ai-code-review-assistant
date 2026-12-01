import mongoose from 'mongoose';
import { LANGUAGES } from './Project.js';

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    language: { type: String, enum: LANGUAGES, required: true },
    originalCode: { type: String, required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    explanation: { type: String, required: true },
    readabilityIssues: { type: [String], default: [] },
    performanceSuggestions: { type: [String], default: [] },
    bestPractices: { type: [String], default: [] },
    optimizedCode: { type: String, required: true },
    // Which model produced the review ("mock-reviewer" in demo mode) - useful for auditing
    model: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reviewSchema.index({ userId: 1, createdAt: -1 });
reviewSchema.index({ projectId: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
