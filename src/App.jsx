import React, { useCallback, useEffect, useState } from 'react';
import { Menu, RefreshCw, Sparkles } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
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
      // Refresh from backend if bulk endpoint returns only a count/message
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

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage);

  return (
    <div className="min-h-screen flex bg-[#0B0F19] text-slate-100">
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
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0B0F19]/85 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#111827] border border-slate-800 text-slate-300 hover:text-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-slate-50 truncate">
                {currentNav?.label || 'Dashboard'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                RupeePilot • Personal Finance Planning Agent (INR)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchAllData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 disabled:opacity-50 transition-colors"
              title="Refresh data from backend"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">{loading ? 'Syncing...' : 'Sync'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePage('chat')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-medium text-emerald-300 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Agent</span>
            </button>
          </div>
        </header>

        {/* Active Page */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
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
            />
          )}
          {activePage === 'simulator' && <SimulatorPage transactions={transactions} />}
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
    </div>
  );
}
