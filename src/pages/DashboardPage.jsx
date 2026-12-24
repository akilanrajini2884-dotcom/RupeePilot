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
import SectionHeader, { PillButton } from '../components/dashboard/SectionHeader';
import MetricTile from '../components/dashboard/MetricTile';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { useLanguage } from '../context/LanguageContext';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const CATEGORY_COLORS = [
  '#112D1F',
  '#C69A3A',
  '#789474',
  '#A95A42',
  '#25412E',
  '#D4AE5C',
  '#8FA88B',
  '#C47C66',
];

const GOAL_BAR_COLORS = ['#C69A3A', '#789474', '#A95A42', '#112D1F'];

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
    <div className="flex flex-col gap-8">
      <ErrorBanner error={error} onRetry={onRetry} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 flex flex-col gap-4 rp-rise">
          {/* Hero Balance Card: Deep Forest Green gradient (#112D1F -> #1A3627), #C69A3A gold pill, #25412E inner border */}
          <section
            aria-label={t('total_balance', 'Total Balance')}
            className="rounded-3xl bg-gradient-to-br from-[#112D1F] to-[#1A3627] border border-[#25412E] shadow-hero p-6 text-white flex flex-col gap-6"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25412E] text-[11px] font-semibold border border-[#C69A3A]/35 text-[#E8ECDF] tabular-nums truncate">
                INR (₹) · {metrics.cycleLabel}
              </span>
              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                className="rp-focus focus-visible:ring-offset-[#112D1F] w-9 h-9 rounded-full bg-[#25412E] hover:bg-[#31543D] border border-[#365C43] flex items-center justify-center text-[#E8ECDF] shrink-0 transition-colors"
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                aria-pressed={hideBalance}
              >
                {hideBalance ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0 flex flex-col gap-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#E8ECDF]/75">
                  {t('total_balance', 'Total Balance')}
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white tabular-nums truncate">
                  {hideBalance ? '₹ •••••••' : formatINR(metrics.totalBalance)}
                </p>
                <span className="mt-2 self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C69A3A] text-white text-xs font-bold shadow-gold tabular-nums">
                  {hideBalance
                    ? 'Hidden'
                    : `${formatINR(metrics.monthlyNet, { showSign: true })} this cycle`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                aria-label="View ledger"
                title="View ledger"
                className="rp-focus focus-visible:ring-offset-[#112D1F] w-12 h-12 rounded-full bg-[#FEF8F5] hover:bg-[#F9EEE0] text-[#112D1F] shadow-lg flex items-center justify-center shrink-0 hover:translate-x-0.5 transition-transform"
              >
                <ArrowRight className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-2 pt-4 border-t border-[#25412E]">
              <div className="flex items-center justify-between text-xs text-[#E8ECDF]/80 tabular-nums">
                <span>
                  Spent <strong className="text-white">{metrics.spendingPct}%</strong> of income
                </span>
                <span>
                  Saved <strong className="text-[#C69A3A]">{metrics.savingsPct}%</strong>
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full bg-[#25412E] overflow-hidden"
                role="progressbar"
                aria-label="Share of income spent this cycle"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, Math.max(0, Math.round(metrics.spendingPct)))}
              >
                <div
                  className="h-full rounded-full bg-[#C69A3A] transition-[width] duration-700"
                  style={{ width: `${Math.min(100, Math.max(0, metrics.spendingPct))}%` }}
                />
              </div>
              <p className="text-[11px] text-[#E8ECDF]/60">{transactions.length} entries logged</p>
            </div>
          </section>

          {/* Quick Actions */}
          <nav aria-label="Quick actions" className="grid grid-cols-5 gap-2">
            {[
              { key: 'income', label: t('add_income', 'Income'), icon: ArrowDownLeft, onClick: () => onQuickAddTransaction('income'), iconClass: 'bg-rp-sage text-[#4C6B47] dark:text-[#A6C3A0]' },
              { key: 'expense', label: t('add_expense', 'Expense'), icon: ArrowUpRight, onClick: () => onQuickAddTransaction('expense'), primary: true },
              { key: 'voice', label: t('voice_log', 'Voice'), icon: Mic, onClick: () => onOpenCapture('voice'), iconClass: 'bg-rp-sage text-[#112D1F] dark:text-[#E8ECDF]' },
              { key: 'scan', label: t('scan_bill', 'Scan'), icon: Camera, onClick: () => onOpenCapture('receipt'), iconClass: 'bg-rp-sand text-[#A87F29] dark:text-[#C69A3A]' },
              { key: 'buddy', label: t('ask_buddy', 'Buddy'), icon: BotMessageSquare, onClick: () => onNavigate('chat'), iconClass: 'bg-rp-sand text-[#A87F29] dark:text-[#C69A3A]' },
            ].map(({ key, label, icon: ActionIcon, onClick, iconClass, primary }) => (
              <button
                key={key}
                type="button"
                onClick={onClick}
                className={`rp-focus group rounded-2xl border py-3 px-1 flex flex-col items-center gap-2 transition-all hover:-translate-y-0.5 active:translate-y-0 ${
                  primary
                    ? 'bg-[#112D1F] hover:bg-[#1A3627] text-white border-[#25412E] shadow-pill'
                    : 'bg-rp-surface hover:bg-rp-alt border-rp-border shadow-soft text-rp-text'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 ${
                    primary ? 'bg-[#25412E] text-[#C69A3A]' : iconClass
                  }`}
                >
                  <ActionIcon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="text-[11px] sm:text-xs font-semibold leading-tight text-center text-balance max-w-full px-0.5">
                  {label}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Chart Card */}
        <section
          aria-labelledby="dashboard-chart-title"
          className="xl:col-span-7 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-col gap-5 rp-rise"
          style={{ animationDelay: '60ms' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="dashboard-chart-title" className="text-base font-bold text-rp-text">
                {chartView === 'bar'
                  ? t('income_vs_expense', 'Income vs Spending')
                  : t('spending_trend', 'Spending Trend')}
              </h2>
              <p className="text-xs text-rp-muted mt-0.5">
                {chartView === 'bar' ? 'Salary-day cycle comparison across recent months' : 'Daily ₹ spending, last 14 days'}
              </p>
            </div>
            <div role="group" aria-label="Chart view" className="inline-flex items-center p-1 rounded-full bg-rp-alt border border-rp-border">
              {[
                { key: 'bar', label: 'Monthly' },
                { key: 'trend', label: 'Daily' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setChartView(opt.key)}
                  aria-pressed={chartView === opt.key}
                  className={`rp-focus px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    chartView === opt.key ? 'bg-[#112D1F] text-white shadow-pill' : 'text-rp-muted hover:text-rp-text'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {chartView === 'bar' ? (
              <CashflowBarChart data={metrics.barData} />
            ) : (
              <DotMatrixChart items={metrics.trendItems} valueLabel="Total Spend" />
            )}
          </div>
        </section>
      </div>

      {/* Percentages & Max Spending Highlight */}
      <section aria-label="Cycle metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label={t('emi_label', 'Monthly EMI')}
          value={formatINR(metrics.emiAmount)}
          icon={CreditCard}
          iconClassName="bg-rp-sand text-[#A87F29] dark:text-[#C69A3A]"
          hint="Fixed monthly commitment"
        />
        <MetricTile
          label={t('spending_pct', 'Spending %')}
          value={`${metrics.spendingPct}%`}
          icon={Percent}
          valueClassName="text-rp-coral"
          iconClassName="bg-rp-blush text-[#A95A42] dark:text-[#E69A83]"
          hint={`${formatCompactINR(metrics.monthlySpend)} of ${formatCompactINR(metrics.monthlyIncome)}`}
        />
        <MetricTile
          label={t('savings_rate', 'Savings %')}
          value={`${metrics.savingsPct}%`}
          icon={Sparkles}
          valueClassName="text-rp-green"
          iconClassName="bg-rp-sage text-[#4C6B47] dark:text-[#A6C3A0]"
          hint={`${formatCompactINR(Math.max(0, metrics.monthlyNet))} kept this cycle`}
        />

        {/* Max Spending Highlight: #F8E4E2 blush background + #A95A42 terracotta accent border/text */}
        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="rp-focus group text-left rounded-2xl bg-rp-blush border border-[#A95A42]/60 hover:border-[#A95A42] shadow-soft p-5 flex flex-col gap-3 transition-colors"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold text-[#A95A42] dark:text-[#E69A83] uppercase tracking-wider">
              {t('max_spend', 'Max Spend')}
            </p>
            <span className="w-9 h-9 rounded-xl bg-rp-surface text-[#A95A42] dark:text-[#E69A83] shrink-0 border border-[#A95A42]/30 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <p className="text-2xl font-extrabold tracking-tight text-rp-text truncate">
              {metrics.maxSpendCategory || 'None yet'}
            </p>
            <p className="text-xs text-[#A95A42] dark:text-[#E69A83] font-semibold flex items-center gap-1 tabular-nums">
              {metrics.maxSpendCategoryAmount > 0 ? formatINR(metrics.maxSpendCategoryAmount) : 'View analytics'}
              <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </p>
          </div>
        </button>
      </section>

      {/* Savings & Goals Grid */}
      <section aria-labelledby="dashboard-goals-title" className="flex flex-col gap-3">
        <SectionHeader
          id="dashboard-goals-title"
          title="Life Savings & Goals"
          subtitle="Progress towards what matters most"
          action={
            <PillButton variant="gold" onClick={() => onNavigate('savings')}>
              See all
            </PillButton>
          }
        />

        {displayedGoals.length === 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('savings')}
            className="rp-focus w-full rounded-2xl bg-rp-sand border border-dashed border-[#C69A3A]/50 hover:border-[#C69A3A] p-6 text-sm text-rp-text flex flex-col sm:flex-row items-center justify-center gap-3 text-center transition-colors"
          >
            <span className="w-10 h-10 rounded-full bg-rp-surface border border-[#C69A3A]/30 flex items-center justify-center text-[#A87F29] dark:text-[#C69A3A] shrink-0">
              <Target className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-pretty">
              <strong className="font-bold">Fresh start.</strong> Set up Future Scope, Gold, House Loan, Marriage, or
              Education savings goals.
            </span>
          </button>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedGoals.map((goal, idx) => {
              const barColor = GOAL_BAR_COLORS[idx % GOAL_BAR_COLORS.length];
              const pct = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
              return (
                <li key={goal.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('savings')}
                    className="rp-focus w-full h-full text-left rounded-2xl bg-rp-surface hover:border-rp-borderStrong border border-rp-border shadow-soft p-5 flex flex-col gap-3 transition-all hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-rp-text truncate">{goal.title}</p>
                      <span className="text-xs font-extrabold tabular-nums shrink-0 text-rp-text">{pct}%</span>
                    </div>
                    <div
                      className="w-full h-2 rounded-full bg-rp-track overflow-hidden"
                      role="progressbar"
                      aria-label={`${goal.title} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                    >
                      <div
                        className="h-full rounded-full transition-[width] duration-700"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <p className="text-xs text-rp-muted tabular-nums">
                      <span className="font-semibold text-rp-text">{formatCompactINR(goal.currentAmount)}</span> of{' '}
                      {formatCompactINR(goal.targetAmount)}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Latest Transactions + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section aria-labelledby="dashboard-txn-title" className="xl:col-span-6 flex flex-col gap-3">
          <SectionHeader
            id="dashboard-txn-title"
            title="Latest Transactions"
            subtitle="Your six most recent entries"
            action={
              <PillButton icon={Sliders} onClick={() => setBudgetModalOpen(true)}>
                Budget
              </PillButton>
            }
          />

          {transactions.length === 0 ? (
            <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-8 text-center flex flex-col items-center gap-4">
              <p className="text-sm text-rp-muted text-pretty leading-relaxed">
                Welcome! Your account starts fresh with ₹0 balance and no transactions.
              </p>
              <button
                type="button"
                onClick={() => onQuickAddTransaction('income')}
                className="rp-focus inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#112D1F] hover:bg-[#1A3627] text-white font-bold text-xs shadow-pill transition-colors"
              >
                <Plus className="w-4 h-4 text-[#C69A3A]" aria-hidden="true" /> Log your first entry
              </button>
            </div>
          ) : (
            <ul className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft divide-y divide-rp-border overflow-hidden">
              {transactions.slice(0, 6).map((txn) => {
                const isCredit = txn.amount >= 0;
                const Icon = getCategoryIcon(txn.category, isCredit);
                const isMaxItem = metrics.maxSpendItem && txn.id === metrics.maxSpendItem.id && !isCredit;
                return (
                  <li
                    key={txn.id}
                    className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isMaxItem ? 'bg-rp-blush' : 'hover:bg-rp-alt/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCredit
                            ? 'bg-rp-sage text-[#4C6B47] dark:text-[#A6C3A0]'
                            : 'bg-rp-blush text-[#A95A42] dark:text-[#E69A83]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-rp-text truncate">{txn.description}</p>
                          {isMaxItem && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#A95A42] text-white shrink-0">
                              Max
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-rp-muted truncate tabular-nums">
                          {txn.date} · {txn.category}
                        </p>
                      </div>
                    </div>
                    <p className={`text-sm font-bold tabular-nums shrink-0 ${isCredit ? 'text-rp-green' : 'text-rp-coral'}`}>
                      {formatINR(txn.amount, { showSign: true })}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="dashboard-category-title"
          className="xl:col-span-6 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-col gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="dashboard-category-title" className="text-base font-bold text-rp-text">
                Category Breakdown
              </h2>
              <p className="text-xs text-rp-muted mt-0.5">Selected salary cycle spending</p>
            </div>
            <PillButton onClick={() => onNavigate('analytics')}>Full report</PillButton>
          </div>
          {metrics.categoryItems.length > 0 ? (
            <DonutChart items={metrics.categoryItems} centerLabel="Cycle Spend" />
          ) : (
            <div className="h-[190px] flex items-center justify-center rounded-2xl bg-rp-alt border border-dashed border-rp-borderStrong text-sm text-rp-muted">
              No spending logged in this cycle yet.
            </div>
          )}
        </section>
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
