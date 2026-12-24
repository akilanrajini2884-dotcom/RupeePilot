import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  Car,
  Flame,
  GraduationCap,
  Heart,
  Loader2,
  Percent,
  RefreshCw,
  Users,
  Utensils,
  Wallet,
  CreditCard,
  TrendingUp,
} from 'lucide-react';
import CashflowBarChart from '../components/charts/CashflowBarChart';
import { getCycleAnalytics, updateSalaryDay } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const GROUP_CARDS = [
  { key: 'Family', label: 'Family', icon: Heart, color: '#A95A42', tint: 'bg-rp-blush' },
  { key: 'Friends', label: 'Friends', icon: Users, color: '#C69A3A', tint: 'bg-rp-sand' },
  { key: 'Workplace', label: 'Workplace', icon: Briefcase, color: '#112D1F', tint: 'bg-rp-sage' },
  { key: 'Food', label: 'Food', icon: Utensils, color: '#C69A3A', tint: 'bg-rp-sand' },
  { key: 'Vehicle', label: 'Vehicle', icon: Car, color: '#789474', tint: 'bg-rp-sage' },
  { key: 'Education', label: 'Education', icon: GraduationCap, color: '#25412E', tint: 'bg-rp-sage' },
  { key: 'Marriage', label: 'Marriage', icon: Flame, color: '#A95A42', tint: 'bg-rp-blush' },
  { key: 'Others', label: 'Others', icon: Wallet, color: '#6B7168', tint: 'bg-rp-sand' },
];

