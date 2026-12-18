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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-[#E5EBF5] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px' }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#E5EBF5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0A4BFF] to-[#1E60FF] flex items-center justify-center text-white shadow-soft">
              <IndianRupee className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#0F172A] leading-none">
                RupeePilot
              </h1>
              <p className="text-[11px] text-[#64748B] mt-1 font-medium">
                AI Wealth &amp; UPI Agent
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-full text-[#64748B] hover:text-[#0F172A] hover:bg-[#F4F7FC]"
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
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-[#0A4BFF] text-white shadow-pill'
                    : 'text-[#64748B] hover:text-[#0A4BFF] hover:bg-[#EFF6FF]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
                  {item.label}
                </span>
                {countBadge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F4F7FC] text-[#0F172A] border border-[#E5EBF5]'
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
