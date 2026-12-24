import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BotMessageSquare,
  Eye,
  EyeOff,
  Plus,
  Sliders,
  Sparkles,
  AlertTriangle,
  Wallet,
  ShieldCheck,
  Utensils,
  Home,
  ShoppingBag,
  Fuel,
  Smartphone,
  TrendingUp,
  Target,
} from 'lucide-react';
import DotMatrixChart from '../components/charts/DotMatrixChart';
import CashflowBarChart from '../components/charts/CashflowBarChart';
import DonutChart from '../components/charts/DonutChart';
import BudgetSettingsModal from '../components/BudgetSettingsModal';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const CATEGORY_COLORS = [
  '#5264FF',
  '#4ADE80',
  '#A78BFA',
  '#FB7185',
  '#FACC15',
  '#38BDF8',
  '#818CF8',
  '#F472B6',
];

const GOAL_BAR_COLORS = [
  { bar: '#4ADE80', text: 'text-[#4ADE80]', bg: 'bg-[#4ADE80]/15' },
  { bar: '#A78BFA', text: 'text-[#A78BFA]', bg: 'bg-[#A78BFA]/15' },
  { bar: '#FB7185', text: 'text-[#FB7185]', bg: 'bg-[#FB7185]/15' },
  { bar: '#FACC15', text: 'text-[#FACC15]', bg: 'bg-[#FACC15]/15' },
];

