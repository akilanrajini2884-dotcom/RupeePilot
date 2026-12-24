import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Flame,
  Globe,
  Loader2,
  Menu,
  Mic,
  Monitor,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
import FloatingBuddyChat from './components/FloatingBuddyChat';
import MultimodalCaptureModal from './components/MultimodalCaptureModal';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LifeSavingsPage from './pages/LifeSavingsPage';
import AutopayPage from './pages/AutopayPage';
import SimulatorPage from './pages/SimulatorPage';
import AgentChatPage from './pages/AgentChatPage';
import CommunityPage from './pages/CommunityPage';
import RewardsBlendPage from './pages/RewardsBlendPage';
import ProfilePage from './pages/ProfilePage';
import {
  addGoal,
  addTransaction,
  bulkAddTransactions,
  deleteGoal,
  deleteTransaction,
  getBudget,
  getCycleAnalytics,
  getGoals,
  getTransactions,
  loadCachedState,
  saveCachedState,
  updateBudget,
  updateGoal,
} from './api/client';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { LANGUAGE_OPTIONS, useLanguage } from './context/LanguageContext';

export default function App() {
  const { user, authLoading, isAuthenticated, logout, refreshUser, updateProfile } = useAuth();
  const { themeMode, setThemeMode } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const [activePage, setActivePage] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickAddRequest, setQuickAddRequest] = useState(null);
  const [headerSearch, setHeaderSearch] = useState('');
  const [expenseSearchPrefill, setExpenseSearchPrefill] = useState('');
  const [captureState, setCaptureState] = useState({ open: false, mode: 'voice' });

  const [transactions, setTransactions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [budget, setBudget] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [analyticsRefreshNonce, setAnalyticsRefreshNonce] = useState(0);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const currentUserIdRef = useRef(null);

  // Hydrate per-user cache immediately on login / clear cleanly on logout
  useEffect(() => {
    if (!user?.id) {
      currentUserIdRef.current = null;
      setTransactions([]);
      setGoals([]);
      setBudget({});
      setAnalytics(null);
      setActivePage('dashboard');
      return;
    }

    if (currentUserIdRef.current !== user.id) {
      currentUserIdRef.current = user.id;
      const cache = loadCachedState(user.id);
      setTransactions(cache?.transactions || []);
      setGoals(cache?.goals || []);
      setBudget(cache?.budget || user.budget || {});
    }
  }, [user]);

  useEffect(() => {
    if (user?.id) {
      saveCachedState(user.id, { transactions, goals, budget });
    }
  }, [user?.id, transactions, goals, budget]);

  const fetchAllData = useCallback(
    async ({ silent = false } = {}) => {
      if (!user?.id) return;
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      setSyncing(true);

      const [txRes, goalsRes, budgetRes, analyticsRes] = await Promise.allSettled([
        getTransactions(),
        getGoals(),
        getBudget(),
        getCycleAnalytics(null),
      ]);

      let firstError = null;
      if (txRes.status === 'fulfilled') setTransactions(txRes.value);
      else firstError = txRes.reason;

      if (goalsRes.status === 'fulfilled') setGoals(goalsRes.value);
      else if (!firstError) firstError = goalsRes.reason;

      if (budgetRes.status === 'fulfilled') setBudget(budgetRes.value || {});
      else if (!firstError) firstError = budgetRes.reason;

      if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value);

      setError(firstError && !silent ? firstError : null);
      setLoading(false);
      setSyncing(false);
    },
    [user?.id]
  );

  useEffect(() => {
    if (user?.id) {
      fetchAllData({ silent: false });
    }
  }, [user?.id, fetchAllData]);

  const refreshAnalyticsAndRewards = useCallback(async () => {
    setAnalyticsRefreshNonce((n) => n + 1);
    const [anRes] = await Promise.allSettled([getCycleAnalytics(null), refreshUser()]);
    if (anRes.status === 'fulfilled') setAnalytics(anRes.value);
  }, [refreshUser]);

  const handleAddTransaction = async (data) => {
    const created = await addTransaction(data);
    setTransactions((prev) => [created, ...prev]);
    setError(null);
    refreshAnalyticsAndRewards();
    return created;
  };

  const handleDeleteTransaction = async (id) => {
    await deleteTransaction(id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    refreshAnalyticsAndRewards();
  };

  const handleBulkAddTransactions = async (rows) => {
    const inserted = await bulkAddTransactions(rows);
    if (inserted.length > 0) setTransactions((prev) => [...inserted, ...prev]);
    else setTransactions(await getTransactions());
    refreshAnalyticsAndRewards();
  };

  const handleAddGoal = async (data) => {
    const created = await addGoal(data);
    setGoals((prev) => [created, ...prev]);
    refreshUser();
    return created;
  };

  const handleUpdateGoal = async (id, data) => {
    const updated = await updateGoal(id, data);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    refreshUser();
    return updated;
  };

  const handleDeleteGoal = async (id) => {
    await deleteGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handleUpdateBudget = async (data) => {
    const updated = await updateBudget(data);
    setBudget(updated && typeof updated === 'object' ? updated : data);
    refreshAnalyticsAndRewards();
  };

  const handleCycleTheme = async () => {
    const order = ['dark', 'light', 'system'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    setThemeMode(next);
    try {
      await updateProfile({ themeMode: next });
    } catch {
      // kept locally
    }
  };

  const handleQuickLangChange = async (code) => {
    setLanguage(code);
    try {
      await updateProfile({ language: code });
    } catch {
      // kept locally
    }
  };

  const currentNav = useMemo(() => NAV_ITEMS.find((item) => item.id === activePage), [activePage]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-rp-muted">
        <Loader2 className="w-8 h-8 text-[#5264FF] animate-spin" />
        <p className="text-sm font-semibold">Loading RupeePilot...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <AuthPage />;
  }

  const displayNameUpper = String(user.name || 'USER').trim().toUpperCase();
  const ThemeIcon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;

  return (
    <div className="min-h-screen flex bg-transparent text-rp-text relative overflow-x-clip">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        txnCount={transactions.length}
        goalCount={goals.length}
        onLogout={logout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Responsive Top Header */}
        <header
          className="sticky top-0 z-30 backdrop-blur-xl border-b border-rp-border px-4 sm:px-6 py-3.5"
          style={{ backgroundColor: 'var(--rp-header-bg)' }}
        >
          <div className="max-w-[1440px] mx-auto space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="lg:hidden w-9 h-9 rounded-full bg-rp-surface border border-rp-border flex items-center justify-center text-rp-text shrink-0"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5" />
                </button>

                {/* User Avatar -> Profile */}
                <button
                  type="button"
                  onClick={() => setActivePage('profile')}
                  title="Open Profile"
                  className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] p-[2px] shadow-pill shrink-0"
                >
                  <div className="w-full h-full rounded-full bg-rp-surface overflow-hidden flex items-center justify-center text-rp-text">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5" />
                    )}
                  </div>
                </button>

                <div className="min-w-0">
                  <h2 className="text-base sm:text-xl font-extrabold text-rp-text tracking-tight truncate">
                    {activePage === 'dashboard'
                      ? `Hii ${displayNameUpper} !`
                      : t(currentNav?.labelKey, currentNav?.label || 'Dashboard')}
                  </h2>
                  <p className="text-[11px] text-rp-muted font-medium truncate">
                    RupeePilot · ID: {user.userCode} · Salary Day {user.salaryDay || 1}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Daily Streak & Points Pills (desktop/tablet) */}
                <button
                  type="button"
                  onClick={() => setActivePage('rewards')}
                  className="hidden md:inline-flex items-center gap-1 px-2.5 h-9 rounded-full bg-rp-surface border border-rp-border text-[11px] font-bold text-[#FACC15]"
                  title="Daily Streak"
                >
                  <Flame className="w-3.5 h-3.5" /> {user.streakCount || 0}d
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('rewards')}
                  className="hidden md:inline-flex items-center gap-1 px-2.5 h-9 rounded-full bg-rp-surface border border-rp-border text-[11px] font-bold text-rp-green"
                  title="Reward Points"
                >
                  <Trophy className="w-3.5 h-3.5" /> {user.points || 0}
                </button>

                {/* Voice Mic Quick Capture */}
                <button
                  type="button"
                  onClick={() => setCaptureState({ open: true, mode: 'voice' })}
                  title="Voice log transaction"
                  className="w-9 h-9 rounded-full bg-rp-surface hover:bg-rp-alt border border-rp-border text-rp-text flex items-center justify-center transition-colors"
                >
                  <Mic className="w-4 h-4 text-[#5264FF]" />
                </button>

                {/* Receipt Camera Quick Capture */}
                <button
                  type="button"
                  onClick={() => setCaptureState({ open: true, mode: 'receipt' })}
                  title="Scan receipt image"
                  className="hidden sm:flex w-9 h-9 rounded-full bg-rp-surface hover:bg-rp-alt border border-rp-border text-rp-text items-center justify-center transition-colors"
                >
                  <Camera className="w-4 h-4 text-[#A78BFA]" />
                </button>

                {/* Theme Cycle Button (Light / Dark / System) */}
                <button
                  type="button"
                  onClick={handleCycleTheme}
                  title={`Theme: ${themeMode} (click to switch)`}
                  className="w-9 h-9 rounded-full bg-rp-surface hover:bg-rp-alt border border-rp-border text-rp-text flex items-center justify-center transition-colors"
                >
                  <ThemeIcon className="w-4 h-4" />
                </button>

                {/* Language Selector */}
                <div className="hidden sm:flex relative items-center">
                  <Globe className="w-3.5 h-3.5 text-rp-muted absolute left-2.5 pointer-events-none" />
                  <select
                    value={language}
                    onChange={(e) => handleQuickLangChange(e.target.value)}
                    aria-label="Language"
                    className="h-9 rounded-full bg-rp-surface border border-rp-border pl-7 pr-2.5 text-[11px] font-bold text-rp-text focus:outline-none focus:border-[#5264FF]"
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.native}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sync Button */}
                <button
                  type="button"
                  onClick={() => fetchAllData({ silent: false })}
                  disabled={syncing}
                  title="Sync data"
                  className="w-9 h-9 rounded-full bg-rp-surface hover:bg-rp-alt border border-rp-border text-rp-text flex items-center justify-center disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin text-[#5264FF]' : ''}`} />
                </button>

                {/* AI Agent CTA */}
                <button
                  type="button"
                  onClick={() => setActivePage('chat')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-xs font-bold text-white shadow-pill"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>Buddy</span>
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!headerSearch.trim()) return;
                setExpenseSearchPrefill(headerSearch.trim());
                setActivePage('expenses');
              }}
              className="max-w-xl"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-rp-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder={t('search_placeholder')}
                  className="w-full rounded-full bg-rp-surface border border-rp-border pl-10 pr-24 py-2 text-xs font-medium text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-[11px] font-semibold text-white"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        </header>

        {/* Active Page */}
        <main className="flex-1 p-4 sm:p-6 pb-28 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              transactions={transactions}
              goals={goals}
              budget={budget}
              analytics={analytics}
              loading={loading}
              error={error}
              onRetry={() => fetchAllData({ silent: false })}
              onUpdateBudget={handleUpdateBudget}
              onNavigate={setActivePage}
              onQuickAddTransaction={(type) => {
                setQuickAddRequest({ type, nonce: Date.now() });
                setActivePage('expenses');
              }}
              onOpenCapture={(mode) => setCaptureState({ open: true, mode })}
            />
          )}

          {activePage === 'expenses' && (
            <ExpensesPage
              transactions={transactions}
              loading={loading}
              error={error}
              onRetry={() => fetchAllData({ silent: false })}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onBulkAddTransactions={handleBulkAddTransactions}
              quickAddRequest={quickAddRequest}
              initialSearch={expenseSearchPrefill}
              onOpenCapture={(mode) => setCaptureState({ open: true, mode })}
            />
          )}

          {activePage === 'analytics' && (
            <AnalyticsPage refreshNonce={analyticsRefreshNonce} />
          )}

          {activePage === 'savings' && (
            <LifeSavingsPage
              goals={goals}
              transactions={transactions}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {activePage === 'autopay' && (
            <AutopayPage
              onPaymentLogged={(tx) => {
                if (tx) setTransactions((prev) => [tx, ...prev]);
                refreshAnalyticsAndRewards();
              }}
            />
          )}

          {activePage === 'simulator' && <SimulatorPage />}

          {activePage === 'chat' && (
            <AgentChatPage
              transactions={transactions}
              goals={goals}
              budget={budget}
              onOpenCapture={(mode) => setCaptureState({ open: true, mode })}
            />
          )}

          {activePage === 'community' && <CommunityPage />}

          {activePage === 'rewards' && <RewardsBlendPage />}

          {activePage === 'profile' && (
            <ProfilePage onSalaryDayUpdated={() => fetchAllData({ silent: false })} />
          )}
        </main>
      </div>

      <MobileBottomNav
        activePage={activePage}
        onSelectPage={setActivePage}
        onOpenMore={() => setMobileOpen(true)}
      />

      <FloatingBuddyChat
        userName={user.name}
        onOpenCapture={(mode) => setCaptureState({ open: true, mode })}
      />

      <MultimodalCaptureModal
        isOpen={captureState.open}
        initialMode={captureState.mode}
        onClose={() => setCaptureState((prev) => ({ ...prev, open: false }))}
        onSaveTransaction={handleAddTransaction}
      />
    </div>
  );
}
