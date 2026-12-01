import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';

let memServer = null;

/** Starts (once) an in-memory MongoDB and connects Mongoose to it. */
export async function startDb() {
  if (!memServer) memServer = await MongoMemoryServer.create();
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(memServer.getUri('vitest'));
  }
}

export async function stopDb() {
  await mongoose.disconnect();
  if (memServer) {
    await memServer.stop();
    memServer = null;
  }
}

let emailCounter = 0;

/** Registers a fresh user and returns { token, user }. */
export async function registerUser(app, overrides = {}) {
  emailCounter += 1;
  const payload = {
    name: `Test User ${emailCounter}`,
    email: `user${emailCounter}@test.dev`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  if (res.status !== 201) throw new Error(`registerUser failed: ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user, payload };
}

/** Creates a project for the given token. */
export async function createProject(app, token, overrides = {}) {
  const res = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Demo Project', defaultLanguage: 'javascript', ...overrides });
  if (res.status !== 201) throw new Error(`createProject failed: ${JSON.stringify(res.body)}`);
  return res.body.project;
}
