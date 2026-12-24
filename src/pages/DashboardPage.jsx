import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BotMessageSquare,
  Camera,
  Car,
  CreditCard,
  Eye,
  EyeOff,
  Fuel,
  Home,
  Mic,
  Percent,
  Plus,
  ShoppingBag,
  Sliders,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import DotMatrixChart from '../components/charts/DotMatrixChart';
import CashflowBarChart from '../components/charts/CashflowBarChart';
import DonutChart from '../components/charts/DonutChart';
import BudgetSettingsModal from '../components/BudgetSettingsModal';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { useLanguage } from '../context/LanguageContext';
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
  { bar: '#4ADE80', text: 'text-rp-green', bg: 'bg-[#4ADE80]/15' },
  { bar: '#A78BFA', text: 'text-[#A78BFA]', bg: 'bg-[#A78BFA]/15' },
  { bar: '#FB7185', text: 'text-rp-coral', bg: 'bg-[#FB7185]/15' },
  { bar: '#FACC15', text: 'text-[#FACC15]', bg: 'bg-[#FACC15]/15' },
];

function getCategoryIcon(category = '', isCredit = false) {
  if (isCredit) return TrendingUp;
  const c = category.toLowerCase();
  if (c.includes('food') || c.includes('swiggy') || c.includes('zomato')) return Utensils;
  if (c.includes('rent') || c.includes('house')) return Home;
  if (c.includes('shop') || c.includes('grocer')) return ShoppingBag;
  if (c.includes('vehicle') || c.includes('petrol') || c.includes('fuel')) return Car;
  if (c.includes('travel')) return Fuel;
  if (c.includes('bill') || c.includes('upi')) return Smartphone;
  return Wallet;
}

