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
  const [emergencyFundTarget, setEmergencyFundTarget] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setMonthlyIncome(String(budget?.monthlyIncome ?? defaultIncome ?? 150000));
      setMonthlyLimit(
        String(budget?.monthlyLimit ?? budget?.monthlyBudget ?? defaultLimit ?? 80000)
      );
      setEmergencyFundTarget(
        String(budget?.emergencyFundTarget ?? defaultEmergencyTarget ?? 300000)
      );
      setError(null);
    }
  }, [isOpen, budget, defaultIncome, defaultLimit, defaultEmergencyTarget]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const incomeNum = Number(monthlyIncome);
    const limitNum = Number(monthlyLimit);
    const efNum = Number(emergencyFundTarget);

    if (incomeNum <= 0 || limitNum <= 0 || efNum <= 0) {
      setError('Please enter positive amounts for all budget fields.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...budget,
        monthlyIncome: incomeNum,
        monthlyLimit: limitNum,
        monthlyBudget: limitNum,
        emergencyFundTarget: efNum,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-[#ECEEF2] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#ECEEF2] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#FEF2F2] text-[#E11D2E]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 id="budget-modal-title" className="text-sm font-bold text-[#111827]">
                Edit Budget Settings
              </h3>
              <p className="text-[11px] text-[#6B7280]">Persists via PUT /api/budget</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#6B7280] hover:text-[#111827] hover:bg-[#F8F9FA]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs text-[#E11D2E] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Monthly Income Target (₹)
            </label>
            <input
              type="number"
              required
              min="1000"
              step="500"
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F9FA] border border-[#ECEEF2] px-4 py-2.5 text-sm font-medium text-[#111827] focus:outline-none focus:border-[#E11D2E]"
            />
            <p className="text-[11px] text-[#6B7280] mt-1">
              Preview: {formatINR(Number(monthlyIncome) || 0)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Monthly Budget Limit (₹)
            </label>
            <input
              type="number"
              required
              min="1000"
              step="500"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F9FA] border border-[#ECEEF2] px-4 py-2.5 text-sm font-medium text-[#111827] focus:outline-none focus:border-[#E11D2E]"
            />
            <p className="text-[11px] text-[#6B7280] mt-1">
              Preview: {formatINR(Number(monthlyLimit) || 0)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Emergency Fund Target (₹)
            </label>
            <input
              type="number"
              required
              min="1000"
              step="5000"
              value={emergencyFundTarget}
              onChange={(e) => setEmergencyFundTarget(e.target.value)}
              className="w-full rounded-2xl bg-[#F8F9FA] border border-[#ECEEF2] px-4 py-2.5 text-sm font-medium text-[#111827] focus:outline-none focus:border-[#E11D2E]"
            />
            <p className="text-[11px] text-[#6B7280] mt-1">
              Preview: {formatINR(Number(emergencyFundTarget) || 0)}
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-white hover:bg-[#F8F9FA] border border-[#ECEEF2] text-xs font-semibold text-[#111827]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E11D2E] hover:bg-[#C81E2B] disabled:opacity-50 text-white font-semibold text-xs transition-colors"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              {saving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
