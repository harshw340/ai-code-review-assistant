/**
 * Daily quota test: runs in its own file so the REVIEW_DAILY_LIMIT=1 override
 * is isolated to this process's module registry (env.js is read at import time).
 */
process.env.REVIEW_DAILY_LIMIT = '1';

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';

// Dynamic imports AFTER the env override so env.js picks it up
const { default: app } = await import('../src/app.js');
const { startDb, stopDb, registerUser, createProject } = await import('./helpers.js');

beforeAll(startDb);
afterAll(stopDb);

describe('Per-user daily review cap', () => {
  it('allows the first review and blocks the second with 429 (demo mode, no API key)', async () => {
    const { token } = await registerUser(app);
    const project = await createProject(app, token);

    const first = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code: 'let a = 1;' });
    expect(first.status).toBe(201);
    expect(first.body.review.model).toBe('mock-reviewer'); // demo mode: no key in tests

    const second = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId: project._id, language: 'javascript', code: 'let a = 2;' });
    expect(second.status).toBe(429);
    expect(second.body.message).toMatch(/daily review limit/i);
  });
});
