import React, { useEffect, useState } from 'react';
import { X, Sliders, Loader2, Check, AlertCircle } from 'lucide-react';
import { formatINR } from '../utils/formatINR';

export default function BudgetSettingsModal({
  isOpen,
  onClose,
  budget,
  defaultIncome,
  defaultLimit,
  defaultEmergencyTarget,
  onSave,
}) {
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [monthlyEmi, setMonthlyEmi] = useState('');
  const [emergencyFundTarget, setEmergencyFundTarget] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setMonthlyIncome(String(budget?.monthlyIncome ?? defaultIncome ?? 0));
      setMonthlyLimit(String(budget?.monthlyLimit ?? budget?.monthlyBudget ?? defaultLimit ?? 0));
      setMonthlyEmi(String(budget?.monthlyEmi ?? 0));
      setEmergencyFundTarget(String(budget?.emergencyFundTarget ?? defaultEmergencyTarget ?? 0));
      setError(null);
    }
  }, [isOpen, budget, defaultIncome, defaultLimit, defaultEmergencyTarget]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...budget,
        monthlyIncome: Math.max(0, Number(monthlyIncome) || 0),
        monthlyLimit: Math.max(0, Number(monthlyLimit) || 0),
        monthlyBudget: Math.max(0, Number(monthlyLimit) || 0),
        monthlyEmi: Math.max(0, Number(monthlyEmi) || 0),
        emergencyFundTarget: Math.max(0, Number(emergencyFundTarget) || 0),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update budget settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#112D1F]/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-rp-surface border border-rp-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#112D1F] text-white border-b border-[#25412E] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#25412E] text-[#C69A3A]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Edit Budget Settings</h3>
              <p className="text-[11px] text-[#E8ECDF]/75">Saved privately to your account</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full text-[#E8ECDF] hover:bg-[#25412E]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-rp-blush border border-[#A95A42]/35 px-3.5 py-2.5 text-xs text-rp-coral flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {[
            { label: 'Monthly Income Target (₹)', val: monthlyIncome, set: setMonthlyIncome },
            { label: 'Monthly Spending Limit (₹)', val: monthlyLimit, set: setMonthlyLimit },
            { label: 'Monthly EMI Baseline (₹)', val: monthlyEmi, set: setMonthlyEmi },
            { label: 'Emergency Fund Target (₹)', val: emergencyFundTarget, set: setEmergencyFundTarget },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-xs font-semibold text-rp-text mb-1">{f.label}</label>
              <input
                type="number"
                min="0"
                step="100"
                value={f.val}
                onChange={(e) => f.set(e.target.value)}
                className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm font-medium text-rp-text focus:outline-none focus:border-[#C69A3A]"
              />
              <p className="text-[11px] text-rp-muted mt-0.5">{formatINR(Number(f.val) || 0)}</p>
            </div>
          ))}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-rp-surface border border-rp-border text-xs font-semibold text-rp-text hover:bg-rp-alt"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#112D1F] hover:bg-[#1A3627] disabled:opacity-50 text-white font-semibold text-xs shadow-pill border border-[#25412E]"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 text-[#C69A3A]" />}
              {saving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
