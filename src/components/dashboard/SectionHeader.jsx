import React from 'react';

export default function SectionHeader({ title, subtitle, action, id }) {
  return (
    <div className="flex items-end justify-between gap-3 px-1">
      <div className="min-w-0">
        <h2 id={id} className="text-base font-bold text-rp-text text-balance">
          {title}
        </h2>
        {subtitle && <p className="text-xs text-rp-muted mt-0.5 text-pretty">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PillButton({ children, onClick, variant = 'outline', icon: Icon }) {
  const variants = {
    outline: 'bg-rp-surface border border-rp-border text-rp-text hover:bg-rp-sand hover:border-rp-borderStrong',
    gold: 'bg-[#C69A3A] hover:bg-[#A87F29] text-white shadow-gold',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rp-focus inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${variants[variant]}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
      {children}
    </button>
  );
}
