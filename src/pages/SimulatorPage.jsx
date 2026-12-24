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

const BAR_COLORS = ['#FB7185', '#A78BFA', '#FACC15', '#5264FF'];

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

      if (importedRows.length > 0) setExpenseItems(importedRows);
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
    setLoanAmountStr('1200000');
    setLoanRateStr('9.2');
    setLoanTenureStr('5');
    setActualsStatus({ type: 'success', text: 'Restored default What-If simulator values.' });
  };

  const handleClearExpenses = () => {
    setExpenseItems([]);
    setActualsStatus(null);
  };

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
      <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-[#5264FF]/20 text-[#6B7AFF] border border-[#5264FF]/30">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            What-If Financial &amp; SIP Simulator
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Customize monthly expenses, enter exact income &amp; SIP targets, and project wealth in ₹ Lakhs/Crores
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loadingActuals}
            onClick={handleLoadFromActuals}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-xs font-semibold text-white disabled:opacity-50 shadow-pill transition-colors"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#161B33] hover:bg-[#1E2542] border border-white/[0.08] text-xs font-semibold text-white transition-colors"
          >
            <Eraser className="w-3.5 h-3.5 text-[#94A3B8]" />
            Clear Expenses
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161B33] hover:bg-[#1E2542] border border-white/[0.08] text-xs font-semibold text-[#6B7AFF] hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {actualsStatus && (
        <div
          className={`rounded-3xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            actualsStatus.type === 'success'
              ? 'bg-[#4ADE80]/10 border-[#4ADE80]/30 text-[#4ADE80]'
              : 'bg-[#FB7185]/10 border-[#FB7185]/30 text-[#FB7185]'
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
        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5">
          <p className="text-[11px] font-semibold text-[#94A3B8]">Total Monthly Expenses</p>
          <p className="text-xl font-extrabold text-[#FB7185] mt-1">{formatINR(totalExpenses)}</p>
          <p className="text-[11px] text-[#94A3B8] mt-1">{expenseItems.length} custom items</p>
        </div>

        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5">
          <p className="text-[11px] font-semibold text-[#94A3B8]">Monthly Surplus (After SIP)</p>
          <p
            className={`text-xl font-extrabold mt-1 ${
              monthlySurplus >= 0 ? 'text-[#4ADE80]' : 'text-[#FB7185]'
            }`}
          >
            {formatINR(monthlySurplus, { showSign: true })}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">
            Savings Rate:{' '}
            <span className="font-bold text-white">{savingsRatePct}%</span>
          </p>
        </div>

        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5">
          <p className="text-[11px] font-semibold text-[#94A3B8]">Total Invested ({years} Yrs)</p>
          <p className="text-xl font-extrabold text-white mt-1">
            {formatCompactINR(totalInvested)}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">
            {formatINR(monthlySIP)}/mo · {stepUpPct}% step-up
          </p>
        </div>

        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5">
          <p className="text-[11px] font-semibold text-[#94A3B8]">Estimated Returns</p>
          <p className="text-xl font-extrabold text-[#4ADE80] mt-1">
            +{formatCompactINR(estimatedReturns)}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">
            At {expectedReturnPct.toFixed(1)}% CAGR
          </p>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] border border-white/15 shadow-hero p-5 text-white">
          <p className="text-[11px] font-bold text-white/80">Final Wealth Corpus</p>
          <p className="text-xl font-extrabold text-white mt-1">
            {formatCompactINR(finalCorpus)}
          </p>
          <p className="text-[11px] text-white/85 mt-1 font-medium">
            6% CPI real: {formatCompactINR(inflationAdjusted)}
          </p>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Custom Monthly Expenses */}
        <div className="xl:col-span-5 rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">Custom Monthly Expenses</h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Edit amounts inline, delete rows, or add new items
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30">
                {formatINR(totalExpenses)}
              </span>
            </div>

            <form
              onSubmit={handleAddItem}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-[#161B33] border border-white/[0.08]"
            >
              <input
                type="text"
                required
                placeholder="Item (e.g., Gym, Maid)"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="sm:col-span-5 rounded-xl bg-[#0B0E1D] border border-white/[0.12] px-2.5 py-1.5 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
              />
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                className="sm:col-span-3 rounded-xl bg-[#0B0E1D] border border-white/[0.12] px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#5264FF]"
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
                className="sm:col-span-2 rounded-xl bg-[#0B0E1D] border border-white/[0.12] px-2.5 py-1.5 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF]"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#5264FF] hover:bg-[#4355EE] text-white font-semibold text-xs py-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {expenseItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 items-center gap-2 p-2.5 rounded-2xl bg-[#161B33] border border-white/[0.08] hover:border-[#5264FF]/40 transition-colors"
                >
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                    aria-label="Expense item name"
                    className="col-span-5 bg-transparent border border-transparent focus:border-white/15 rounded-lg px-1.5 py-1 text-xs font-semibold text-white focus:outline-none"
                  />
                  <select
                    value={item.category}
                    onChange={(e) => handleUpdateItem(item.id, 'category', e.target.value)}
                    aria-label="Expense category"
                    className="col-span-3 bg-[#0B0E1D] border border-white/[0.1] rounded-lg px-1.5 py-1 text-[11px] text-[#94A3B8] focus:outline-none focus:border-[#5264FF]"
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
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#94A3B8]">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={item.amount}
                      onChange={(e) => handleUpdateItem(item.id, 'amount', e.target.value)}
                      aria-label="Expense monthly amount"
                      className="w-full bg-[#0B0E1D] border border-white/[0.12] rounded-lg pl-5 pr-2 py-1 text-xs font-bold text-white text-right focus:outline-none focus:border-[#5264FF]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="col-span-1 flex items-center justify-center p-1.5 rounded-full text-[#94A3B8] hover:text-[#FB7185] hover:bg-[#FB7185]/15 transition-colors"
                    title="Delete expense row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {expenseItems.length === 0 && (
                <div className="py-8 text-center rounded-2xl bg-[#161B33]/60 border border-dashed border-white/[0.14] text-xs text-[#94A3B8]">
                  No custom expenses added. Use the form above or click{' '}
                  <span className="text-[#6B7AFF] font-bold">Load from My Actual Expenses</span>.
                </div>
              )}
            </div>
          </div>

          {categoryBreakdown.length > 0 && (
            <div className="pt-3 border-t border-white/[0.08] space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Expense Share by Category
              </p>
              <div className="space-y-2">
                {categoryBreakdown.slice(0, 4).map((cat, idx) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white font-medium">{cat.category}</span>
                      <span className="text-[#94A3B8] font-bold">
                        {formatINR(cat.amount)} ({cat.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${cat.pct}%`,
                          backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Controls & Projection Chart */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white">Monthly Income (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
                    className="w-32 rounded-xl bg-[#0B0E1D] border border-white/15 px-2.5 py-1 text-xs font-extrabold text-[#4ADE80] text-right focus:outline-none focus:border-[#5264FF]"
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

              <div className="p-4 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white">
                    Monthly SIP Investment (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={monthlySIP}
                    onChange={(e) => setMonthlySIP(Math.max(0, Number(e.target.value) || 0))}
                    className="w-32 rounded-xl bg-[#0B0E1D] border border-white/15 px-2.5 py-1 text-xs font-extrabold text-[#6B7AFF] text-right focus:outline-none focus:border-[#5264FF]"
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
              <div className="p-3.5 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-white">Return %</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="0.5"
                    value={expectedReturnPct}
                    onChange={(e) =>
                      setExpectedReturnPct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                    }
                    className="w-16 rounded-lg bg-[#0B0E1D] border border-white/15 px-2 py-0.5 text-xs font-bold text-white text-right focus:outline-none focus:border-[#5264FF]"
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

              <div className="p-3.5 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-white">Horizon (Yrs)</label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    step="1"
                    value={years}
                    onChange={(e) =>
                      setYears(Math.max(1, Math.min(40, Number(e.target.value) || 1)))
                    }
                    className="w-16 rounded-lg bg-[#0B0E1D] border border-white/15 px-2 py-0.5 text-xs font-bold text-white text-right focus:outline-none focus:border-[#5264FF]"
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

              <div className="p-3.5 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-white">Step-Up %</label>
                  <input
                    type="number"
                    min="0"
                    max="25"
                    step="1"
                    value={stepUpPct}
                    onChange={(e) =>
                      setStepUpPct(Math.max(0, Math.min(25, Number(e.target.value) || 0)))
                    }
                    className="w-16 rounded-lg bg-[#0B0E1D] border border-white/15 px-2 py-0.5 text-xs font-bold text-[#6B7AFF] text-right focus:outline-none focus:border-[#5264FF]"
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

            <div className="space-y-1.5 pt-1">
              <div className="flex flex-wrap items-center justify-between text-[11px] text-[#94A3B8] gap-2">
                <span className="font-semibold text-white">Monthly Income Split</span>
                <div className="flex flex-wrap items-center gap-3 font-semibold">
                  <span className="text-[#FB7185]">Expenses {formatINR(totalExpenses)}</span>
                  <span className="text-[#6B7AFF]">SIP {formatINR(monthlySIP)}</span>
                  <span className={monthlySurplus >= 0 ? 'text-[#4ADE80]' : 'text-[#FB7185]'}>
                    Surplus {formatINR(monthlySurplus, { showSign: true })}
                  </span>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/[0.08] overflow-hidden flex">
                <div
                  className="h-full bg-[#FB7185] transition-all duration-300"
                  style={{ width: `${expBarPct}%` }}
                />
                <div
                  className="h-full bg-[#5264FF] transition-all duration-300"
                  style={{ width: `${sipBarPct}%` }}
                />
                <div
                  className="h-full bg-[#4ADE80] transition-all duration-300"
                  style={{ width: `${surplusBarPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6">
            <div className="mb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#6B7AFF]" />
                Wealth Corpus Projection ({years} Years)
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {stepUpPct}% annual step-up ({formatCompactINR(finalCorpus)}) vs flat 0% step-up ({formatCompactINR(finalBase.corpus)})
              </p>
            </div>
            <ProjectionAreaChart
              baselinePoints={baselinePoints}
              simulatedPoints={simulatedPoints}
            />
          </div>
        </div>
      </div>

      {/* Quick EMI Impact Checker */}
      <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#5264FF]/20 text-[#6B7AFF] border border-[#5264FF]/30">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Quick EMI Impact Checker</h3>
              <p className="text-xs text-[#94A3B8]">
                Check if a new loan EMI fits inside your monthly surplus
              </p>
            </div>
          </div>
          <span
            className={`px-3.5 py-1 rounded-full text-xs font-bold border ${
              postEmiSurplus >= 0
                ? 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/30'
                : 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30'
            }`}
          >
            {postEmiSurplus >= 0
              ? `Affordable (+${formatINR(postEmiSurplus)} buffer)`
              : `Shortfall (${formatINR(postEmiSurplus)})`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-3.5 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="emi-loan-amount" className="text-xs text-[#94A3B8] font-semibold">
                  Loan Amount (₹)
                </label>
                <span className="text-[11px] font-bold text-[#6B7AFF]">
                  {formatCompactINR(loanAmount)}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#94A3B8]">
                  ₹
                </span>
                <input
                  id="emi-loan-amount"
                  type="number"
                  min="0"
                  step="10000"
                  value={loanAmountStr}
                  onChange={(e) => setLoanAmountStr(e.target.value)}
                  placeholder="500000"
                  className="w-full rounded-xl bg-[#0B0E1D] border border-white/20 pl-7 pr-3 py-1.5 text-xs font-extrabold text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF] focus:ring-2 focus:ring-[#5264FF]/25"
                />
              </div>
              <input
                type="range"
                min={100000}
                max={10000000}
                step={50000}
                value={Math.min(10000000, Math.max(100000, loanAmount))}
                onChange={(e) => setLoanAmountStr(e.target.value)}
                aria-label="Loan Amount slider"
                className="w-full"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="emi-interest-rate" className="text-xs text-[#94A3B8] font-semibold">
                  Interest Rate (%)
                </label>
                <span className="text-[11px] font-bold text-[#6B7AFF]">
                  {loanRatePct.toFixed(1)}%
                </span>
              </div>
              <div className="relative">
                <input
                  id="emi-interest-rate"
                  type="number"
                  min="0"
                  max="40"
                  step="0.1"
                  value={loanRateStr}
                  onChange={(e) => setLoanRateStr(e.target.value)}
                  placeholder="9.2"
                  className="w-full rounded-xl bg-[#0B0E1D] border border-white/20 pl-3 pr-7 py-1.5 text-xs font-extrabold text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF] focus:ring-2 focus:ring-[#5264FF]/25"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#94A3B8]">
                  %
                </span>
              </div>
              <input
                type="range"
                min={6.5}
                max={16}
                step={0.1}
                value={Math.min(16, Math.max(6.5, loanRatePct))}
                onChange={(e) => setLoanRateStr(e.target.value)}
                aria-label="Interest Rate slider"
                className="w-full"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-[#161B33] border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="emi-tenure-years" className="text-xs text-[#94A3B8] font-semibold">
                  Tenure (Years)
                </label>
                <span className="text-[11px] font-bold text-[#6B7AFF]">
                  {loanTenureYears} {loanTenureYears === 1 ? 'Yr' : 'Yrs'}
                </span>
              </div>
              <div className="relative">
                <input
                  id="emi-tenure-years"
                  type="number"
                  min="1"
                  max="40"
                  step="1"
                  value={loanTenureStr}
                  onChange={(e) => setLoanTenureStr(e.target.value)}
                  placeholder="5"
                  className="w-full rounded-xl bg-[#0B0E1D] border border-white/20 pl-3 pr-10 py-1.5 text-xs font-extrabold text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#5264FF] focus:ring-2 focus:ring-[#5264FF]/25"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#94A3B8]">
                  Yrs
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={25}
                step={1}
                value={Math.min(25, Math.max(1, loanTenureYears))}
                onChange={(e) => setLoanTenureStr(e.target.value)}
                aria-label="Tenure slider"
                className="w-full"
              />
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#161B33] border border-white/[0.08] p-3.5">
              <p className="text-[11px] text-[#94A3B8] font-medium">Monthly EMI</p>
              <p className="text-base font-extrabold text-[#FB7185] mt-0.5">{formatINR(emiResult.emi)}</p>
            </div>
            <div className="rounded-2xl bg-[#161B33] border border-white/[0.08] p-3.5">
              <p className="text-[11px] text-[#94A3B8] font-medium">Total Interest</p>
              <p className="text-base font-extrabold text-white mt-0.5">
                {formatCompactINR(emiResult.totalInterest)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#161B33] border border-white/[0.08] p-3.5">
              <p className="text-[11px] text-[#94A3B8] font-medium">Surplus After EMI</p>
              <p
                className={`text-base font-extrabold mt-0.5 ${
                  postEmiSurplus >= 0 ? 'text-[#4ADE80]' : 'text-[#FB7185]'
                }`}
              >
                {formatINR(postEmiSurplus, { showSign: true })}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#5264FF]/10 border border-[#5264FF]/25 p-3.5 flex items-start gap-2.5 text-xs text-white">
          <Sparkles className="w-4 h-4 text-[#6B7AFF] shrink-0 mt-0.5" />
          <span className="text-[#CBD5E1]">
            With your custom expenses ({formatINR(totalExpenses)}) and SIP ({formatINR(monthlySIP)}),
            a {formatCompactINR(loanAmount)} loan adds{' '}
            <strong className="text-white">{formatINR(emiResult.emi)}/mo</strong> EMI.
          </span>
        </div>
      </div>
    </div>
  );
}
