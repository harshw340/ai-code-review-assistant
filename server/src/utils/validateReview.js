import { badGateway } from './ApiError.js';

const MAX_ITEMS = 10;
const MAX_ITEM_LENGTH = 500;
const MAX_EXPLANATION = 4000;
const MAX_OPTIMIZED_CODE = 50000;

/**
 * Hardens the raw JSON returned by the LLM before it reaches the database:
 * - score clamped to 0-100,
 * - strings coerced and length-capped,
 * - suggestion arrays trimmed, capped and de-duplicated of empties.
 * Throws 502 when the output is structurally unusable.
 */
export function validateReview(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw badGateway('AI review failed: unusable output');
  }

  const score = Number(raw.score);
  if (!Number.isFinite(score)) {
    throw badGateway('AI review failed: missing score');
  }

  const explanation = typeof raw.explanation === 'string' ? raw.explanation.trim() : '';
  const optimizedCode = typeof raw.optimizedCode === 'string' ? raw.optimizedCode : '';
  if (!explanation || !optimizedCode.trim()) {
    throw badGateway('AI review failed: missing explanation or optimized code');
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    explanation: explanation.slice(0, MAX_EXPLANATION),
    readabilityIssues: cleanList(raw.readabilityIssues),
    performanceSuggestions: cleanList(raw.performanceSuggestions),
    bestPractices: cleanList(raw.bestPractices),
    optimizedCode: optimizedCode.slice(0, MAX_OPTIMIZED_CODE),
  };
}

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, MAX_ITEM_LENGTH))
    .slice(0, MAX_ITEMS);
}
