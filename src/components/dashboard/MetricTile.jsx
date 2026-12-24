import React from 'react';

export default function MetricTile({ label, value, icon: Icon, valueClassName = 'text-rp-text', iconClassName, hint }) {
  return (
    <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="rp-eyebrow">{label}</p>
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconClassName}`}>
          <Icon className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <p className={`text-2xl font-extrabold tracking-tight tabular-nums ${valueClassName}`}>{value}</p>
        {hint && <p className="text-xs text-rp-muted">{hint}</p>}
      </div>
    </div>
  );
}
