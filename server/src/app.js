import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimit.js';

const app = express();

// Behind Render/Railway/Vercel-style proxies (correct client IPs for rate limiting)
app.set('trust proxy', 1);

// Static serving (optional single-server deploy) needs a CSP that allows the
// Monaco editor CDN, blob workers and inline styles.
const staticDir = env.staticDir ? path.resolve(process.cwd(), env.staticDir) : '';
const servesStatic = Boolean(staticDir) && fs.existsSync(path.join(staticDir, 'index.html'));

app.use(
  helmet(
    servesStatic
      ? {
          contentSecurityPolicy: {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
              fontSrc: ["'self'", 'data:', 'https://cdn.jsdelivr.net'],
              workerSrc: ["'self'", 'blob:'],
              connectSrc: ["'self'"],
              imgSrc: ["'self'", 'data:'],
            },
          },
        }
      : { contentSecurityPolicy: false }
  )
);

// CORS: whitelist of CLIENT_ORIGIN in production; reflect any origin in dev.
app.use(
  cors({
    origin: env.clientOrigin.length ? env.clientOrigin : true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(generalLimiter);

// Liveness probe for Render/uptime checks
app.get('/api/health', (req, res) => res.json({ ok: true, mode: env.geminiApiKey ? 'ai' : 'demo' }));

app.use('/api', routes);

// Serve the built SPA and fall back to index.html for client routes
if (servesStatic) {
  app.use(express.static(staticDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
