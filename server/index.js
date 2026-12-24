import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { connectDB, isDbConnected } from './config/db.js';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import goalRoutes from './routes/goals.js';
import budgetRoutes from './routes/budget.js';
import analyticsRoutes from './routes/analytics.js';
import autopayRoutes from './routes/autopay.js';
import blendRoutes from './routes/blend.js';
import communityRoutes from './routes/community.js';
import rewardRoutes from './routes/rewards.js';
import agentRoutes from './routes/agent.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const DEFAULT_ALLOWED_ORIGINS = [
  'https://rupee-pilot-srzs.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

const corsOriginRaw = (process.env.CORS_ORIGIN || '').trim();
const envOrigins =
  corsOriginRaw && corsOriginRaw !== '*'
    ? corsOriginRaw.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)
    : [];
const allowAllOrigins = !corsOriginRaw || corsOriginRaw === '*';
const allowedOriginSet = new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const cleanOrigin = origin.replace(/\/+$/, '');
    if (allowAllOrigins || allowedOriginSet.has(cleanOrigin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};

// CORS & JSON body parsing must run before mounting routes
// cors() already answers preflight OPTIONS requests. A bare '*' path throws on Express 5
// (used by the root package / Vercel api/ function), crashing the whole server at import.
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

// Lightweight keep-alive & health check (works even before DB connects)
app.get('/api/health', async (_req, res) => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const hasMongoUri = Boolean((process.env.MONGODB_URI || '').trim());

  if (hasMongoUri && !isDbConnected()) {
    try {
      await connectDB();
    } catch (err) {
      return res.status(200).json({
        status: 'degraded',
        runtime: process.env.VERCEL ? 'vercel-serverless' : 'node',
        db: 'disconnected',
        dbError: err.message,
        authEnabled: true,
        geminiConfigured: Boolean(apiKey && apiKey !== 'your_gemini_api_key_here'),
      });
    }
  }

  return res.status(200).json({
    status: 'ok',
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'node',
    db: isDbConnected() ? 'connected' : 'disconnected',
    authEnabled: true,
    geminiConfigured: Boolean(apiKey && apiKey !== 'your_gemini_api_key_here'),
  });
});

// Ensure cached MongoDB connection is ready before every DB-backed API route
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('[RupeePilot DB] Connection failed:', err.message);
    return res.status(503).json({
      error: `Database unavailable: ${err.message}`,
    });
  }
});

// Mount modular multi-user API routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/autopay', autopayRoutes);
app.use('/api/blend', blendRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/rewards', rewardRoutes);
app.use('/api/agent', agentRoutes);

// Always return clean JSON for unknown /api routes (never Express HTML 404 pages)
app.use('/api', (req, res) => {
  res.status(404).json({
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Always return clean JSON for body-parse / CORS / runtime errors
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request payload.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Uploaded payload is too large (max 10 MB).' });
  }
  if (err?.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ error: err.message });
  }
  console.error('[RupeePilot Server] Unhandled error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
});

// Only bind a port when running locally (Vercel Serverless invokes the exported app)
if (!process.env.VERCEL) {
  connectDB()
    .catch((err) => {
      console.error('[RupeePilot Server] MongoDB connection warning:', err.message);
    })
    .finally(() => {
      app.listen(PORT, () => {
        console.log(`RupeePilot multi-user server listening on http://localhost:${PORT}`);
      });
    });
}

export default app;
