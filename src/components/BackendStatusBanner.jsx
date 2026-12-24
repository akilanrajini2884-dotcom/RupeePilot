import React from 'react';
import { AlertTriangle, RefreshCw, WifiOff, Loader2 } from 'lucide-react';
import { API_BASE_URL } from '../api/client';

export function LoadingState({ label = 'Loading your RupeePilot data...' }) {
  return (
    <div className="rounded-3xl bg-[#111528] border border-white/[0.08] shadow-soft p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[#5264FF]/20 border border-[#5264FF]/30 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[#6B7AFF] animate-spin" />
      </div>
      <p className="text-sm font-semibold text-white">{label}</p>
      <p className="text-xs text-[#94A3B8]">Syncing with your RupeePilot account</p>
    </div>
  );
}

export function ErrorBanner({ error, onRetry, compact = false }) {
  if (!error) return null;

  const isOffline = error?.isOffline;

  return (
    <div className="rounded-3xl border border-[#FB7185]/35 bg-[#FB7185]/10 text-white p-4 flex flex-wrap items-center justify-between gap-4 shadow-soft">
      <div className="flex items-start gap-3 min-w-0">
        {isOffline ? (
          <WifiOff className="w-5 h-5 text-[#FB7185] shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-[#FB7185] shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-white">
            {isOffline ? 'Backend Server Unreachable' : 'API Request Issue'}
          </p>
          <p className="text-xs text-[#CBD5E1] mt-0.5">
            {error.message || 'Something went wrong while communicating with the backend.'}
          </p>
          {!compact && isOffline && (
            <p className="text-[11px] text-[#94A3B8] mt-1">
              Configured API:{' '}
              <code className="px-1.5 py-0.5 rounded bg-[#161B33] border border-white/[0.1] text-white">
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
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-xs font-semibold text-white shrink-0 shadow-pill transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
