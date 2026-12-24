import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Flame,
  Link2,
  Loader2,
  Trophy,
  Unlink,
  User,
  Users,
} from 'lucide-react';
import MathsGameCard from '../components/MathsGameCard';
import {
  getBlend,
  getRewards,
  inviteBlend,
  respondBlend,
  unlinkBlend,
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCompactINR, formatINR } from '../utils/formatINR';

export default function RewardsBlendPage() {
  const { user, checkIn, refreshUser } = useAuth();
  const [rewards, setRewards] = useState(null);
  const [blend, setBlend] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inviteId, setInviteId] = useState('');
  const [blendMsg, setBlendMsg] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rw, bl] = await Promise.all([getRewards(), getBlend()]);
      setRewards(rw);
      setBlend(bl);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCheckIn = async () => {
    await checkIn();
    await loadAll();
  };

  const handleCopyCode = async () => {
    const code = blend?.myUserCode || user?.userCode;
    if (!code) return;
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setBlendMsg(null);
    try {
      const res = await inviteBlend(inviteId.trim());
      setBlendMsg({ type: 'success', text: `Blend request sent to ${res.targetName} (${res.targetUserCode})!` });
      setInviteId('');
    } catch (err) {
      setBlendMsg({ type: 'error', text: err.message });
    }
  };

  const handleRespond = async (action) => {
    try {
      await respondBlend(action);
      await Promise.all([loadAll(), refreshUser()]);
    } catch (err) {
      setBlendMsg({ type: 'error', text: err.message });
    }
  };

  const handleUnlink = async () => {
    await unlinkBlend();
    await Promise.all([loadAll(), refreshUser()]);
  };

  if (loading && !rewards) {
    return (
      <div className="rounded-3xl bg-rp-surface border border-rp-border p-10 text-center text-xs text-rp-muted">
        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#5264FF]" />
        Loading rewards, daily streak &amp; blend workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Rewards & Streak Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] text-white p-6 shadow-hero">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white/80">Total Reward Points</span>
            <Trophy className="w-6 h-6 text-[#FACC15]" />
          </div>
          <p className="text-4xl font-extrabold mt-2">{rewards?.points ?? user?.points ?? 0}</p>
          <p className="text-[11px] text-white/80 mt-2">
            Earn points for transactions, voice/bill scans, goals, posts &amp; Maths Game
          </p>
        </div>

        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-rp-muted">Daily Streak</p>
              <p className="text-3xl font-extrabold text-rp-text mt-1 flex items-center gap-2">
                <Flame className="w-7 h-7 text-[#FACC15]" />
                {rewards?.streakCount ?? user?.streakCount ?? 0} Days
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-rp-muted">Longest: {rewards?.longestStreak || 0} days</span>
            <button
              type="button"
              onClick={handleCheckIn}
              className="px-4 py-1.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white font-bold"
            >
              Check In Today
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#A78BFA]" />
            <h3 className="text-sm font-bold text-rp-text">Badges Unlocked</h3>
          </div>
          {(rewards?.badges || []).length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {rewards.badges.map((b) => (
                <span
                  key={b}
                  className="px-3 py-1 rounded-full bg-[#A78BFA]/15 border border-[#A78BFA]/30 text-[#A78BFA] text-xs font-bold"
                >
                  {b}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-rp-muted">
              Reach 50 pts to unlock <strong>Starter Saver</strong>!
            </p>
          )}
        </div>
      </div>

      {/* Maths Game + Recent Points History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7">
          <MathsGameCard
            onPointsEarned={() => {
              loadAll();
              refreshUser();
            }}
          />
        </div>

        <div className="xl:col-span-5 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-3">
          <h3 className="text-base font-bold text-rp-text">Recent Points Activity</h3>
          {(rewards?.history || []).length === 0 ? (
            <p className="text-xs text-rp-muted">Log an expense or play the Maths Game to start earning points!</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {rewards.history.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-rp-alt border border-rp-border px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-rp-text truncate">{log.reason}</p>
                    <p className="text-[10px] text-rp-muted uppercase">{log.source}</p>
                  </div>
                  <span className="font-extrabold text-rp-green shrink-0">+{log.points}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Blend Two User IDs */}
      <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#4ADE80]/15 text-rp-green">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-rp-text">Blend Two User IDs</h3>
              <p className="text-xs text-rp-muted">
                Link with your partner/family account to view combined income, expenses &amp; joint savings goals
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rp-alt border border-rp-border text-xs font-bold text-rp-text"
          >
            <span>My ID: {blend?.myUserCode || user?.userCode}</span>
            {copied ? <Check className="w-3.5 h-3.5 text-rp-green" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {blendMsg && (
          <div
            className={`rounded-2xl border px-4 py-2.5 text-xs font-semibold ${
              blendMsg.type === 'success'
                ? 'bg-[#4ADE80]/12 border-[#4ADE80]/30 text-rp-green'
                : 'bg-[#FB7185]/12 border-[#FB7185]/35 text-rp-coral'
            }`}
          >
            {blendMsg.text}
          </div>
        )}

        {blend?.pendingFrom && (
          <div className="rounded-2xl bg-[#5264FF]/15 border border-[#5264FF]/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold text-rp-text">
                Incoming Blend Request from {blend.pendingFrom.name} ({blend.pendingFrom.userCode})
              </p>
              <p className="text-rp-muted">Accepting shares summary totals &amp; goals (+25 pts each).</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleRespond('accept')}
                className="px-4 py-1.5 rounded-full bg-[#4ADE80] text-[#05060F] text-xs font-extrabold"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => handleRespond('reject')}
                className="px-4 py-1.5 rounded-full bg-rp-alt border border-rp-border text-rp-text text-xs font-bold"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {blend?.isBlended && blend?.partner ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rp-alt border border-rp-border p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#5264FF]/20 text-[#6B7AFF] flex items-center justify-center overflow-hidden">
                  {blend.partner.avatar ? (
                    <img src={blend.partner.avatar} alt={blend.partner.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-rp-text">Blended with {blend.partner.name}</p>
                  <p className="text-xs text-rp-muted">{blend.partner.userCode}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleUnlink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FB7185]/15 text-rp-coral text-xs font-bold"
              >
                <Unlink className="w-3.5 h-3.5" /> Unlink
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-rp-alt border border-rp-border p-4">
                <p className="text-xs text-rp-muted font-semibold">Combined Income</p>
                <p className="text-xl font-extrabold text-rp-green mt-1">
                  {formatINR(blend.combined?.income || 0)}
                </p>
              </div>
              <div className="rounded-2xl bg-rp-alt border border-rp-border p-4">
                <p className="text-xs text-rp-muted font-semibold">Combined Expenses</p>
                <p className="text-xl font-extrabold text-rp-coral mt-1">
                  {formatINR(blend.combined?.spending || 0)}
                </p>
              </div>
              <div className="rounded-2xl bg-rp-alt border border-rp-border p-4">
                <p className="text-xs text-rp-muted font-semibold">Combined Balance</p>
                <p className="text-xl font-extrabold text-rp-text mt-1">
                  {formatINR(blend.combined?.balance || 0)}
                </p>
              </div>
            </div>

            {(blend.jointGoals || []).length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-rp-muted">Joint Household Goals</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {blend.jointGoals.map((g) => {
                    const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                    return (
                      <div key={g.id} className="rounded-2xl bg-rp-alt border border-rp-border p-4 space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-rp-text">{g.title}</span>
                          <span className="text-[#6B7AFF] font-semibold">{g.ownerName}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-rp-track overflow-hidden">
                          <div className="h-full bg-[#4ADE80] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-[11px] text-rp-muted">
                          {formatCompactINR(g.currentAmount)} / {formatCompactINR(g.targetAmount)} ({pct}%)
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleInvite} className="flex flex-wrap gap-2.5">
            <input
              type="text"
              required
              value={inviteId}
              onChange={(e) => setInviteId(e.target.value)}
              placeholder="Enter partner User Code (e.g., RP-PRIYA-4821) or email"
              className="flex-1 min-w-[240px] rounded-full bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold shadow-pill"
            >
              <Link2 className="w-4 h-4" /> Send Blend Request
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
