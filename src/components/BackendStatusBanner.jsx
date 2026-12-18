import React from 'react';
import { AlertTriangle, RefreshCw, WifiOff, Loader2 } from 'lucide-react';
import { API_BASE_URL } from '../api/client';

export function LoadingState({ label = 'Loading your RupeePilot data...' }) {
  return (
    <div className="rounded-3xl bg-white border border-[#E5EBF5] shadow-soft p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[#0A4BFF] animate-spin" />
      </div>
      <p className="text-sm font-semibold text-[#0F172A]">{label}</p>
      <p className="text-xs text-[#64748B]">Syncing with your RupeePilot account</p>
    </div>
  );
}

export function ErrorBanner({ error, onRetry, compact = false }) {
  if (!error) return null;

  const isOffline = error?.isOffline;

  return (
    <div
      className={`rounded-3xl border p-4 flex flex-wrap items-center justify-between gap-4 shadow-soft ${
        isOffline
          ? 'bg-[#EFF6FF] border-[#DBEAFE] text-[#0F172A]'
          : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        {isOffline ? (
          <WifiOff className="w-5 h-5 text-[#0A4BFF] shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold">
            {isOffline ? 'Backend Server Unreachable' : 'API Request Issue'}
          </p>
          <p className="text-xs opacity-85 mt-0.5">
            {error.message || 'Something went wrong while communicating with the backend.'}
          </p>
          {!compact && isOffline && (
            <p className="text-[11px] text-[#64748B] mt-1">
              Configured API: <code className="px-1.5 py-0.5 rounded bg-white border border-[#E5EBF5]">{API_BASE_URL}</code>
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0A4BFF] hover:bg-[#003BE0] text-xs font-semibold text-white shrink-0 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
