import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret === 'your_strong_jwt_secret_here') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production.');
    }
    return 'rupeepilot-dev-only-secret-change-in-env';
  }
  return secret;
}

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), {
    expiresIn: '30d',
  });
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const token = header.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Missing authentication token.' });
    }

    const payload = jwt.verify(token, getJwtSecret());
    const userId = payload?.sub;
    if (!userId) {
      return res.status(401).json({ error: 'Invalid session token.' });
    }

    const user = await User.findById(userId).select('-passwordHash').lean();
    if (!user) {
      return res.status(401).json({ error: 'User account not found. Please log in again.' });
    }

    req.user = user;
    req.userId = user._id;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
