import express from 'express';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { clampSalaryDay, rebuildUserCycles } from '../utils/cycle.js';
import { awardPoints } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/budget
router.get('/', async (req, res) => {
  res.json(req.user.budget || {
    monthlyIncome: 0,
    monthlyLimit: 0,
    monthlyBudget: 0,
    monthlyEmi: 0,
    emergencyFundTarget: 0,
    emergencyFundCurrent: 0,
    categories: {},
  });
});

// PUT /api/budget
router.put('/', async (req, res) => {
  try {
    const incoming = req.body || {};
    const prevBudget = req.user.budget || {};
    const nextBudget = {
      ...prevBudget,
      monthlyIncome:
        incoming.monthlyIncome !== undefined
          ? Math.max(0, Number(incoming.monthlyIncome) || 0)
          : prevBudget.monthlyIncome || 0,
      monthlyLimit:
        incoming.monthlyLimit !== undefined
          ? Math.max(0, Number(incoming.monthlyLimit) || 0)
          : incoming.monthlyBudget !== undefined
          ? Math.max(0, Number(incoming.monthlyBudget) || 0)
          : prevBudget.monthlyLimit || 0,
      monthlyBudget:
        incoming.monthlyBudget !== undefined
          ? Math.max(0, Number(incoming.monthlyBudget) || 0)
          : incoming.monthlyLimit !== undefined
          ? Math.max(0, Number(incoming.monthlyLimit) || 0)
          : prevBudget.monthlyBudget || 0,
      monthlyEmi:
        incoming.monthlyEmi !== undefined
          ? Math.max(0, Number(incoming.monthlyEmi) || 0)
          : prevBudget.monthlyEmi || 0,
      emergencyFundTarget:
        incoming.emergencyFundTarget !== undefined
          ? Math.max(0, Number(incoming.emergencyFundTarget) || 0)
          : prevBudget.emergencyFundTarget || 0,
      emergencyFundCurrent:
        incoming.emergencyFundCurrent !== undefined
          ? Math.max(0, Number(incoming.emergencyFundCurrent) || 0)
          : prevBudget.emergencyFundCurrent || 0,
      categories:
        incoming.categories && typeof incoming.categories === 'object'
          ? incoming.categories
          : prevBudget.categories || {},
    };

    const setFields = { budget: nextBudget };
    let rebuild = false;
    let nextSalaryDay = req.user.salaryDay || 1;
    if (incoming.salaryDay !== undefined) {
      nextSalaryDay = clampSalaryDay(incoming.salaryDay);
      if (nextSalaryDay !== req.user.salaryDay) {
        setFields.salaryDay = nextSalaryDay;
        rebuild = true;
      }
    }

    await User.findByIdAndUpdate(req.userId, { $set: setFields });
    if (rebuild) {
      await rebuildUserCycles(req.userId, nextSalaryDay);
    }

    // Small reward if user configures a positive monthly limit for the first time
    if (!prevBudget.monthlyLimit && nextBudget.monthlyLimit > 0) {
      await awardPoints(req.userId, 20, 'Set up monthly budget limit', 'budget');
    }

    res.json(nextBudget);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update budget.', details: err.message });
  }
});

export default router;
