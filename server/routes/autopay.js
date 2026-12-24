import express from 'express';
import mongoose from 'mongoose';
import Autopay, { serializeAutopay } from '../models/Autopay.js';
import Transaction, { serializeTransaction } from '../models/Transaction.js';
import { requireAuth } from '../middleware/auth.js';
import { getCycleMetaForDate, syncCycleSnapshot } from '../utils/cycle.js';
import { awardPoints } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/autopay
router.get('/', async (req, res) => {
  try {
    const items = await Autopay.find({ userId: req.userId }).sort({ dueDay: 1 }).lean();
    res.json(items.map(serializeAutopay));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load autopay items.', details: err.message });
  }
});

// POST /api/autopay
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const amount = Number(body.amount) || 0;
    const dueDay = Math.min(31, Math.max(1, Math.round(Number(body.dueDay) || 1)));

    if (!title || amount <= 0) {
      return res.status(400).json({ error: 'Title and positive amount are required.' });
    }

    const created = await Autopay.create({
      userId: req.userId,
      title: title.slice(0, 120),
      amount,
      category: String(body.category || 'Subscription').trim(),
      dueDay,
      frequency: ['monthly', 'quarterly', 'yearly'].includes(body.frequency)
        ? body.frequency
        : 'monthly',
      mode: String(body.mode || 'Auto-Debit').trim(),
      active: body.active !== false,
    });

    await awardPoints(req.userId, 5, `Added autopay tracker: ${title}`, 'autopay');
    res.status(201).json(serializeAutopay(created));
  } catch (err) {
    res.status(500).json({ error: 'Failed to create autopay entry.', details: err.message });
  }
});

// PUT /api/autopay/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid autopay ID.' });
    }

    const item = await Autopay.findOne({ _id: id, userId: req.userId });
    if (!item) return res.status(404).json({ error: 'Autopay entry not found.' });

    const body = req.body || {};
    if (body.title !== undefined) item.title = String(body.title).trim().slice(0, 120);
    if (body.amount !== undefined) item.amount = Math.max(1, Number(body.amount) || item.amount);
    if (body.category !== undefined) item.category = String(body.category).trim();
    if (body.dueDay !== undefined) item.dueDay = Math.min(31, Math.max(1, Math.round(Number(body.dueDay) || 1)));
    if (body.frequency !== undefined && ['monthly', 'quarterly', 'yearly'].includes(body.frequency)) {
      item.frequency = body.frequency;
    }
    if (body.mode !== undefined) item.mode = String(body.mode).trim();
    if (body.active !== undefined) item.active = Boolean(body.active);

    await item.save();
    res.json(serializeAutopay(item));
  } catch (err) {
    res.status(500).json({ error: 'Failed to update autopay entry.', details: err.message });
  }
});

// POST /api/autopay/:id/log — One-tap log recurring autopay as transaction
router.post('/:id/log', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid autopay ID.' });
    }

    const item = await Autopay.findOne({ _id: id, userId: req.userId });
    if (!item) return res.status(404).json({ error: 'Autopay entry not found.' });

    const date = new Date().toISOString().slice(0, 10);
    const meta = getCycleMetaForDate(date, req.user.salaryDay || 1);
    const isEmi = item.category.toLowerCase().includes('emi') || item.title.toLowerCase().includes('emi');

    const tx = await Transaction.create({
      userId: req.userId,
      date,
      cycleKey: meta.cycleKey,
      description: `${item.title} (Autopay)`,
      amount: -Math.abs(item.amount),
      type: 'expense',
      category: item.category === 'SIP' ? 'SIP & Investments' : item.category === 'EMI' ? 'EMI & Loans' : item.category === 'Subscription' || item.category === 'Bill' ? 'Bills' : item.category,
      mode: item.mode || 'Auto-Debit',
      source: 'autopay',
      isEmi,
    });

    item.lastLoggedDate = date;
    await item.save();
    await syncCycleSnapshot(req.userId, meta.cycleKey, req.user.salaryDay || 1);
    await awardPoints(req.userId, 5, `Logged autopay: ${item.title}`, 'autopay');

    res.status(201).json({
      autopay: serializeAutopay(item),
      transaction: serializeTransaction(tx),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to log autopay transaction.', details: err.message });
  }
});

// DELETE /api/autopay/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid autopay ID.' });
    }
    const deleted = await Autopay.findOneAndDelete({ _id: id, userId: req.userId }).lean();
    if (!deleted) return res.status(404).json({ error: 'Autopay entry not found.' });
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete autopay entry.', details: err.message });
  }
});

export default router;
