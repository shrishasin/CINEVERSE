import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { checkDatabaseHealth, shutdownDatabase } from './lib/prisma.js';
import { verifyTmdbConnection } from './services/tmdbClient.js';
import { authRouter } from './routes/auth.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { platformRouter } from './routes/platform.routes.js';
import { libraryRouter } from './routes/library.routes.js';
import { ratingsRouter } from './routes/ratings.routes.js';
import { reviewsRouter } from './routes/reviews.routes.js';
import { discussionsRouter } from './routes/discussions.routes.js';
import { commentsRouter } from './routes/comments.routes.js';
import { remindersRouter } from './routes/reminders.routes.js';
import { activityRouter } from './routes/activity.routes.js';
import { moviesRouter } from './routes/movies.routes.js';
import { tvRouter } from './routes/tv.routes.js';
import { peopleRouter } from './routes/people.routes.js';
import { homeRouter } from './routes/home.routes.js';
import { errorHandler, notFoundHandler } from './utils/errors.js';

const app = express();

// Trust the single reverse proxy hop (Render) so req.ip and express-rate-limit
// accurately identify clients from X-Forwarded-For without allowing IP spoofing.
app.set('trust proxy', 1);

function normalizeRequestOrigin(origin: string): string {
  const cleaned = origin.trim().replace(/\/+$/, '');
  try {
    return new URL(cleaned).origin.toLowerCase();
  } catch {
    return cleaned.toLowerCase();
  }
}

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }
    const normalized = normalizeRequestOrigin(origin);
    if (env.frontendOrigins.includes(normalized)) {
      callback(null, true);
      return;
    }
    console.warn('[CORS] Blocked request from unconfigured origin', {
      origin: normalized,
      allowedOrigins: env.frontendOrigins,
    });
    callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// Execute CORS & explicit preflight handling before security headers, rate limiters, and routes
app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '64kb' }));

// Lightweight request logging (omits tokens, query secrets, and headers)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    if (env.nodeEnv !== 'test') {
      const durationMs = Date.now() - start;
      console.log(`[HTTP] ${req.method} ${req.path} ${res.statusCode} ${durationMs}ms`);
    }
  });
  next();
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests to CINEVERSE API. Please pause briefly and try again.',
      status: 429,
    },
  },
});

app.use('/api', apiLimiter);

app.get('/api/health', async (_req, res) => {
  const database = await checkDatabaseHealth();
  const status = database.configured && !database.connected ? 'degraded' : 'ok';

  res.status(200).json({
    success: true,
    status,
    tmdbConfigured: Boolean(env.tmdbToken),
    tmdbAuthMode: env.tmdbAuthMode,
    database,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health/tmdb', async (_req, res) => {
  const tmdb = await verifyTmdbConnection();
  res.status(tmdb.connected ? 200 : 502).json({
    success: tmdb.connected,
    ...tmdb,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/platform', platformRouter);
app.use('/api/library', libraryRouter);
app.use('/api/ratings', ratingsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/discussions', discussionsRouter);
app.use('/api/comments', commentsRouter);
app.use('/api/reminders', remindersRouter);
app.use('/api/activity', activityRouter);
app.use('/api', homeRouter);
app.use('/api/movies', moviesRouter);
app.use('/api/tv', tvRouter);
app.use('/api/people', peopleRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.port, () => {
  console.log(`CINEVERSE API server listening on http://localhost:${env.port}`);
  console.log('[CORS] Allowed frontend origins:', env.frontendOrigins);
});

async function handleShutdown(signal: string): Promise<void> {
  console.log(`[Server] Received ${signal}. Closing HTTP server and database pool...`);
  server.close(async () => {
    await shutdownDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => void handleShutdown('SIGINT'));
process.on('SIGTERM', () => void handleShutdown('SIGTERM'));
