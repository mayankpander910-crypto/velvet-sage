import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { env } from './config/env.js';
import { dispatchPending } from './services/notification.service.js';
import publicRoutes from './routes/public.routes.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import { uploadRoot } from './middleware/upload.middleware.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Render/Railway/Vercel proxies

/* Security headers */
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // images are embedded by the frontend origin
  contentSecurityPolicy: false, // API only serves JSON + images
}));

/* CORS — strict allowlist from env; credentials enabled for the auth cookie */
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true); // same-origin / curl / server-to-server
    if (env.clientOrigins.includes(origin)) return cb(null, true);
    // Development convenience: allow the hosted preview / sandbox origins so the
    // site works when opened through a port-forwarding preview URL. Never in prod.
    if (!env.isProd && /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.e2b\.app$/i.test(origin)) return cb(null, true);
    if (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return cb(null, true);
    return cb(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));

app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: false, limit: '200kb' }));

/* Basic request hygiene */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

/* Global soft rate limit (protects all API routes; specific routes have stricter limits) */
app.use('/api', rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
}));

/* Static: uploaded images */
app.use('/uploads', express.static(uploadRoot, {
  maxAge: '7d',
  etag: true,
  index: false,
  setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
}));

/* Health check */
app.get('/api/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } });
});

app.get('/api/internal/notifications/retry', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  const authorization = req.get('authorization') || '';
  const expected = secret ? Buffer.from(`Bearer ${secret}`) : Buffer.alloc(0);
  const supplied = Buffer.from(authorization);

  if (!secret || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } });
  }

  try {
    const results = await dispatchPending();
    res.json({ success: true, data: { processed: results.length } });
  } catch (error) {
    next(error);
  }
});

/* Routes */
app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

/* Errors */
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
