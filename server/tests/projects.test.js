import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { startDb, stopDb, registerUser, createProject } from './helpers.js';
import { Review } from '../src/models/Review.js';

beforeAll(startDb);
afterAll(stopDb);

describe('Projects CRUD with per-user isolation', () => {
  let tokenA;
  let tokenB;

  beforeAll(async () => {
    ({ token: tokenA } = await registerUser(app));
    ({ token: tokenB } = await registerUser(app));
  });

  it('creates a project (201)', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'My Capstone', description: 'final year project', defaultLanguage: 'python' });

    expect(res.status).toBe(201);
    expect(res.body.project.name).toBe('My Capstone');
    expect(res.body.project.defaultLanguage).toBe('python');
  });

  it('rejects an empty name (400)', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: '' });

    expect(res.status).toBe(400);
  });

  it("lists only the current user's projects, newest first", async () => {
    await createProject(app, tokenA, { name: 'A-one' });
    await createProject(app, tokenB, { name: 'B-one' });
    await createProject(app, tokenA, { name: 'A-two' });

    const res = await request(app).get('/api/projects').set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    const names = res.body.projects.map((p) => p.name);
    expect(names).toContain('A-one');
    expect(names).toContain('A-two');
    expect(names).not.toContain('B-one');
    expect(names[0]).toBe('A-two');
  });

  it('returns the project with recentReviews (200)', async () => {
    const project = await createProject(app, tokenA, { name: 'Detail' });
    const res = await request(app)
      .get(`/api/projects/${project._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.project.name).toBe('Detail');
    expect(Array.isArray(res.body.recentReviews)).toBe(true);
  });

  it("hides other users' projects behind 404 (no existence leak)", async () => {
    const projectB = await createProject(app, tokenB, { name: 'Secret B' });
    const res = await request(app)
      .get(`/api/projects/${projectB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(404);
  });

  it('rejects a malformed id (400)', async () => {
    const res = await request(app)
      .get('/api/projects/not-an-id')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(400);
  });

  it('renames a project (200)', async () => {
    const project = await createProject(app, tokenA, { name: 'Old Name' });
    const res = await request(app)
      .put(`/api/projects/${project._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'New Name' });

    expect(res.status).toBe(200);
    expect(res.body.project.name).toBe('New Name');
  });

  it('deletes a project (204) and cascades its reviews', async () => {
    const { user } = await registerUser(app);
    const project = await createProject(app, tokenA, { name: 'Doomed' });

    await Review.create({
      userId: user._id,
      projectId: project._id,
      language: 'javascript',
      originalCode: 'let x = 1;',
      score: 50,
      explanation: 'seed review for cascade test',
      optimizedCode: 'const x = 1;',
      model: 'mock-reviewer',
    });
    expect(await Review.countDocuments({ projectId: project._id })).toBe(1);

    const del = await request(app)
      .delete(`/api/projects/${project._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(del.status).toBe(204);

    const gone = await request(app)
      .get(`/api/projects/${project._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(gone.status).toBe(404);

    expect(await Review.countDocuments({ projectId: project._id })).toBe(0);
  });

  it("forbids deleting another user's project (404)", async () => {
    const projectB = await createProject(app, tokenB, { name: 'Keep me' });
    const res = await request(app)
      .delete(`/api/projects/${projectB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);

    const stillThere = await request(app)
      .get(`/api/projects/${projectB._id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(stillThere.status).toBe(200);
  });
});
