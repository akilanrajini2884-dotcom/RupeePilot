import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { buildAnalyticsResponse, clampSalaryDay, rebuildUserCycles } from '../utils/cycle.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/analytics/cycles?cycleKey=YYYY-MM
router.get('/cycles', async (req, res) => {
  try {
    const requestedKey = req.query.cycleKey ? String(req.query.cycleKey) : null;
    const payload = await buildAnalyticsResponse(req.user, requestedKey);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute 12-month cycle analytics.', details: err.message });
  }
});

// PUT /api/analytics/salary-day
router.put('/salary-day', async (req, res) => {
  try {
    const salaryDay = clampSalaryDay(req.body?.salaryDay);
    await rebuildUserCycles(req.userId, salaryDay);
    const updatedUser = { ...req.user, salaryDay };
    const payload = await buildAnalyticsResponse(updatedUser, null);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update salary day.', details: err.message });
  }
});

export default router;
