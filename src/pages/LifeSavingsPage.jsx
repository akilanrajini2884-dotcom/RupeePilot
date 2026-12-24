import React, { useMemo, useState } from 'react';
import {
  Gem,
  GraduationCap,
  Heart,
  Home,
  Loader2,
  Plus,
  Rocket,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const TABS = [
  { id: 'All', label: 'All Goals', icon: Target, color: '#5264FF' },
  { id: 'Future Scope', label: 'Future Scope', icon: Rocket, color: '#38BDF8' },
  { id: 'Gold & Jewellery', label: 'Gold & Jewellery', icon: Gem, color: '#FACC15' },
  { id: 'House Loan', label: 'House Loan', icon: Home, color: '#4ADE80' },
  { id: 'Marriage', label: 'Marriage', icon: Heart, color: '#FB7185' },
  { id: 'Education', label: 'Education', icon: GraduationCap, color: '#A78BFA' },
];

const DEFAULT_MARRIAGE_BREAKDOWN = {
  Venue: 0,
  Catering: 0,
  Jewellery: 0,
  Photography: 0,
  Attire: 0,
  Misc: 0,
};

function projectFutureValue(current, monthly, annualPct, years = 10) {
  const r = (Number(annualPct) || 0) / 100 / 12;
  const n = Math.max(1, years) * 12;
  let bal = Number(current) || 0;
  for (let i = 0; i < n; i++) {
    bal = (bal + (Number(monthly) || 0)) * (1 + r);
  }
  return Math.round(bal);
}

export default function LifeSavingsPage({
  goals,
  transactions = [],
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}) {
  const [activeTab, setActiveTab] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fundAmountById, setFundAmountById] = useState({});
  const [marriageDraft, setMarriageDraft] = useState(DEFAULT_MARRIAGE_BREAKDOWN);
  const [form, setForm] = useState({
    title: '',
    category: 'Future Scope',
    targetAmount: '',
    currentAmount: '',
    monthlyContribution: '',
    expectedReturnPct: 12,
    targetDate: 'Dec 2030',
    instrument: 'Mutual Fund SIP',
    goldGrams: '',
    interestRate: '8.5',
  });

  const filteredGoals = useMemo(() => {
    if (activeTab === 'All') return goals;
    return goals.filter((g) => g.category === activeTab);
  }, [goals, activeTab]);

  const educationTxns = useMemo(
    () =>
      transactions.filter((t) =>
        `${t.category} ${t.description}`.toLowerCase().match(/education|school|college|tuition|course|fee|study|book/)
      ),
    [transactions]
  );

  const educationSpentTotal = useMemo(
    () => educationTxns.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0),
    [educationTxns]
  );

  const openAddForTab = () => {
    setForm((prev) => ({
      ...prev,
      category: activeTab === 'All' ? 'Future Scope' : activeTab,
      title:
        activeTab === 'Gold & Jewellery'
          ? 'Gold Jewellery Savings'
          : activeTab === 'House Loan'
          ? 'House Loan / Down Payment'
          : activeTab === 'Marriage'
          ? 'Marriage Fund'
          : activeTab === 'Education'
          ? 'Education Fund'
          : activeTab === 'Future Scope'
          ? 'Future Wealth Goal'
          : '',
    }));
    setShowForm(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const target = Number(form.targetAmount);
    if (!form.title.trim() || !target || target <= 0) return;

    setSubmitting(true);
    try {
      const meta = {};
      if (form.category === 'Gold & Jewellery' && form.goldGrams) {
        meta.targetGrams = Number(form.goldGrams) || 0;
      }
      if (form.category === 'House Loan' && form.interestRate) {
        meta.interestRate = Number(form.interestRate) || 8.5;
      }
      if (form.category === 'Marriage') {
        meta.breakdown = { ...marriageDraft };
      }

      await onAddGoal({
        title: form.title.trim(),
        category: form.category,
        targetAmount: target,
        currentAmount: Math.max(0, Number(form.currentAmount) || 0),
        monthlyContribution: Math.max(0, Number(form.monthlyContribution) || 0),
        expectedReturnPct: Number(form.expectedReturnPct) || 10,
        targetDate: form.targetDate,
        instrument: form.instrument,
        meta,
      });

      setShowForm(false);
      setMarriageDraft(DEFAULT_MARRIAGE_BREAKDOWN);
      setForm({
        title: '',
        category: activeTab === 'All' ? 'Future Scope' : activeTab,
        targetAmount: '',
        currentAmount: '',
        monthlyContribution: '',
        expectedReturnPct: 12,
        targetDate: 'Dec 2030',
        instrument: 'Mutual Fund SIP',
        goldGrams: '',
        interestRate: '8.5',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAddFunds = async (goalId) => {
    const val = Number(fundAmountById[goalId] || 0);
    if (!val || val <= 0) return;
    await onUpdateGoal(goalId, { addAmount: val });
    setFundAmountById((prev) => ({ ...prev, [goalId]: '' }));
  };

  const marriageTotalBudget = Object.values(marriageDraft).reduce((s, v) => s + (Number(v) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-rp-text flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-[#5264FF]/15 text-[#5264FF]">
              <Target className="w-4 h-4" />
            </span>
            Life Savings &amp; Special Trackers
          </h2>
          <p className="text-xs text-rp-muted mt-1">
            Dedicated trackers for Future Scope, Gold &amp; Jewellery, House Loan, Marriage &amp; Education
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openAddForTab())}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold shadow-pill"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : `Add ${activeTab === 'All' ? 'Goal' : activeTab}`}
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const count =
            tab.id === 'All'
              ? goals.length
              : goals.filter((g) => g.category === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                active
                  ? 'bg-[#5264FF] border-[#5264FF] text-white shadow-pill'
                  : 'bg-rp-surface border-rp-border text-rp-muted hover:text-rp-text'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-white/20' : 'bg-rp-alt'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dedicated Education Spending Summary Banner */}
      {activeTab === 'Education' && (
        <div className="rounded-3xl bg-[#A78BFA]/10 border border-[#A78BFA]/30 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <GraduationCap className="w-7 h-7 text-[#A78BFA]" />
            <div>
              <p className="text-xs font-bold text-[#A78BFA]">Education Spending Logged</p>
              <p className="text-xl font-extrabold text-rp-text">{formatINR(educationSpentTotal)}</p>
            </div>
          </div>
          <p className="text-xs text-rp-muted">
            {educationTxns.length} fee/book/study transaction(s) detected in your ledger
          </p>
        </div>
      )}

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl bg-rp-surface border border-[#5264FF]/40 shadow-soft p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="lg:col-span-2">
              <label className="text-[11px] font-semibold text-rp-muted">Goal Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Wedding Gold, First Home Down Payment"
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-rp-muted">Tracker Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              >
                {TABS.filter((t) => t.id !== 'All').map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
                <option value="Safety Net">Emergency Fund</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-rp-muted">Target Date</label>
              <input
                type="text"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-rp-muted">Target Amount (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-rp-muted">Saved So Far (₹)</label>
              <input
                type="number"
                min="0"
                value={form.currentAmount}
                onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-rp-muted">Monthly Saving (₹)</label>
              <input
                type="number"
                min="0"
                value={form.monthlyContribution}
                onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-rp-muted">Expected Return (%)</label>
              <input
                type="number"
                min="0"
                max="35"
                step="0.5"
                value={form.expectedReturnPct}
                onChange={(e) => setForm({ ...form, expectedReturnPct: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
            </div>
          </div>

          {form.category === 'Gold & Jewellery' && (
            <div className="max-w-xs">
              <label className="text-[11px] font-semibold text-rp-muted">Target Gold Weight (grams)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.goldGrams}
                onChange={(e) => setForm({ ...form, goldGrams: e.target.value })}
                placeholder="e.g., 40"
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text"
              />
            </div>
          )}

          {form.category === 'House Loan' && (
            <div className="max-w-xs">
              <label className="text-[11px] font-semibold text-rp-muted">Expected Loan Rate (%)</label>
              <input
                type="number"
                min="0"
                max="20"
                step="0.1"
                value={form.interestRate}
                onChange={(e) => setForm({ ...form, interestRate: e.target.value })}
                className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text"
              />
            </div>
          )}

          {form.category === 'Marriage' && (
            <div className="rounded-2xl bg-rp-alt border border-rp-border p-4 space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-rp-text">Marriage Category Breakdown (₹)</span>
                <span className="font-bold text-[#FB7185]">Sum: {formatINR(marriageTotalBudget)}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {Object.keys(DEFAULT_MARRIAGE_BREAKDOWN).map((k) => (
                  <div key={k}>
                    <label className="text-[10px] font-semibold text-rp-muted">{k}</label>
                    <input
                      type="number"
                      min="0"
                      value={marriageDraft[k]}
                      onChange={(e) => {
                        const next = { ...marriageDraft, [k]: Number(e.target.value) || 0 };
                        setMarriageDraft(next);
                        const sum = Object.values(next).reduce((a, b) => a + b, 0);
                        if (sum > 0) setForm((prev) => ({ ...prev, targetAmount: String(sum) }));
                      }}
                      className="w-full mt-0.5 rounded-xl bg-rp-input border border-rp-borderStrong px-2.5 py-1.5 text-xs text-rp-text"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#22C55E] disabled:opacity-50 text-[#05060F] text-xs font-extrabold"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Tracker
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="rounded-3xl bg-rp-surface border border-dashed border-rp-borderStrong p-10 text-center text-xs text-rp-muted">
          No <strong>{activeTab === 'All' ? '' : activeTab}</strong> savings tracker yet. Tap the button above to create one!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGoals.map((goal) => {
            const tabMeta = TABS.find((t) => t.id === goal.category) || TABS[0];
            const Icon = tabMeta.icon;
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const future10 = projectFutureValue(
              goal.currentAmount,
              goal.monthlyContribution,
              goal.expectedReturnPct || 10,
              10
            );
            const marriageBreak = goal.meta?.breakdown || null;

            return (
              <div
                key={goal.id}
                className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${tabMeta.color}22`, color: tabMeta.color }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rp-muted">
                          {goal.category}
                        </span>
                        <h3 className="text-base font-extrabold text-rp-text truncate">
                          {goal.title}
                        </h3>
                        <p className="text-[11px] text-rp-muted">
                          Target: {goal.targetDate} · {formatINR(goal.monthlyContribution)}/mo
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-lg font-extrabold" style={{ color: tabMeta.color }}>
                        {pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        className="p-2 rounded-full text-rp-muted hover:text-rp-coral hover:bg-[#FB7185]/15"
                        title="Delete goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-rp-track overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: pct >= 100 ? '#4ADE80' : tabMeta.color }}
                    />
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-rp-text">
                      {formatCompactINR(goal.currentAmount)} saved
                    </span>
                    <span className="text-rp-muted">
                      of <strong className="text-rp-text">{formatCompactINR(goal.targetAmount)}</strong>
                    </span>
                  </div>

                  {goal.category === 'Future Scope' && (
                    <div className="rounded-2xl bg-rp-alt border border-rp-border px-3.5 py-2.5 text-xs flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-rp-muted">
                        <TrendingUp className="w-3.5 h-3.5 text-[#38BDF8]" />
                        10-Yr Projected ({goal.expectedReturnPct || 10}%)
                      </span>
                      <strong className="text-[#38BDF8]">{formatCompactINR(future10)}</strong>
                    </div>
                  )}

                  {goal.category === 'Gold & Jewellery' && goal.meta?.targetGrams > 0 && (
                    <p className="text-xs text-[#FACC15] font-semibold">
                      Gold Target: {goal.meta.targetGrams} grams (~{((goal.meta.targetGrams * pct) / 100).toFixed(1)} g saved equiv.)
                    </p>
                  )}

                  {goal.category === 'House Loan' && goal.meta?.interestRate && (
                    <p className="text-xs text-rp-green font-semibold">
                      Planned Loan Interest Reference: {goal.meta.interestRate}% p.a.
                    </p>
                  )}

                  {marriageBreak && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                      {Object.entries(marriageBreak)
                        .filter(([, v]) => Number(v) > 0)
                        .map(([k, v]) => (
                          <div
                            key={k}
                            className="rounded-xl bg-rp-alt border border-rp-border px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="text-rp-muted">{k}: </span>
                            <strong className="text-rp-text">{formatCompactINR(v)}</strong>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Quick Add Funds */}
                <div className="flex items-center gap-2 pt-3 border-t border-rp-border">
                  <input
                    type="number"
                    min="1"
                    placeholder="+ Add ₹ funds"
                    value={fundAmountById[goal.id] || ''}
                    onChange={(e) =>
                      setFundAmountById((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    className="flex-1 rounded-full bg-rp-input border border-rp-borderStrong px-3.5 py-1.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
                  />
                  <button
                    type="button"
                    onClick={() => handleQuickAddFunds(goal.id)}
                    className="px-4 py-1.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold"
                  >
                    Top Up
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
