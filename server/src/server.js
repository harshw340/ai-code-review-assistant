import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await connectDB();
    const server = app.listen(env.port, () => {
      console.log(`[server] API ready on http://localhost:${env.port} (${env.nodeEnv})`);
      if (!env.geminiApiKey) {
        console.warn('[server] GEMINI_API_KEY not set - DEMO MODE active (mock reviews)');
      }
    });

    const shutdown = async (signal) => {
      console.log(`\n[server] ${signal} received - shutting down`);
      server.close();
      await disconnectDB();
      process.exit(0);
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[server] failed to start:', error.message);
    process.exit(1);
  }
}

start();
