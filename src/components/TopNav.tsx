import React from 'react';
import {
  Sparkles,
  Home,
  Layers,
  Clock,
  LineChart,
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

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
  { id: 'buckets', label: 'Buckets', icon: <Layers className="w-4 h-4" /> },
  { id: 'gate', label: '7-Day Gate', icon: <Clock className="w-4 h-4" /> },
  { id: 'market', label: 'Market & Stocks', icon: <LineChart className="w-4 h-4" /> },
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
    <header className="sticky top-0 z-30 pt-3.5 pb-2.5 px-4 sm:px-6 bg-[#F6F7F9]/90 backdrop-blur-md">
      <div className="max-w-[1260px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 cursor-pointer"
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
            <div className="text-[11px] font-medium text-[#6B7280]">Money System</div>
          </div>
        </button>

        {/* Center 4 Clean Pills */}
        <nav className="order-3 lg:order-2 w-full lg:w-auto overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 p-1.5 bg-white border border-[#ECEEF2] rounded-full shadow-[0_2px_10px_rgba(17,19,21,0.04)]">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onSelectTab(t.id)}
                  className={`relative flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#111315] text-white shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111315] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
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

        {/* Right Compact Controls */}
        <div className="order-2 lg:order-3 flex items-center gap-2">
          <select
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
            aria-label="Currency"
            className="px-3 py-1.5 rounded-full bg-white border border-[#ECEEF2] text-xs font-bold text-[#111315] cursor-pointer focus:outline-none shadow-[0_2px_8px_rgba(17,19,21,0.03)]"
          >
            {(['INR', 'USD', 'GBP', 'EUR'] as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_META[code].label}
              </option>
            ))}
          </select>

          <button
            onClick={onOpenHowItWorks}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#ECEEF2] text-[#111315] text-xs font-semibold hover:bg-[#F3F4F6] transition cursor-pointer"
            title="How the 25/15/50/10 rule works"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#5B4CE2]" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            onClick={onOpenCoach}
            className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-[#111315] text-white text-[13px] font-semibold shadow-sm hover:bg-[#1E2226] transition cursor-pointer"
          >
            <span className="w-6 h-6 rounded-full bg-[#DFF47A] text-[#111315] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span>+ Coach</span>
          </button>
        </div>
      </div>
    </header>
  );
};
