import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { buildPrompt } from '../utils/prompt.js';
import { validateReview } from '../utils/validateReview.js';
import { badGateway } from '../utils/ApiError.js';

// Max concurrent Gemini calls across the process: protects quota and latency
// when several users click "Review Code" at the same time.
let limiter = null;
async function getLimiter() {
  if (!limiter) {
    const { default: pLimit } = await import('p-limit');
    limiter = pLimit(3);
  }
  return limiter;
}

const ai = env.geminiApiKey ? new GoogleGenAI({ apiKey: env.geminiApiKey }) : null;

/**
 * Calls Gemini and returns a validated review object.
 * - Forces JSON output (responseMimeType) at low temperature.
 * - Aborts the request after GEMINI_TIMEOUT_MS.
 * - Retries once on transient failure (timeout, empty/malformed output).
 * - Throws 502 when the AI is unusable; never 500.
 */
export async function reviewCode(code, language) {
  if (!ai) return demoReview(code, language);
  const limit = await getLimiter();

  return limit(async () => {
    let lastError = 'AI review failed, please try again';
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const text = await callGemini(code, language);
        if (!text || !text.trim()) {
          // Empty response usually means the answer was blocked by safety filters
          lastError = 'AI returned an empty response (it may have been blocked). Please adjust the code and try again.';
          continue;
        }
        return validateReview(parseJson(text));
      } catch (error) {
        lastError = error?.name === 'AbortError'
          ? 'AI review timed out, please try again'
          : error instanceof Error && error.name !== 'AbortError' && error.message
            ? `AI review failed, please try again (${error.message.slice(0, 120)})`
            : lastError;
      }
    }
    throw badGateway(lastError);
  });
}

async function callGemini(code, language) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.geminiTimeoutMs);
  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: buildPrompt(code, language),
      config: {
        responseMimeType: 'application/json', // forces valid JSON output
        temperature: 0.2,
        abortSignal: controller.signal,
      },
    });
    return response.text;
  } finally {
    clearTimeout(timer);
  }
}

/** Strips accidental markdown fences, then parses. */
function parseJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('no JSON object in response');
  return JSON.parse(cleaned.slice(start, end + 1));
}

/**
 * DEMO MODE - used when GEMINI_API_KEY is not configured.
 * Returns a clearly-labelled static review so the full flow (editor -> review
 * -> history -> diff) works during development and demos without quota.
 * `model: 'mock-reviewer'` is stored on the review document for transparency.
 */
function demoReview(code, language) {
  const lineCount = code.split('\n').length;
  return validateReview({
    score: 78,
    explanation: `Demo mode: this is a locally generated sample review for your ${lineCount}-line ${language} snippet. Add GEMINI_API_KEY to the server environment to enable real AI reviews.`,
    readabilityIssues: ['Demo mode: real issues are reported once the Gemini API key is configured.'],
    performanceSuggestions: ['Demo mode: connect a Gemini API key to get performance feedback for this snippet.'],
    bestPractices: ['Demo mode: set GEMINI_API_KEY and GEMINI_MODEL in the server .env file.'],
    optimizedCode: `// Demo mode - your ${language} code is shown unchanged.\n// Configure GEMINI_API_KEY on the server for an AI-optimized version.\n\n${code}`,
  });
}

export const isDemoMode = () => !ai;
