import React, { useMemo, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  ArrowDownRight,
  Percent,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import CashflowBarChart from '../components/charts/CashflowBarChart';
import DonutChart from '../components/charts/DonutChart';
import BudgetSettingsModal from '../components/BudgetSettingsModal';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const CATEGORY_COLORS = [
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#3B82F6',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
  '#84CC16',
];

function formatMonthLabel(ym) {
  const [year, month] = ym.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return ym;
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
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
}) {
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  const metrics = useMemo(() => {
    const totalBalance = transactions.reduce((sum, t) => sum + t.amount, 0);

    // Group transactions by YYYY-MM
    const monthMap = {};
    transactions.forEach((t) => {
      const ym = (t.date || '').slice(0, 7) || 'Unknown';
      if (!monthMap[ym]) {
        monthMap[ym] = { ym, income: 0, expenses: 0 };
      }
      if (t.amount >= 0) {
        monthMap[ym].income += t.amount;
      } else {
        monthMap[ym].expenses += Math.abs(t.amount);
      }
    });

    const sortedMonths = Object.values(monthMap).sort((a, b) =>
      a.ym.localeCompare(b.ym)
    );
    const activeMonth = sortedMonths[sortedMonths.length - 1] || {
      ym: new Date().toISOString().slice(0, 7),
      income: 0,
      expenses: 0,
    };

    const monthlyIncome = activeMonth.income || Number(budget?.monthlyIncome ?? 0);
    const monthlySpend = activeMonth.expenses;
    const savingsRatePct =
      monthlyIncome > 0
        ? Number((((monthlyIncome - monthlySpend) / monthlyIncome) * 100).toFixed(1))
        : 0;

    // Category-wise spending (expenses across active month, or all if single period)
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

    // Emergency fund from goals or budget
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
      savingsRatePct,
      categoryItems,
      efCurrent,
      efTarget,
      efPct,
      chartData,
    };
  }, [transactions, goals, budget]);

  const monthlyBudgetLimit = Number(
    budget?.monthlyLimit ?? budget?.monthlyBudget ?? budget?.limit ?? 80000
  );
  const categoryLimits = budget?.categories || budget?.categoryLimits || {};

  // Dynamic Smart Insights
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
          title: `${topCat.name} exceeded budget (${formatINR(topCat.value)} vs ${formatINR(limit)})`,
          detail: `This category is ${formatINR(topCat.value - limit)} over target and accounts for ${share}% of your ${metrics.activeMonthLabel} spend.`,
        });
      } else {
        list.push({
          id: 'top-share',
          severity: share >= 35 ? 'amber' : 'emerald',
          title: `Highest Spend: ${topCat.name} (${share}% of total)`,
          detail: `You spent ${formatINR(topCat.value)} on ${topCat.name} in ${metrics.activeMonthLabel}. Review recurring merchants in Expenses & UPI.`,
        });
      }
    }

    if (metrics.monthlySpend > monthlyBudgetLimit && monthlyBudgetLimit > 0) {
      list.push({
        id: 'budget-over',
        severity: 'rose',
        title: `Monthly spend crossed ₹${monthlyBudgetLimit.toLocaleString('en-IN')} limit`,
        detail: `Spent ${formatINR(metrics.monthlySpend)} against your ${formatINR(monthlyBudgetLimit)} budget (+${formatINR(metrics.monthlySpend - monthlyBudgetLimit)}).`,
      });
    } else {
      list.push({
        id: 'savings-rate',
        severity:
          metrics.savingsRatePct >= 30
            ? 'emerald'
            : metrics.savingsRatePct >= 15
            ? 'amber'
            : 'rose',
        title: `Savings Rate at ${metrics.savingsRatePct}%`,
        detail:
          metrics.savingsRatePct >= 30
            ? `Strong surplus of ${formatINR(Math.max(0, metrics.monthlyIncome - metrics.monthlySpend))} this month — great runway for SIP step-ups.`
            : 'Aim for a 30%+ savings rate by trimming top discretionary categories or boosting SIP auto-debits.',
      });
    }

    list.push({
      id: 'ef-check',
      severity: metrics.efPct >= 80 ? 'emerald' : 'amber',
      title: `Emergency Fund ${metrics.efPct}% funded`,
      detail: `${formatCompactINR(metrics.efCurrent)} saved of ${formatCompactINR(metrics.efTarget)} target. ${
        metrics.efPct < 100
          ? `Remaining gap: ${formatINR(Math.max(0, metrics.efTarget - metrics.efCurrent))}.`
          : 'Your 6-month safety buffer is fully funded!'
      }`,
    });

    return list;
  }, [metrics, monthlyBudgetLimit, categoryLimits]);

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Active Period: <span className="text-slate-200 font-medium">{metrics.activeMonthLabel}</span> ·
          Target Income <span className="text-emerald-400 font-medium">{formatINR(budget?.monthlyIncome || metrics.monthlyIncome)}</span> ·
          Budget Limit <span className="text-amber-400 font-medium">{formatINR(monthlyBudgetLimit)}</span>
        </p>
        <button
          type="button"
          onClick={() => setBudgetModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 transition-colors"
        >
          <Sliders className="w-3.5 h-3.5 text-emerald-400" />
          Edit Budget
        </button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          title="Total Balance"
          value={formatCompactINR(metrics.totalBalance)}
          subtext={`${transactions.length} synced transactions`}
          badge="Net Ledger"
          icon={Wallet}
          tone={metrics.totalBalance >= 0 ? 'emerald' : 'rose'}
        />
        <StatCard
          title={`Monthly Income (${metrics.activeMonthLabel})`}
          value={formatINR(metrics.monthlyIncome)}
          subtext="Salary & credits"
          badge="Inflow"
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          title={`Monthly Spend (${metrics.activeMonthLabel})`}
          value={formatINR(metrics.monthlySpend)}
          subtext={`Budget: ${formatINR(monthlyBudgetLimit)}`}
          badge={metrics.monthlySpend > monthlyBudgetLimit ? 'Over Budget' : 'Within Limit'}
          icon={ArrowDownRight}
          tone={metrics.monthlySpend > monthlyBudgetLimit ? 'rose' : 'amber'}
        />
        <StatCard
          title="Savings Rate"
          value={`${metrics.savingsRatePct}%`}
          subtext={`Surplus ${formatINR(Math.max(0, metrics.monthlyIncome - metrics.monthlySpend))}`}
          badge={metrics.savingsRatePct >= 30 ? 'Healthy' : 'Needs Boost'}
          icon={Percent}
          tone={
            metrics.savingsRatePct >= 30
              ? 'emerald'
              : metrics.savingsRatePct >= 15
              ? 'amber'
              : 'rose'
          }
        />
        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Emergency Fund
              </p>
              <p className="text-2xl font-bold text-slate-50 mt-1">{metrics.efPct}%</p>
            </div>
            <div className="p-2.5 rounded-xl border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  metrics.efPct >= 75 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${metrics.efPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>{formatCompactINR(metrics.efCurrent)}</span>
              <span>Goal {formatCompactINR(metrics.efTarget)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-2xl bg-[#111827] border border-slate-800/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Income vs Expense Overview
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Monthly cashflow aggregated directly from your database transactions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
            >
              Manage Ledger <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <CashflowBarChart data={metrics.chartData} />
        </div>

        <div className="xl:col-span-5 rounded-2xl bg-[#111827] border border-slate-800/90 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Category Spending ({metrics.activeMonthLabel})
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Breakdown across categories vs monthly budget ({formatINR(monthlyBudgetLimit)})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBudgetModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B0F19] hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-200"
            >
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              Edit Budget
            </button>
          </div>

          {metrics.categoryItems.length > 0 ? (
            <DonutChart
              items={metrics.categoryItems}
              centerLabel={metrics.activeMonthLabel}
            />
          ) : (
            <div className="h-[190px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800/70 text-xs text-slate-400">
              No expense entries in {metrics.activeMonthLabel} yet.
            </div>
          )}
        </div>
      </div>

      {/* Smart Insights */}
      <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">Smart Insights</h2>
              <p className="text-xs text-slate-400">
                Real-time alerts highlighting high-spending categories &amp; emergency readiness
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-medium text-emerald-300 transition-colors"
          >
            Ask AI Agent
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {smartInsights.map((item) => {
            const boxStyle =
              item.severity === 'rose'
                ? 'border-rose-500/30 bg-rose-500/5'
                : item.severity === 'amber'
                ? 'border-amber-500/30 bg-amber-500/5'
                : 'border-emerald-500/30 bg-emerald-500/5';
            const badgeStyle =
              item.severity === 'rose'
                ? 'bg-rose-500/15 text-rose-400'
                : item.severity === 'amber'
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-emerald-500/15 text-emerald-400';

            return (
              <div key={item.id} className={`rounded-xl border p-4 space-y-2 ${boxStyle}`}>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ${badgeStyle}`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  {item.severity === 'rose'
                    ? 'High Spend Alert'
                    : item.severity === 'amber'
                    ? 'Watchlist'
                    : 'On Track'}
                </span>
                <h3 className="text-sm font-semibold text-slate-100 leading-snug">{item.title}</h3>
                <p className="text-xs text-slate-300/90 leading-relaxed">{item.detail}</p>
              </div>
            );
          })}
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
