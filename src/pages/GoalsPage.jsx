import React, { useState } from 'react';
import { Target, Plus, Trash2, TrendingUp, Calendar, CheckCircle2, AlertTriangle, Loader2, X } from 'lucide-react';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const GOAL_ACCENTS = [
  { bar: '#789474', text: 'text-rp-green', badgeBg: 'bg-rp-sage border-[#789474]/30' },
  { bar: '#C69A3A', text: 'text-[#C69A3A]', badgeBg: 'bg-rp-sand border-[#C69A3A]/35' },
  { bar: '#A95A42', text: 'text-rp-coral', badgeBg: 'bg-rp-blush border-[#A95A42]/30' },
  { bar: '#112D1F', text: 'text-rp-text', badgeBg: 'bg-rp-sage border-rp-border' },
];

export default function GoalsPage({ goals, loading, error, onRetry, onAddGoal, onDeleteGoal }) {
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [form, setForm] = useState({ title: '', category: 'Safety Net', targetAmount: '', currentAmount: '', monthlyContribution: '', targetDate: 'Dec 2028', instrument: 'Mutual Fund SIP' });

  const totalGoalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalGoalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalMonthlySIP = goals.reduce((s, g) => s + g.monthlyContribution, 0);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    const target = Number(form.targetAmount);
    if (!form.title.trim() || !target || target <= 0) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await onAddGoal({ title: form.title.trim(), name: form.title.trim(), category: form.category, targetAmount: target, currentAmount: Math.min(Number(form.currentAmount) || 0, target), monthlyContribution: Number(form.monthlyContribution) || 0, targetDate: form.targetDate, instrument: form.instrument });
      setForm({ title: '', category: 'Safety Net', targetAmount: '', currentAmount: '', monthlyContribution: '', targetDate: 'Dec 2028', instrument: 'Mutual Fund SIP' });
      setShowForm(false);
    } catch (err) { setActionError(err.message || 'Could not create goal.'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try { await onDeleteGoal(id); }
    catch (err) { setActionError(err.message || 'Could not delete goal.'); }
    finally { setDeletingId(null); }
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
      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-rp-text flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-rp-sand text-[#C69A3A]"><Target className="w-4 h-4" /></span>
            Financial Goals &amp; Milestones
          </h2>
          <p className="text-xs text-rp-muted mt-1">
            Saved <span className="text-rp-green font-bold">{formatCompactINR(totalGoalSaved)}</span> across {goals.length} goals (Target {formatCompactINR(totalGoalTarget)} · Monthly {formatINR(totalMonthlySIP)})
          </p>
        </div>
        <button type="button" onClick={() => setShowForm((p) => !p)} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C69A3A] hover:bg-[#A87F29] text-white font-semibold text-xs shadow-gold">
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Goal'}
        </button>
      </div>

      {actionError && <div className="rounded-2xl border border-[#A95A42]/35 bg-rp-blush px-4 py-3 text-xs text-rp-coral font-medium">{actionError}</div>}

      {showForm && (
        <form onSubmit={handleCreateGoal} className="rounded-2xl bg-rp-surface border border-[#C69A3A]/50 shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Goal Name</label>
            <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text">
              {['Safety Net', 'Real Estate', 'Retirement', 'Vehicle', 'Travel', 'Lifestyle'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Target (₹)</label>
            <input type="number" required min="1" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Saved (₹)</label>
            <input type="number" min="0" value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Monthly SIP (₹)</label>
            <input type="number" min="0" value={form.monthlyContribution} onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Target Date</label>
            <input type="text" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold text-rp-muted mb-1">Instrument</label>
            <input type="text" value={form.instrument} onChange={(e) => setForm({ ...form, instrument: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={submitting} className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#112D1F] hover:bg-[#1A3627] disabled:opacity-50 text-white font-semibold text-xs py-2.5">
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A3A]" />}
              Save Goal
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="rounded-2xl bg-rp-sand border border-dashed border-[#C69A3A]/50 p-10 text-center text-xs text-rp-text">No goals found yet. Click <strong>Add Goal</strong> to create your first milestone.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal, idx) => {
            const accent = GOAL_ACCENTS[idx % GOAL_ACCENTS.length];
            const pct = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
            const isCompleted = goal.targetAmount > 0 && goal.currentAmount >= goal.targetAmount;
            const isBehind = pct < 35 && !isCompleted;
            return (
              <div key={goal.id} className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-rp-sand text-rp-text border border-rp-border">{goal.category}</span>
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${isCompleted ? 'bg-rp-sage text-rp-green border-[#789474]/30' : isBehind ? 'bg-rp-blush text-rp-coral border-[#A95A42]/30' : `${accent.badgeBg} ${accent.text}`}`}>
                          {isBehind ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          {isCompleted ? 'Completed' : isBehind ? 'Building' : 'On Track'}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-rp-text mt-2">{goal.title}</h3>
                      <p className="text-xs text-rp-muted mt-0.5">{goal.instrument}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-lg font-extrabold ${accent.text}`}>{pct}%</span>
                      <button type="button" disabled={deletingId === goal.id} onClick={() => handleDelete(goal.id)} className="p-2 rounded-full text-rp-muted hover:text-rp-coral">
                        {deletingId === goal.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-rp-track overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: isCompleted ? '#789474' : accent.bar }} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-rp-text font-bold">{formatCompactINR(goal.currentAmount)} <span className="text-rp-muted font-normal">saved</span></span>
                    <span className="text-rp-muted">Target <span className="font-bold text-rp-text">{formatCompactINR(goal.targetAmount)}</span></span>
                  </div>
                </div>
                <div className="pt-3 border-t border-rp-border flex flex-wrap items-center justify-between gap-3 text-xs text-rp-muted">
                  <span className="inline-flex items-center gap-1 font-semibold text-rp-text"><TrendingUp className="w-3.5 h-3.5 text-[#789474]" /> {formatINR(goal.monthlyContribution)}/mo</span>
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Target: {goal.targetDate}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
