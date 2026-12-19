import React from 'react';
import {
  LayoutDashboard,
  ReceiptIndianRupee,
  SlidersHorizontal,
  BotMessageSquare,
  Target,
  IndianRupee,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses & UPI', shortLabel: 'Expenses', icon: ReceiptIndianRupee },
  { id: 'simulator', label: 'What-If Simulator', shortLabel: 'Simulator', icon: SlidersHorizontal },
  { id: 'chat', label: 'AI Agent Chat', shortLabel: 'Buddy AI', icon: BotMessageSquare },
  { id: 'goals', label: 'Goals', shortLabel: 'Goals', icon: Target },
];

export default function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
  txnCount,
  goalCount,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-[#ECEEF2] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px' }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#ECEEF2]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E11D2E] to-[#C81E2B] flex items-center justify-center text-white shadow-pill">
              <IndianRupee className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#111827] leading-none">
                RupeePilot
              </h1>
              <p className="text-[11px] text-[#6B7280] mt-1 font-medium">
                AI Wealth &amp; UPI Agent
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-full text-[#6B7280] hover:text-[#111827] hover:bg-[#F8F9FA]"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const countBadge =
              item.id === 'expenses' && txnCount > 0
                ? String(txnCount)
                : item.id === 'goals' && goalCount > 0
                ? String(goalCount)
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-[#E11D2E] text-white shadow-pill'
                    : 'text-[#6B7280] hover:text-[#E11D2E] hover:bg-[#FEF2F2]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#6B7280]'}`} />
                  {item.label}
                </span>
                {countBadge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F8F9FA] text-[#111827] border border-[#ECEEF2]'
                    }`}
                  >
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
