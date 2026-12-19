import React from 'react';

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  tone = 'neutral',
  badge,
}) {
  const toneMap = {
    emerald: {
      card: 'bg-white border-[#ECEEF2] shadow-soft',
      iconBg: 'bg-[#ECFDF3] text-[#16A34A] border-[#BBF7D0]',
      badge: 'bg-[#ECFDF3] text-[#16A34A] border-[#BBF7D0]',
      title: 'text-[#6B7280]',
      value: 'text-[#111827]',
      sub: 'text-[#6B7280]',
    },
    amber: {
      card: 'bg-white border-[#ECEEF2] shadow-soft',
      iconBg: 'bg-[#FEF2F2] text-[#E11D2E] border-[#FECACA]',
      badge: 'bg-[#FEF2F2] text-[#E11D2E] border-[#FECACA]',
      title: 'text-[#6B7280]',
      value: 'text-[#111827]',
      sub: 'text-[#6B7280]',
    },
    rose: {
      card: 'bg-white border-[#ECEEF2] shadow-soft',
      iconBg: 'bg-[#FEF2F2] text-[#E11D2E] border-[#FECACA]',
      badge: 'bg-[#FEF2F2] text-[#E11D2E] border-[#FECACA]',
      title: 'text-[#6B7280]',
      value: 'text-[#111827]',
      sub: 'text-[#6B7280]',
    },
    red: {
      card: 'bg-gradient-to-br from-[#E11D2E] to-[#C81E2B] border-[#E11D2E] shadow-pill',
      iconBg: 'bg-white/15 text-white border-white/25',
      badge: 'bg-[#22C55E] text-white border-[#22C55E]',
      title: 'text-white/80',
      value: 'text-white',
      sub: 'text-white/80',
    },
    neutral: {
      card: 'bg-white border-[#ECEEF2] shadow-soft',
      iconBg: 'bg-[#F8F9FA] text-[#E11D2E] border-[#ECEEF2]',
      badge: 'bg-[#F8F9FA] text-[#111827] border-[#ECEEF2]',
      title: 'text-[#6B7280]',
      value: 'text-[#111827]',
      sub: 'text-[#6B7280]',
    },
  };

  const styles = toneMap[tone] || toneMap.neutral;

  return (
    <div className={`rounded-2xl border p-5 transition-all hover:-translate-y-0.5 ${styles.card}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className={`text-xs font-medium tracking-wide ${styles.title}`}>{title}</p>
          <p className={`text-2xl font-bold tracking-tight ${styles.value}`}>{value}</p>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-2xl border shrink-0 ${styles.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtext || badge) && (
        <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
          <span className={`truncate ${styles.sub}`}>{subtext}</span>
          {badge && (
            <span className={`shrink-0 px-2.5 py-0.5 rounded-full border font-semibold text-[11px] ${styles.badge}`}>
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
