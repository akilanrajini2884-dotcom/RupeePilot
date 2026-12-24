import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Menu, RefreshCw, Sparkles, Search, User } from 'lucide-react';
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
  const [notifOpen, setNotifOpen] = useState(false);

  const [transactions, setTransactions] = useState(() => initialCache?.transactions || []);
  const [goals, setGoals] = useState(() => initialCache?.goals || []);
  const [budget, setBudget] = useState(() => initialCache?.budget || {});
  const [loading, setLoading] = useState(!hasCachedData);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const retryTimerRef = useRef(null);
  const hasRetriedRef = useRef(false);
  const notifRef = useRef(null);

  useEffect(() => {
    if (!notifOpen) return;
    const onOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutsideClick);
    return () => window.removeEventListener('mousedown', onOutsideClick);
  }, [notifOpen]);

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
    <div className="min-h-screen flex bg-transparent text-white relative overflow-x-clip">
      {/* Subtle ambient midnight-indigo glows behind main content */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-[#1A225A]/45 blur-[130px] -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 -right-28 w-[440px] h-[440px] rounded-full bg-[#101840]/70 blur-[120px] -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 left-1/3 w-[480px] h-[400px] rounded-full bg-[#5264FF]/15 blur-[140px] -z-10"
      />

      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        txnCount={transactions.length}
        goalCount={goals.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Sleek Midnight Header */}
        <header className="sticky top-0 z-30 bg-[#05060F]/75 backdrop-blur-xl border-b border-white/[0.06] px-4 sm:px-6 pt-4 pb-4">
          <div className="max-w-[1440px] mx-auto space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="lg:hidden w-10 h-10 rounded-full bg-[#111528] hover:bg-[#1E2542] border border-white/[0.08] flex items-center justify-center text-white shrink-0 transition-colors"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5" />
                </button>

                {/* Avatar */}
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] p-[2px] shadow-pill shrink-0">
                  <div className="w-full h-full rounded-full bg-[#111528] flex items-center justify-center text-white">
                    <User className="w-5 h-5 stroke-[2]" />
                  </div>
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight truncate">
                    {activePage === 'dashboard' ? 'Hi, Buddy!' : currentNav?.label || 'Dashboard'}
                  </h2>
                  <p className="text-xs text-[#94A3B8] font-medium truncate">
                    RupeePilot · Personal Finance Planning (INR)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Notification Icon Button */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Notifications"
                    title="Activity summary"
                    className="w-10 h-10 rounded-full bg-[#111528] hover:bg-[#1E2542] border border-white/[0.08] text-white flex items-center justify-center transition-colors relative"
                  >
                    <Bell className="w-4 h-4" />
                    {(transactions.length > 0 || goals.length > 0) && (
                      <span className="w-2 h-2 rounded-full bg-[#5264FF] absolute top-2 right-2.5 ring-2 ring-[#111528]" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-72 rounded-3xl bg-[#111528] border border-white/[0.1] shadow-2xl p-4 space-y-2.5 z-50">
                      <p className="text-xs font-bold text-white">Quick Summary</p>
                      <div className="space-y-1.5 text-xs text-[#94A3B8]">
                        <div className="flex justify-between rounded-2xl bg-[#161B33] px-3 py-2 border border-white/[0.06]">
                          <span>Transactions</span>
                          <span className="font-bold text-white">{transactions.length}</span>
                        </div>
                        <div className="flex justify-between rounded-2xl bg-[#161B33] px-3 py-2 border border-white/[0.06]">
                          <span>Active Goals</span>
                          <span className="font-bold text-[#4ADE80]">{goals.length}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setActivePage('chat');
                        }}
                        className="w-full py-2 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-semibold transition-colors"
                      >
                        Ask Buddy for Insights
                      </button>
                    </div>
                  )}
                </div>

                {/* Circular Sync Icon Button */}
                <button
                  type="button"
                  onClick={() => fetchAllData({ silent: false })}
                  disabled={syncing}
                  className="w-10 h-10 rounded-full bg-[#111528] hover:bg-[#1E2542] border border-white/[0.08] text-white flex items-center justify-center disabled:opacity-50 transition-colors"
                  title="Sync data"
                  aria-label="Sync data"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin text-[#6B7AFF]' : ''}`} />
                </button>

                {/* Primary Electric Indigo AI Agent Pill Button */}
                <button
                  type="button"
                  onClick={() => setActivePage('chat')}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-xs font-bold text-white shadow-pill transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span className="hidden sm:inline">AI Agent</span>
                </button>
              </div>
            </div>

            {/* Clean Dark Pill Search Bar */}
            <form onSubmit={handleHeaderSearchSubmit} className="max-w-xl">
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search Swiggy, Rent, SIPs, or UPI transactions..."
                  className="w-full rounded-full bg-[#111528] border border-white/[0.08] pl-10 pr-24 py-2.5 text-xs font-medium text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#5264FF] focus:ring-2 focus:ring-[#5264FF]/25 transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-[11px] font-semibold text-white transition-colors"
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
