import React from 'react';
import { NAV_ITEMS } from './Sidebar';

export default function MobileBottomNav({ activePage, onSelectPage }) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 lg:hidden">
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1.5 px-2.5 py-2 rounded-full bg-white/95 backdrop-blur-md border border-[#E8EFE8] shadow-pill"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                isActive
                  ? 'bg-[#111111] text-white shadow-sm scale-105'
                  : 'text-[#6B7280] hover:text-[#111111] hover:bg-[#F2F9F1]'
              }`}
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
