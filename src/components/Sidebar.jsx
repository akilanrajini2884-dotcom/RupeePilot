import React from 'react';
import {
  LayoutDashboard,
  ReceiptIndianRupee,
  SlidersHorizontal,
  BotMessageSquare,
  Target,
  IndianRupee,
  ShieldCheck,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../api/client';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses & UPI', icon: ReceiptIndianRupee },
  { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
  { id: 'chat', label: 'AI Agent Chat', icon: BotMessageSquare },
  { id: 'goals', label: 'Goals', icon: Target },
];

export default function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
  txnCount,
  goalCount,
  backendOnline,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white/90 backdrop-blur-md border-r border-[#E8EFE8] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px' }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#E8EFE8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFF475] to-[#FFEF63] border border-[#F3E24E] flex items-center justify-center text-[#111111] shadow-sm">
              <IndianRupee className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#111111] leading-none">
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
            className="lg:hidden p-1.5 rounded-full text-[#6B7280] hover:text-[#111111] hover:bg-[#F2F9F1]"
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
                    ? 'bg-[#111111] text-white shadow-soft'
                    : 'text-[#6B7280] hover:text-[#111111] hover:bg-[#F2F9F1]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#FFF475]' : 'text-[#6B7280]'}`} />
                  {item.label}
                </span>
                {countBadge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'bg-[#F2F9F1] text-[#111111] border border-[#E8EFE8]'
                    }`}
                  >
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Backend Status Footer */}
        <div className="p-4 border-t border-[#E8EFE8]">
          <div className="rounded-2xl bg-[#F2F9F1] border border-[#E8EFE8] p-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#111111]">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                Backend API
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold ${
                  backendOnline ? 'text-[#16A34A]' : 'text-[#D97706]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendOnline ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                  }`}
                />
                {backendOnline ? 'Live' : 'Offline'}
              </span>
            </div>
            <p className="text-[11px] text-[#6B7280] truncate" title={API_BASE_URL}>
              {API_BASE_URL.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
