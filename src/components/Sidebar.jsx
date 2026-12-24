import React from 'react';
import {
  LayoutDashboard,
  ReceiptIndianRupee,
  BarChart3,
  Target,
  CalendarClock,
  SlidersHorizontal,
  BotMessageSquare,
  Users,
  Trophy,
  UserCircle,
  IndianRupee,
  LogOut,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const NAV_ITEMS = [
  { id: 'dashboard', labelKey: 'nav_dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, group: 'Core' },
  { id: 'expenses', labelKey: 'nav_expenses', label: 'Expenses & UPI', shortLabel: 'Expenses', icon: ReceiptIndianRupee, group: 'Core' },
  { id: 'analytics', labelKey: 'nav_analytics', label: '12M Analytics', shortLabel: 'Analytics', icon: BarChart3, group: 'Core' },
  { id: 'savings', labelKey: 'nav_savings', label: 'Life Savings', shortLabel: 'Savings', icon: Target, group: 'Core' },
  { id: 'autopay', labelKey: 'nav_autopay', label: 'Autopay', shortLabel: 'Autopay', icon: CalendarClock, group: 'Tools' },
  { id: 'simulator', labelKey: 'nav_simulator', label: 'What-If Simulator', shortLabel: 'Simulator', icon: SlidersHorizontal, group: 'Tools' },
  { id: 'chat', labelKey: 'nav_chat', label: 'Buddy AI', shortLabel: 'Buddy', icon: BotMessageSquare, group: 'Tools' },
  { id: 'community', labelKey: 'nav_community', label: 'Community', shortLabel: 'Social', icon: Users, group: 'Social' },
  { id: 'rewards', labelKey: 'nav_rewards', label: 'Rewards & Blend', shortLabel: 'Rewards', icon: Trophy, group: 'Social' },
  { id: 'profile', labelKey: 'nav_profile', label: 'Profile', shortLabel: 'Profile', icon: UserCircle, group: 'Social' },
];

export default function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
  txnCount,
  goalCount,
  onLogout,
}) {
  const { t } = useLanguage();
  const groups = ['Core', 'Tools', 'Social'];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#112D1F]/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#25412E] text-[#FEF8F5] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px', backgroundColor: 'var(--rp-sidebar-bg)' }}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#25412E]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C69A3A] flex items-center justify-center text-white shadow-gold">
              <IndianRupee className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white leading-none">
                RupeePilot
              </h1>
              <p className="text-[11px] text-[#E8ECDF]/75 mt-1 font-medium">
                AI Wealth &amp; UPI Partner
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-full text-[#E8ECDF]/80 hover:text-white hover:bg-[#25412E]"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
          {groups.map((grp) => (
            <div key={grp} className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#789474]">
                {grp}
              </p>
              {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                const countBadge =
                  item.id === 'expenses' && txnCount > 0
                    ? String(txnCount)
                    : item.id === 'savings' && goalCount > 0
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
                    className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-[#25412E] text-white border border-[#C69A3A]/50 shadow-sm'
                        : 'text-[#E8ECDF]/80 hover:text-white hover:bg-[#1A3627]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C69A3A]' : 'text-[#789474]'}`} />
                      <span className="truncate">{t(item.labelKey, item.label)}</span>
                    </span>
                    {countBadge && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          isActive
                            ? 'bg-[#C69A3A] text-white'
                            : 'bg-[#1A3627] text-[#E8ECDF] border border-[#25412E]'
                        }`}
                      >
                        {countBadge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#25412E]">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A3627] hover:bg-[#A95A42] border border-[#25412E] text-xs font-bold text-[#E8ECDF] hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t('logout', 'Log Out')}
          </button>
        </div>
      </aside>
    </>
  );
}
