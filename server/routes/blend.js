import express from 'express';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Goal, { serializeGoal } from '../models/Goal.js';
import { requireAuth } from '../middleware/auth.js';
import { awardPoints } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

async function computeSummaryForUser(userId) {
  const txns = await Transaction.find({ userId }).lean();
  let income = 0;
  let spending = 0;
  for (const t of txns) {
    const amt = Number(t.amount) || 0;
    if (amt >= 0) income += amt;
    else spending += Math.abs(amt);
  }
  return {
    income: Math.round(income),
    spending: Math.round(spending),
    balance: Math.round(income - spending),
    txCount: txns.length,
  };
}

// GET /api/blend — View blend status, pending requests, or combined household view
router.get('/', async (req, res) => {
  try {
    const me = await User.findById(req.userId).lean();
    let pendingFrom = null;
    if (me.blendRequestFromUserId) {
      const requester = await User.findById(me.blendRequestFromUserId)
        .select('name avatar userCode')
        .lean();
      if (requester) {
        pendingFrom = {
          id: String(requester._id),
          name: requester.name,
          avatar: requester.avatar || '',
          userCode: requester.userCode,
        };
      }
    }

    if (!me.blendedWithUserId) {
      return res.json({
        isBlended: false,
        myUserCode: me.userCode,
        pendingFrom,
        partner: null,
        combined: null,
        jointGoals: [],
      });
    }

    const partner = await User.findById(me.blendedWithUserId)
      .select('name avatar userCode points streakCount')
      .lean();
    if (!partner) {
      await User.findByIdAndUpdate(me._id, { $set: { blendedWithUserId: null } });
      return res.json({
        isBlended: false,
        myUserCode: me.userCode,
        pendingFrom,
        partner: null,
        combined: null,
        jointGoals: [],
      });
    }

    const [myStats, partnerStats, myGoals, partnerGoals] = await Promise.all([
      computeSummaryForUser(me._id),
      computeSummaryForUser(partner._id),
      Goal.find({ userId: me._id }).lean(),
      Goal.find({ userId: partner._id }).lean(),
    ]);

    const jointGoals = [
      ...myGoals.map((g) => ({ ...serializeGoal(g), ownerName: me.name, isMine: true })),
      ...partnerGoals.map((g) => ({ ...serializeGoal(g), ownerName: partner.name, isMine: false })),
    ];

    res.json({
      isBlended: true,
      myUserCode: me.userCode,
      pendingFrom: null,
      partner: {
        id: String(partner._id),
        name: partner.name,
        avatar: partner.avatar || '',
        userCode: partner.userCode,
        points: partner.points || 0,
        streakCount: partner.streakCount || 0,
        stats: partnerStats,
      },
      mine: myStats,
      combined: {
        income: myStats.income + partnerStats.income,
        spending: myStats.spending + partnerStats.spending,
        balance: myStats.balance + partnerStats.balance,
        txCount: myStats.txCount + partnerStats.txCount,
      },
      jointGoals,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load blend status.', details: err.message });
  }
});

// POST /api/blend/invite — Send blend request using partner's userCode or email
router.post('/invite', async (req, res) => {
  try {
    const identifier = String(req.body?.userCode || req.body?.identifier || '').trim();
    if (!identifier) {
      return res.status(400).json({ error: 'Enter your partner’s User Code (e.g., RP-NAME-1234) or email.' });
    }

    const target = await User.findOne({
      $or: [
        { userCode: identifier.toUpperCase() },
        { email: identifier.toLowerCase() },
      ],
    });

    if (!target) {
      return res.status(404).json({ error: 'No RupeePilot user found with that User ID or email.' });
    }
    if (String(target._id) === String(req.userId)) {
      return res.status(400).json({ error: 'You cannot blend your account with yourself.' });
    }
    if (target.blendedWithUserId) {
      return res.status(409).json({ error: 'That user is already blended with another account.' });
    }
    if (req.user.blendedWithUserId) {
      return res.status(409).json({ error: 'Unlink your current blend before sending a new request.' });
    }

    await User.findByIdAndUpdate(target._id, { $set: { blendRequestFromUserId: req.userId } });
    res.json({ invited: true, targetName: target.name, targetUserCode: target.userCode });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send blend request.', details: err.message });
  }
});

// POST /api/blend/respond — Accept or decline incoming request
router.post('/respond', async (req, res) => {
  try {
    const action = String(req.body?.action || '').toLowerCase();
    const me = await User.findById(req.userId);
    if (!me?.blendRequestFromUserId) {
      return res.status(400).json({ error: 'No pending blend request found.' });
    }

    const requesterId = me.blendRequestFromUserId;
    if (action !== 'accept') {
      me.blendRequestFromUserId = null;
      await me.save();
      return res.json({ accepted: false });
    }

    if (me.blendedWithUserId) {
      me.blendRequestFromUserId = null;
      await me.save();
      return res.status(409).json({ error: 'You are already blended. Unlink first to accept a new request.' });
    }

    const requester = await User.findById(requesterId);
    if (!requester || requester.blendedWithUserId) {
      me.blendRequestFromUserId = null;
      await me.save();
      return res.status(409).json({ error: 'The requesting user is no longer available to blend.' });
    }

    // Link both users atomically
    await Promise.all([
      User.findByIdAndUpdate(me._id, {
        $set: { blendedWithUserId: requester._id, blendRequestFromUserId: null },
      }),
      User.findByIdAndUpdate(requester._id, {
        $set: { blendedWithUserId: me._id, blendRequestFromUserId: null },
      }),
      awardPoints(me._id, 25, `Blended account with ${requester.name}`, 'blend'),
      awardPoints(requester._id, 25, `Blended account with ${me.name}`, 'blend'),
    ]);

    res.json({ accepted: true, partnerName: requester.name });
  } catch (err) {
    res.status(500).json({ error: 'Failed to respond to blend request.', details: err.message });
  }
});

// POST /api/blend/unlink
router.post('/unlink', async (req, res) => {
  try {
    const me = await User.findById(req.userId).lean();
    if (me?.blendedWithUserId) {
      await Promise.all([
        User.findByIdAndUpdate(me._id, { $set: { blendedWithUserId: null } }),
        // Only clear the partner's link if it still points back at us.
        User.updateOne(
          { _id: me.blendedWithUserId, blendedWithUserId: me._id },
          { $set: { blendedWithUserId: null } }
        ),
      ]);
    }
    res.json({ unlinked: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to unlink blend.', details: err.message });
  }
});

export default router;
