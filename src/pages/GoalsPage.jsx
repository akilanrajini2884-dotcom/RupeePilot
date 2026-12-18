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
      <div className="rounded-3xl bg-white border border-[#E5EBF5] shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A] flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-[#EFF6FF] text-[#0A4BFF]">
              <Target className="w-4 h-4" />
            </span>
            Financial Goals &amp; Milestones
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Saved{' '}
            <span className="text-[#16A34A] font-bold">
              {formatCompactINR(totalGoalSaved)}
            </span>{' '}
            across {goals.length} goals (Target {formatCompactINR(totalGoalTarget)} · Monthly{' '}
            <span className="text-[#0F172A] font-semibold">{formatINR(totalMonthlySIP)}</span>)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A4BFF] hover:bg-[#003BE0] text-white font-semibold text-xs transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Goal'}
        </button>
      </div>

      {actionError && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#DC2626] font-medium">
          {actionError}
        </div>
      )}

      {/* Add Goal Form */}
      {showForm && (
        <form
          onSubmit={handleCreateGoal}
          className="rounded-3xl bg-white border border-[#DBEAFE] shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Goal Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Emergency Fund, Home Downpayment"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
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
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Target (₹)</label>
            <input
              type="number"
              required
              min="1000"
              placeholder="500000"
              value={form.targetAmount}
              onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Saved (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="100000"
              value={form.currentAmount}
              onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Monthly SIP (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="15000"
              value={form.monthlyContribution}
              onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Target Date</label>
            <input
              type="text"
              placeholder="Dec 2028"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Instrument</label>
            <input
              type="text"
              placeholder="e.g., Liquid Fund / Nifty 50 Index"
              value={form.instrument}
              onChange={(e) => setForm({ ...form, instrument: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A4BFF] hover:bg-[#003BE0] disabled:opacity-50 text-white font-semibold text-xs py-2.5 transition-colors"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting ? 'Saving...' : 'Save Goal'}
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#E5EBF5] shadow-soft p-10 text-center text-xs text-[#64748B]">
          No goals found in the database. Click <span className="text-[#0A4BFF] font-bold">Add Goal</span> to create your first milestone.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal) => {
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
                className="rounded-3xl bg-white border border-[#E5EBF5] shadow-soft p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-[#F4F7FC] text-[#0F172A] border border-[#E5EBF5]">
                          {goal.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            isCompleted
                              ? 'bg-[#ECFDF3] text-[#16A34A]'
                              : isBehind
                              ? 'bg-[#EFF6FF] text-[#0A4BFF]'
                              : 'bg-[#ECFDF3] text-[#16A34A]'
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
                      <h3 className="text-base font-extrabold text-[#0F172A] mt-2">{goal.title}</h3>
                      <p className="text-xs text-[#64748B] mt-0.5">{goal.instrument}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-lg font-extrabold text-[#0A4BFF]">{pct}%</span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(goal.id)}
                        className="p-2 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-40 transition-colors"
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

                  <div className="w-full h-2.5 rounded-full bg-[#DBEAFE] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompleted ? 'bg-[#16A34A]' : 'bg-[#0A4BFF]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#0F172A] font-bold">
                      {formatCompactINR(goal.currentAmount)}{' '}
                      <span className="text-[#64748B] font-normal">saved</span>
                    </span>
                    <span className="text-[#64748B]">
                      Target{' '}
                      <span className="font-bold text-[#0F172A]">
                        {formatCompactINR(goal.targetAmount)}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F4F7FC] flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                    <TrendingUp className="w-3.5 h-3.5 text-[#16A34A]" />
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
