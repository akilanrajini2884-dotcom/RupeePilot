import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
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
} from 'lucide-react';
import DotMatrixChart from '../components/charts/DotMatrixChart';
import CashflowBarChart from '../components/charts/CashflowBarChart';
import DonutChart from '../components/charts/DonutChart';
import BudgetSettingsModal from '../components/BudgetSettingsModal';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const CATEGORY_COLORS = [
  '#111111',
  '#16A34A',
  '#FACC15',
  '#6B7280',
  '#0EA5E9',
  '#DC2626',
  '#8B5CF6',
  '#14B8A6',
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
  const [chartView, setChartView] = useState('dots'); // 'dots' | 'cashflow'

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

    // Category-wise spending for active month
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

    // Daily spending points for DotMatrixChart (up to 16 recent dates)
    const dayTotals = {};
    transactions
      .filter((t) => t.amount < 0)
      .forEach((t) => {
        const d = t.date || 'Unknown';
        dayTotals[d] = (dayTotals[d] || 0) + Math.abs(t.amount);
      });

    const dotItems = Object.entries(dayTotals)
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
      dotItems,
      efCurrent,
      efTarget,
      efPct,
      chartData,
    };
  }, [transactions, goals, budget]);

  // Group latest 6 transactions by date ("Today", "Yesterday", etc.)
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
          severity: 'rose',
          title: `${topCat.name} over budget (${formatINR(topCat.value)} vs ${formatINR(limit)})`,
          detail: `Exceeded by ${formatINR(topCat.value - limit)} (${share}% of ${metrics.activeMonthLabel} outflow).`,
        });
      } else {
        list.push({
          id: 'top-share',
          severity: share >= 35 ? 'amber' : 'emerald',
          title: `Top Spend: ${topCat.name} (${share}% share)`,
          detail: `Spent ${formatINR(topCat.value)} in ${metrics.activeMonthLabel}. Review details in Expenses & UPI.`,
        });
      }
    }

    list.push({
      id: 'savings-rate',
      severity:
        metrics.savingsRatePct >= 30
          ? 'emerald'
          : metrics.savingsRatePct >= 15
          ? 'amber'
          : 'rose',
      title: `Savings Rate: ${metrics.savingsRatePct}%`,
      detail:
        metrics.savingsRatePct >= 30
          ? `Healthy ${formatINR(Math.max(0, metrics.monthlyNet))} monthly cushion ready for SIPs.`
          : 'Trim top discretionary categories to push savings rate above 30%.',
    });

    list.push({
      id: 'ef-check',
      severity: metrics.efPct >= 80 ? 'emerald' : 'amber',
      title: `Emergency Fund ${metrics.efPct}% ready`,
      detail: `${formatCompactINR(metrics.efCurrent)} saved of ${formatCompactINR(metrics.efTarget)} goal.`,
    });

    return list;
  }, [metrics, categoryLimits]);

  if (loading && transactions.length === 0) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <LoadingState label="Fetching transactions, goals, and budget from RupeePilot backend..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onRetry={onRetry} />

      {/* Top Row: Hero Yellow Balance Card + Quick Actions + Summary Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Hero Butter-Yellow Card + Quick Action Row */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#FFF475] to-[#FFEF63] border border-[#F3E24E] shadow-soft p-6 relative overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111111]/10 text-[11px] font-bold text-[#111111]">
                INR (₹) · {metrics.activeMonthLabel}
              </span>
              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                className="p-2 rounded-full bg-[#111111]/10 hover:bg-[#111111]/15 text-[#111111] transition-colors"
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              >
                {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="my-5 text-center">
              <p className="text-xs font-semibold text-[#111111]/70">Total Balance</p>
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111] mt-1">
                {hideBalance ? '₹ •••••••' : formatINR(metrics.totalBalance)}
              </p>
              <p className="text-xs font-bold text-[#111111] mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/55">
                {hideBalance
                  ? 'Balance hidden'
                  : `${formatINR(metrics.monthlyNet, { showSign: true })} this month`}
              </p>
            </div>

            <p className="text-[11px] text-center text-[#111111]/70 font-medium">
              Savings Rate {metrics.savingsRatePct}% · {transactions.length} synced entries
            </p>
          </div>

          {/* Three Minimalist Quick Action Buttons */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('income')}
              className="rounded-3xl bg-white hover:bg-[#FBFDF4] border border-[#E8EFE8] shadow-soft py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
            >
              <div className="w-9 h-9 rounded-full bg-[#ECFDF3] text-[#16A34A] flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#111111]">Add Income</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="rounded-3xl bg-white hover:bg-[#FBFDF4] border border-[#E8EFE8] shadow-soft py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
            >
              <div className="w-9 h-9 rounded-full bg-[#FFF475] text-[#111111] flex items-center justify-center">
                <BotMessageSquare className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#111111]">AI Chat</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAddTransaction('expense')}
              className="rounded-3xl bg-white hover:bg-[#FBFDF4] border border-[#E8EFE8] shadow-soft py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
            >
              <div className="w-9 h-9 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-[#111111]">Add Expense</span>
            </button>
          </div>
        </div>

        {/* Right Column: Dot Matrix Spending Trend / Cashflow Card */}
        <div className="xl:col-span-7 rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-bold text-[#111111]">
                {chartView === 'dots' ? 'Spending Trend' : 'Income vs Expense'}
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {chartView === 'dots'
                  ? 'Tap or hover any dot column to inspect daily ₹ spend'
                  : 'Monthly inflow vs outflow across synced database records'}
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-full bg-[#F2F9F1] border border-[#E8EFE8]">
              <button
                type="button"
                onClick={() => setChartView('dots')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  chartView === 'dots'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#6B7280] hover:text-[#111111]'
                }`}
              >
                Dot Matrix
              </button>
              <button
                type="button"
                onClick={() => setChartView('cashflow')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  chartView === 'cashflow'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#6B7280] hover:text-[#111111]'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {chartView === 'dots' ? (
            <DotMatrixChart items={metrics.dotItems} valueLabel="Total Spend" />
          ) : (
            <CashflowBarChart data={metrics.chartData} />
          )}
        </div>
      </div>

      {/* Summary / Budget Bento Row (Monthly Income, Budget Limit, Jet-Black + Add Card) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-[#ECFDF3] text-[#16A34A] flex items-center justify-center font-bold text-sm">
              ₹
            </div>
            <span className="text-[11px] font-semibold text-[#16A34A] bg-[#ECFDF3] px-2.5 py-0.5 rounded-full">
              Inflow
            </span>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] font-medium">Monthly Income</p>
            <p className="text-xl font-extrabold text-[#111111] mt-0.5">
              {formatINR(metrics.monthlyIncome)}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-[#FEF9C3] text-[#111111] flex items-center justify-center font-bold text-sm">
              ₹
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                metrics.monthlySpend > monthlyBudgetLimit
                  ? 'bg-[#FEF2F2] text-[#DC2626]'
                  : 'bg-[#F2F9F1] text-[#111111]'
              }`}
            >
              {metrics.monthlySpend > monthlyBudgetLimit ? 'Over Limit' : 'On Budget'}
            </span>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] font-medium">
              Monthly Spend / Limit
            </p>
            <p className="text-xl font-extrabold text-[#111111] mt-0.5">
              {formatCompactINR(metrics.monthlySpend)}{' '}
              <span className="text-xs font-semibold text-[#6B7280]">
                / {formatCompactINR(monthlyBudgetLimit)}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-[#F2F9F1] text-[#111111] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
            </div>
            <span className="text-xs font-extrabold text-[#16A34A]">{metrics.efPct}%</span>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[#6B7280] font-medium">Emergency Fund</p>
            <div className="w-full h-2 rounded-full bg-[#F2F9F1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
                style={{ width: `${metrics.efPct}%` }}
              />
            </div>
            <p className="text-[11px] font-semibold text-[#111111]">
              {formatCompactINR(metrics.efCurrent)} of {formatCompactINR(metrics.efTarget)}
            </p>
          </div>
        </div>

        {/* Solid Jet Black + Add / Edit Budget Card */}
        <button
          type="button"
          onClick={() => setBudgetModalOpen(true)}
          className="rounded-3xl bg-[#111111] hover:bg-neutral-800 text-white shadow-soft p-5 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
        >
          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
            <Plus className="w-5 h-5 text-white" />
          </div>
          <span className="text-sm font-bold">Edit Budget</span>
          <span className="text-[11px] text-neutral-400 inline-flex items-center gap-1">
            <Sliders className="w-3 h-3" /> Update limits &amp; target
          </span>
        </button>
      </div>

      {/* Latest Transactions Grouped by Date + Category Spending Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-[#111111]">Latest Transactions</h2>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-semibold text-[#6B7280] hover:text-[#111111]"
            >
              See All
            </button>
          </div>

          {groupedRecent.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-8 text-center text-xs text-[#6B7280]">
              No transactions found yet. Tap <strong>Add Income</strong> or{' '}
              <strong>Add Expense</strong> above to get started.
            </div>
          ) : (
            <div className="space-y-4">
              {groupedRecent.map((group) => (
                <div key={group.label} className="space-y-2">
                  <p className="text-xs font-semibold text-[#6B7280] px-1">{group.label}</p>
                  <div className="space-y-2">
                    {group.items.map((txn) => {
                      const isCredit = txn.amount >= 0;
                      const Icon = getCategoryIcon(txn.category, isCredit);
                      return (
                        <div
                          key={txn.id}
                          className="rounded-2xl bg-white border border-[#E8EFE8] shadow-soft px-4 py-3 flex items-center justify-between gap-3 hover:border-[#D5E3D6] transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                isCredit
                                  ? 'bg-[#ECFDF3] text-[#16A34A]'
                                  : 'bg-[#F2F9F1] text-[#111111]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#111111] truncate">
                                {txn.description}
                              </p>
                              <p className="text-[11px] text-[#6B7280] truncate">
                                {isCredit ? 'Received' : 'Paid'} · {txn.category}
                              </p>
                            </div>
                          </div>

                          <p
                            className={`text-sm font-extrabold shrink-0 ${
                              isCredit ? 'text-[#16A34A]' : 'text-[#DC2626]'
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
          <div className="rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-6">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#111111]">
                  Category Breakdown ({metrics.activeMonthLabel})
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Where your rupees went this month
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F2F9F1] hover:bg-[#E6F3EA] text-[11px] font-semibold text-[#111111]"
              >
                <Sliders className="w-3 h-3" /> Edit Budget
              </button>
            </div>

            {metrics.categoryItems.length > 0 ? (
              <DonutChart
                items={metrics.categoryItems}
                centerLabel={metrics.activeMonthLabel}
              />
            ) : (
              <div className="h-[180px] flex items-center justify-center rounded-2xl bg-[#F2F9F1] text-xs text-[#6B7280]">
                No expense entries in {metrics.activeMonthLabel} yet.
              </div>
            )}
          </div>

          {/* Smart Insights */}
          <div className="rounded-3xl bg-white border border-[#E8EFE8] shadow-soft p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#FFF475] text-[#111111]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-[#111111]">Smart Insights</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="text-xs font-semibold text-[#111111] underline underline-offset-2"
              >
                Ask AI Agent
              </button>
            </div>

            <div className="space-y-2.5">
              {smartInsights.map((item) => {
                const style =
                  item.severity === 'rose'
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : item.severity === 'amber'
                    ? 'bg-[#FEF9C3] border-[#FDE047]'
                    : 'bg-[#ECFDF3] border-[#D1FADF]';
                const iconTone =
                  item.severity === 'rose'
                    ? 'text-[#DC2626]'
                    : item.severity === 'amber'
                    ? 'text-[#B45309]'
                    : 'text-[#16A34A]';

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${style}`}
                  >
                    <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${iconTone}`} />
                    <div>
                      <p className="text-xs font-bold text-[#111111]">{item.title}</p>
                      <p className="text-[11px] text-[#374151] mt-0.5">{item.detail}</p>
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