function formatMonthLabel(ym) {
  const [year, month] = ym.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return ym;
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

function getDateGroupLabel(dateStr) {
  if (!dateStr) return 'Recent';
  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const yest = new Date(today);
  yest.setDate(yest.getDate() - 1);
  const yestIso = yest.toISOString().slice(0, 10);

  if (dateStr === todayIso) return 'Today';
  if (dateStr === yestIso) return 'Yesterday';

  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getCategoryIcon(category = '', isCredit = false) {
  if (isCredit) return TrendingUp;
  const c = category.toLowerCase();
  if (c.includes('food') || c.includes('swiggy') || c.includes('zomato')) return Utensils;
  if (c.includes('rent') || c.includes('housing')) return Home;
  if (c.includes('shop') || c.includes('grocer')) return ShoppingBag;
  if (c.includes('petrol') || c.includes('travel')) return Fuel;
  if (c.includes('mobile') || c.includes('bill') || c.includes('upi')) return Smartphone;
  return Wallet;
}

export default function DashboardPage({
  transactions,
  goals,
  budget,
  loading,
  error,
  onRetry,
  onUpdateBudget,
  onNavigate,
  onQuickAddTransaction,
}) {
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const [chartView, setChartView] = useState('trend');

  const metrics = useMemo(() => {
    const totalBalance = transactions.reduce((sum, t) => sum + t.amount, 0);

    const monthMap = {};
    transactions.forEach((t) => {
      const ym = (t.date || '').slice(0, 7) || 'Unknown';
      if (!monthMap[ym]) {
        monthMap[ym] = { ym, income: 0, expenses: 0 };
      }
      if (t.amount >= 0) monthMap[ym].income += t.amount;
      else monthMap[ym].expenses += Math.abs(t.amount);
    });

    const sortedMonths = Object.values(monthMap).sort((a, b) => a.ym.localeCompare(b.ym));
    const activeMonth = sortedMonths[sortedMonths.length - 1] || {
      ym: new Date().toISOString().slice(0, 7),
      income: 0,
      expenses: 0,
    };

    const monthlyIncome = activeMonth.income || Number(budget?.monthlyIncome ?? 0);
    const monthlySpend = activeMonth.expenses;
    const monthlyNet = monthlyIncome - monthlySpend;
    const savingsRatePct =
      monthlyIncome > 0
        ? Number((((monthlyIncome - monthlySpend) / monthlyIncome) * 100).toFixed(1))
        : 0;

    const catTotals = {};
    transactions
      .filter((t) => t.amount < 0 && (t.date || '').startsWith(activeMonth.ym))
      .forEach((t) => {
        const cat = t.category || 'Other';
        catTotals[cat] = (catTotals[cat] || 0) + Math.abs(t.amount);
      });

    const categoryItems = Object.entries(catTotals)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], idx) => ({
        id: name,
        name,
        value,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }));

    const dayTotals = {};
    transactions
      .filter((t) => t.amount < 0)
      .forEach((t) => {
        const d = t.date || 'Unknown';
        dayTotals[d] = (dayTotals[d] || 0) + Math.abs(t.amount);
      });

    const trendItems = Object.entries(dayTotals)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([dateStr, value]) => {
        const d = new Date(`${dateStr}T00:00:00`);
        const shortLabel = Number.isNaN(d.getTime())
          ? dateStr.slice(5)
          : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        return {
          id: dateStr,
          label: shortLabel,
          shortLabel: shortLabel.split(' ')[0],
          value,
        };
      });

    const emergencyGoal = goals.find((g) =>
      `${g.title} ${g.category}`.toLowerCase().includes('emergency')
    );
    const efCurrent =
      emergencyGoal?.currentAmount ?? Number(budget?.emergencyFundCurrent ?? 0);
    const efTarget =
      Number(budget?.emergencyFundTarget ?? emergencyGoal?.targetAmount ?? 300000);
    const efPct = efTarget > 0 ? Math.min(100, Math.round((efCurrent / efTarget) * 100)) : 0;

    const chartData = sortedMonths.slice(-6).map((m) => ({
      month: formatMonthLabel(m.ym),
      income: m.income,
      expenses: m.expenses,
    }));

    return {
      totalBalance,
      activeMonthLabel: formatMonthLabel(activeMonth.ym),
      monthlyIncome,
      monthlySpend,
      monthlyNet,
      savingsRatePct,
      categoryItems,
      trendItems,
      efCurrent,
      efTarget,
      efPct,
      chartData,
    };
  }, [transactions, goals, budget]);

  const groupedRecent = useMemo(() => {
    const groups = [];
    const map = {};
    transactions.slice(0, 6).forEach((txn) => {
      const label = getDateGroupLabel(txn.date);
      if (!map[label]) {
        map[label] = { label, items: [] };
        groups.push(map[label]);
      }
      map[label].items.push(txn);
    });
    return groups;
  }, [transactions]);

  const monthlyBudgetLimit = Number(
    budget?.monthlyLimit ?? budget?.monthlyBudget ?? budget?.limit ?? 85000
  );
  const categoryLimits = budget?.categories || budget?.categoryLimits || {};

  const smartInsights = useMemo(() => {
    const list = [];
    const topCat = metrics.categoryItems[0];
    const totalSpend = metrics.monthlySpend || 1;

    if (topCat) {
      const share = Math.round((topCat.value / totalSpend) * 100);
      const limit = Number(categoryLimits[topCat.name] || 0);
      if (limit > 0 && topCat.value > limit) {
        list.push({
          id: 'top-over',
          severity: 'coral',
          title: `${topCat.name} over budget (${formatINR(topCat.value)} vs ${formatINR(limit)})`,
          detail: `Exceeded by ${formatINR(topCat.value - limit)} (${share}% of ${metrics.activeMonthLabel} outflow).`,
        });
      } else {
        list.push({
          id: 'top-share',
          severity: share >= 35 ? 'coral' : 'green',
          title: `Top Spend: ${topCat.name} (${share}% share)`,
          detail: `Spent ${formatINR(topCat.value)} in ${metrics.activeMonthLabel}. Review details in Expenses & UPI.`,
        });
      }
    }

    list.push({
      id: 'savings-rate',
      severity: metrics.savingsRatePct >= 30 ? 'green' : 'coral',
      title: `Savings Rate: ${metrics.savingsRatePct}%`,
      detail:
        metrics.savingsRatePct >= 30
          ? `Healthy ${formatINR(Math.max(0, metrics.monthlyNet))} monthly cushion ready for SIPs.`
          : 'Trim top discretionary categories to push savings rate above 30%.',
    });

    list.push({
      id: 'ef-check',
      severity: metrics.efPct >= 80 ? 'green' : 'neutral',
      title: `Emergency Fund ${metrics.efPct}% ready`,
      detail: `${formatCompactINR(metrics.efCurrent)} saved of ${formatCompactINR(metrics.efTarget)} goal.`,
    });

    return list;
  }, [metrics, categoryLimits]);

  if (loading && transactions.length === 0) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <LoadingState label="Fetching transactions, goals, and budget..." />
      </div>
    );
  }

  const displayedGoals = goals.slice(0, 4);

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onRetry={onRetry} />

      {/* Top Row: Vibrant Electric Indigo Hero Balance Card + Quick Actions + Spending Trend Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 flex flex-col gap-4">
          {/* Hero Electric Indigo-Blue Balance Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] border border-white/15 shadow-hero p-6 text-white relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 w-48 h-48 rounded-full bg-white/15 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-10 -bottom-16 w-44 h-44 rounded-full bg-[#1A225A]/45 blur-2xl"
            />

            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold text-white border border-white/20 backdrop-blur-sm">
                INR (₹) · {metrics.activeMonthLabel}
              </span>
              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition-colors"
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              >
                {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="relative my-6 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white/80">Total Balance</p>
                <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-1">
                  {hideBalance ? '₹ •••••••' : formatINR(metrics.totalBalance)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow-sm ${
                      hideBalance
                        ? 'bg-white/15 text-white'
                        : metrics.monthlyNet >= 0
                        ? 'bg-[#0B0E1D]/35 text-[#4ADE80] border border-[#4ADE80]/35'
                        : 'bg-[#0B0E1D]/35 text-[#FB7185] border border-[#FB7185]/35'
                    }`}
                  >
                    {hideBalance
                      ? 'Balance hidden'
                      : `${formatINR(metrics.monthlyNet, { showSign: true })} this month`}
                  </span>
                </div>
              </div>

              {/* Solid White Circular Action Arrow Button */}
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                aria-label="Open expenses ledger"
                title="View all transactions"
                className="w-12 h-12 rounded-full bg-white hover:bg-[#F1F5F9] text-[#111528] shadow-lg flex items-center justify-center shrink-0 transition-transform hover:scale-105 active:scale-95"
              >
                <ArrowRight className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <p className="relative text-[11px] text-white/80 font-medium pt-3 border-t border-white/15">
              Savings Rate <span className="font-bold text-white">{metrics.savingsRatePct}%</span> ·{' '}
              {transactions.length} synced entries
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('income')}
              className="rounded-3xl bg-[#111528] hover:bg-[#161B33] border border-white/[0.08] text-white shadow-soft py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
            >
              <div className="w-9 h-9 rounded-full bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30 flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold">Add Income</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAddTransaction('expense')}
              className="rounded-3xl bg-[#5264FF] hover:bg-[#4355EE] border border-white/15 text-white shadow-pill py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
            >
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-bold">Add Expense</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="rounded-3xl bg-[#111528] hover:bg-[#161B33] border border-white/[0.08] text-white shadow-soft py-3.5 px-2 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
            >
              <div className="w-9 h-9 rounded-full bg-[#5264FF]/20 text-[#6B7AFF] border border-[#5264FF]/30 flex items-center justify-center">
                <BotMessageSquare className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold">Ask Buddy</span>
            </button>
          </div>
        </div>

        {/* Right Column: Spending Trend / Monthly Cashflow Chart */}
        <div className="xl:col-span-7 rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-bold text-white">
                {chartView === 'trend' ? 'Spending Trend' : 'Income vs Expense'}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {chartView === 'trend'
                  ? 'Tap or hover any point to inspect daily ₹ spend'
                  : 'Monthly inflow vs outflow across synced records'}
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-full bg-[#161B33] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setChartView('trend')}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  chartView === 'trend'
                    ? 'bg-[#5264FF] text-white shadow-pill'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Trend
              </button>
              <button
                type="button"
                onClick={() => setChartView('cashflow')}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  chartView === 'cashflow'
                    ? 'bg-[#5264FF] text-white shadow-pill'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {chartView === 'trend' ? (
            <DotMatrixChart items={metrics.trendItems} valueLabel="Total Spend" />
          ) : (
            <CashflowBarChart data={metrics.chartData} />
          )}
        </div>
      </div>

      {/* Savings / Goals Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white">Savings &amp; Goals</h2>
            {goals.length > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#161B33] border border-white/[0.08] text-[#94A3B8]">
                {goals.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="px-3.5 py-1 rounded-full bg-[#111528] hover:bg-[#1E2542] border border-white/[0.08] text-xs font-semibold text-[#6B7AFF] hover:text-white transition-colors"
          >
            See All
          </button>
        </div>

        {displayedGoals.length === 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="w-full rounded-3xl bg-[#111528] hover:bg-[#161B33] border border-dashed border-white/[0.14] p-6 text-center flex items-center justify-center gap-2 text-xs text-[#94A3B8] hover:text-white transition-colors"
          >
            <Target className="w-4 h-4 text-[#6B7AFF]" />
            <span>No goals yet — tap here to create your first savings milestone.</span>
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedGoals.map((goal, idx) => {
              const accent = GOAL_BAR_COLORS[idx % GOAL_BAR_COLORS.length];
              const pct =
                goal.targetAmount > 0
                  ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                  : 0;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="text-left rounded-3xl bg-[#111528] hover:bg-[#161B33] border border-white/[0.08] shadow-soft p-5 space-y-3 transition-all hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${accent.bg} ${accent.text}`}
                    >
                      <Target className="w-4 h-4" />
                    </span>
                    <span className={`text-xs font-extrabold ${accent.text}`}>{pct}%</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{goal.title}</p>
                    <p className="text-xs font-semibold text-[#94A3B8] mt-0.5">
                      {formatCompactINR(goal.currentAmount)}{' '}
                      <span className="text-[#64748B]">
                        / {formatCompactINR(goal.targetAmount)}
                      </span>
                    </p>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: accent.bar }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Summary / Budget Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-[#4ADE80]/15 border border-[#4ADE80]/30 text-[#4ADE80] flex items-center justify-center font-bold text-sm">
              ₹
            </div>
            <span className="text-[11px] font-semibold text-[#4ADE80] bg-[#4ADE80]/15 px-2.5 py-0.5 rounded-full">
              Inflow
            </span>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Monthly Income</p>
            <p className="text-xl font-extrabold text-white mt-0.5">
              {formatINR(metrics.monthlyIncome)}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-[#FB7185]/15 border border-[#FB7185]/30 text-[#FB7185] flex items-center justify-center font-bold text-sm">
              ₹
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                metrics.monthlySpend > monthlyBudgetLimit
                  ? 'bg-[#FB7185]/15 text-[#FB7185]'
                  : 'bg-[#4ADE80]/15 text-[#4ADE80]'
              }`}
            >
              {metrics.monthlySpend > monthlyBudgetLimit ? 'Over Limit' : 'On Budget'}
            </span>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Monthly Spend / Limit</p>
            <p className="text-xl font-extrabold text-white mt-0.5">
              {formatCompactINR(metrics.monthlySpend)}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                / {formatCompactINR(monthlyBudgetLimit)}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-[#4ADE80]/15 border border-[#4ADE80]/30 text-[#4ADE80] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-extrabold text-[#4ADE80]">{metrics.efPct}%</span>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[#94A3B8] font-medium">Emergency Fund</p>
            <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4ADE80] transition-all duration-300"
                style={{ width: `${metrics.efPct}%` }}
              />
            </div>
            <p className="text-[11px] font-semibold text-white">
              {formatCompactINR(metrics.efCurrent)}{' '}
              <span className="text-[#94A3B8] font-normal">of {formatCompactINR(metrics.efTarget)}</span>
            </p>
          </div>
        </div>

        {/* Electric Indigo Edit Budget Card */}
        <button
          type="button"
          onClick={() => setBudgetModalOpen(true)}
          className="rounded-3xl bg-[#5264FF] hover:bg-[#4355EE] border border-white/15 text-white shadow-pill p-5 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
        >
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <Plus className="w-5 h-5 text-white" />
          </div>
          <span className="text-sm font-bold">Edit Budget</span>
          <span className="text-[11px] text-white/85 inline-flex items-center gap-1">
            <Sliders className="w-3 h-3" /> Update limits &amp; target
          </span>
        </button>
      </div>

      {/* Latest Transactions Grouped by Date + Category Breakdown & Smart Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-white">Latest Transactions</h2>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="px-3.5 py-1 rounded-full bg-[#111528] hover:bg-[#1E2542] border border-white/[0.08] text-xs font-semibold text-[#6B7AFF] hover:text-white transition-colors"
            >
              See All
            </button>
          </div>

          {groupedRecent.length === 0 ? (
            <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-8 text-center text-xs text-[#94A3B8]">
              No transactions found yet. Tap <strong className="text-white">Add Income</strong> or{' '}
              <strong className="text-white">Add Expense</strong> above to get started.
            </div>
          ) : (
            <div className="space-y-4">
              {groupedRecent.map((group) => (
                <div key={group.label} className="space-y-2">
                  <p className="text-xs font-semibold text-[#94A3B8] px-1">{group.label}</p>
                  <div className="space-y-2">
                    {group.items.map((txn) => {
                      const isCredit = txn.amount >= 0;
                      const Icon = getCategoryIcon(txn.category, isCredit);
                      return (
                        <div
                          key={txn.id}
                          className="rounded-3xl bg-[#111528] hover:bg-[#161B33] border border-white/[0.08] shadow-soft px-4 py-3.5 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-[#1E2542] border border-white/[0.06] text-white flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4 stroke-[1.8]" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">
                                {txn.description}
                              </p>
                              <p className="text-[11px] text-[#94A3B8] truncate">
                                {isCredit ? 'Received' : 'Paid'} · {txn.category}
                              </p>
                            </div>
                          </div>

                          <p
                            className={`text-sm font-extrabold shrink-0 ${
                              isCredit ? 'text-[#4ADE80]' : 'text-[#FB7185]'
                            }`}
                          >
                            {formatINR(txn.amount, { showSign: true })}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-6 space-y-5">
          {/* Category Breakdown */}
          <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-white">
                  Category Breakdown ({metrics.activeMonthLabel})
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Where your rupees went this month
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#161B33] hover:bg-[#1E2542] border border-white/[0.08] text-[11px] font-semibold text-white transition-colors"
              >
                <Sliders className="w-3 h-3 text-[#6B7AFF]" /> Edit Budget
              </button>
            </div>

            {metrics.categoryItems.length > 0 ? (
              <DonutChart
                items={metrics.categoryItems}
                centerLabel={metrics.activeMonthLabel}
              />
            ) : (
              <div className="h-[180px] flex items-center justify-center rounded-2xl bg-[#161B33]/60 border border-white/[0.06] text-xs text-[#94A3B8]">
                No expense entries in {metrics.activeMonthLabel} yet.
              </div>
            )}
          </div>

          {/* Smart Insights */}
          <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-[#5264FF]/20 text-[#6B7AFF] border border-[#5264FF]/30">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-white">Smart Insights</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="px-3.5 py-1.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-xs font-semibold text-white shadow-pill transition-colors"
              >
                Ask Buddy
              </button>
            </div>

            <div className="space-y-2.5">
              {smartInsights.map((item) => {
                const style =
                  item.severity === 'coral'
                    ? 'bg-[#FB7185]/10 border-[#FB7185]/25'
                    : item.severity === 'green'
                    ? 'bg-[#4ADE80]/10 border-[#4ADE80]/25'
                    : 'bg-[#161B33] border-white/[0.08]';
                const iconTone =
                  item.severity === 'coral'
                    ? 'text-[#FB7185]'
                    : item.severity === 'green'
                    ? 'text-[#4ADE80]'
                    : 'text-[#6B7AFF]';

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${style}`}
                  >
                    <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${iconTone}`} />
                    <div>
                      <p className="text-xs font-bold text-white">{item.title}</p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">{item.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <BudgetSettingsModal
        isOpen={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        budget={budget}
        defaultIncome={metrics.monthlyIncome || 150000}
        defaultLimit={monthlyBudgetLimit}
        defaultEmergencyTarget={metrics.efTarget}
        onSave={onUpdateBudget}
      />
    </div>
  );
}
