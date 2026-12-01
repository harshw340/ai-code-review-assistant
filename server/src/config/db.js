import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connects to MongoDB. In development, when MONGO_URI is not set, an
 * in-memory MongoDB is started automatically so the project runs with
 * zero setup. In production MONGO_URI is required (validated in env.js).
 */
export async function connectDB() {
  let uri = env.mongoUri;

  if (!uri) {
    if (env.isProd) throw new Error('MONGO_URI is required in production');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('ai_code_review_dev');
    console.warn('[db] MONGO_URI not set - using in-memory MongoDB (data resets on restart)');
  }

  await mongoose.connect(uri);
  console.log(`[db] connected to "${mongoose.connection.name}"`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
