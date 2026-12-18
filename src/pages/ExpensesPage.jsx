import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Filter,
  X,
} from 'lucide-react';
import { ErrorBanner, LoadingState } from '../components/BackendStatusBanner';
import { formatINR } from '../utils/formatINR';
import { parseTransactionsCSV } from '../utils/csvParser';

const CATEGORIES = [
  'Food & Swiggy/Zomato',
  'Rent & Housing',
  'Groceries',
  'Petrol & Travel',
  'UPI Transfers',
  'SIP & Investments',
  'Mobile & Bills',
  'Shopping',
  'Salary',
  'Freelance',
  'Other',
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
    category: 'Food & Swiggy/Zomato',
    mode: 'UPI',
  });

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  useEffect(() => {
    if (quickAddRequest?.type) {
      setShowAddForm(true);
      setForm((prev) => ({
        ...prev,
        type: quickAddRequest.type,
        category: quickAddRequest.type === 'income' ? 'Salary' : 'Food & Swiggy/Zomato',
      }));
    }
  }, [quickAddRequest]);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesSearch =
        !q ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.mode || '').toLowerCase().includes(q) ||
        (t.date || '').includes(q);
      const matchesType =
        typeFilter === 'All' ||
        (typeFilter === 'Expenses' && t.amount < 0) ||
        (typeFilter === 'Income' && t.amount >= 0);
      const matchesCat = categoryFilter === 'All' || t.category === categoryFilter;
      return matchesSearch && matchesType && matchesCat;
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  const totals = useMemo(() => {
    return filteredTxns.reduce(
      (acc, t) => {
        if (t.amount >= 0) acc.income += t.amount;
        else acc.expense += Math.abs(t.amount);
        return acc;
      },
      { income: 0, expense: 0 }
    );
  }, [filteredTxns]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = Number(form.amount);
    if (!form.description.trim() || !numeric || numeric <= 0) return;

    const signedAmount = form.type === 'expense' ? -Math.abs(numeric) : Math.abs(numeric);
    setSubmitting(true);
    setActionFeedback(null);

    try {
      await onAddTransaction({
        date: form.date,
        description: form.description.trim(),
        amount: signedAmount,
        type: form.type,
        category: form.category,
        mode: form.mode,
      });
      setForm({
        type: 'expense',
        date: new Date().toISOString().slice(0, 10),
        description: '',
        amount: '',
        category: 'Food & Swiggy/Zomato',
        mode: 'UPI',
      });
      setShowAddForm(false);
      setActionFeedback({ type: 'success', text: 'Transaction saved to database.' });
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message || 'Could not add transaction.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setActionFeedback(null);
    try {
      await onDeleteTransaction(id);
      setActionFeedback({ type: 'success', text: 'Transaction deleted.' });
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message || 'Delete failed.' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleCsvChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingCsv(true);
    setActionFeedback(null);
    try {
      const text = await file.text();
      const rows = parseTransactionsCSV(text);
      await onBulkAddTransactions(rows);
      setActionFeedback({
        type: 'success',
        text: `Uploaded ${rows.length} transactions from ${file.name}.`,
      });
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: err.message || 'CSV upload failed.',
      });
    } finally {
      setUploadingCsv(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      'date,description,amount,category',
      '2026-12-17,Monthly Salary Credit,165000,Salary',
      '2026-12-16,Indiranagar House Rent,-38000,Rent & Housing',
      '2026-12-15,Swiggy Dinner Order,-640,Food & Swiggy/Zomato',
      '2026-12-14,IndianOil Petrol Pump,-2200,Petrol & Travel',
      '2026-12-12,UTI Nifty 50 SIP,-20000,SIP & Investments',
      '2026-12-10,Airtel Mobile Recharge,-799,Mobile & Bills',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rupeepilot-sample-statement.csv';
    a.click();
    URL.revokeObjectURL(url);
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

      {/* Header & Action Controls */}
      <div className="rounded-3xl bg-white border border-[#E5EBF5] shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A]">Expenses &amp; UPI Ledger</h2>
          <p className="text-xs text-[#64748B] mt-1">
            Showing {filteredTxns.length} transactions · Inflow{' '}
            <span className="text-[#16A34A] font-bold">{formatINR(totals.income)}</span> ·
            Outflow{' '}
            <span className="text-[#DC2626] font-bold">{formatINR(totals.expense)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F4F7FC] border border-[#E5EBF5] text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#64748B]" />
            Sample CSV
          </button>
          <button
            type="button"
            disabled={uploadingCsv}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#DBEAFE] text-xs font-bold text-[#0A4BFF] disabled:opacity-50 transition-colors"
          >
            {uploadingCsv ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {uploadingCsv ? 'Uploading CSV...' : 'Upload CSV Statement'}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0A4BFF] hover:bg-[#003BE0] text-white font-semibold text-xs transition-colors"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showAddForm ? 'Close' : 'Add Expense/Income'}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs flex items-center justify-between gap-2 ${
            actionFeedback.type === 'success'
              ? 'bg-[#ECFDF3] border-[#D1FADF] text-[#16A34A]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            {actionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            {actionFeedback.text}
          </span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add Expense / Income Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white border border-[#DBEAFE] shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Type</label>
            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value,
                  category: e.target.value === 'income' ? 'Salary' : 'Food & Swiggy/Zomato',
                })
              }
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3 py-2 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            >
              <option value="expense">Expense (-₹)</option>
              <option value="income">Income (+₹)</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
              Description / Merchant
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Swiggy, Rent, Salary, Airtel"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Amount (₹)</label>
            <input
              type="number"
              required
              min="1"
              step="any"
              placeholder="850"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-2 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full rounded-2xl bg-[#F4F7FC] border border-[#E5EBF5] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-[#64748B]">Mode:</span>
              {['UPI', 'NEFT', 'Credit Card', 'Auto-Debit'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm({ ...form, mode: m })}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    form.mode === m
                      ? 'bg-[#0A4BFF] border-[#0A4BFF] text-white'
                      : 'bg-white border-[#E5EBF5] text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0A4BFF] hover:bg-[#003BE0] disabled:opacity-50 text-white font-semibold text-xs transition-colors"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting ? 'Saving...' : 'Save Transaction'}
            </button>
          </div>
        </form>
      )}

      {/* Search, Filters & Table */}
      <div className="rounded-3xl bg-white border border-[#E5EBF5] shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, category, or date..."
              className="w-full rounded-full bg-[#F4F7FC] border border-[#E5EBF5] pl-10 pr-4 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0A4BFF]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#64748B] inline-flex items-center gap-1 font-medium">
              <Filter className="w-3.5 h-3.5" /> Type:
            </span>
            {['All', 'Expenses', 'Income'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  typeFilter === tab
                    ? 'bg-[#0A4BFF] text-white'
                    : 'bg-[#F4F7FC] text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {tab}
              </button>
            ))}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-full bg-[#F4F7FC] border border-[#E5EBF5] px-3.5 py-1.5 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#0A4BFF]"
            >
              <option value="All">All Categories</option>
              {Array.from(new Set(transactions.map((t) => t.category))).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5EBF5] text-[11px] uppercase tracking-wider text-[#64748B]">
                <th className="py-3 pr-4 font-bold">Date</th>
                <th className="py-3 px-4 font-bold">Description</th>
                <th className="py-3 px-4 font-bold">Category</th>
                <th className="py-3 px-4 font-bold">Mode</th>
                <th className="py-3 px-4 font-bold text-right">Amount</th>
                <th className="py-3 pl-4 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F7FC] text-xs">
              {filteredTxns.map((txn) => {
                const isCredit = txn.amount >= 0;
                const isDeleting = deletingId === txn.id;
                return (
                  <tr key={txn.id} className="hover:bg-[#F4F7FC] transition-colors">
                    <td className="py-3.5 pr-4 text-[#64748B] whitespace-nowrap font-medium">
                      {txn.date}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#0F172A]">{txn.description}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#0A4BFF] text-[11px] font-semibold">
                        {txn.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B]">{txn.mode || 'UPI'}</td>
                    <td
                      className={`py-3.5 px-4 text-right font-extrabold whitespace-nowrap ${
                        isCredit ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatINR(txn.amount, { showSign: true })}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(txn.id)}
                        className="p-2 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-40 transition-colors"
                        title="Delete transaction"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredTxns.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#64748B]">
                    No transactions match your search. Add one above or upload a CSV statement.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
