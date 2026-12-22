import React from 'react';
import { Info, X, TrendingUp, ShieldCheck, Home, Heart, CalendarCheck, Sparkles } from 'lucide-react';

interface HelpStripProps {
  text: string;
  tone?: 'neutral' | 'dark' | 'lime' | 'lavender' | 'yellow' | 'mint';
  className?: string;
}

export const HelpStrip: React.FC<HelpStripProps> = ({ text, tone = 'neutral', className = '' }) => {
  const toneStyles: Record<NonNullable<HelpStripProps['tone']>, string> = {
    neutral: 'bg-[#F6F7F9] border-[#ECEEF2] text-[#4B5563]',
    dark: 'bg-white/10 border-white/15 text-white/85',
    lime: 'bg-white/75 border-[#D8ED6E] text-[#2E380E]',
    lavender: 'bg-white/75 border-[#DCD6FA] text-[#2E2759]',
    yellow: 'bg-white/75 border-[#F2E07A] text-[#4A3D0A]',
    mint: 'bg-white/75 border-[#CBEAD7] text-[#19402D]',
  };

  return (
    <div
      className={`flex items-start gap-2 px-3 py-2 rounded-2xl border text-[11.5px] leading-relaxed ${toneStyles[tone]} ${className}`}
    >
      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-75" />
      <span>
        <strong className="font-semibold">How to use:</strong> {text}
      </span>
    </div>
  );
};

export const HowItWorksModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-[28px] p-6 sm:p-7 shadow-2xl border border-[#ECEEF2] my-8">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315] text-[#DFF47A] text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" /> QUICK BEGINNER GUIDE
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#111315] mt-2">
              How the 25 / 15 / 50 / 10 Rule Works
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Every time money enters your account, split it into 4 clear buckets so you build wealth automatically without feeling deprived.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3F4F6] text-[#4B5563] cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Simple Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <div className="p-4 rounded-2xl bg-[#E8F896]/70 border border-[#D8ED6E]">
            <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#111315]">
              <TrendingUp className="w-4 h-4" /> 1. 25% Growth (Builds Wealth)
            </div>
            <p className="text-xs text-[#2E380E] mt-1 leading-relaxed">
              Invest this first into Index Funds, REITs, or High-Income Skills so your money works for you in the background.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#E5E0FC]/75 border border-[#D5CDFA]">
            <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#111315]">
              <ShieldCheck className="w-4 h-4" /> 2. 15% Stability (Safety Net)
            </div>
            <p className="text-xs text-[#2D2457] mt-1 leading-relaxed">
              Save until you have 5 months of basic living costs in a zero-risk, instant-access HYSA or liquid fund. Once full, overflow it into Growth or Joy!
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FCEFA8]/75 border border-[#F2E07A]">
            <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#111315]">
              <Home className="w-4 h-4" /> 3. 50% Essentials (Core Needs)
            </div>
            <p className="text-xs text-[#4A3D0A] mt-1 leading-relaxed">
              Rent, groceries, utilities, transport &amp; insurance. Keep housing ≤25% of income, cancel unused subscriptions, and run tempting buys through the 7-Day Gate.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#E2F5EA]/85 border border-[#CBEAD7]">
            <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#111315]">
              <Heart className="w-4 h-4" /> 4. 10% Joy Jar (Guilt-Free Fun)
            </div>
            <p className="text-xs text-[#19402D] mt-1 leading-relaxed">
              Vacations, hobbies, nights out, and gifts for loved ones. Spend it with zero guilt—just never borrow from the other 3 buckets when it hits zero!
            </p>
          </div>
        </div>

        {/* Routine Cheat Sheet */}
        <div className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] space-y-2.5">
          <div className="flex items-center gap-1.5 font-display font-extrabold text-xs uppercase tracking-wider text-[#111315]">
            <CalendarCheck className="w-4 h-4" /> Your Simple Routine Cheat Sheet
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white border border-[#ECEEF2]">
              <div className="font-bold text-[#111315] mb-1">💸 On Payday</div>
              <p className="text-[#4B5563] leading-relaxed">
                Enter your income in the <strong>Live Paycheck Auto-Splitter</strong> and click <em>Split &amp; Log</em>. All 4 buckets update instantly.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#ECEEF2]">
              <div className="font-bold text-[#111315] mb-1">☀️ Daily (10 Seconds)</div>
              <p className="text-[#4B5563] leading-relaxed">
                Log any expense, drop impulse wants into the <strong>7-Day Gate</strong>, and tap <em>Check In Today</em> to keep your green streak alive.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#ECEEF2]">
              <div className="font-bold text-[#111315] mb-1">🗓️ Monthly</div>
              <p className="text-[#4B5563] leading-relaxed">
                Audit subscriptions for leaks, check your 5-month Stability runway, and ask the <strong>+ Assistant</strong> bot for a <em>Money Health Check</em>.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-full bg-[#111315] text-white text-xs font-bold hover:bg-[#23272B] transition cursor-pointer"
          >
            Got it, let&apos;s explore!
          </button>
        </div>
      </div>
    </div>
  );
};
