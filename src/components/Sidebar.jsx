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
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#0B0E1D]/95 backdrop-blur-xl border-r border-white/[0.08] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px' }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] flex items-center justify-center text-white shadow-pill">
              <IndianRupee className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white leading-none">
                RupeePilot
              </h1>
              <p className="text-[11px] text-[#94A3B8] mt-1 font-medium">
                AI Wealth &amp; UPI Agent
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-full text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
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
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-full text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-[#5264FF] text-white shadow-pill'
                    : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#94A3B8]'}`} />
                  {item.label}
                </span>
                {countBadge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#161B33] text-[#94A3B8] border border-white/[0.08]'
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
