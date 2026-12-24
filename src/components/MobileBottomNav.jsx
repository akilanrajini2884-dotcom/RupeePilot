import React from 'react';
import {
  LayoutDashboard,
  ReceiptIndianRupee,
  BarChart3,
  BotMessageSquare,
  Menu,
} from 'lucide-react';

export default function MobileBottomNav({ activePage, onSelectPage, onOpenMore }) {
  const items = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: ReceiptIndianRupee },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'chat', label: 'Buddy', icon: BotMessageSquare },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden backdrop-blur-xl border-t border-rp-border px-2 py-1.5 shadow-[0_-8px_24px_-12px_rgba(17,45,31,0.18)]"
      style={{ backgroundColor: 'var(--rp-header-bg)' }}
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-2xl transition-colors ${
                isActive ? 'text-rp-text' : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              <span
                className={`p-1.5 rounded-full transition-all ${
                  isActive ? 'bg-[#112D1F] text-[#C69A3A] shadow-pill' : ''
                }`}
              >
                <Icon className="w-5 h-5 stroke-[1.8]" />
              </span>
              <span className={`text-[10px] mt-0.5 ${isActive ? 'font-bold text-[#C69A3A]' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMore}
          className="flex flex-col items-center justify-center py-1 rounded-2xl text-rp-muted hover:text-rp-text"
        >
          <span className="p-1.5 rounded-full">
            <Menu className="w-5 h-5 stroke-[1.8]" />
          </span>
          <span className="text-[10px] mt-0.5 font-medium">More</span>
        </button>
      </div>
    </nav>
  );
}
