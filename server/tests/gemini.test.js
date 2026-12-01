/**
 * Unit tests for the REAL gemini.service.js (retry, timeout, validation, 502).
 * @google/genai is mocked so no network calls happen and the retry/502 logic
 * actually executes (unlike tests/reviews.test.js, which mocks the service).
 */
process.env.GEMINI_API_KEY = 'test-key';
process.env.GEMINI_TIMEOUT_MS = '1000';

import { describe, it, expect, beforeAll, vi } from 'vitest';

const { mockGenerateContent } = vi.hoisted(() => ({ mockGenerateContent: vi.fn() }));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    constructor(cfg) {
      this.cfg = cfg;
      this.models = { generateContent: mockGenerateContent };
    }
  },
}));

const { reviewCode } = await import('../src/services/gemini.service.js');

const validOutput = {
  score: 72,
  explanation: 'Sums even numbers.',
  readabilityIssues: ['a'],
  performanceSuggestions: ['b'],
  bestPractices: ['c'],
  optimizedCode: 'const f = (n) => n;',
};

beforeAll(() => mockGenerateContent.mockReset());

describe('gemini.service.reviewCode', () => {
  it('returns a validated review for good JSON output', async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: JSON.stringify(validOutput) });

    const result = await reviewCode('let x = 1;', 'javascript');
    expect(result.score).toBe(72);
    expect(result.explanation).toBe('Sums even numbers.');
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);

    // Prompt safety: user code is delimited as data
    const arg = mockGenerateContent.mock.calls[0][0];
    expect(arg.contents).toContain('<code>');
    expect(arg.config.responseMimeType).toBe('application/json');
  });

  it('retries once and succeeds when the first response is malformed', async () => {
    mockGenerateContent
      .mockReset()
      .mockResolvedValueOnce({ text: 'this is not json at all' })
      .mockResolvedValueOnce({ text: JSON.stringify(validOutput) });

    const result = await reviewCode('let x = 1;', 'javascript');
    expect(result.score).toBe(72);
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it('throws 502 after two malformed responses', async () => {
    mockGenerateContent.mockReset().mockResolvedValue({ text: 'garbage' });

    await expect(reviewCode('let x = 1;', 'javascript')).rejects.toMatchObject({ status: 502 });
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it('treats an empty response (safety block) as retryable and then 502', async () => {
    mockGenerateContent.mockReset().mockResolvedValue({ text: '' });

    await expect(reviewCode('let x = 1;', 'javascript')).rejects.toMatchObject({
      status: 502,
      message: expect.stringMatching(/empty response/i),
    });
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it('clamps oversized values coming back from the model', async () => {
    mockGenerateContent.mockReset().mockResolvedValueOnce({
      text: JSON.stringify({
        ...validOutput,
        score: 999,
        readabilityIssues: Array.from({ length: 15 }, (_, i) => `issue ${i}`),
        optimizedCode: 'x'.repeat(60000),
      }),
    });

    const result = await reviewCode('let x = 1;', 'javascript');
    expect(result.score).toBe(100);
    expect(result.readabilityIssues).toHaveLength(10);
    expect(result.optimizedCode.length).toBeLessThanOrEqual(50000);
  });

  it('strips markdown fences around the JSON', async () => {
    mockGenerateContent.mockReset().mockResolvedValueOnce({
      text: '```json\n' + JSON.stringify(validOutput) + '\n```',
    });

    const result = await reviewCode('let x = 1;', 'javascript');
    expect(result.score).toBe(72);
  });
});
