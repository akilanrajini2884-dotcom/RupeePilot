import React from 'react';
import { AlertTriangle, RefreshCw, WifiOff, Loader2 } from 'lucide-react';
import { API_BASE_URL } from '../api/client';

export function LoadingState({ label = 'Loading your RupeePilot data...' }) {
  return (
    <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-rp-sage border border-rp-border flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[#112D1F] dark:text-[#C69A3A] animate-spin" />
      </div>
      <p className="text-sm font-semibold text-rp-text">{label}</p>
      <p className="text-xs text-rp-muted">Syncing your private account</p>
    </div>
  );
}

export function ErrorBanner({ error, onRetry, compact = false }) {
  if (!error) return null;
  const isOffline = error?.isOffline;

  return (
    <div className="rounded-2xl border border-[#A95A42]/35 bg-rp-blush text-rp-text p-4 flex flex-wrap items-center justify-between gap-4 shadow-soft">
      <div className="flex items-start gap-3 min-w-0">
        {isOffline ? (
          <WifiOff className="w-5 h-5 text-rp-coral shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-rp-coral shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-rp-coral">
            {isOffline ? 'Backend Server Unreachable' : 'Request Issue'}
          </p>
          <p className="text-xs text-rp-text/85 mt-0.5">
            {error.message || 'Something went wrong while communicating with the backend.'}
          </p>
          {!compact && isOffline && (
            <p className="text-[11px] text-rp-muted mt-1">
              Configured API:{' '}
              <code className="px-1.5 py-0.5 rounded bg-rp-surface border border-rp-border text-rp-text">
                {API_BASE_URL}
              </code>
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#112D1F] hover:bg-[#1A3627] text-xs font-semibold text-white shrink-0 shadow-pill"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#C69A3A]" />
          Retry
        </button>
      )}
    </div>
  );
}
