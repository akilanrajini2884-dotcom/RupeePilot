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
  AlertCircle,
  CheckCircle2,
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
  'Rent & Housing',
  'Food/Swiggy',
  'Groceries',
  'Travel/Petrol',
  'Bills',
  'Shopping',
  'Subscriptions',
  'Other',
];

const DEFAULT_EXPENSE_ITEMS = [
  { id: 'exp-1', name: 'House Rent & Maintenance', category: 'Rent & Housing', amount: 42850 },
  { id: 'exp-2', name: 'Swiggy, Zomato & Dining', category: 'Food/Swiggy', amount: 9500 },
  { id: 'exp-3', name: 'Groceries & Blinkit', category: 'Groceries', amount: 7500 },
  { id: 'exp-4', name: 'Petrol, Metro & Cabs', category: 'Travel/Petrol', amount: 6500 },
  { id: 'exp-5', name: 'Airtel, JioFiber & Electricity', category: 'Bills', amount: 3500 },
  { id: 'exp-6', name: 'Shopping & OTT Subscriptions', category: 'Subscriptions', amount: 5000 },
];

export default function SimulatorPage() {
  const [expenseItems, setExpenseItems] = useState(DEFAULT_EXPENSE_ITEMS);
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Food/Swiggy',
    amount: '',
  });

  const [monthlyIncome, setMonthlyIncome] = useState(177000);
  const [monthlySIP, setMonthlySIP] = useState(48000);
  const [expectedReturnPct, setExpectedReturnPct] = useState(12.5);
  const [years, setYears] = useState(15);
  const [stepUpPct, setStepUpPct] = useState(8);

  const [loadingActuals, setLoadingActuals] = useState(false);
  const [actualsStatus, setActualsStatus] = useState(null);

  // EMI Impact Checker state
  const [loanAmount, setLoanAmount] = useState(1200000);
  const [loanRatePct, setLoanRatePct] = useState(9.2);
  const [loanTenureYears, setLoanTenureYears] = useState(5);

  const totalExpenses = useMemo(
    () => expenseItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [expenseItems]
  );

  // Surplus after Expenses and SIP
  const monthlySurplus = monthlyIncome - totalExpenses - monthlySIP;
  // Overall savings rate = (SIP + Surplus) / Income = (Income - Expenses) / Income
  const totalSavedMonthly = monthlyIncome - totalExpenses;
  const savingsRatePct =
    monthlyIncome > 0 ? Number(((totalSavedMonthly / monthlyIncome) * 100).toFixed(1)) : 0;

  const startingCorpus = 0;

  const baselinePoints = useMemo(
    () =>
      simulateWealthTrajectory({
        startingCorpus,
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
        startingCorpus,
        monthlySIP: Math.max(0, monthlySIP),
        annualStepUpPct: stepUpPct,
        annualReturnPct: expectedReturnPct,
        years,
      }),
    [monthlySIP, stepUpPct, expectedReturnPct, years]
  );

  const finalSim = simulatedPoints[simulatedPoints.length - 1] || { corpus: 0, invested: 0 };
  const finalBase = baselinePoints[baselinePoints.length - 1] || { corpus: 0, invested: 0 };
  const totalInvested = finalSim.invested;
  const finalCorpus = finalSim.corpus;
  const estimatedReturns = Math.max(0, finalCorpus - totalInvested);
  const inflationAdjusted = Math.round(finalCorpus / Math.pow(1.06, years));

  // Category totals for pure CSS bar breakdown
  const categoryBreakdown = useMemo(() => {
    const map = {};
    expenseItems.forEach((item) => {
      const amt = Number(item.amount) || 0;
      if (amt <= 0) return;
      map[item.category] = (map[item.category] || 0) + amt;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
      }));
  }, [expenseItems, totalExpenses]);

  const emiResult = useMemo(
    () => calculateEMI(loanAmount, loanRatePct, loanTenureYears),
    [loanAmount, loanRatePct, loanTenureYears]
  );
  const postEmiSurplus = monthlySurplus - emiResult.emi;

  const handleAddItem = (e) => {
    e.preventDefault();
    const amountNum = Number(newItem.amount);
    if (!newItem.name.trim() || Number.isNaN(amountNum) || amountNum < 0) return;

    setExpenseItems((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: newItem.name.trim(),
        category: newItem.category,
        amount: amountNum,
      },
    ]);
    setNewItem({ name: '', category: newItem.category, amount: '' });
  };

  const handleUpdateItem = (id, field, value) => {
    setExpenseItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'amount') {
          const num = value === '' ? 0 : Math.max(0, Number(value) || 0);
          return { ...item, amount: num };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleDeleteItem = (id) => {
    setExpenseItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLoadFromActuals = async () => {
    setLoadingActuals(true);
    setActualsStatus(null);
    try {
      const txns = await getTransactions();
      if (!txns || txns.length === 0) {
        setActualsStatus({
          type: 'error',
          text: 'No transactions found in the backend database.',
        });
        return;
      }

      const months = Array.from(
        new Set(txns.map((t) => (t.date || '').slice(0, 7)).filter(Boolean))
      ).sort();
      const latestMonth = months[months.length - 1];

      let actualIncome = 0;
      let actualSip = 0;
      const catTotals = {};

      txns
        .filter((t) => !latestMonth || (t.date || '').startsWith(latestMonth))
        .forEach((t) => {
          if (t.amount >= 0) {
            actualIncome += t.amount;
          } else {
            const abs = Math.abs(t.amount);
            const cat = t.category || 'Other';
            if (cat.toLowerCase().includes('sip') || cat.toLowerCase().includes('invest')) {
              actualSip += abs;
            } else {
              catTotals[cat] = (catTotals[cat] || 0) + abs;
            }
          }
        });

      const importedRows = Object.entries(catTotals)
        .sort((a, b) => b[1] - a[1])
        .map(([cat, amount], idx) => ({
          id: `actual-${Date.now()}-${idx}`,
          name: `${cat} (${latestMonth || 'Monthly'})`,
          category: cat,
          amount: Math.round(amount),
        }));

      if (importedRows.length > 0) {
        setExpenseItems(importedRows);
      }
      if (actualIncome > 0) setMonthlyIncome(Math.round(actualIncome));
      if (actualSip > 0) setMonthlySIP(Math.round(actualSip));

      setActualsStatus({
        type: 'success',
        text: `Loaded ${importedRows.length} expense categories from ${latestMonth || 'backend'} transactions (simulation only — DB unchanged).`,
      });
    } catch (err) {
      setActualsStatus({
        type: 'error',
        text: err.message || 'Could not fetch transactions from backend.',
      });
    } finally {
      setLoadingActuals(false);
    }
  };

  const handleResetDefaults = () => {
    setExpenseItems(DEFAULT_EXPENSE_ITEMS);
    setMonthlyIncome(177000);
    setMonthlySIP(48000);
    setExpectedReturnPct(12.5);
    setYears(15);
    setStepUpPct(8);
    setActualsStatus({ type: 'success', text: 'Restored default What-If simulator values.' });
  };

  const handleClearExpenses = () => {
    setExpenseItems([]);
    setActualsStatus(null);
  };

  // Income allocation bar percentages
  const expBarPct =
    monthlyIncome > 0 ? Math.min(100, (totalExpenses / monthlyIncome) * 100) : 0;
  const sipBarPct =
    monthlyIncome > 0
      ? Math.min(Math.max(0, 100 - expBarPct), (monthlySIP / monthlyIncome) * 100)
      : 0;
  const surplusBarPct = Math.max(0, 100 - expBarPct - sipBarPct);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
            What-If Financial &amp; SIP Simulator
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Customize individual monthly expenses, type exact income &amp; SIP targets, and model long-term wealth in ₹ Lakhs/Crores
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loadingActuals}
            onClick={handleLoadFromActuals}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-medium text-emerald-300 disabled:opacity-50 transition-colors"
          >
            {loadingActuals ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <DownloadCloud className="w-3.5 h-3.5" />
            )}
            {loadingActuals ? 'Loading...' : 'Load from My Actual Expenses'}
          </button>
          <button
            type="button"
            onClick={handleClearExpenses}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0F19] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" />
            Clear Expenses
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0F19] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {actualsStatus && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs flex items-center gap-2 ${
            actualsStatus.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {actualsStatus.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{actualsStatus.text}</span>
        </div>
      )}

      {/* Top Live Calculation KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Total Monthly Expenses
          </p>
          <p className="text-xl font-bold text-rose-400 mt-1">{formatINR(totalExpenses)}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {expenseItems.length} custom expense items
          </p>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Monthly Surplus (After SIP)
          </p>
          <p
            className={`text-xl font-bold mt-1 ${
              monthlySurplus >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatINR(monthlySurplus, { showSign: true })}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Savings Rate:{' '}
            <span
              className={`font-semibold ${
                savingsRatePct >= 30
                  ? 'text-emerald-400'
                  : savingsRatePct >= 15
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {savingsRatePct}%
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Total Invested ({years} Yrs)
          </p>
          <p className="text-xl font-bold text-slate-100 mt-1">
            {formatCompactINR(totalInvested)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Starting SIP {formatINR(monthlySIP)}/mo · {stepUpPct}% step-up
          </p>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Estimated Returns
          </p>
          <p className="text-xl font-bold text-amber-400 mt-1">
            +{formatCompactINR(estimatedReturns)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            At {expectedReturnPct.toFixed(1)}% expected CAGR
          </p>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-emerald-500/30 p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Final Wealth Corpus
          </p>
          <p className="text-xl font-bold text-emerald-400 mt-1">
            {formatCompactINR(finalCorpus)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Today&apos;s value (6% CPI): {formatCompactINR(inflationAdjusted)}
          </p>
        </div>
      </div>

      {/* Main Split: Custom Monthly Expenses + Income/SIP Controls + Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Custom Monthly Expenses Panel */}
        <div className="xl:col-span-5 rounded-2xl bg-[#111827] border border-slate-800/90 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Custom Monthly Expenses
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Edit amounts inline, remove rows, or add new expenses
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300">
                {formatINR(totalExpenses)}
              </span>
            </div>

            {/* Quick Add Expense Item Form */}
            <form
              onSubmit={handleAddItem}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-[#0B0F19] border border-slate-800"
            >
              <input
                type="text"
                required
                placeholder="Item (e.g., Gym, Maid)"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="sm:col-span-5 rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                className="sm:col-span-3 rounded-lg bg-[#111827] border border-slate-700 px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min="0"
                placeholder="₹ Amt"
                value={newItem.amount}
                onChange={(e) => setNewItem({ ...newItem, amount: e.target.value })}
                className="sm:col-span-2 rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs py-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            {/* Editable Expense Rows */}
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {expenseItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 items-center gap-2 p-2.5 rounded-xl bg-[#0B0F19] border border-slate-800/80 hover:border-slate-700/80 transition-colors"
                >
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                    aria-label="Expense item name"
                    className="col-span-5 bg-transparent border border-transparent focus:border-slate-700 rounded-md px-1.5 py-1 text-xs font-medium text-slate-100 focus:outline-none"
                  />
                  <select
                    value={item.category}
                    onChange={(e) => handleUpdateItem(item.id, 'category', e.target.value)}
                    aria-label="Expense category"
                    className="col-span-3 bg-[#111827] border border-slate-800 rounded-md px-1.5 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-emerald-500"
                  >
                    {!EXPENSE_CATEGORIES.includes(item.category) && (
                      <option value={item.category}>{item.category}</option>
                    )}
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="col-span-3 relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={item.amount}
                      onChange={(e) => handleUpdateItem(item.id, 'amount', e.target.value)}
                      aria-label="Expense monthly amount"
                      className="w-full bg-[#111827] border border-slate-700 rounded-md pl-5 pr-2 py-1 text-xs font-semibold text-slate-100 text-right focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="col-span-1 flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Delete expense row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {expenseItems.length === 0 && (
                <div className="py-8 text-center rounded-xl bg-[#0B0F19] border border-dashed border-slate-800 text-xs text-slate-400">
                  No custom expenses added. Use the form above or click{' '}
                  <span className="text-emerald-400 font-medium">Load from My Actual Expenses</span>.
                </div>
              )}
            </div>
          </div>

          {/* Pure CSS Category Share Bars */}
          {categoryBreakdown.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Expense Share by Category
              </p>
              <div className="space-y-1.5">
                {categoryBreakdown.slice(0, 4).map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">{cat.category}</span>
                      <span className="text-slate-200 font-medium">
                        {formatINR(cat.amount)} ({cat.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${cat.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Income / SIP Controls & Wealth Projection Chart */}
        <div className="xl:col-span-7 space-y-5">
          {/* Income & SIP Manual + Slider Controls */}
          <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Monthly Income */}
              <div className="p-3.5 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-300">Monthly Income (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
                    className="w-32 rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1 text-xs font-bold text-emerald-400 text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <input
                  type="range"
                  min={20000}
                  max={600000}
                  step={5000}
                  value={Math.min(600000, monthlyIncome)}
                  onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Monthly SIP */}
              <div className="p-3.5 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-300">
                    Monthly SIP Investment (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={monthlySIP}
                    onChange={(e) => setMonthlySIP(Math.max(0, Number(e.target.value) || 0))}
                    className="w-32 rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1 text-xs font-bold text-emerald-400 text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={300000}
                  step={1000}
                  value={Math.min(300000, monthlySIP)}
                  onChange={(e) => setMonthlySIP(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Expected Return % */}
              <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-slate-300">Expected Return %</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="0.5"
                    value={expectedReturnPct}
                    onChange={(e) =>
                      setExpectedReturnPct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                    }
                    className="w-16 rounded-md bg-[#111827] border border-slate-700 px-2 py-0.5 text-xs font-bold text-amber-400 text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <input
                  type="range"
                  min={4}
                  max={22}
                  step={0.5}
                  value={Math.min(22, Math.max(4, expectedReturnPct))}
                  onChange={(e) => setExpectedReturnPct(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Time Horizon */}
              <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-slate-300">Time Horizon (Yrs)</label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    step="1"
                    value={years}
                    onChange={(e) =>
                      setYears(Math.max(1, Math.min(40, Number(e.target.value) || 1)))
                    }
                    className="w-16 rounded-md bg-[#111827] border border-slate-700 px-2 py-0.5 text-xs font-bold text-slate-100 text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={35}
                  step={1}
                  value={Math.min(35, years)}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Annual SIP Step-up */}
              <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-slate-300">Annual Step-Up %</label>
                  <input
                    type="number"
                    min="0"
                    max="25"
                    step="1"
                    value={stepUpPct}
                    onChange={(e) =>
                      setStepUpPct(Math.max(0, Math.min(25, Number(e.target.value) || 0)))
                    }
                    className="w-16 rounded-md bg-[#111827] border border-slate-700 px-2 py-0.5 text-xs font-bold text-emerald-400 text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={Math.min(25, stepUpPct)}
                  onChange={(e) => setStepUpPct(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            {/* Monthly Cashflow Allocation Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
                <span>Monthly Income Allocation</span>
                <div className="flex items-center gap-3">
                  <span className="text-rose-400">Expenses {formatINR(totalExpenses)}</span>
                  <span className="text-emerald-400">SIP {formatINR(monthlySIP)}</span>
                  <span className={monthlySurplus >= 0 ? 'text-amber-400' : 'text-rose-400'}>
                    Surplus {formatINR(monthlySurplus, { showSign: true })}
                  </span>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${expBarPct}%` }}
                />
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${sipBarPct}%` }}
                />
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${surplusBarPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Pure SVG Projection Chart */}
          <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  Wealth Corpus Projection ({years} Years)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Comparing {stepUpPct}% annual step-up ({formatCompactINR(finalCorpus)}) vs flat 0% step-up ({formatCompactINR(finalBase.corpus)})
                </p>
              </div>
            </div>
            <ProjectionAreaChart
              baselinePoints={baselinePoints}
              simulatedPoints={simulatedPoints}
            />
          </div>
        </div>
      </div>

      {/* Quick EMI Impact Checker */}
      <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">Quick EMI Impact Checker</h3>
              <p className="text-xs text-slate-400">
                Check whether a new loan EMI fits inside your post-expense, post-SIP surplus
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              postEmiSurplus >= 0
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
            }`}
          >
            {postEmiSurplus >= 0
              ? `Affordable (+${formatINR(postEmiSurplus)} buffer)`
              : `Shortfall (${formatINR(postEmiSurplus)})`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Loan Amount</span>
                <span className="text-slate-100 font-semibold">{formatCompactINR(loanAmount)}</span>
              </div>
              <input
                type="range"
                min={100000}
                max={10000000}
                step={100000}
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Interest Rate</span>
                <span className="text-amber-400 font-semibold">{loanRatePct.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={6.5}
                max={16}
                step={0.1}
                value={loanRatePct}
                onChange={(e) => setLoanRatePct(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Tenure</span>
                <span className="text-slate-100 font-semibold">{loanTenureYears} Yrs</span>
              </div>
              <input
                type="range"
                min={1}
                max={25}
                step={1}
                value={loanTenureYears}
                onChange={(e) => setLoanTenureYears(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#0B0F19] border border-slate-800 p-3">
              <p className="text-[11px] text-slate-400">Monthly EMI</p>
              <p className="text-base font-bold text-amber-400 mt-0.5">{formatINR(emiResult.emi)}</p>
            </div>
            <div className="rounded-xl bg-[#0B0F19] border border-slate-800 p-3">
              <p className="text-[11px] text-slate-400">Total Interest</p>
              <p className="text-base font-bold text-rose-400 mt-0.5">
                {formatCompactINR(emiResult.totalInterest)}
              </p>
            </div>
            <div className="rounded-xl bg-[#0B0F19] border border-slate-800 p-3">
              <p className="text-[11px] text-slate-400">Surplus After EMI</p>
              <p
                className={`text-base font-bold mt-0.5 ${
                  postEmiSurplus >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatINR(postEmiSurplus, { showSign: true })}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3.5 flex items-start gap-2.5 text-xs text-slate-300">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            With your current custom expenses ({formatINR(totalExpenses)}) and SIP ({formatINR(monthlySIP)}),
            a {formatCompactINR(loanAmount)} loan adds {formatINR(emiResult.emi)}/mo EMI.
          </span>
        </div>
      </div>
    </div>
  );
}
