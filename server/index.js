import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { readDb, writeDb } from './store.js';
import { generateChatResponse } from './agent.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.options('*', cors());
app.use(express.json({ limit: '2mb' }));

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizeTransaction(raw) {
  const rawAmount = Number(raw.amount);
  if (Number.isNaN(rawAmount) || rawAmount === 0) {
    return null;
  }

  const type = raw.type
    ? String(raw.type).toLowerCase()
    : rawAmount >= 0
      ? 'income'
      : 'expense';

  const signedAmount =
    type === 'expense' ? -Math.abs(rawAmount) : Math.abs(rawAmount);

  return {
    id: raw.id || createId('txn'),
    date: raw.date ? String(raw.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
    description: String(raw.description || raw.merchant || 'Transaction').trim(),
    amount: signedAmount,
    type,
    category: String(raw.category || (type === 'income' ? 'Salary' : 'Other')).trim(),
    mode: String(raw.mode || 'UPI').trim(),
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    port: PORT,
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim() !== '' &&
      process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
    ),
  });
});

// Transactions
app.get('/api/transactions', async (_req, res) => {
  try {
    const db = await readDb();
    const sorted = [...db.transactions].sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read transactions', details: err.message });
  }
});

app.post('/api/transactions', async (req, res) => {
  try {
    const created = sanitizeTransaction(req.body || {});
    if (!created) {
      return res.status(400).json({ error: 'Valid non-zero amount and description are required.' });
    }

    const db = await readDb();
    db.transactions.unshift(created);
    await writeDb(db);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save transaction', details: err.message });
  }
});

app.post('/api/transactions/bulk', async (req, res) => {
  try {
    const incoming = Array.isArray(req.body)
      ? req.body
      : req.body?.transactions || req.body?.rows || [];

    if (!Array.isArray(incoming) || incoming.length === 0) {
      return res.status(400).json({ error: 'Provide a non-empty array of transactions.' });
    }

    const sanitized = incoming.map(sanitizeTransaction).filter(Boolean);
    if (sanitized.length === 0) {
      return res.status(400).json({ error: 'No valid transaction rows found in upload.' });
    }

    const db = await readDb();
    db.transactions = [...sanitized, ...db.transactions];
    await writeDb(db);

    res.status(201).json({
      insertedCount: sanitized.length,
      transactions: sanitized,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk import transactions', details: err.message });
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await readDb();
    const initialLen = db.transactions.length;
    db.transactions = db.transactions.filter((t) => String(t.id) !== String(id));

    if (db.transactions.length === initialLen) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    await writeDb(db);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete transaction', details: err.message });
  }
});

// Goals
app.get('/api/goals', async (_req, res) => {
  try {
    const db = await readDb();
    res.json(db.goals);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read goals', details: err.message });
  }
});

app.post('/api/goals', async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || body.name || '').trim();
    const targetAmount = Number(body.targetAmount ?? body.target_amount ?? 0);

    if (!title || targetAmount <= 0) {
      return res.status(400).json({ error: 'Goal title and positive targetAmount are required.' });
    }

    const newGoal = {
      id: body.id || createId('goal'),
      title,
      category: String(body.category || 'General').trim(),
      targetAmount,
      currentAmount: Math.max(0, Number(body.currentAmount ?? body.current_amount ?? 0)),
      monthlyContribution: Math.max(0, Number(body.monthlyContribution ?? 0)),
      targetDate: String(body.targetDate || 'Dec 2028').trim(),
      instrument: String(body.instrument || 'Mutual Fund SIP').trim(),
    };

    const db = await readDb();
    db.goals.unshift(newGoal);
    await writeDb(db);
    res.status(201).json(newGoal);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create goal', details: err.message });
  }
});

app.delete('/api/goals/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await readDb();
    const initialLen = db.goals.length;
    db.goals = db.goals.filter((g) => String(g.id) !== String(id));

    if (db.goals.length === initialLen) {
      return res.status(404).json({ error: 'Goal not found.' });
    }

    await writeDb(db);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete goal', details: err.message });
  }
});

// Budget
app.get('/api/budget', async (_req, res) => {
  try {
    const db = await readDb();
    res.json(db.budget);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read budget', details: err.message });
  }
});

app.put('/api/budget', async (req, res) => {
  try {
    const incoming = req.body || {};
    const db = await readDb();
    const updatedBudget = {
      ...db.budget,
      ...incoming,
    };

    if (incoming.monthlyLimit !== undefined && incoming.monthlyBudget === undefined) {
      updatedBudget.monthlyBudget = Number(incoming.monthlyLimit);
    } else if (incoming.monthlyBudget !== undefined && incoming.monthlyLimit === undefined) {
      updatedBudget.monthlyLimit = Number(incoming.monthlyBudget);
    }

    db.budget = updatedBudget;
    await writeDb(db);
    res.json(updatedBudget);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update budget', details: err.message });
  }
});

// AI Agent Chat
app.post('/api/agent/chat', async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    const db = await readDb();
    const result = await generateChatResponse(message, db, history);
    res.json(result);
  } catch (err) {
    console.error('[RupeePilot Server] /api/agent/chat error:', err);
    res.status(500).json({ error: 'AI agent failed to respond', details: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`RupeePilot Express server listening on http://localhost:${PORT}`);
});
