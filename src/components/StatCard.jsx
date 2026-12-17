import React from 'react';

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  tone = 'emerald', // 'emerald' | 'amber' | 'rose' | 'slate'
  badge,
}) {
  const toneMap = {
    emerald: {
      iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
    amber: {
      iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    },
    rose: {
      iconBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    },
    slate: {
      iconBg: 'bg-slate-700/40 text-slate-300 border-slate-600/30',
      badge: 'bg-slate-800 text-slate-300 border-slate-700',
    },
  };

  const styles = toneMap[tone] || toneMap.emerald;

  return (
    <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 hover:border-slate-700/90 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-2xl font-bold tracking-tight text-slate-50">{value}</p>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl border ${styles.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtext || badge) && (
        <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-400 truncate">{subtext}</span>
          {badge && (
            <span className={`shrink-0 px-2 py-0.5 rounded-full border font-medium ${styles.badge}`}>
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
