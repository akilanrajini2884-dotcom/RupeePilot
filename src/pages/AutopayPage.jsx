import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  addAutopay,
  deleteAutopay,
  getAutopay,
  logAutopayPayment,
  updateAutopay,
} from '../api/client';
import { formatINR } from '../utils/formatINR';

export default function AutopayPage({ onPaymentLogged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [loggingId, setLoggingId] = useState(null);
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({
    title: '',
    amount: '',
    category: 'Subscription',
    dueDay: 5,
    frequency: 'monthly',
    mode: 'Auto-Debit',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAutopay();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totals = useMemo(() => {
    let monthly = 0;
    for (const it of items) {
      if (!it.active) continue;
      if (it.frequency === 'quarterly') monthly += it.amount / 3;
      else if (it.frequency === 'yearly') monthly += it.amount / 12;
      else monthly += it.amount;
    }
    return {
      monthly: Math.round(monthly),
      yearly: Math.round(monthly * 12),
      activeCount: items.filter((i) => i.active).length,
    };
  }, [items]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !Number(form.amount)) return;
    try {
      const created = await addAutopay({ ...form, amount: Number(form.amount), dueDay: Number(form.dueDay) });
      setItems((prev) => [...prev, created].sort((a, b) => a.dueDay - b.dueDay));
      setShowForm(false);
      setForm({ title: '', amount: '', category: 'Subscription', dueDay: 5, frequency: 'monthly', mode: 'Auto-Debit' });
      setStatus({ type: 'success', text: 'Autopay tracker added (+5 pts)!' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  const handleToggleActive = async (item) => {
    const updated = await updateAutopay(item.id, { active: !item.active });
    setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
  };

  const handleLog = async (item) => {
    setLoggingId(item.id);
    try {
      const res = await logAutopayPayment(item.id);
      setItems((prev) => prev.map((x) => (x.id === item.id ? res.autopay : x)));
      if (onPaymentLogged) onPaymentLogged(res.transaction);
      setStatus({ type: 'success', text: `Logged ${item.title} (${formatINR(item.amount)}) to your ledger!` });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setLoggingId(null);
    }
  };

  const handleDelete = async (id) => {
    await deleteAutopay(id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-rp-text flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-[#5264FF]/15 text-[#5264FF]">
              <CalendarClock className="w-4 h-4" />
            </span>
            Autopay Amount Tracker
          </h2>
          <p className="text-xs text-rp-muted mt-1">
            Monthly Equivalent: <strong className="text-rp-text">{formatINR(totals.monthly)}</strong> · Yearly:{' '}
            <strong className="text-rp-text">{formatINR(totals.yearly)}</strong> ({totals.activeCount} active)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((p) => !p)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold shadow-pill"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Autopay'}
        </button>
      </div>

      {status && (
        <div
          className={`rounded-3xl border px-4 py-3 text-xs font-semibold ${
            status.type === 'success'
              ? 'bg-[#4ADE80]/12 border-[#4ADE80]/30 text-rp-green'
              : 'bg-[#FB7185]/12 border-[#FB7185]/35 text-rp-coral'
          }`}
        >
          {status.text}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-3xl bg-rp-surface border border-[#5264FF]/40 shadow-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <div className="lg:col-span-2">
            <label className="text-[11px] font-semibold text-rp-muted">Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., Netflix, Car EMI, Nifty SIP"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Amount (₹) *</label>
            <input
              type="number"
              required
              min="1"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text"
            >
              {['Subscription', 'SIP', 'EMI', 'Bill', 'Insurance', 'Rent', 'Other'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Due Day (1–31)</label>
            <input
              type="number"
              min="1"
              max="31"
              value={form.dueDay}
              onChange={(e) => setForm({ ...form, dueDay: e.target.value })}
              className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-rp-muted">Frequency</label>
            <select
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
              className="w-full mt-1 rounded-2xl bg-rp-input border border-rp-borderStrong px-3 py-2 text-xs text-rp-text"
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#22C55E] text-[#05060F] text-xs font-extrabold"
            >
              Save Autopay
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-3xl bg-rp-surface border border-rp-border p-10 text-center text-xs text-rp-muted">
          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#5264FF]" />
          Loading recurring autopay mandates...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl bg-rp-surface border border-dashed border-rp-borderStrong p-10 text-center text-xs text-rp-muted">
          No recurring autopay entries yet. Add subscriptions, SIPs, EMIs, or bills so nothing surprises your salary cycle.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3 ${
                !item.active ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rp-alt border border-rp-border text-[#6B7AFF]">
                    {item.category} · {item.frequency}
                  </span>
                  <h3 className="text-base font-extrabold text-rp-text mt-2">{item.title}</h3>
                  <p className="text-xs text-rp-muted">
                    Due every <strong>Day {item.dueDay}</strong> · {item.mode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-full text-rp-muted hover:text-rp-coral hover:bg-[#FB7185]/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-2xl font-extrabold text-rp-coral">{formatINR(item.amount)}</p>
              {item.lastLoggedDate && (
                <p className="text-[11px] text-rp-green inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Last logged: {item.lastLoggedDate}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-rp-border">
                <button
                  type="button"
                  disabled={loggingId === item.id}
                  onClick={() => handleLog(item)}
                  className="flex-1 py-2 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-50 text-white text-xs font-bold"
                >
                  {loggingId === item.id ? 'Logging...' : 'Log Payment Now'}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(item)}
                  className="px-3.5 py-2 rounded-full bg-rp-alt border border-rp-border text-xs font-semibold text-rp-text"
                >
                  {item.active ? 'Pause' : 'Resume'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