export default function AnalyticsPage({ refreshNonce }) {
  const { refreshUser } = useAuth();
  const [data, setData] = useState(null);
  const [selectedCycleKey, setSelectedCycleKey] = useState(null);
  const [salaryDayDraft, setSalaryDayDraft] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingDay, setSavingDay] = useState(false);
  const [error, setError] = useState(null);

  const loadAnalytics = useCallback(async (cycleKey = null) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCycleAnalytics(cycleKey);
      setData(res);
      setSalaryDayDraft(res.salaryDay || 1);
      setSelectedCycleKey(res.selectedCycle?.cycleKey || res.activeCycleKey);
    } catch (err) {
      setError(err.message || 'Could not load 12-month analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAnalytics(null); }, [loadAnalytics, refreshNonce]);

  const handleSaveSalaryDay = async () => {
    const day = Math.min(28, Math.max(1, Math.round(Number(salaryDayDraft) || 1)));
    setSavingDay(true);
    setError(null);
    try {
      const res = await updateSalaryDay(day);
      setData(res);
      setSelectedCycleKey(res.selectedCycle?.cycleKey || res.activeCycleKey);
      await refreshUser();
    } catch (err) {
      setError(err.message || 'Could not update salary day.');
    } finally {
      setSavingDay(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-10 flex items-center justify-center gap-3 text-sm text-rp-muted">
        <Loader2 className="w-5 h-5 text-[#C69A3A] animate-spin" />
        Loading 12-month looping salary-day analytics...
      </div>
    );
  }

  const sel = data?.selectedCycle || {
    income: 0, spending: 0, emi: 0, savings: 0, spendingPct: 0, savingsPct: 0, emiPct: 0,
    maxSpendCategory: '', maxSpendCategoryAmount: 0, maxSpendItem: null,
    groupTotals: {}, vehicle: { total: 0, fuel: 0, maintenance: 0, insurance: 0, other: 0, entries: [] },
  };
  const cycles = data?.cycles || [];
  const barChartData = cycles.map((c) => ({ month: c.label, income: c.income, expenses: c.spending }));
  const totalSpendForPct = sel.spending || 1;
  const maxGroupKey = GROUP_CARDS.reduce((best, g) => ((sel.groupTotals?.[g.key] || 0) > (sel.groupTotals?.[best] || 0) ? g.key : best), 'Food');
  const maxGroupVal = sel.groupTotals?.[maxGroupKey] || 0;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-rp-text flex items-center gap-2">
            <span className="p-2 rounded-xl bg-rp-sand text-[#C69A3A]">
              <Calendar className="w-4 h-4" />
            </span>
            12-Month Looping Salary-Day Analytics
          </h2>
          <p className="text-xs text-rp-muted mt-1">
            Active Cycle: <strong className="text-rp-text">{sel.startDate}</strong> to{' '}
            <strong className="text-rp-text">{sel.endDate}</strong> (12-month looping history)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-full bg-rp-sand border border-rp-border px-3.5 py-1.5">
            <label htmlFor="salary-day-input" className="text-xs font-semibold text-rp-muted whitespace-nowrap">Salary Day:</label>
            <input id="salary-day-input" type="number" min="1" max="28" value={salaryDayDraft} onChange={(e) => setSalaryDayDraft(e.target.value)} className="w-12 rounded-lg bg-rp-input border border-rp-borderStrong px-2 py-0.5 text-xs font-bold text-rp-text text-center focus:outline-none focus:border-[#C69A3A]" />
            <button type="button" disabled={savingDay} onClick={handleSaveSalaryDay} className="px-3 py-1 rounded-full bg-[#112D1F] hover:bg-[#1A3627] disabled:opacity-50 text-white text-[11px] font-bold">
              {savingDay ? 'Saving...' : 'Apply'}
            </button>
          </div>
          <button type="button" onClick={() => loadAnalytics(selectedCycleKey)} className="w-9 h-9 rounded-full bg-rp-surface border border-rp-border flex items-center justify-center text-rp-text hover:bg-rp-sand">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#C69A3A]' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-2xl bg-rp-blush border border-[#A95A42]/35 px-4 py-3 text-xs text-rp-coral">{error}</div>}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {cycles.map((c) => {
          const isSelected = c.cycleKey === selectedCycleKey;
          const isActive = c.cycleKey === data?.activeCycleKey;
          const hasData = c.income > 0 || c.spending > 0;
          return (
            <button
              key={c.cycleKey}
              type="button"
              onClick={() => { setSelectedCycleKey(c.cycleKey); loadAnalytics(c.cycleKey); }}
              className={`shrink-0 px-4 py-2.5 rounded-2xl border text-left transition-all ${
                isSelected ? 'bg-[#112D1F] border-[#C69A3A] text-white shadow-pill' : 'bg-rp-surface border-rp-border text-rp-muted hover:text-rp-text'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <span>{c.label}</span>
                {isActive && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-[#C69A3A]' : 'bg-[#789474]'}`} />}
              </div>
              <p className={`text-[10px] mt-0.5 ${isSelected ? 'text-[#E8ECDF]' : 'text-rp-subtle'}`}>
                {hasData ? formatCompactINR(c.spending) : 'Empty'}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-rp-muted font-semibold">Cycle Income</span>
            <TrendingUp className="w-4 h-4 text-[#789474]" />
          </div>
          <p className="text-2xl font-extrabold text-rp-text">{formatINR(sel.income)}</p>
          <p className="text-[11px] text-rp-green font-semibold">Net Savings: {formatINR(sel.savings)}</p>
        </div>

        <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-rp-muted font-semibold">Spending % of Income</span>
            <Percent className="w-4 h-4 text-[#A95A42]" />
          </div>
          <p className="text-2xl font-extrabold text-rp-coral">{sel.spendingPct}%</p>
          <div className="w-full h-1.5 rounded-full bg-rp-track overflow-hidden">
            <div className="h-full rounded-full bg-[#A95A42]" style={{ width: `${Math.min(100, sel.spendingPct)}%` }} />
          </div>
          <p className="text-[11px] text-rp-muted">{formatINR(sel.spending)} spent</p>
        </div>

        <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-rp-muted font-semibold">Monthly Savings %</span>
            <Percent className="w-4 h-4 text-[#789474]" />
          </div>
          <p className="text-2xl font-extrabold text-rp-green">{sel.savingsPct}%</p>
          <div className="w-full h-1.5 rounded-full bg-rp-track overflow-hidden">
            <div className="h-full rounded-full bg-[#789474]" style={{ width: `${Math.min(100, sel.savingsPct)}%` }} />
          </div>
          <p className="text-[11px] text-rp-muted">Target: 30%+ recommended</p>
        </div>

        <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-rp-muted font-semibold">EMI Commitment</span>
            <CreditCard className="w-4 h-4 text-[#C69A3A]" />
          </div>
          <p className="text-2xl font-extrabold text-rp-text">{formatINR(sel.emi)}</p>
          <p className="text-[11px] text-rp-muted">{sel.emiPct}% of cycle income {sel.emiPct > 35 ? '(High)' : '(Safe)'}</p>
        </div>
      </div>

      {/* Max Spending Highlight: #F8E4E2 soft blush + #A95A42 terracotta accent border/text */}
      <div className="rounded-2xl bg-rp-blush border border-[#A95A42] shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-xl bg-rp-surface text-[#A95A42] shrink-0 border border-[#A95A42]/30">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#A95A42] text-white">
              Max Spending Highlight
            </span>
            <h3 className="text-lg font-extrabold text-rp-text mt-1.5">
              {sel.maxSpendCategory ? `${sel.maxSpendCategory} — ${formatINR(sel.maxSpendCategoryAmount)}` : 'No spending recorded in this cycle yet'}
            </h3>
            {sel.maxSpendItem && (
              <p className="text-xs text-rp-muted mt-0.5">
                Biggest single expense: <strong className="text-[#A95A42] dark:text-[#E69A83]">{sel.maxSpendItem.description}</strong> ({formatINR(sel.maxSpendItem.amount)} on {sel.maxSpendItem.date})
              </p>
            )}
          </div>
        </div>
        {sel.spending > 0 && sel.maxSpendCategoryAmount > 0 && (
          <div className="text-right">
            <p className="text-2xl font-extrabold text-[#A95A42] dark:text-[#E69A83]">{Math.round((sel.maxSpendCategoryAmount / totalSpendForPct) * 100)}%</p>
            <p className="text-[11px] text-rp-muted">share of cycle spend</p>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-3">
        <div>
          <h3 className="text-base font-bold text-rp-text">12-Month Income vs Spending Bar Chart</h3>
          <p className="text-xs text-rp-muted">Hover any bar to inspect monthly income and spending in ₹</p>
        </div>
        <CashflowBarChart data={barChartData} />
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-rp-text">Detailed Category Analysis</h3>
          <p className="text-xs text-rp-muted">Breakdown across Family, Friends, Workplace, Food, Vehicle, Education, Marriage &amp; Others</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GROUP_CARDS.map((grp) => {
            const Icon = grp.icon;
            const amt = sel.groupTotals?.[grp.key] || 0;
            const pct = sel.spending > 0 ? Math.round((amt / sel.spending) * 100) : 0;
            const isMax = amt > 0 && grp.key === maxGroupKey && amt === maxGroupVal;
            return (
              <div key={grp.key} className={`rounded-2xl border p-5 space-y-3 shadow-soft ${isMax ? 'bg-rp-blush border-[#A95A42]' : 'bg-rp-surface border-rp-border'}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${grp.tint}`} style={{ color: grp.color }}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {isMax ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#A95A42] text-white">MAX</span>
                  ) : (
                    <span className="text-xs font-bold text-rp-muted">{pct}%</span>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-rp-muted">{grp.label}</p>
                  <p className="text-xl font-extrabold text-rp-text mt-0.5">{formatINR(amt)}</p>
                </div>
                <div className="w-full h-1.5 rounded-full bg-rp-track overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: isMax ? '#A95A42' : grp.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-full bg-rp-sage text-[#789474]"><Car className="w-5 h-5" /></div>
            <div>
              <h3 className="text-base font-bold text-rp-text">Vehicle Spend Analysis &amp; Maintenance Charges</h3>
              <p className="text-xs text-rp-muted">Tracks fuel, service/repairs, oil changes, insurance &amp; tolls separately</p>
            </div>
          </div>
          <span className="px-3.5 py-1 rounded-full bg-rp-sand border border-rp-border text-xs font-extrabold text-rp-text">
            Total: {formatINR(sel.vehicle?.total || 0)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Fuel / Petrol', val: sel.vehicle?.fuel || 0, color: 'text-[#C69A3A]', bg: 'bg-rp-sand' },
            { label: 'Maintenance / Service', val: sel.vehicle?.maintenance || 0, color: 'text-rp-coral', bg: 'bg-rp-blush' },
            { label: 'Insurance', val: sel.vehicle?.insurance || 0, color: 'text-rp-green', bg: 'bg-rp-sage' },
            { label: 'Tolls / Other', val: sel.vehicle?.other || 0, color: 'text-rp-text', bg: 'bg-rp-sand' },
          ].map((box) => (
            <div key={box.label} className={`rounded-xl border border-rp-border p-4 ${box.bg}`}>
              <p className="text-[11px] font-semibold text-rp-muted">{box.label}</p>
              <p className={`text-lg font-extrabold mt-1 ${box.color}`}>{formatINR(box.val)}</p>
            </div>
          ))}
        </div>

        {(sel.vehicle?.entries || []).length > 0 ? (
          <div className="space-y-2">
            {sel.vehicle.entries.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 rounded-xl bg-rp-sand border border-rp-border px-4 py-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-rp-text truncate">{entry.description}</p>
                  <p className="text-[11px] text-rp-muted">{entry.date} · {entry.isMaintenance ? 'Maintenance Charge' : entry.subCategory}</p>
                </div>
                <span className="font-extrabold text-rp-coral shrink-0">-{formatINR(entry.amount)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-rp-muted">No vehicle or maintenance entries in this cycle yet. Tag expenses as <strong>Vehicle</strong> or check <strong>Vehicle Maintenance</strong> when logging.</p>
        )}
      </div>
    </div>
  );
}
