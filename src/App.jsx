import React, { useCallback, useEffect, useState } from 'react';
import { Menu, RefreshCw, Sparkles, IndianRupee } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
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
} from './api/client';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickAddRequest, setQuickAddRequest] = useState(null);

  const [transactions, setTransactions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [budget, setBudget] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);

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

    setBackendOnline(anySuccess && !firstError?.isOffline);
    if (firstError) {
      setError(firstError);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleAddTransaction = async (data) => {
    const created = await addTransaction(data);
    setTransactions((prev) => [created, ...prev]);
    setBackendOnline(true);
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
    setBackendOnline(true);
    setError(null);
  };

  const handleAddGoal = async (data) => {
    const created = await addGoal(data);
    setGoals((prev) => [created, ...prev]);
    setBackendOnline(true);
    setError(null);
  };

  const handleDeleteGoal = async (id) => {
    await deleteGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handleUpdateBudget = async (data) => {
    const updated = await updateBudget(data);
    setBudget(updated && typeof updated === 'object' ? updated : data);
    setBackendOnline(true);
    setError(null);
  };

  const handleQuickAddTransaction = (type) => {
    setQuickAddRequest({ type, nonce: Date.now() });
    setActivePage('expenses');
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage);

  return (
    <div className="min-h-screen flex text-[#111111]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        txnCount={transactions.length}
        goalCount={goals.length}
        backendOnline={backendOnline}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Greeting / Top Header */}
        <header className="sticky top-0 z-30 bg-[#F2F9F1]/80 backdrop-blur-md border-b border-[#E8EFE8]/80 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-full bg-white border border-[#E8EFE8] text-[#111111] shadow-sm"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="w-9 h-9 rounded-full bg-[#111111] text-[#FFF475] flex items-center justify-center font-bold shrink-0">
              <IndianRupee className="w-4 h-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#111111] truncate">
                {activePage === 'dashboard' ? 'Hi, Aarav!' : currentNav?.label || 'Dashboard'}
              </h2>
              <p className="text-[11px] text-[#6B7280] font-medium truncate">
                {activePage === 'dashboard'
                  ? 'RupeePilot · Your Personal Finance Agent'
                  : 'RupeePilot · Personal Finance Planning Agent (INR)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchAllData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#FBFDF4] border border-[#E8EFE8] text-xs font-semibold text-[#111111] shadow-sm disabled:opacity-50 transition-colors"
              title="Refresh data from backend"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{loading ? 'Syncing...' : 'Sync'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePage('chat')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FFF475]" />
              <span className="hidden sm:inline">AI Agent</span>
            </button>
          </div>
        </header>

        {/* Active Page (extra bottom padding on mobile for floating dock) */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              transactions={transactions}
              goals={goals}
              budget={budget}
              loading={loading}
              error={error}
              onRetry={fetchAllData}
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
              onRetry={fetchAllData}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onBulkAddTransactions={handleBulkAddTransactions}
              quickAddRequest={quickAddRequest}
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
              onRetry={fetchAllData}
              onAddGoal={handleAddGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Pill Bottom Navigation */}
      <MobileBottomNav activePage={activePage} onSelectPage={setActivePage} />
    </div>
  );
}
