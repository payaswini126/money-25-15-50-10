import React from 'react';
import {
  Sparkles,
  LayoutGrid,
  TrendingUp,
  ShieldCheck,
  Home,
  Heart,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { CurrencyCode, TabId } from '../types';
import { CURRENCY_META } from '../utils/finance';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  onOpenCoach: () => void;
  onOpenHowItWorks: () => void;
  coolingCount: number;
}

const TABS: { id: TabId; label: string; short: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'growth', label: 'Growth 25%', short: '25%', icon: <TrendingUp className="w-4 h-4" /> },
  { id: 'stability', label: 'Stability 15%', short: '15%', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'essentials', label: 'Essentials 50%', short: '50%', icon: <Home className="w-4 h-4" /> },
  { id: 'joy', label: 'Joy Jar 10%', short: '10%', icon: <Heart className="w-4 h-4" /> },
  { id: 'gate', label: '7-Day Gate', short: 'Gate', icon: <Clock className="w-4 h-4" /> },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  currency,
  onChangeCurrency,
  onOpenCoach,
  onOpenHowItWorks,
  coolingCount,
}) => {
  return (
    <header className="sticky top-0 z-30 pt-3 pb-2 px-4 sm:px-6 bg-[#F6F7F9]/85 backdrop-blur-md">
      <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-2.5 group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-2xl bg-[#111315] flex items-center justify-center shadow-sm">
            <div className="grid grid-cols-2 gap-1">
              <span className="w-2 h-2 rounded-full bg-[#DFF47A]" />
              <span className="w-2 h-2 rounded-full bg-[#DCD6FA]" />
              <span className="w-2 h-2 rounded-full bg-[#F9E784]" />
              <span className="w-2 h-2 rounded-full bg-[#D4EFE0]" />
            </div>
          </div>
          <div className="text-left leading-tight">
            <div className="font-display font-bold text-[15px] tracking-tight text-[#111315]">
              25·15·50·10
            </div>
            <div className="text-[11px] font-medium text-[#6B7280]">Money Like The 1%</div>
          </div>
        </button>

        {/* Center Floating Pill Nav */}
        <nav className="order-3 xl:order-2 w-full xl:w-auto overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 p-1.5 bg-white border border-[#ECEEF2] rounded-full shadow-[0_2px_10px_rgba(17,19,21,0.04)]">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onSelectTab(t.id)}
                  className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#111315] text-white shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111315] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {t.icon}
                  <span className="hidden sm:inline">{t.label}</span>
                  <span className="sm:hidden">{t.short}</span>
                  {t.id === 'gate' && coolingCount > 0 && (
                    <span
                      className={`ml-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-[#DFF47A] text-[#111315]' : 'bg-[#F9E784] text-[#111315]'
                      }`}
                    >
                      {coolingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right Controls: How It Works + Currency + Assistant */}
        <div className="order-2 xl:order-3 flex items-center gap-2">
          <button
            onClick={onOpenHowItWorks}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#ECEEF2] text-[#111315] text-xs font-semibold hover:bg-[#F3F4F6] transition cursor-pointer shadow-[0_2px_8px_rgba(17,19,21,0.03)]"
            title="Learn how the 25/15/50/10 app works"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#5B4CE2]" />
            <span className="hidden sm:inline">How It Works</span>
          </button>

          <div className="inline-flex items-center bg-white border border-[#ECEEF2] rounded-full p-1 shadow-[0_2px_8px_rgba(17,19,21,0.03)]">
            {(['INR', 'USD', 'GBP', 'EUR'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                onClick={() => onChangeCurrency(code)}
                className={`px-2 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                  currency === code
                    ? 'bg-[#111315] text-white'
                    : 'text-[#6B7280] hover:text-[#111315]'
                }`}
              >
                {CURRENCY_META[code].symbol}
              </button>
            ))}
          </div>

          <button
            onClick={onOpenCoach}
            className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-[#111315] text-white text-[13px] font-semibold shadow-sm hover:bg-[#1E2226] transition cursor-pointer"
          >
            <span className="w-6 h-6 rounded-full bg-[#DFF47A] text-[#111315] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="hidden sm:inline">+ Assistant</span>
          </button>
        </div>
      </div>
    </header>
  );
};
