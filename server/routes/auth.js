import express from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import User, { DEFAULT_CATEGORIES, serializeUser } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { clampSalaryDay, rebuildUserCycles } from '../utils/cycle.js';
import { recordDailyCheckIn } from '../utils/rewards.js';

const router = express.Router();

function generateUserCode(name = 'USER') {
  const clean = String(name)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'USER';
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RP-${clean}-${rand}`;
}

async function createUniqueUserCode(name) {
  for (let i = 0; i < 6; i++) {
    const code = generateUserCode(name);
    const exists = await User.exists({ userCode: code });
    if (!exists) return code;
  }
  return `RP-${Date.now().toString(36).toUpperCase()}`;
}

function pickThemeMode(value) {
  return ['dark', 'light', 'system'].includes(value) ? value : 'dark';
}

function pickLanguage(value) {
  const lang = String(value || '').trim().slice(0, 10);
  return /^[a-z]{2}(-[A-Za-z]{2})?$/.test(lang) ? lang : 'en';
}

function getFreshBudget() {
  return {
    monthlyIncome: 0,
    monthlyLimit: 0,
    monthlyBudget: 0,
    monthlyEmi: 0,
    emergencyFundTarget: 0,
    emergencyFundCurrent: 0,
    categories: {},
  };
}

// POST /api/auth/register — Fresh start isolated user
router.post('/register', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your User Name (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid Email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userCode = await createUniqueUserCode(name);

    const user = await User.create({
      userCode,
      name,
      email,
      passwordHash,
      avatar: '',
      themeMode: pickThemeMode(req.body?.themeMode),
      language: pickLanguage(req.body?.language),
      salaryDay: 1,
      points: 0,
      streakCount: 0,
      longestStreak: 0,
      badges: [],
      categories: [...DEFAULT_CATEGORIES],
      budget: getFreshBudget(),
    });

    await recordDailyCheckIn(user._id);
    const freshUser = await User.findById(user._id).lean();
    const token = signToken(user._id);

    res.status(201).json({ token, user: serializeUser(freshUser) });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Email or User ID already registered.' });
    }
    console.error('[Auth Register]', err);
    res.status(500).json({ error: 'Registration failed.', details: err.message });
  }
});

// POST /api/auth/login — Email or User ID (userCode) + Password
router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body?.email || req.body?.identifier || req.body?.userCode || '').trim();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please enter your Email / User ID and Password.' });
    }

    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { userCode: identifier.toUpperCase() },
      ],
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your Email/ID and password.' });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your Email/ID and password.' });
    }

    await recordDailyCheckIn(user._id);
    const freshUser = await User.findById(user._id).lean();
    const token = signToken(user._id);

    res.json({ token, user: serializeUser(freshUser) });
  } catch (err) {
    console.error('[Auth Login]', err);
    res.status(500).json({ error: 'Login failed.', details: err.message });
  }
});

// POST /api/auth/google — Verify Google ID token using google-auth-library
router.post('/google', async (req, res) => {
  try {
    const credential = String(req.body?.credential || req.body?.idToken || '').trim();
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();

    if (!clientId || clientId.startsWith('your_google')) {
      return res.status(503).json({
        error: 'GOOGLE_CLIENT_ID is not configured on the server yet.',
      });
    }
    if (!credential) {
      return res.status(400).json({ error: 'Missing Google credential token.' });
    }

    const oauthClient = new OAuth2Client(clientId);
    const ticket = await oauthClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) {
      return res.status(401).json({ error: 'Unable to verify Google account email.' });
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const name = String(payload.name || email.split('@')[0] || 'User').trim();
    const picture = payload.picture || '';

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    if (!user) {
      const userCode = await createUniqueUserCode(name);
      user = await User.create({
        userCode,
        name,
        email,
        googleId,
        avatar: picture,
        themeMode: pickThemeMode(req.body?.themeMode),
        language: pickLanguage(req.body?.language),
        salaryDay: 1,
        points: 0,
        streakCount: 0,
        longestStreak: 0,
        badges: [],
        categories: [...DEFAULT_CATEGORIES],
        budget: getFreshBudget(),
      });
    } else {
      const updates = {};
      if (!user.googleId) updates.googleId = googleId;
      if (!user.avatar && picture) updates.avatar = picture;
      if (Object.keys(updates).length > 0) {
        await User.findByIdAndUpdate(user._id, { $set: updates });
      }
    }

    await recordDailyCheckIn(user._id);
    const freshUser = await User.findById(user._id).lean();
    const token = signToken(user._id);

    res.json({ token, user: serializeUser(freshUser) });
  } catch (err) {
    console.error('[Auth Google]', err);
    res.status(401).json({ error: 'Google authentication failed.', details: err.message });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

// PUT /api/auth/profile
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const updates = {};

    if (body.name !== undefined) {
      const cleanName = String(body.name).trim();
      if (cleanName.length < 2) {
        return res.status(400).json({ error: 'Name must be at least 2 characters.' });
      }
      updates.name = cleanName.slice(0, 80);
    }

    if (body.email !== undefined) {
      const cleanEmail = String(body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }
      if (cleanEmail !== req.user.email) {
        const dup = await User.exists({ email: cleanEmail, _id: { $ne: req.userId } });
        if (dup) {
          return res.status(409).json({ error: 'That email address is already in use.' });
        }
        updates.email = cleanEmail;
      }
    }

    if (body.avatar !== undefined) {
      const av = String(body.avatar || '');
      if (av.length > 600000) {
        return res.status(400).json({ error: 'Profile image is too large. Please choose a smaller image.' });
      }
      updates.avatar = av;
    }

    if (body.age !== undefined) {
      if (body.age === '' || body.age === null) {
        updates.age = null;
      } else {
        const ageNum = Math.round(Number(body.age));
        if (Number.isNaN(ageNum) || ageNum < 10 || ageNum > 120) {
          return res.status(400).json({ error: 'Age must be between 10 and 120.' });
        }
        updates.age = ageNum;
      }
    }

    if (body.gender !== undefined) {
      const allowed = ['', 'Male', 'Female', 'Other', 'Prefer not to say'];
      updates.gender = allowed.includes(body.gender) ? body.gender : '';
    }

    if (body.occupation !== undefined) updates.occupation = String(body.occupation || '').slice(0, 80);
    if (body.city !== undefined) updates.city = String(body.city || '').slice(0, 80);
    if (body.bio !== undefined) updates.bio = String(body.bio || '').slice(0, 240);

    if (body.themeMode !== undefined && ['dark', 'light', 'system'].includes(body.themeMode)) {
      updates.themeMode = body.themeMode;
    }

    if (body.language !== undefined) {
      updates.language = String(body.language || 'en').slice(0, 32);
    }

    let salaryDayChanged = false;
    let nextSalaryDay = req.user.salaryDay || 1;
    if (body.salaryDay !== undefined) {
      nextSalaryDay = clampSalaryDay(body.salaryDay);
      if (nextSalaryDay !== req.user.salaryDay) {
        updates.salaryDay = nextSalaryDay;
        salaryDayChanged = true;
      }
    }

    const updated = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    if (salaryDayChanged) {
      await rebuildUserCycles(req.userId, nextSalaryDay);
    }

    res.json({ user: serializeUser(updated) });
  } catch (err) {
    console.error('[Profile Update]', err);
    res.status(500).json({ error: 'Failed to update profile.', details: err.message });
  }
});

// POST /api/auth/checkin — Daily streak check-in
router.post('/checkin', requireAuth, async (req, res) => {
  try {
    const result = await recordDailyCheckIn(req.userId);
    const freshUser = await User.findById(req.userId).select('-passwordHash').lean();
    res.json({ ...result, user: serializeUser(freshUser) });
  } catch (err) {
    res.status(500).json({ error: 'Daily check-in failed.', details: err.message });
  }
});

export default router;
