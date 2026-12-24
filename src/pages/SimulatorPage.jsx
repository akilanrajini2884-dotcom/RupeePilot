import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  Plus,
  Trash2,
  DownloadCloud,
  Sparkles,
  TrendingUp,
  Calculator,
  Loader2,
  Eraser,
} from 'lucide-react';
import ProjectionAreaChart from '../components/charts/ProjectionAreaChart';
import { getTransactions } from '../api/client';
import {
  calculateEMI,
  formatCompactINR,
  formatINR,
  simulateWealthTrajectory,
} from '../utils/formatINR';

const EXPENSE_CATEGORIES = [
  'Family',
  'Friends',
  'Workplace',
  'Food',
  'Vehicle',
  'Education',
  'Marriage',
  'Bills',
  'Rent & Housing',
  'Others',
];

export default function SimulatorPage() {
  const [expenseItems, setExpenseItems] = useState([
    { id: 'exp-1', name: 'Rent & Household', category: 'Rent & Housing', amount: 25000 },
    { id: 'exp-2', name: 'Food & Dining', category: 'Food', amount: 8000 },
    { id: 'exp-3', name: 'Vehicle Fuel & Maintenance', category: 'Vehicle', amount: 5000 },
  ]);
  const [newItem, setNewItem] = useState({ name: '', category: 'Food', amount: '' });

  const [monthlyIncome, setMonthlyIncome] = useState(100000);
  const [monthlySIP, setMonthlySIP] = useState(25000);
  const [expectedReturnPct, setExpectedReturnPct] = useState(12);
  const [years, setYears] = useState(15);
  const [stepUpPct, setStepUpPct] = useState(8);

  const [loadingActuals, setLoadingActuals] = useState(false);
  const [actualsMsg, setActualsMsg] = useState(null);

  const [loanAmountStr, setLoanAmountStr] = useState('1200000');
  const [loanRateStr, setLoanRateStr] = useState('9.2');
  const [loanTenureStr, setLoanTenureStr] = useState('5');

  const loanAmount = Math.max(0, Number(loanAmountStr) || 0);
  const loanRatePct = Math.max(0, Number(loanRateStr) || 0);
  const loanTenureYears = Math.max(1, Number(loanTenureStr) || 1);

  const totalExpenses = useMemo(
    () => expenseItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [expenseItems]
  );
  const monthlySurplus = monthlyIncome - totalExpenses - monthlySIP;

  const baselinePoints = useMemo(
    () =>
      simulateWealthTrajectory({
        startingCorpus: 0,
        monthlySIP: Math.max(0, monthlySIP),
        annualStepUpPct: 0,
        annualReturnPct: expectedReturnPct,
        years,
      }),
    [monthlySIP, expectedReturnPct, years]
  );
  const simulatedPoints = useMemo(
    () =>
      simulateWealthTrajectory({
        startingCorpus: 0,
        monthlySIP: Math.max(0, monthlySIP),
        annualStepUpPct: stepUpPct,
        annualReturnPct: expectedReturnPct,
        years,
      }),
    [monthlySIP, stepUpPct, expectedReturnPct, years]
  );

  const finalSim = simulatedPoints[simulatedPoints.length - 1] || { corpus: 0, invested: 0 };
  const emiResult = useMemo(
    () => calculateEMI(loanAmount, loanRatePct, loanTenureYears),
    [loanAmount, loanRatePct, loanTenureYears]
  );
  const postEmiSurplus = monthlySurplus - emiResult.emi;

  const handleLoadActuals = async () => {
    setLoadingActuals(true);
    setActualsMsg(null);
    try {
      const txns = await getTransactions();
      if (!txns.length) {
        setActualsMsg('No transactions logged yet in your account.');
        return;
      }
      let inc = 0;
      const cats = {};
      txns.forEach((t) => {
        if (t.amount >= 0) inc += t.amount;
        else cats[t.category] = (cats[t.category] || 0) + Math.abs(t.amount);
      });
      if (inc > 0) setMonthlyIncome(Math.round(inc));
      setExpenseItems(
        Object.entries(cats).map(([category, amount], i) => ({
          id: `act-${Date.now()}-${i}`,
          name: category,
          category,
          amount: Math.round(amount),
        }))
      );
      setActualsMsg('Loaded from your live database transactions (simulation only).');
    } catch (err) {
      setActualsMsg(err.message);
    } finally {
      setLoadingActuals(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-rp-text flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-[#5264FF]/15 text-[#5264FF]">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            What-If Financial &amp; SIP Simulator
          </h2>
          <p className="text-xs text-rp-muted mt-1">
            Model SIP compounding, custom expenses, and loan EMIs with instant feedback
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loadingActuals}
            onClick={handleLoadActuals}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold shadow-pill disabled:opacity-50"
          >
            {loadingActuals ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <DownloadCloud className="w-3.5 h-3.5" />}
            Load My Actuals
          </button>
          <button
            type="button"
            onClick={() => setExpenseItems([])}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rp-alt border border-rp-border text-xs font-semibold text-rp-text"
          >
            <Eraser className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            type="button"
            onClick={() => {
              setMonthlyIncome(100000);
              setMonthlySIP(25000);
              setExpectedReturnPct(12);
              setYears(15);
              setStepUpPct(8);
              setLoanAmountStr('1200000');
              setLoanRateStr('9.2');
              setLoanTenureStr('5');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rp-alt border border-rp-border text-xs font-semibold text-[#6B7AFF]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {actualsMsg && (
        <div className="rounded-3xl bg-[#5264FF]/10 border border-[#5264FF]/30 px-4 py-2.5 text-xs text-rp-text">
          {actualsMsg}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5">
          <p className="text-xs text-rp-muted">Expenses</p>
          <p className="text-xl font-extrabold text-rp-coral mt-1">{formatINR(totalExpenses)}</p>
        </div>
        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5">
          <p className="text-xs text-rp-muted">Monthly Surplus</p>
          <p className={`text-xl font-extrabold mt-1 ${monthlySurplus >= 0 ? 'text-rp-green' : 'text-rp-coral'}`}>
            {formatINR(monthlySurplus, { showSign: true })}
          </p>
        </div>
        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5">
          <p className="text-xs text-rp-muted">Total Invested</p>
          <p className="text-xl font-extrabold text-rp-text mt-1">{formatCompactINR(finalSim.invested)}</p>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] text-white shadow-hero p-5">
          <p className="text-xs text-white/80">Projected Corpus</p>
          <p className="text-xl font-extrabold mt-1">{formatCompactINR(finalSim.corpus)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4">
          <h3 className="text-base font-bold text-rp-text">Custom Monthly Expenses</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newItem.name.trim() || Number(newItem.amount) <= 0) return;
              setExpenseItems((prev) => [
                ...prev,
                { id: `exp-${Date.now()}`, name: newItem.name.trim(), category: newItem.category, amount: Number(newItem.amount) },
              ]);
              setNewItem({ name: '', category: newItem.category, amount: '' });
            }}
            className="grid grid-cols-12 gap-2"
          >
            <input
              type="text"
              placeholder="Item"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              className="col-span-5 rounded-xl bg-rp-input border border-rp-borderStrong px-2.5 py-1.5 text-xs text-rp-text"
            />
            <select
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              className="col-span-3 rounded-xl bg-rp-input border border-rp-borderStrong px-1.5 py-1.5 text-[11px] text-rp-text"
            >
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              type="number"
              placeholder="₹"
              value={newItem.amount}
              onChange={(e) => setNewItem({ ...newItem, amount: e.target.value })}
              className="col-span-2 rounded-xl bg-rp-input border border-rp-borderStrong px-2 py-1.5 text-xs text-rp-text"
            />
            <button type="submit" className="col-span-2 rounded-xl bg-[#5264FF] text-white flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {expenseItems.map((it) => (
              <div key={it.id} className="flex items-center justify-between gap-2 rounded-2xl bg-rp-alt border border-rp-border px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-rp-text truncate">{it.name}</p>
                  <p className="text-[10px] text-rp-muted">{it.category}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-extrabold text-rp-text">{formatINR(it.amount)}</span>
                  <button
                    type="button"
                    onClick={() => setExpenseItems((p) => p.filter((x) => x.id !== it.id))}
                    className="text-rp-muted hover:text-rp-coral"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Monthly Income (₹)', val: monthlyIncome, set: setMonthlyIncome, min: 10000, max: 500000, step: 5000 },
              { label: 'Monthly SIP (₹)', val: monthlySIP, set: setMonthlySIP, min: 0, max: 250000, step: 1000 },
              { label: 'Return CAGR (%)', val: expectedReturnPct, set: setExpectedReturnPct, min: 4, max: 22, step: 0.5 },
              { label: 'Horizon (Years)', val: years, set: setYears, min: 1, max: 35, step: 1 },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-rp-alt border border-rp-border p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-rp-text">{s.label}</label>
                  <input
                    type="number"
                    value={s.val}
                    onChange={(e) => s.set(Math.max(0, Number(e.target.value) || 0))}
                    className="w-24 rounded-lg bg-rp-input border border-rp-borderStrong px-2 py-0.5 text-xs font-bold text-rp-text text-right"
                  />
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={Math.min(s.max, Math.max(s.min, s.val))}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            ))}
          </div>

          <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6">
            <h3 className="text-base font-bold text-rp-text flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-[#5264FF]" />
              Wealth Corpus Projection ({years} Years)
            </h3>
            <ProjectionAreaChart baselinePoints={baselinePoints} simulatedPoints={simulatedPoints} />
          </div>
        </div>
      </div>

      {/* Quick EMI Impact Checker (manual inputs synced with sliders) */}
      <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#5264FF]/15 text-[#5264FF]">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-rp-text">Quick EMI Impact Checker</h3>
              <p className="text-xs text-rp-muted">Type exact values or drag sliders</p>
            </div>
          </div>
          <span
            className={`px-3.5 py-1 rounded-full text-xs font-bold border ${
              postEmiSurplus >= 0
                ? 'bg-[#4ADE80]/15 text-rp-green border-[#4ADE80]/30'
                : 'bg-[#FB7185]/15 text-rp-coral border-[#FB7185]/30'
            }`}
          >
            {postEmiSurplus >= 0 ? `Affordable (+${formatINR(postEmiSurplus)})` : `Shortfall (${formatINR(postEmiSurplus)})`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-3.5 rounded-2xl bg-rp-alt border border-rp-border space-y-2">
              <label htmlFor="emi-loan-amount" className="text-xs text-rp-muted font-semibold">Loan Amount (₹)</label>
              <input
                id="emi-loan-amount"
                type="number"
                value={loanAmountStr}
                onChange={(e) => setLoanAmountStr(e.target.value)}
                className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs font-extrabold text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
              <input type="range" min={100000} max={10000000} step={50000} value={Math.min(10000000, Math.max(100000, loanAmount))} onChange={(e) => setLoanAmountStr(e.target.value)} className="w-full" />
            </div>

            <div className="p-3.5 rounded-2xl bg-rp-alt border border-rp-border space-y-2">
              <label htmlFor="emi-interest-rate" className="text-xs text-rp-muted font-semibold">Interest Rate (%)</label>
              <input
                id="emi-interest-rate"
                type="number"
                step="0.1"
                value={loanRateStr}
                onChange={(e) => setLoanRateStr(e.target.value)}
                className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs font-extrabold text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
              <input type="range" min={6.5} max={16} step={0.1} value={Math.min(16, Math.max(6.5, loanRatePct))} onChange={(e) => setLoanRateStr(e.target.value)} className="w-full" />
            </div>

            <div className="p-3.5 rounded-2xl bg-rp-alt border border-rp-border space-y-2">
              <label htmlFor="emi-tenure-years" className="text-xs text-rp-muted font-semibold">Tenure (Years)</label>
              <input
                id="emi-tenure-years"
                type="number"
                value={loanTenureStr}
                onChange={(e) => setLoanTenureStr(e.target.value)}
                className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs font-extrabold text-rp-text focus:outline-none focus:border-[#5264FF]"
              />
              <input type="range" min={1} max={25} step={1} value={Math.min(25, Math.max(1, loanTenureYears))} onChange={(e) => setLoanTenureStr(e.target.value)} className="w-full" />
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-rp-alt border border-rp-border p-3.5">
              <p className="text-[11px] text-rp-muted">Monthly EMI</p>
              <p className="text-sm sm:text-base font-extrabold text-rp-coral mt-0.5">{formatINR(emiResult.emi)}</p>
            </div>
            <div className="rounded-2xl bg-rp-alt border border-rp-border p-3.5">
              <p className="text-[11px] text-rp-muted">Total Interest</p>
              <p className="text-sm sm:text-base font-extrabold text-rp-text mt-0.5">{formatCompactINR(emiResult.totalInterest)}</p>
            </div>
            <div className="rounded-2xl bg-rp-alt border border-rp-border p-3.5">
              <p className="text-[11px] text-rp-muted">After EMI</p>
              <p className={`text-sm sm:text-base font-extrabold mt-0.5 ${postEmiSurplus >= 0 ? 'text-rp-green' : 'text-rp-coral'}`}>
                {formatINR(postEmiSurplus, { showSign: true })}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#5264FF]/10 border border-[#5264FF]/25 p-3.5 flex items-center gap-2 text-xs text-rp-muted">
          <Sparkles className="w-4 h-4 text-[#6B7AFF] shrink-0" />
          <span>
            A {formatCompactINR(loanAmount)} loan at {loanRatePct}% for {loanTenureYears} yrs adds{' '}
            <strong className="text-rp-text">{formatINR(emiResult.emi)}/mo</strong> EMI.
          </span>
        </div>
      </div>
    </div>
  );
}
