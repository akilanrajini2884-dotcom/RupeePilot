import React, { useState } from 'react';
import {
  Target,
  Plus,
  Trash2,
  TrendingUp,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
} from 'lucide-react';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const GOAL_ACCENTS = [
  { bar: '#4ADE80', text: 'text-[#4ADE80]', badgeBg: 'bg-[#4ADE80]/15 border-[#4ADE80]/30' },
  { bar: '#A78BFA', text: 'text-[#A78BFA]', badgeBg: 'bg-[#A78BFA]/15 border-[#A78BFA]/30' },
  { bar: '#FB7185', text: 'text-[#FB7185]', badgeBg: 'bg-[#FB7185]/15 border-[#FB7185]/30' },
  { bar: '#FACC15', text: 'text-[#FACC15]', badgeBg: 'bg-[#FACC15]/15 border-[#FACC15]/30' },
];

export default function GoalsPage({
  goals,
  loading,
  error,
  onRetry,
  onAddGoal,
  onDeleteGoal,
}) {
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Safety Net',
    targetAmount: '',
    currentAmount: '',
    monthlyContribution: '',
    targetDate: 'Dec 2028',
    instrument: 'Mutual Fund SIP',
  });

  const totalGoalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalGoalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalMonthlySIP = goals.reduce((s, g) => s + g.monthlyContribution, 0);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    const target = Number(form.targetAmount);
    const current = Number(form.currentAmount) || 0;
    const monthly = Number(form.monthlyContribution) || 5000;
    if (!form.title.trim() || !target || target <= 0) return;

    setSubmitting(true);
    setActionError(null);
    try {
      await onAddGoal({
        title: form.title.trim(),
        name: form.title.trim(),
        category: form.category,
        targetAmount: target,
        currentAmount: Math.min(current, target),
        monthlyContribution: monthly,
        targetDate: form.targetDate,
        instrument: form.instrument,
      });

      setForm({
        title: '',
        category: 'Safety Net',
        targetAmount: '',
        currentAmount: '',
        monthlyContribution: '',
        targetDate: 'Dec 2028',
        instrument: 'Mutual Fund SIP',
      });
      setShowForm(false);
    } catch (err) {
      setActionError(err.message || 'Could not create goal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await onDeleteGoal(id);
    } catch (err) {
      setActionError(err.message || 'Could not delete goal.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading && goals.length === 0) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <LoadingState label="Loading your financial goals..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onRetry={onRetry} />

      {/* Header Summary */}
      <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-[#5264FF]/20 text-[#6B7AFF] border border-[#5264FF]/30">
              <Target className="w-4 h-4" />
            </span>
            Financial Goals &amp; Milestones
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Saved{' '}
            <span className="text-[#4ADE80] font-bold">
              {formatCompactINR(totalGoalSaved)}
            </span>{' '}
            across {goals.length} goals (Target{' '}
            <span className="text-white font-semibold">{formatCompactINR(totalGoalTarget)}</span> ·
            Monthly{' '}
            <span className="text-white font-semibold">{formatINR(totalMonthlySIP)}</span>)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white font-semibold text-xs shadow-pill transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Goal'}
        </button>
      </div>

      {actionError && (
        <div className="rounded-3xl border border-[#FB7185]/35 bg-[#FB7185]/10 px-4 py-3 text-xs text-[#FB7185] font-medium">
          {actionError}
        </div>
      )}

      {/* Add Goal Form */}
      {showForm && (
        <form
          onSubmit={handleCreateGoal}
          className="rounded-3xl bg-[#111528] border border-[#5264FF]/40 shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Goal Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Emergency Fund, Home Downpayment"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3.5 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#5264FF]"
            >
              <option value="Safety Net">Safety Net</option>
              <option value="Real Estate">Real Estate</option>
              <option value="Retirement">Retirement</option>
              <option value="Vehicle">Vehicle</option>
              <option value="Travel">Travel</option>
              <option value="Lifestyle">Lifestyle</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Target (₹)</label>
            <input
              type="number"
              required
              min="1000"
              placeholder="500000"
              value={form.targetAmount}
              onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3.5 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Saved (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="100000"
              value={form.currentAmount}
              onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3.5 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Monthly SIP (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="15000"
              value={form.monthlyContribution}
              onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3.5 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Target Date</label>
            <input
              type="text"
              placeholder="Dec 2028"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3.5 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
            />
          </div>
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">Instrument</label>
            <input
              type="text"
              placeholder="e.g., Liquid Fund / Nifty 50 Index"
              value={form.instrument}
              onChange={(e) => setForm({ ...form, instrument: e.target.value })}
              className="w-full rounded-2xl bg-[#161B33] border border-white/[0.12] px-3.5 py-2 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4ADE80] hover:bg-[#22C55E] disabled:opacity-50 text-[#05060F] font-bold text-xs py-2.5 transition-colors"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting ? 'Saving...' : 'Save Goal'}
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-10 text-center text-xs text-[#94A3B8]">
          No goals found in the database. Click{' '}
          <span className="text-[#6B7AFF] font-bold">Add Goal</span> to create your first milestone.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal, idx) => {
            const accent = GOAL_ACCENTS[idx % GOAL_ACCENTS.length];
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const isCompleted = goal.targetAmount > 0 && goal.currentAmount >= goal.targetAmount;
            const isBehind = pct < 35 && !isCompleted;
            const isDeleting = deletingId === goal.id;

            return (
              <div
                key={goal.id}
                className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-[#161B33] text-[#94A3B8] border border-white/[0.08]">
                          {goal.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            isCompleted
                              ? 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/30'
                              : isBehind
                              ? 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30'
                              : accent.badgeBg + ' ' + accent.text
                          }`}
                        >
                          {isBehind ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {isCompleted ? 'Completed' : isBehind ? 'Building' : 'On Track'}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-white mt-2">{goal.title}</h3>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{goal.instrument}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-lg font-extrabold ${accent.text}`}>{pct}%</span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(goal.id)}
                        className="p-2 rounded-full text-[#94A3B8] hover:text-[#FB7185] hover:bg-[#FB7185]/15 disabled:opacity-40 transition-colors"
                        title="Delete goal"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isCompleted ? '#4ADE80' : accent.bar,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white font-bold">
                      {formatCompactINR(goal.currentAmount)}{' '}
                      <span className="text-[#94A3B8] font-normal">saved</span>
                    </span>
                    <span className="text-[#94A3B8]">
                      Target{' '}
                      <span className="font-bold text-white">
                        {formatCompactINR(goal.targetAmount)}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1 font-semibold text-white">
                    <TrendingUp className="w-3.5 h-3.5 text-[#4ADE80]" />
                    {formatINR(goal.monthlyContribution)}/mo
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Target: {goal.targetDate}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
