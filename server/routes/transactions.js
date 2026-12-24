import express from 'express';
import mongoose from 'mongoose';
import Transaction, { serializeTransaction } from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';
import {
  getCycleMetaForDate,
  isEmiTransaction,
  isVehicleMaintenance,
  syncCycleSnapshot,
} from '../utils/cycle.js';
import { awardPoints, recordDailyCheckIn } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

function buildTransactionDoc(raw, userId, salaryDay) {
  const rawAmount = Number(raw.amount);
  if (!Number.isFinite(rawAmount) || rawAmount === 0) return null;

  const type = raw.type
    ? String(raw.type).toLowerCase() === 'income'
      ? 'income'
      : 'expense'
    : rawAmount >= 0
    ? 'income'
    : 'expense';

  const signedAmount = type === 'expense' ? -Math.abs(rawAmount) : Math.abs(rawAmount);
  const rawDate = raw.date ? String(raw.date).slice(0, 10) : '';
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && !Number.isNaN(Date.parse(rawDate))
      ? rawDate
      : new Date().toISOString().slice(0, 10);
  const description = String(raw.description || raw.merchant || 'Transaction').trim().slice(0, 200);
  const category = String(raw.category || (type === 'income' ? 'Salary' : 'Others')).trim();
  const subCategory = String(raw.subCategory || '').trim();
  const mode = String(raw.mode || 'UPI').trim();
  const allowedSources = ['manual', 'csv', 'voice', 'image', 'autopay'];
  const source = allowedSources.includes(raw.source) ? raw.source : 'manual';

  const cycleMeta = getCycleMetaForDate(date, salaryDay);
  const candidate = {
    category,
    subCategory,
    description,
    isMaintenance: Boolean(raw.isMaintenance),
    isEmi: Boolean(raw.isEmi),
  };

  return {
    userId,
    date,
    cycleKey: cycleMeta.cycleKey,
    description,
    amount: signedAmount,
    type,
    category,
    subCategory,
    mode,
    source,
    isMaintenance: isVehicleMaintenance(candidate),
    isEmi: isEmiTransaction(candidate),
  };
}

// GET /api/transactions
router.get('/', async (req, res) => {
  try {
    const query = { userId: req.userId };
    if (req.query.cycleKey) {
      query.cycleKey = String(req.query.cycleKey);
    }
    const docs = await Transaction.find(query).sort({ date: -1, createdAt: -1 }).lean();
    res.json(docs.map(serializeTransaction));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read transactions.', details: err.message });
  }
});

// POST /api/transactions
router.post('/', async (req, res) => {
  try {
    const doc = buildTransactionDoc(req.body || {}, req.userId, req.user.salaryDay || 1);
    if (!doc) {
      return res.status(400).json({ error: 'Valid non-zero amount and description are required.' });
    }

    const created = await Transaction.create(doc);
    await syncCycleSnapshot(req.userId, created.cycleKey, req.user.salaryDay || 1);

    const pts = doc.source === 'voice' || doc.source === 'image' ? 10 : 5;
    await Promise.all([
      awardPoints(req.userId, pts, `Logged ${doc.type}: ${doc.description.slice(0, 40)}`, doc.source === 'voice' ? 'voice' : doc.source === 'image' ? 'receipt' : 'transaction'),
      recordDailyCheckIn(req.userId),
    ]);

    res.status(201).json(serializeTransaction(created));
  } catch (err) {
    res.status(500).json({ error: 'Failed to save transaction.', details: err.message });
  }
});

// POST /api/transactions/bulk
router.post('/bulk', async (req, res) => {
  try {
    const incoming = Array.isArray(req.body)
      ? req.body
      : req.body?.transactions || req.body?.rows || [];

    if (!Array.isArray(incoming) || incoming.length === 0) {
      return res.status(400).json({ error: 'Provide a non-empty array of transactions.' });
    }

    const salaryDay = req.user.salaryDay || 1;
    const docs = incoming
      .map((row) => buildTransactionDoc({ ...row, source: 'csv' }, req.userId, salaryDay))
      .filter(Boolean);

    if (docs.length === 0) {
      return res.status(400).json({ error: 'No valid transaction rows found in upload.' });
    }

    const inserted = await Transaction.insertMany(docs, { ordered: false });
    const touchedCycles = Array.from(new Set(inserted.map((t) => t.cycleKey)));
    await Promise.all(touchedCycles.map((ck) => syncCycleSnapshot(req.userId, ck, salaryDay)));

    await awardPoints(
      req.userId,
      Math.min(50, inserted.length * 2),
      `Imported ${inserted.length} transactions via CSV`,
      'transaction'
    );

    res.status(201).json({
      insertedCount: inserted.length,
      transactions: inserted.map(serializeTransaction),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to bulk import transactions.', details: err.message });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid transaction ID.' });
    }

    const deleted = await Transaction.findOneAndDelete({ _id: id, userId: req.userId }).lean();
    if (!deleted) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    await syncCycleSnapshot(req.userId, deleted.cycleKey, req.user.salaryDay || 1);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete transaction.', details: err.message });
  }
});

export default router;
