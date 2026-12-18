import React from 'react';

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  tone = 'neutral', // 'emerald' | 'amber' | 'rose' | 'neutral' | 'yellow' | 'dark'
  badge,
}) {
  const toneMap = {
    emerald: {
      card: 'bg-white border-[#E8EFE8] shadow-soft',
      iconBg: 'bg-[#ECFDF3] text-[#16A34A] border-[#D1FADF]',
      badge: 'bg-[#ECFDF3] text-[#16A34A] border-[#D1FADF]',
      title: 'text-[#6B7280]',
      value: 'text-[#111111]',
      sub: 'text-[#6B7280]',
    },
    amber: {
      card: 'bg-white border-[#E8EFE8] shadow-soft',
      iconBg: 'bg-[#FEF9C3] text-[#B45309] border-[#FDE68A]',
      badge: 'bg-[#FEF9C3] text-[#B45309] border-[#FDE68A]',
      title: 'text-[#6B7280]',
      value: 'text-[#111111]',
      sub: 'text-[#6B7280]',
    },
    rose: {
      card: 'bg-white border-[#E8EFE8] shadow-soft',
      iconBg: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
      badge: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
      title: 'text-[#6B7280]',
      value: 'text-[#111111]',
      sub: 'text-[#6B7280]',
    },
    yellow: {
      card: 'bg-gradient-to-br from-[#FFF475] to-[#FFEF63] border-[#F3E24E] shadow-soft',
      iconBg: 'bg-[#111111]/10 text-[#111111] border-[#111111]/10',
      badge: 'bg-[#111111] text-white border-[#111111]',
      title: 'text-[#111111]/75',
      value: 'text-[#111111]',
      sub: 'text-[#111111]/75',
    },
    dark: {
      card: 'bg-[#111111] border-[#111111] shadow-soft',
      iconBg: 'bg-white/10 text-white border-white/15',
      badge: 'bg-white/15 text-white border-white/20',
      title: 'text-neutral-400',
      value: 'text-white',
      sub: 'text-neutral-400',
    },
    neutral: {
      card: 'bg-white border-[#E8EFE8] shadow-soft',
      iconBg: 'bg-[#F2F9F1] text-[#111111] border-[#E8EFE8]',
      badge: 'bg-[#F2F9F1] text-[#111111] border-[#E8EFE8]',
      title: 'text-[#6B7280]',
      value: 'text-[#111111]',
      sub: 'text-[#6B7280]',
    },
  };

  const styles = toneMap[tone] || toneMap.neutral;

  return (
    <div className={`rounded-3xl border p-5 transition-all hover:-translate-y-0.5 ${styles.card}`}>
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
