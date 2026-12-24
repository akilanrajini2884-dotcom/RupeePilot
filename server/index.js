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

const corsOriginRaw = (process.env.CORS_ORIGIN || '*').trim();
const corsOrigin =
  corsOriginRaw === '*'
    ? '*'
    : corsOriginRaw.split(',').map((s) => s.trim()).filter(Boolean);

app.use(
  cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.options('*', cors());
app.use(express.json({ limit: '10mb' }));

// Lightweight keep-alive health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    db: isDbConnected() ? 'connected' : 'disconnected',
  });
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

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('[RupeePilot Server] MongoDB connection warning:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`RupeePilot multi-user server listening on http://localhost:${PORT}`);
  });
}

start();
