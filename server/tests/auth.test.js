import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { startDb, stopDb, registerUser } from './helpers.js';

beforeAll(startDb);
afterAll(stopDb);

describe('POST /api/auth/register', () => {
  it('registers a user and returns a token and safe user (201)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada Lovelace', email: 'ada@test.dev', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe('ada@test.dev');
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('rejects a duplicate email (409)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Copy Cat', email: 'ada@test.dev', password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already registered/i);
  });

  it('rejects an invalid email (400) with field errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'X', email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors.some((e) => e.includes('email'))).toBe(true);
  });

  it('rejects a short password (400)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'X', email: 'shortpw@test.dev', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => e.includes('password'))).toBe(true);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with valid credentials (200)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@test.dev', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe('ada@test.dev');
  });

  it('rejects a wrong password with a generic message (401)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@test.dev', password: 'wrong-password' });

    expect(res.status).toBe(401);
    // Same message for unknown email and wrong password: no user enumeration
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('rejects an unknown email (401)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@test.dev', password: 'password123' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid token (200)', async () => {
    const { token } = await registerUser(app);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toContain('@test.dev');
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('rejects a missing token (401)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects a garbage token (401)', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.jwt');
    expect(res.status).toBe(401);
  });
});
