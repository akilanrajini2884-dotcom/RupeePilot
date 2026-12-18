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
      card: 'bg-white border-[#E5EBF5] shadow-soft',
      iconBg: 'bg-[#ECFDF3] text-[#16A34A] border-[#D1FADF]',
      badge: 'bg-[#ECFDF3] text-[#16A34A] border-[#D1FADF]',
      title: 'text-[#64748B]',
      value: 'text-[#0F172A]',
      sub: 'text-[#64748B]',
    },
    amber: {
      card: 'bg-white border-[#E5EBF5] shadow-soft',
      iconBg: 'bg-[#EFF6FF] text-[#0A4BFF] border-[#DBEAFE]',
      badge: 'bg-[#EFF6FF] text-[#0A4BFF] border-[#DBEAFE]',
      title: 'text-[#64748B]',
      value: 'text-[#0F172A]',
      sub: 'text-[#64748B]',
    },
    rose: {
      card: 'bg-white border-[#E5EBF5] shadow-soft',
      iconBg: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
      badge: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
      title: 'text-[#64748B]',
      value: 'text-[#0F172A]',
      sub: 'text-[#64748B]',
    },
    blue: {
      card: 'bg-gradient-to-br from-[#0A4BFF] to-[#1E60FF] border-[#0A4BFF] shadow-soft',
      iconBg: 'bg-white/15 text-white border-white/20',
      badge: 'bg-white text-[#0A4BFF] border-white',
      title: 'text-white/80',
      value: 'text-white',
      sub: 'text-white/80',
    },
    neutral: {
      card: 'bg-white border-[#E5EBF5] shadow-soft',
      iconBg: 'bg-[#F4F7FC] text-[#0A4BFF] border-[#E5EBF5]',
      badge: 'bg-[#F4F7FC] text-[#0F172A] border-[#E5EBF5]',
      title: 'text-[#64748B]',
      value: 'text-[#0F172A]',
      sub: 'text-[#64748B]',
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