export default function DashboardPage({
  transactions,
  goals,
  budget,
  analytics,
  loading,
  error,
  onRetry,
  onUpdateBudget,
  onNavigate,
  onQuickAddTransaction,
  onOpenCapture,
}) {
  const { t } = useLanguage();
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const [chartView, setChartView] = useState('bar');

  const metrics = useMemo(() => {
    const totalBalance = transactions.reduce((sum, txn) => sum + txn.amount, 0);
    const sel = analytics?.selectedCycle;

    const monthlyIncome = sel?.income ?? 0;
    const monthlySpend = sel?.spending ?? 0;
    const monthlyNet = sel?.savings ?? monthlyIncome - monthlySpend;
    const spendingPct =
      sel?.spendingPct ?? (monthlyIncome > 0 ? Number(((monthlySpend / monthlyIncome) * 100).toFixed(1)) : 0);
    const savingsPct =
      sel?.savingsPct ?? (monthlyIncome > 0 ? Number(((Math.max(0, monthlyNet) / monthlyIncome) * 100).toFixed(1)) : 0);
    const emiAmount = sel?.emi ?? Number(budget?.monthlyEmi || 0);
    const maxSpendCategory = sel?.maxSpendCategory || '';
    const maxSpendCategoryAmount = sel?.maxSpendCategoryAmount || 0;
    const maxSpendItem = sel?.maxSpendItem || null;

    const rawTotals = sel?.rawCategoryTotals || {};
    const categoryItems = Object.entries(rawTotals)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], idx) => ({
        id: name,
        name,
        value,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }));

    const dayTotals = {};
    transactions
      .filter((txn) => txn.amount < 0)
      .forEach((txn) => {
        const d = txn.date || 'Unknown';
        dayTotals[d] = (dayTotals[d] || 0) + Math.abs(txn.amount);
      });

    const trendItems = Object.entries(dayTotals)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([dateStr, value]) => {
        const d = new Date(`${dateStr}T00:00:00`);
        const shortLabel = Number.isNaN(d.getTime())
          ? dateStr.slice(5)
          : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        return { id: dateStr, label: shortLabel, shortLabel: shortLabel.split(' ')[0], value };
      });

    const barData = (analytics?.cycles || []).slice(-6).map((c) => ({
      month: c.label,
      income: c.income,
      expenses: c.spending,
    }));

    return {
      totalBalance,
      monthlyIncome,
      monthlySpend,
      monthlyNet,
      spendingPct,
      savingsPct,
      emiAmount,
      maxSpendCategory,
      maxSpendCategoryAmount,
      maxSpendItem,
      categoryItems,
      trendItems,
      barData,
      cycleLabel: sel ? `${sel.startDate} → ${sel.endDate}` : 'Current Cycle',
    };
  }, [transactions, budget, analytics]);

  if (loading && transactions.length === 0) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <LoadingState label="Loading your personal finance dashboard..." />
      </div>
    );
  }

  const displayedGoals = goals.slice(0, 4);

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onRetry={onRetry} />

      {/* Top Hero Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 flex flex-col gap-4">
          {/* Vibrant Electric Indigo Hero Balance Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] border border-white/15 shadow-hero p-6 text-white relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 w-48 h-48 rounded-full bg-white/15 blur-2xl"
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold border border-white/20">
                INR (₹) · {metrics.cycleLabel}
              </span>
              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center"
                aria-label="Toggle balance visibility"
              >
                {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="relative my-5 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white/80">{t('total_balance', 'Total Balance')}</p>
                <p className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
                  {hideBalance ? '₹ •••••••' : formatINR(metrics.totalBalance)}
                </p>
                <span className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B0E1D]/30 text-xs font-bold text-[#4ADE80]">
                  {hideBalance
                    ? 'Hidden'
                    : `${formatINR(metrics.monthlyNet, { showSign: true })} this cycle`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                title="View ledger"
                className="w-12 h-12 rounded-full bg-white hover:bg-slate-100 text-[#111528] shadow-lg flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
              >
                <ArrowRight className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <p className="relative text-[11px] text-white/85 pt-3 border-t border-white/15">
              Savings <strong className="text-white">{metrics.savingsPct}%</strong> · Spending{' '}
              <strong className="text-white">{metrics.spendingPct}%</strong> · {transactions.length} entries
            </p>
          </div>

          {/* Quick Actions (incl. Voice Log & Bill Scan!) */}
          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('income')}
              className="rounded-2xl bg-rp-surface hover:bg-rp-alt border border-rp-border shadow-soft py-3 px-1 flex flex-col items-center gap-1.5 transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-[#4ADE80]/15 text-rp-green flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-rp-text truncate">{t('add_income', 'Income')}</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAddTransaction('expense')}
              className="rounded-2xl bg-[#5264FF] hover:bg-[#4355EE] text-white shadow-pill py-3 px-1 flex flex-col items-center gap-1.5 transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold truncate">{t('add_expense', 'Expense')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCapture('voice')}
              className="rounded-2xl bg-rp-surface hover:bg-rp-alt border border-rp-border shadow-soft py-3 px-1 flex flex-col items-center gap-1.5"
            >
              <div className="w-8 h-8 rounded-full bg-[#5264FF]/15 text-[#6B7AFF] flex items-center justify-center">
                <Mic className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-rp-text truncate">{t('voice_log', 'Voice')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCapture('receipt')}
              className="rounded-2xl bg-rp-surface hover:bg-rp-alt border border-rp-border shadow-soft py-3 px-1 flex flex-col items-center gap-1.5"
            >
              <div className="w-8 h-8 rounded-full bg-[#A78BFA]/15 text-[#A78BFA] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-rp-text truncate">{t('scan_bill', 'Scan')}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="rounded-2xl bg-rp-surface hover:bg-rp-alt border border-rp-border shadow-soft py-3 px-1 flex flex-col items-center gap-1.5"
            >
              <div className="w-8 h-8 rounded-full bg-[#FACC15]/15 text-[#FACC15] flex items-center justify-center">
                <BotMessageSquare className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-rp-text truncate">{t('ask_buddy', 'Buddy')}</span>
            </button>
          </div>
        </div>

        {/* Right: Income vs Spending Bar Chart / Spending Trend */}
        <div className="xl:col-span-7 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-bold text-rp-text">
                {chartView === 'bar'
                  ? t('income_vs_expense', 'Income vs Spending')
                  : t('spending_trend', 'Spending Trend')}
              </h2>
              <p className="text-xs text-rp-muted mt-0.5">
                {chartView === 'bar'
                  ? 'Salary-day cycle comparison across recent months'
                  : 'Daily ₹ spending trend'}
              </p>
            </div>
            <div className="inline-flex items-center p-1 rounded-full bg-rp-alt border border-rp-border">
              <button
                type="button"
                onClick={() => setChartView('bar')}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold ${
                  chartView === 'bar' ? 'bg-[#5264FF] text-white shadow-pill' : 'text-rp-muted hover:text-rp-text'
                }`}
              >
                Bar Chart
              </button>
              <button
                type="button"
                onClick={() => setChartView('trend')}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold ${
                  chartView === 'trend' ? 'bg-[#5264FF] text-white shadow-pill' : 'text-rp-muted hover:text-rp-text'
                }`}
              >
                Trend
              </button>
            </div>
          </div>

          {chartView === 'bar' ? (
            <CashflowBarChart data={metrics.barData} />
          ) : (
            <DotMatrixChart items={metrics.trendItems} valueLabel="Total Spend" />
          )}
        </div>
      </div>

      {/* Key Percentages & Max Spending Highlight Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-rp-muted font-semibold">{t('emi_label', 'Monthly EMI')}</p>
            <p className="text-xl font-extrabold text-rp-text mt-0.5">{formatINR(metrics.emiAmount)}</p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#A78BFA]/15 text-[#A78BFA]">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-rp-muted font-semibold">{t('spending_pct', 'Spending %')}</p>
            <p className="text-xl font-extrabold text-rp-coral mt-0.5">{metrics.spendingPct}%</p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#FB7185]/15 text-rp-coral">
            <Percent className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-rp-muted font-semibold">{t('savings_rate', 'Savings %')}</p>
            <p className="text-xl font-extrabold text-rp-green mt-0.5">{metrics.savingsPct}%</p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#4ADE80]/15 text-rp-green">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="text-left rounded-3xl bg-rp-surface hover:bg-rp-alt border border-[#FB7185]/35 shadow-soft p-5 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-rp-coral uppercase tracking-wider">
              {t('max_spend', 'Max Spend')}
            </p>
            <p className="text-base font-extrabold text-rp-text truncate mt-0.5">
              {metrics.maxSpendCategory || 'None yet'}
            </p>
            {metrics.maxSpendCategoryAmount > 0 && (
              <p className="text-xs text-rp-muted font-semibold">
                {formatINR(metrics.maxSpendCategoryAmount)}
              </p>
            )}
          </div>
          <div className="p-2.5 rounded-2xl bg-[#FB7185]/15 text-rp-coral shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Savings & Goals Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-rp-text">Life Savings &amp; Goals</h2>
          <button
            type="button"
            onClick={() => onNavigate('savings')}
            className="px-3.5 py-1 rounded-full bg-rp-surface border border-rp-border text-xs font-semibold text-[#6B7AFF]"
          >
            See All
          </button>
        </div>

        {displayedGoals.length === 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('savings')}
            className="w-full rounded-3xl bg-rp-surface hover:bg-rp-alt border border-dashed border-rp-borderStrong p-6 text-xs text-rp-muted flex items-center justify-center gap-2"
          >
            <Target className="w-4 h-4 text-[#6B7AFF]" />
            Fresh start! Set up Future Scope, Gold, House Loan, Marriage, or Education savings goals.
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedGoals.map((goal, idx) => {
              const accent = GOAL_BAR_COLORS[idx % GOAL_BAR_COLORS.length];
              const pct = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => onNavigate('savings')}
                  className="text-left rounded-3xl bg-rp-surface hover:bg-rp-alt border border-rp-border shadow-soft p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center ${accent.bg} ${accent.text}`}>
                      <Target className="w-4 h-4" />
                    </span>
                    <span className={`text-xs font-extrabold ${accent.text}`}>{pct}%</span>
                  </div>
                  <p className="text-sm font-bold text-rp-text truncate">{goal.title}</p>
                  <p className="text-xs text-rp-muted">
                    {formatCompactINR(goal.currentAmount)} / {formatCompactINR(goal.targetAmount)}
                  </p>
                  <div className="w-full h-1.5 rounded-full bg-rp-track overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: accent.bar }} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Latest Transactions + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-rp-text">Latest Transactions</h2>
            <button
              type="button"
              onClick={() => setBudgetModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rp-surface border border-rp-border text-[11px] font-semibold text-rp-text"
            >
              <Sliders className="w-3 h-3 text-[#6B7AFF]" /> Budget
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-8 text-center text-xs text-rp-muted space-y-3">
              <p>Welcome! Your account starts fresh with ₹0 balance and no transactions.</p>
              <button
                type="button"
                onClick={() => onQuickAddTransaction('income')}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#5264FF] text-white font-bold text-xs shadow-pill"
              >
                <Plus className="w-4 h-4" /> Log Your First Entry
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.slice(0, 6).map((txn) => {
                const isCredit = txn.amount >= 0;
                const Icon = getCategoryIcon(txn.category, isCredit);
                const isMaxItem = metrics.maxSpendItem && txn.id === metrics.maxSpendItem.id && !isCredit;
                return (
                  <div
                    key={txn.id}
                    className={`rounded-3xl bg-rp-surface border px-4 py-3.5 flex items-center justify-between gap-3 shadow-soft ${
                      isMaxItem ? 'border-[#FB7185]/60' : 'border-rp-border'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-rp-bubble text-rp-text flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-rp-text truncate">{txn.description}</p>
                          {isMaxItem && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#FB7185]/15 text-rp-coral shrink-0">
                              MAX
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-rp-muted truncate">
                          {txn.date} · {txn.category}
                        </p>
                      </div>
                    </div>
                    <p className={`text-sm font-extrabold shrink-0 ${isCredit ? 'text-rp-green' : 'text-rp-coral'}`}>
                      {formatINR(txn.amount, { showSign: true })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-6 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-rp-text">Category Breakdown</h2>
              <p className="text-xs text-rp-muted">Selected salary cycle spending</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="px-3.5 py-1 rounded-full bg-rp-alt border border-rp-border text-[11px] font-semibold text-[#6B7AFF]"
            >
              Full Report
            </button>
          </div>
          {metrics.categoryItems.length > 0 ? (
            <DonutChart items={metrics.categoryItems} centerLabel="Cycle Spend" />
          ) : (
            <div className="h-[190px] flex items-center justify-center rounded-2xl bg-rp-alt border border-rp-border text-xs text-rp-muted">
              No spending logged in this cycle yet.
            </div>
          )}
        </div>
      </div>

      <BudgetSettingsModal
        isOpen={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        budget={budget}
        defaultIncome={metrics.monthlyIncome}
        defaultLimit={Number(budget?.monthlyLimit || 0)}
        defaultEmergencyTarget={Number(budget?.emergencyFundTarget || 0)}
        onSave={onUpdateBudget}
      />
    </div>
  );
}
