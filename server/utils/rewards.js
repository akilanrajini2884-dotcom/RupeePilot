import RewardLog from '../models/RewardLog.js';
import User from '../models/User.js';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayIso() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Concurrency-safe atomic points increment + reward audit log + badge unlock check.
 */
export async function awardPoints(userId, points, reason, source = 'transaction') {
  const amt = Math.round(Number(points) || 0);
  if (amt <= 0) return null;

  const [user] = await Promise.all([
    User.findByIdAndUpdate(
      userId,
      { $inc: { points: amt } },
      { new: true, select: 'points badges streakCount' }
    ),
    RewardLog.create({ userId, points: amt, reason, source }),
  ]);

  if (!user) return null;

  const newBadges = [];
  const existing = new Set(user.badges || []);
  if (user.points >= 50 && !existing.has('Starter Saver')) newBadges.push('Starter Saver');
  if (user.points >= 250 && !existing.has('Rupee Pro')) newBadges.push('Rupee Pro');
  if (user.points >= 1000 && !existing.has('Wealth Master')) newBadges.push('Wealth Master');
  if (user.streakCount >= 7 && !existing.has('7-Day Streak')) newBadges.push('7-Day Streak');
  if (user.streakCount >= 30 && !existing.has('30-Day Legend')) newBadges.push('30-Day Legend');

  if (newBadges.length > 0) {
    await User.findByIdAndUpdate(userId, { $addToSet: { badges: { $each: newBadges } } });
  }

  return { points: user.points, awarded: amt, newBadges };
}

/**
 * Records today's check-in atomically to maintain Daily Streak without double-counting.
 */
export async function recordDailyCheckIn(userId) {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  const current = await User.findById(userId).select('lastCheckInDate streakCount longestStreak badges').lean();
  if (!current) return null;

  if (current.lastCheckInDate === today) {
    return {
      alreadyCheckedIn: true,
      streakCount: current.streakCount || 0,
      longestStreak: current.longestStreak || 0,
      awarded: 0,
    };
  }

  const nextStreak = current.lastCheckInDate === yesterday ? (current.streakCount || 0) + 1 : 1;
  const nextLongest = Math.max(current.longestStreak || 0, nextStreak);
  const bonus = Math.min(30, 5 + (nextStreak >= 7 ? 10 : nextStreak >= 3 ? 5 : 0));

  const updated = await User.findOneAndUpdate(
    { _id: userId, lastCheckInDate: { $ne: today } },
    {
      $set: {
        lastCheckInDate: today,
        streakCount: nextStreak,
        longestStreak: nextLongest,
      },
    },
    { new: true, select: 'streakCount longestStreak points badges' }
  );

  // If another concurrent request checked in milliseconds earlier, skip double award
  if (!updated) {
    const fresh = await User.findById(userId).select('streakCount longestStreak').lean();
    return {
      alreadyCheckedIn: true,
      streakCount: fresh?.streakCount || nextStreak,
      longestStreak: fresh?.longestStreak || nextLongest,
      awarded: 0,
    };
  }

  const reward = await awardPoints(
    userId,
    bonus,
    `Daily check-in streak (Day ${nextStreak})`,
    'checkin'
  );

  return {
    alreadyCheckedIn: false,
    streakCount: updated.streakCount,
    longestStreak: updated.longestStreak,
    awarded: bonus,
    points: reward?.points ?? updated.points,
    newBadges: reward?.newBadges || [],
  };
}
