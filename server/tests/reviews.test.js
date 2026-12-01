import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';

// Mock the Gemini service BEFORE importing anything that depends on it.
vi.mock('../src/services/gemini.service.js', () => ({
  reviewCode: vi.fn(),
  isDemoMode: vi.fn(() => false),
}));

// Import after the mock is registered (vitest hoists vi.mock calls anyway).
const { default: app } = await import('../src/app.js');
const { startDb, stopDb, registerUser, createProject } = await import('./helpers.js');
const gemini = await import('../src/services/gemini.service.js');
const { Review } = await import('../src/models/Review.js');
const { ApiError } = await import('../src/utils/ApiError.js');

const validAiOutput = {
  score: 72,
  explanation: 'The function sums all even numbers in an array.',
  readabilityIssues: ["Variable 'x' is not descriptive"],
  performanceSuggestions: ['Use a single reduce pass instead of filter then map'],
  bestPractices: ['Add input validation', 'Use const instead of var'],
  optimizedCode: 'const sumEvens = (nums) => nums.reduce((a, n) => (n % 2 === 0 ? a + n : a), 0);',
};

const code = 'function sumEven(arr) { var x = 0; for (let i=0;i<arr.length;i++){ if(arr[i]%2===0) x+=arr[i]; } return x; }';

beforeAll(() => {
  gemini.reviewCode.mockResolvedValue(validAiOutput);
  startDb();
});
// Clear the call history between tests so "not called" assertions are accurate
beforeEach(() => {
  gemini.reviewCode.mockClear();
});
afterAll(stopDb);

describe('POST /api/reviews (AI review flow, Gemini mocked)', () => {
  it('creates a review and persists the full AI payload (201)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    gemini.reviewCode.mockResolvedValueOnce(validAiOutput);

    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code });

    expect(res.status).toBe(201);
    expect(res.body.review.score).toBe(72);
    expect(res.body.review.language).toBe('javascript');
    expect(res.body.review.originalCode).toBe(code);
    expect(res.body.review.readabilityIssues).toHaveLength(1);
    expect(res.body.review.model).toBeTypeOf('string');
    expect(res.body.review.model).not.toBe('mock-reviewer');
  });

  it('rejects a bad language (400)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'rust', code });
    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => e.includes('language'))).toBe(true);
  });

  it('rejects missing code (400)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code: '' });
    expect(res.status).toBe(400);
  });

  it('rejects code above the 20,000 character limit (400)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code: 'a'.repeat(20001) });
    expect(res.status).toBe(400);
  });

  it('returns 404 when the project belongs to another user', async () => {
    const { token: tokenA } = await registerUser(app);
    const { token: tokenB } = await registerUser(app);
    const projectA = await createProject(app, tokenA);

    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ projectId: projectA._id, language: 'javascript', code });

    expect(res.status).toBe(404);
    expect(gemini.reviewCode).not.toHaveBeenCalled();
  });

  it('maps a Gemini service failure to 502 in the response', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    // The service module is mocked at the top of this file; the real retry/502
    // logic of gemini.service.js is unit-tested in tests/gemini.test.js.
    gemini.reviewCode.mockRejectedValue(new ApiError(502, 'AI review failed, please try again'));

    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code });

    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/AI review failed/i);
  });
});

describe('GET /api/reviews (history with pagination and filter)', () => {
  it('paginates and filters by project, newest first', async () => {
    const { token } = await registerUser(app);
    const { token: otherToken } = await registerUser(app);
    const project = await createProject(app, token);
    const otherProject = await createProject(app, token);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    const myId = me.body.user._id;

    await Review.insertMany(
      Array.from({ length: 12 }, (_, i) => ({
        userId: myId,
        projectId: project._id,
        language: 'javascript',
        originalCode: code,
        score: 50 + (i % 10),
        explanation: `seed ${i}`,
        optimizedCode: code,
        model: 'mock-reviewer',
      }))
    );
    await Review.create({
      userId: myId,
      projectId: otherProject._id,
      language: 'python',
      originalCode: 'x = 1',
      score: 90,
      explanation: 'other project seed',
      optimizedCode: 'x = 1',
      model: 'mock-reviewer',
    });

    const page1 = await request(app)
      .get('/api/reviews')
      .query({ projectId: project._id, page: 1, limit: 10 })
      .set('Authorization', `Bearer ${token}`);
    expect(page1.status).toBe(200);
    expect(page1.body.total).toBe(12);
    expect(page1.body.page).toBe(1);
    expect(page1.body.pages).toBe(2);
    expect(page1.body.reviews).toHaveLength(10);
    expect(page1.body.reviews[0].projectId.name).toBe(project.name);

    const page2 = await request(app)
      .get('/api/reviews')
      .query({ projectId: project._id, page: 2, limit: 10 })
      .set('Authorization', `Bearer ${token}`);
    expect(page2.body.reviews).toHaveLength(2);

    const filtered = await request(app)
      .get('/api/reviews')
      .query({ projectId: otherProject._id })
      .set('Authorization', `Bearer ${token}`);
    expect(filtered.body.total).toBe(1);
    expect(filtered.body.reviews[0].language).toBe('python');

    // User isolation: the other user sees none of these
    const strangers = await request(app)
      .get('/api/reviews')
      .query({ projectId: project._id })
      .set('Authorization', `Bearer ${otherToken}`);
    expect(strangers.body.total).toBe(0);
  });
});

describe('GET/DELETE /api/reviews/:id', () => {
  it('returns one review (200) and hides other users reviews (404)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    gemini.reviewCode.mockResolvedValueOnce(validAiOutput);

    const created = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code });
    const id = created.body.review._id;

    const got = await request(app).get(`/api/reviews/${id}`).set('Authorization', `Bearer ${token}`);
    expect(got.status).toBe(200);
    expect(got.body.review._id).toBe(id);
    expect(got.body.review.projectId.name).toBe(project.name);

    const { token: strangerToken } = await registerUser(app);
    const stolen = await request(app)
      .get(`/api/reviews/${id}`)
      .set('Authorization', `Bearer ${strangerToken}`);
    expect(stolen.status).toBe(404);
  });

  it('deletes a review (204)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);
    gemini.reviewCode.mockResolvedValueOnce(validAiOutput);

    const created = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code });
    const id = created.body.review._id;

    const del = await request(app)
      .delete(`/api/reviews/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    const got = await request(app).get(`/api/reviews/${id}`).set('Authorization', `Bearer ${token}`);
    expect(got.status).toBe(404);
  });
});
