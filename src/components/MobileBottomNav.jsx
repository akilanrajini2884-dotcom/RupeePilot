import React from 'react';
import { NAV_ITEMS } from './Sidebar';

export default function MobileBottomNav({ activePage, onSelectPage }) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#ECEEF2] px-2 py-1.5 shadow-[0_-6px_20px_-8px_rgba(17,24,39,0.08)]"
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
              className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition-colors ${
                isActive ? 'text-[#E11D2E]' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <span
                className={`p-1.5 rounded-xl transition-colors ${
                  isActive ? 'bg-[#FEF2F2]' : 'bg-transparent'
                }`}
              >
                <Icon className="w-5 h-5 stroke-[1.8]" />
              </span>
              <span className={`text-[10px] mt-0.5 ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.shortLabel || item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
