import React from 'react';
import { NAV_ITEMS } from './Sidebar';

export default function MobileBottomNav({ activePage, onSelectPage }) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#0B0E1D]/85 backdrop-blur-xl border-t border-white/[0.08] px-2 py-2 shadow-[0_-10px_30px_-10px_rgba(0,0,0,0.75)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              aria-label={item.label}
              className={`flex flex-col items-center justify-center py-1 rounded-2xl transition-colors ${
                isActive ? 'text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <span
                className={`p-1.5 rounded-full transition-all ${
                  isActive
                    ? 'bg-[#5264FF] text-white shadow-[0_0_16px_rgba(82,100,255,0.55)]'
                    : 'bg-transparent'
                }`}
              >
                <Icon className="w-5 h-5 stroke-[1.8]" />
              </span>
              <span
                className={`text-[10px] mt-0.5 ${
                  isActive ? 'font-bold text-[#6B7AFF]' : 'font-medium'
                }`}
              >
                {item.shortLabel || item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
