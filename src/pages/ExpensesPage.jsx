import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Filter,
  Loader2,
  Mic,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatINR } from '../utils/formatINR';
import { parseTransactionsCSV } from '../utils/csvParser';

const CATEGORIES = [
  'Family', 'Friends', 'Workplace', 'Food', 'Vehicle', 'Education', 'Marriage',
  'Gold & Jewellery', 'House Loan', 'Future Scope', 'EMI & Loans', 'Rent & Housing',
  'Groceries', 'Bills', 'Shopping', 'SIP & Investments', 'Salary', 'Freelance', 'Others',
];

export default function ExpensesPage({
  transactions,
  loading,
  error,
  onRetry,
  onAddTransaction,
  onDeleteTransaction,
  onBulkAddTransactions,
  quickAddRequest,
  initialSearch = '',
  onOpenCapture,
}) {
  const [search, setSearch] = useState(initialSearch);
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingCsv, setUploadingCsv] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    type: 'expense',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    amount: '',
    category: 'Food',
    subCategory: '',
    mode: 'UPI',
    isMaintenance: false,
    isEmi: false,
  });

  useEffect(() => { if (initialSearch) setSearch(initialSearch); }, [initialSearch]);
  useEffect(() => {
    if (quickAddRequest?.type) {
      setShowAddForm(true);
      setForm((prev) => ({ ...prev, type: quickAddRequest.type, category: quickAddRequest.type === 'income' ? 'Salary' : 'Food' }));
    }
  }, [quickAddRequest]);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesSearch = !q || t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || (t.mode || '').toLowerCase().includes(q) || (t.date || '').includes(q);
      const matchesType = typeFilter === 'All' || (typeFilter === 'Expenses' && t.amount < 0) || (typeFilter === 'Income' && t.amount >= 0);
      const matchesCat = categoryFilter === 'All' || t.category === categoryFilter;
      return matchesSearch && matchesType && matchesCat;
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  const totals = useMemo(() => filteredTxns.reduce((acc, t) => {
    if (t.amount >= 0) acc.income += t.amount;
    else acc.expense += Math.abs(t.amount);
    return acc;
  }, { income: 0, expense: 0 }), [filteredTxns]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = Number(form.amount);
    if (!form.description.trim() || !numeric || numeric <= 0) return;
    setSubmitting(true);
    setActionFeedback(null);
    try {
      await onAddTransaction({
        date: form.date,
        description: form.description.trim(),
        amount: form.type === 'expense' ? -Math.abs(numeric) : Math.abs(numeric),
        type: form.type,
        category: form.category,
        subCategory: form.subCategory,
        mode: form.mode,
        isMaintenance: form.isMaintenance,
        isEmi: form.isEmi,
      });
      setForm({ type: 'expense', date: new Date().toISOString().slice(0, 10), description: '', amount: '', category: 'Food', subCategory: '', mode: 'UPI', isMaintenance: false, isEmi: false });
      setShowAddForm(false);
      setActionFeedback({ type: 'success', text: 'Transaction saved (+5 pts & streak updated)!' });
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message || 'Could not add transaction.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDeleteTransaction(id);
      setActionFeedback({ type: 'success', text: 'Transaction deleted.' });
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message });
    } finally {
      setDeletingId(null);
    }
  };

  const handleCsvChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCsv(true);
    try {
      const rows = parseTransactionsCSV(await file.text());
      await onBulkAddTransactions(rows);
      setActionFeedback({ type: 'success', text: `Imported ${rows.length} entries from ${file.name}.` });
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message });
    } finally {
      setUploadingCsv(false);
    }
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <LoadingState label="Loading Expenses & UPI ledger..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onRetry={onRetry} />

      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-rp-text">Expenses &amp; UPI Ledger</h2>
          <p className="text-xs text-rp-muted mt-1">
            {filteredTxns.length} transactions · Inflow{' '}
            <span className="text-rp-green font-bold">{formatINR(totals.income)}</span> · Outflow{' '}
            <span className="text-rp-coral font-bold">{formatINR(totals.expense)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCapture && (
            <>
              <button type="button" onClick={() => onOpenCapture('voice')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rp-sage border border-rp-border text-xs font-bold text-rp-green">
                <Mic className="w-3.5 h-3.5" /> Voice Log
              </button>
              <button type="button" onClick={() => onOpenCapture('receipt')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rp-sand border border-[#C69A3A]/35 text-xs font-bold text-[#C69A3A]">
                <Camera className="w-3.5 h-3.5" /> Scan Receipt
              </button>
            </>
          )}
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleCsvChange} className="hidden" />
          <button type="button" disabled={uploadingCsv} onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rp-sage border border-rp-border text-xs font-bold text-rp-green disabled:opacity-50">
            {uploadingCsv ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            CSV
          </button>
          <button
            type="button"
            onClick={() => {
              const sample = 'date,description,amount,category\n2026-12-17,Monthly Salary,50000,Salary\n2026-12-16,Petrol Refill,-1500,Vehicle\n2026-12-15,Family Dinner,-1200,Family';
              const a = document.createElement('a');
              a.href = URL.createObjectURL(new Blob([sample], { type: 'text/csv' }));
              a.download = 'rupeepilot-sample.csv';
              a.click();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-rp-surface border border-rp-border text-xs font-semibold text-rp-text hover:bg-rp-sand"
          >
            <Download className="w-3.5 h-3.5" /> Sample
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#112D1F] hover:bg-[#1A3627] text-white font-bold text-xs shadow-pill border border-[#25412E]"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4 text-[#C69A3A]" />}
            {showAddForm ? 'Close' : 'Add Entry'}
          </button>
        </div>
      </div>

      {actionFeedback && (
        <div className={`rounded-2xl border px-4 py-3 text-xs flex items-center justify-between gap-2 ${actionFeedback.type === 'success' ? 'bg-rp-sage border-[#789474]/40 text-rp-green' : 'bg-rp-blush border-[#A95A42]/35 text-rp-coral'}`}>
          <span className="inline-flex items-center gap-2 font-semibold">
            {actionFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {actionFeedback.text}
          </span>
          <button type="button" onClick={() => setActionFeedback(null)}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {showAddForm && (
        <form onSubmit={handleSubmit} className="rounded-2xl bg-rp-surface border border-[#C69A3A]/50 shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, category: e.target.value === 'income' ? 'Salary' : 'Food' })} className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs font-semibold text-rp-text">
              <option value="expense">Expense (-₹)</option>
              <option value="income">Income (+₹)</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="text-[11px] font-semibold text-rp-muted">Description / Merchant</label>
            <input type="text" required placeholder="e.g., Family groceries, Bike service, Salary" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Amount (₹)</label>
            <input type="number" required min="1" step="any" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs font-bold text-rp-text" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Date</label>
            <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text" />
          </div>

          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-3 text-xs text-rp-text">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.isMaintenance} onChange={(e) => setForm({ ...form, isMaintenance: e.target.checked })} className="accent-[#112D1F]" />
                Vehicle Maintenance
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.isEmi} onChange={(e) => setForm({ ...form, isEmi: e.target.checked })} className="accent-[#112D1F]" />
                EMI Payment
              </label>
              <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="rounded-full bg-rp-input border border-rp-borderStrong px-3 py-1 text-[11px] font-semibold text-rp-text">
                {['UPI', 'NEFT', 'Credit Card', 'Cash', 'Auto-Debit'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#C69A3A] hover:bg-[#A87F29] disabled:opacity-50 text-white font-extrabold text-xs shadow-gold">
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save Transaction
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-rp-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search description, category, or date..." className="w-full rounded-full bg-rp-input border border-rp-border pl-10 pr-4 py-2 text-xs text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-rp-muted" />
            {['All', 'Expenses', 'Income'].map((tab) => (
              <button key={tab} type="button" onClick={() => setTypeFilter(tab)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${typeFilter === tab ? 'bg-[#112D1F] text-white shadow-pill' : 'bg-rp-sand text-rp-muted hover:text-rp-text'}`}>
                {tab}
              </button>
            ))}
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-full bg-rp-input border border-rp-border px-3 py-1.5 text-xs text-rp-text">
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-rp-border text-[11px] uppercase tracking-wider text-rp-muted">
                <th className="py-3 pr-4 font-bold">Date</th>
                <th className="py-3 px-4 font-bold">Description</th>
                <th className="py-3 px-4 font-bold">Category</th>
                <th className="py-3 px-4 font-bold">Source</th>
                <th className="py-3 px-4 font-bold text-right">Amount</th>
                <th className="py-3 pl-4 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border text-xs">
              {filteredTxns.map((txn) => {
                const isCredit = txn.amount >= 0;
                return (
                  <tr key={txn.id} className="hover:bg-rp-sand/40">
                    <td className="py-3.5 pr-4 text-rp-muted whitespace-nowrap">{txn.date}</td>
                    <td className="py-3.5 px-4 font-bold text-rp-text">
                      {txn.description}
                      {txn.isMaintenance && (
                        <span className="ml-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-rp-sand text-[#C69A3A] border border-[#C69A3A]/30">MAINT</span>
                      )}
                      {txn.isEmi && (
                        <span className="ml-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-rp-blush text-[#A95A42]">EMI</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${isCredit ? 'bg-rp-sage text-rp-green' : 'bg-rp-sand text-rp-text'}`}>
                        {txn.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-rp-muted capitalize">{txn.source || txn.mode}</td>
                    <td className={`py-3.5 px-4 text-right font-extrabold whitespace-nowrap ${isCredit ? 'text-rp-green' : 'text-rp-coral'}`}>
                      {formatINR(txn.amount, { showSign: true })}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button type="button" disabled={deletingId === txn.id} onClick={() => handleDelete(txn.id)} className="p-2 rounded-full text-rp-muted hover:text-rp-coral">
                        {deletingId === txn.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredTxns.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-rp-muted">No entries found yet. Add one manually, by Voice, or scan a Receipt!</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
