import express from 'express';
import RewardLog from '../models/RewardLog.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { awardPoints } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/rewards
router.get('/', async (req, res) => {
  try {
    const [user, logs] = await Promise.all([
      User.findById(req.userId).select('points streakCount longestStreak lastCheckInDate badges').lean(),
      RewardLog.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    res.json({
      points: user?.points || 0,
      streakCount: user?.streakCount || 0,
      longestStreak: user?.longestStreak || 0,
      lastCheckInDate: user?.lastCheckInDate || '',
      badges: user?.badges || [],
      history: logs.map((l) => ({
        id: String(l._id),
        points: l.points,
        reason: l.reason,
        source: l.source,
        createdAt: l.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load rewards.', details: err.message });
  }
});

// POST /api/rewards/game — Award points for completing the quick maths mini-game
router.post('/game', async (req, res) => {
  try {
    const correctCount = Math.min(20, Math.max(0, Math.round(Number(req.body?.correctCount) || 0)));
    if (correctCount <= 0) {
      return res.json({ awarded: 0, points: req.user.points || 0 });
    }

    // Mild cooldown: cap total game rewards per hour at 120 pts so points stay meaningful
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentLogs = await RewardLog.find({
      userId: req.userId,
      source: 'game',
      createdAt: { $gte: oneHourAgo },
    })
      .select('points')
      .lean();

    const earnedRecently = recentLogs.reduce((s, r) => s + r.points, 0);
    const remainingCap = Math.max(0, 120 - earnedRecently);
    const requestedPts = Math.min(30, correctCount * 3);
    const awarded = Math.min(requestedPts, remainingCap);

    if (awarded <= 0) {
      return res.json({
        awarded: 0,
        points: req.user.points || 0,
        message: 'Hourly mini-game points cap reached (120 pts/hr). Keep playing for fun!',
      });
    }

    const reward = await awardPoints(
      req.userId,
      awarded,
      `Maths Game round (${correctCount} correct answers)`,
      'game'
    );

    res.json({
      awarded,
      points: reward?.points ?? req.user.points,
      newBadges: reward?.newBadges || [],
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save game points.', details: err.message });
  }
});

export default router;
