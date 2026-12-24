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
      card: 'bg-[#111528] border-white/[0.08] shadow-soft',
      iconBg: 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/30',
      badge: 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/30',
      title: 'text-[#94A3B8]',
      value: 'text-white',
      sub: 'text-[#94A3B8]',
    },
    amber: {
      card: 'bg-[#111528] border-white/[0.08] shadow-soft',
      iconBg: 'bg-[#FACC15]/15 text-[#FACC15] border-[#FACC15]/30',
      badge: 'bg-[#FACC15]/15 text-[#FACC15] border-[#FACC15]/30',
      title: 'text-[#94A3B8]',
      value: 'text-white',
      sub: 'text-[#94A3B8]',
    },
    rose: {
      card: 'bg-[#111528] border-white/[0.08] shadow-soft',
      iconBg: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
      badge: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
      title: 'text-[#94A3B8]',
      value: 'text-white',
      sub: 'text-[#94A3B8]',
    },
    indigo: {
      card: 'bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] border-white/15 shadow-hero',
      iconBg: 'bg-white/15 text-white border-white/25',
      badge: 'bg-white/20 text-white border-white/25',
      title: 'text-white/80',
      value: 'text-white',
      sub: 'text-white/80',
    },
    neutral: {
      card: 'bg-[#111528] border-white/[0.08] shadow-soft',
      iconBg: 'bg-[#1E2542] text-white border-white/[0.08]',
      badge: 'bg-[#161B33] text-white border-white/[0.08]',
      title: 'text-[#94A3B8]',
      value: 'text-white',
      sub: 'text-[#94A3B8]',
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
