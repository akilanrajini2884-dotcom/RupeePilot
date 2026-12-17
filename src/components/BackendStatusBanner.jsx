import React from 'react';
import { AlertTriangle, RefreshCw, WifiOff, Loader2 } from 'lucide-react';
import { API_BASE_URL } from '../api/client';

export function LoadingState({ label = 'Loading your RupeePilot data...' }) {
  return (
    <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-10 flex flex-col items-center justify-center text-center gap-3">
      <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
      <p className="text-sm font-medium text-slate-200">{label}</p>
      <p className="text-xs text-slate-400">Syncing with {API_BASE_URL}</p>
    </div>
  );
}

export function ErrorBanner({ error, onRetry, compact = false }) {
  if (!error) return null;

  const isOffline = error?.isOffline;

  return (
    <div
      className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
        isOffline
          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
          : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        {isOffline ? (
          <WifiOff className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold">
            {isOffline ? 'Backend Server Not Running' : 'API Request Issue'}
          </p>
          <p className="text-xs opacity-90 mt-0.5">
            {error.message || 'Something went wrong while communicating with the backend.'}
          </p>
          {!compact && isOffline && (
            <p className="text-[11px] opacity-80 mt-1">
              Expected Express API at <code className="px-1.5 py-0.5 rounded bg-black/30">{API_BASE_URL}</code>. Start your server and click Retry.
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-100 shrink-0 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
