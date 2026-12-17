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
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#111827] border-r border-slate-800/90 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px' }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-50 leading-none">
                RupeePilot
              </h1>
              <p className="text-[11px] text-slate-400 mt-1">AI Wealth &amp; UPI Agent</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Planning Workspace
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
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shadow-sm'
                    : 'text-slate-300 hover:text-slate-50 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {countBadge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Backend Status Footer */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="rounded-xl bg-[#0B0F19] border border-slate-800 p-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Backend API
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  backendOnline ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {backendOnline ? 'Connected' : 'Offline'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate" title={API_BASE_URL}>
              {API_BASE_URL.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
