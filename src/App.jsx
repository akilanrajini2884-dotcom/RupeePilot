import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, RefreshCw, Sparkles, IndianRupee, Search } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
import FloatingBuddyChat from './components/FloatingBuddyChat';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import SimulatorPage from './pages/SimulatorPage';
import AgentChatPage from './pages/AgentChatPage';
import GoalsPage from './pages/GoalsPage';
import {
  getTransactions,
  addTransaction,
  deleteTransaction,
  bulkAddTransactions,
  getGoals,
  addGoal,
  deleteGoal,
  getBudget,
  updateBudget,
  loadCachedState,
  saveCachedState,
} from './api/client';

export default function App() {
  const initialCache = useMemo(() => loadCachedState(), []);
  const hasCachedData = Boolean(
    initialCache &&
      (initialCache.transactions.length > 0 ||
        initialCache.goals.length > 0 ||
        Object.keys(initialCache.budget || {}).length > 0)
  );

  const [activePage, setActivePage] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickAddRequest, setQuickAddRequest] = useState(null);
  const [headerSearch, setHeaderSearch] = useState('');
  const [expenseSearchPrefill, setExpenseSearchPrefill] = useState('');

  const [transactions, setTransactions] = useState(() => initialCache?.transactions || []);
  const [goals, setGoals] = useState(() => initialCache?.goals || []);
  const [budget, setBudget] = useState(() => initialCache?.budget || {});
  const [loading, setLoading] = useState(!hasCachedData);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const retryTimerRef = useRef(null);
  const hasRetriedRef = useRef(false);

  // Keep localStorage synced whenever local state updates
  useEffect(() => {
    if (transactions.length > 0 || goals.length > 0 || Object.keys(budget).length > 0) {
      saveCachedState({ transactions, goals, budget });
    }
  }, [transactions, goals, budget]);

  const fetchAllData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    setSyncing(true);

    const [txRes, goalsRes, budgetRes] = await Promise.allSettled([
      getTransactions(),
      getGoals(),
      getBudget(),
    ]);

    let firstError = null;
    let anySuccess = false;

    if (txRes.status === 'fulfilled') {
      setTransactions(txRes.value);
      anySuccess = true;
    } else {
      firstError = txRes.reason;
    }

    if (goalsRes.status === 'fulfilled') {
      setGoals(goalsRes.value);
      anySuccess = true;
    } else if (!firstError) {
      firstError = goalsRes.reason;
    }

    if (budgetRes.status === 'fulfilled') {
      setBudget(budgetRes.value || {});
      anySuccess = true;
    } else if (!firstError) {
      firstError = budgetRes.reason;
    }

    if (anySuccess) {
      setError(null);
    } else if (firstError) {
      // During silent cold-start refresh with cached UI visible, retry once after 4s before showing error
      if (silent && !hasRetriedRef.current) {
        hasRetriedRef.current = true;
        retryTimerRef.current = setTimeout(() => {
          fetchAllData({ silent: true });
        }, 4000);
      } else if (!silent) {
        setError(firstError);
      }
    }

    setLoading(false);
    setSyncing(false);
  }, []);

  useEffect(() => {
    fetchAllData({ silent: hasCachedData });
    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, [fetchAllData, hasCachedData]);

  const handleAddTransaction = async (data) => {
    const created = await addTransaction(data);
    setTransactions((prev) => [created, ...prev]);
    setError(null);
  };

  const handleDeleteTransaction = async (id) => {
    await deleteTransaction(id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleBulkAddTransactions = async (rows) => {
    const inserted = await bulkAddTransactions(rows);
    if (inserted.length > 0) {
      setTransactions((prev) => [...inserted, ...prev]);
    } else {
      const refreshed = await getTransactions();
      setTransactions(refreshed);
    }
    setError(null);
  };

  const handleAddGoal = async (data) => {
    const created = await addGoal(data);
    setGoals((prev) => [created, ...prev]);
    setError(null);
  };

  const handleDeleteGoal = async (id) => {
    await deleteGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handleUpdateBudget = async (data) => {
    const updated = await updateBudget(data);
    setBudget(updated && typeof updated === 'object' ? updated : data);
    setError(null);
  };

  const handleQuickAddTransaction = (type) => {
    setQuickAddRequest({ type, nonce: Date.now() });
    setActivePage('expenses');
  };

  const handleHeaderSearchSubmit = (e) => {
    e.preventDefault();
    if (!headerSearch.trim()) return;
    setExpenseSearchPrefill(headerSearch.trim());
    setActivePage('expenses');
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage);

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] text-[#111827]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        txnCount={transactions.length}
        goalCount={goals.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Bold Crimson-Red Header with Angled/Curved Bottom Accent */}
        <header className="relative bg-gradient-to-r from-[#E11D2E] to-[#C81E2B] text-white rounded-b-[28px] shadow-pill px-4 sm:px-6 pt-4 pb-6 overflow-hidden">
          <div className="pointer-events-none absolute -right-12 -bottom-12 w-56 h-28 bg-white/10 -rotate-6 rounded-3xl" />
          <div className="relative max-w-[1440px] mx-auto space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="lg:hidden p-2 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <div className="w-10 h-10 rounded-2xl bg-white text-[#E11D2E] flex items-center justify-center font-bold shrink-0 shadow-sm">
                  <IndianRupee className="w-5 h-5 stroke-[2.5]" />
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">
                    {activePage === 'dashboard' ? 'Hi, Buddy!' : currentNav?.label || 'Dashboard'}
                  </h2>
                  <p className="text-xs text-white/85 font-medium truncate">
                    RupeePilot · Personal Finance Planning Agent (INR)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchAllData({ silent: false })}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white disabled:opacity-50 transition-colors"
                  title="Refresh data from backend"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{syncing ? 'Syncing...' : 'Sync'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('chat')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#FEF2F2] text-xs font-bold text-[#E11D2E] shadow-sm transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />
                  <span className="hidden sm:inline">AI Agent</span>
                </button>
              </div>
            </div>

            {/* Clean White Pill Search Bar */}
            <form onSubmit={handleHeaderSearchSubmit} className="max-w-xl">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search Swiggy, Rent, SIPs, or UPI transactions..."
                  className="w-full rounded-full bg-white pl-10 pr-24 py-2.5 text-xs font-medium text-[#111827] placeholder:text-[#6B7280] shadow-sm focus:outline-none focus:ring-2 focus:ring-white/60"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-[#E11D2E] hover:bg-[#C81E2B] text-[11px] font-semibold text-white transition-colors"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        </header>

        {/* Active Page */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              transactions={transactions}
              goals={goals}
              budget={budget}
              loading={loading}
              error={error}
              onRetry={() => fetchAllData({ silent: false })}
              onUpdateBudget={handleUpdateBudget}
              onNavigate={setActivePage}
              onQuickAddTransaction={handleQuickAddTransaction}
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
            />
          )}
          {activePage === 'simulator' && <SimulatorPage />}
          {activePage === 'chat' && (
            <AgentChatPage
              transactions={transactions}
              goals={goals}
              budget={budget}
            />
          )}
          {activePage === 'goals' && (
            <GoalsPage
              goals={goals}
              loading={loading}
              error={error}
              onRetry={() => fetchAllData({ silent: false })}
              onAddGoal={handleAddGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav activePage={activePage} onSelectPage={setActivePage} />

      {/* Global Floating Buddy AI Chat */}
      <FloatingBuddyChat />
    </div>
  );
}
