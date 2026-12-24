import React from 'react';

export default function StatCard({ title, value, subtext, icon: Icon, tone = 'neutral', badge }) {
  const toneMap = {
    emerald: {
      card: 'bg-rp-surface border-rp-border shadow-soft',
      iconBg: 'bg-rp-sage text-[#789474] border-rp-border',
      badge: 'bg-rp-sage text-rp-green border-rp-border',
      title: 'text-rp-muted',
      value: 'text-rp-text',
      sub: 'text-rp-muted',
    },
    gold: {
      card: 'bg-rp-surface border-rp-border shadow-soft',
      iconBg: 'bg-rp-sand text-[#C69A3A] border-[#C69A3A]/30',
      badge: 'bg-rp-sand text-[#C69A3A] border-[#C69A3A]/30',
      title: 'text-rp-muted',
      value: 'text-rp-text',
      sub: 'text-rp-muted',
    },
    rose: {
      card: 'bg-rp-blush border-[#A95A42]/35 shadow-soft',
      iconBg: 'bg-rp-surface text-[#A95A42] border-[#A95A42]/30',
      badge: 'bg-[#A95A42] text-white border-[#A95A42]',
      title: 'text-[#A95A42]',
      value: 'text-rp-text',
      sub: 'text-rp-muted',
    },
    forest: {
      card: 'bg-gradient-to-br from-[#112D1F] to-[#1A3627] border-[#25412E] shadow-hero',
      iconBg: 'bg-[#25412E] text-[#C69A3A] border-[#C69A3A]/40',
      badge: 'bg-[#C69A3A] text-white border-[#C69A3A]',
      title: 'text-[#E8ECDF]/80',
      value: 'text-white',
      sub: 'text-[#E8ECDF]/80',
    },
    neutral: {
      card: 'bg-rp-surface border-rp-border shadow-soft',
      iconBg: 'bg-rp-sand text-[#112D1F] dark:text-[#C69A3A] border-rp-border',
      badge: 'bg-rp-sand text-rp-text border-rp-border',
      title: 'text-rp-muted',
      value: 'text-rp-text',
      sub: 'text-rp-muted',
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
          <div className={`p-2.5 rounded-xl border shrink-0 ${styles.iconBg}`}>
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
