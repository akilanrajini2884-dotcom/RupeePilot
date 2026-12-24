import express from 'express';
import mongoose from 'mongoose';
import Goal, { serializeGoal } from '../models/Goal.js';
import { requireAuth } from '../middleware/auth.js';
import { awardPoints } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/goals
router.get('/', async (req, res) => {
  try {
    const query = { userId: req.userId };
    if (req.query.category) {
      query.category = String(req.query.category);
    }
    const goals = await Goal.find(query).sort({ createdAt: -1 }).lean();
    res.json(goals.map(serializeGoal));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read goals.', details: err.message });
  }
});

// POST /api/goals
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || body.name || '').trim();
    const targetAmount = Number(body.targetAmount ?? body.target_amount ?? 0);

    if (!title || !Number.isFinite(targetAmount) || targetAmount <= 0) {
      return res.status(400).json({ error: 'Goal title and positive targetAmount are required.' });
    }

    const currentAmount = Math.max(0, Number(body.currentAmount ?? body.current_amount ?? 0) || 0);
    const isComplete = currentAmount >= targetAmount;

    const goal = await Goal.create({
      userId: req.userId,
      title: title.slice(0, 120),
      category: String(body.category || 'General').trim(),
      targetAmount,
      currentAmount,
      monthlyContribution: Math.max(0, Number(body.monthlyContribution ?? 0) || 0),
      expectedReturnPct: Math.min(40, Math.max(0, Number(body.expectedReturnPct ?? 10) || 0)),
      targetDate: String(body.targetDate || 'Dec 2028').trim(),
      instrument: String(body.instrument || 'Mutual Fund SIP').trim(),
      notes: String(body.notes || '').slice(0, 400),
      meta: body.meta && typeof body.meta === 'object' ? body.meta : {},
      rewardClaimed: isComplete,
    });

    await awardPoints(
      req.userId,
      isComplete ? 50 : 10,
      isComplete ? `Completed goal: ${title}` : `Created goal: ${title}`,
      'goal'
    );

    res.status(201).json(serializeGoal(goal));
  } catch (err) {
    res.status(500).json({ error: 'Failed to create goal.', details: err.message });
  }
});

// PUT /api/goals/:id — update progress, meta breakdown, or add funds
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid goal ID.' });
    }

    const existing = await Goal.findOne({ _id: id, userId: req.userId });
    if (!existing) {
      return res.status(404).json({ error: 'Goal not found.' });
    }

    const body = req.body || {};
    if (body.title !== undefined) existing.title = String(body.title).trim().slice(0, 120);
    if (body.category !== undefined) existing.category = String(body.category).trim();
    if (body.targetAmount !== undefined) existing.targetAmount = Math.max(1, Number(body.targetAmount) || existing.targetAmount);
    if (body.currentAmount !== undefined) existing.currentAmount = Math.max(0, Number(body.currentAmount) || 0);
    if (body.addAmount !== undefined) {
      const addVal = Number(body.addAmount) || 0;
      existing.currentAmount = Math.max(0, existing.currentAmount + addVal);
    }
    if (body.monthlyContribution !== undefined) {
      existing.monthlyContribution = Math.max(0, Number(body.monthlyContribution) || 0);
    }
    if (body.expectedReturnPct !== undefined) {
      existing.expectedReturnPct = Math.min(40, Math.max(0, Number(body.expectedReturnPct) || 0));
    }
    if (body.targetDate !== undefined) existing.targetDate = String(body.targetDate).trim();
    if (body.instrument !== undefined) existing.instrument = String(body.instrument).trim();
    if (body.notes !== undefined) existing.notes = String(body.notes).slice(0, 400);
    if (body.meta !== undefined && typeof body.meta === 'object') {
      existing.meta = { ...(existing.meta || {}), ...body.meta };
      existing.markModified('meta');
    }

    const justCompleted =
      !existing.rewardClaimed && existing.currentAmount >= existing.targetAmount;
    if (justCompleted) {
      existing.rewardClaimed = true;
    }

    await existing.save();

    if (justCompleted) {
      await awardPoints(req.userId, 50, `Completed goal: ${existing.title}!`, 'goal');
    } else if (body.addAmount && Number(body.addAmount) > 0) {
      await awardPoints(req.userId, 5, `Contributed to goal: ${existing.title}`, 'goal');
    }

    res.json(serializeGoal(existing));
  } catch (err) {
    res.status(500).json({ error: 'Failed to update goal.', details: err.message });
  }
});

// DELETE /api/goals/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid goal ID.' });
    }

    const deleted = await Goal.findOneAndDelete({ _id: id, userId: req.userId }).lean();
    if (!deleted) {
      return res.status(404).json({ error: 'Goal not found.' });
    }

    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete goal.', details: err.message });
  }
});

export default router;
