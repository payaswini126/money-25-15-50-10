import React, { useState, useRef } from 'react';
import {
  ArrowUpRight,
  Plus,
  Sparkles,
  CheckCircle2,
  Flame,
  Download,
  Upload,
  RotateCcw,
  Wallet,
  TrendingUp,
  ShieldCheck,
  Home,
  Heart,
  Send,
  AlertCircle,
  Clock,
  Gift,
} from 'lucide-react';
import { AppState, TabId } from '../types';
import {
  computeMetrics,
  computeSplit,
  formatCurrency,
  getDaysInQueue,
} from '../utils/finance';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (tab: TabId) => void;
  onOpenPaycheckModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenFreshModal: () => void;
  onQuickLogPaycheck: (amount: number, source: string) => void;
  onCheckInToday: () => void;
  onAskCoach: (question: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

const MINI_BARS = [
  [35, 52, 48, 70, 62, 85, 95],
  [40, 48, 60, 55, 74, 82, 92],
  [30, 45, 58, 64, 72, 78, 86],
  [70, 64, 58, 62, 54, 48, 45],
  [35, 55, 42, 68, 52, 74, 65],
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onOpenPaycheckModal,
  onOpenExpenseModal,
  onOpenFreshModal,
  onQuickLogPaycheck,
  onCheckInToday,
  onAskCoach,
  onExportJson,
  onImportJson,
}) => {
  const m = computeMetrics(state);
  const fmt = (n: number, compact = false) => formatCurrency(n, state.currency, compact);

  const [splitInput, setSplitInput] = useState(String(state.monthlyIncome));
  const [splitSource, setSplitSource] = useState('Monthly Salary');
  const [coachInput, setCoachInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedSplitAmount = Math.max(0, Number(splitInput) || 0);
  const previewSplit = computeSplit(parsedSplitAmount, state);

  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = (state.disciplineLog[todayKey] || 0) >= 3;

  // Build 12 weeks (84 days) for heatmap
  const heatmapDays: { key: string; level: number }[] = [];
  for (let i = 83; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    heatmapDays.push({ key, level: state.disciplineLog[key] || 0 });
  }

  const heatColor = (lvl: number) => {
    if (lvl <= 0) return 'bg-[#EEF1F5]';
    if (lvl === 1) return 'bg-[#EDF9B5]';
    if (lvl === 2) return 'bg-[#DFF47A]';
    if (lvl === 3) return 'bg-[#C4E94B]';
    return 'bg-[#94C91A]';
  };

  // Dynamic coming-up items
  const readyGateItems = m.coolingItems.filter((g) => getDaysInQueue(g) >= 7);
  const upcomingOccasions = state.occasions.filter((o) => !o.gifted).slice(0, 2);

  // Dynamic coach tip
  const dynamicTip =
    m.activePromisesTotal > 0
      ? `You have an active Replacement Promise of ${fmt(m.activePromisesTotal)} due back to Stability — top it up on your next paycheck!`
      : m.activeLeaks.length > 0
      ? `You can reclaim ${fmt(m.activeLeakMonthly * 12)}/yr by cancelling ${m.activeLeaks.length} unused subscription leak(s) in Essentials.`
      : m.stabilityFundedPct >= 100
      ? `Your 5-month Stability Vault is 100% funded! Your 15% now overflows straight into ${state.overflowMode === 'growth' ? 'Growth (40%)' : 'Joy Jar (25%)'}.`
      : `Stability is at ${m.runwayMonths.toFixed(1)}/5.0 months — keep sweeping 15% + round-ups to hit bulletproof status in ~${m.monthsToStabilityGoal} months.`;

  const handleCoachSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachInput.trim()) return;
    onAskCoach(coachInput.trim());
    setCoachInput('');
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
            {todayStr}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111315]">
            Hi, {state.userName}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            1% Discipline Score:{' '}
            <span className="font-semibold text-[#111315]">{m.disciplineScore}/100</span> ·{' '}
            {m.runwayMonths.toFixed(1)} mo stability runway · {fmt(m.impulseSavedTotal)} saved via 7-Day Rule
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenPaycheckModal}
            className="inline-flex items-center gap-2 pl-2 pr-4 py-2 rounded-full bg-[#111315] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E2226] transition cursor-pointer shadow-sm"
          >
            <span className="w-6 h-6 rounded-full bg-[#DFF47A] text-[#111315] flex items-center justify-center">
              <Plus className="w-3.5 h-3.5" />
            </span>
            Log Paycheck
          </button>
          <button
            onClick={onOpenExpenseModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#ECEEF2] text-[#111315] text-xs sm:text-sm font-semibold hover:bg-[#F3F4F6] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </button>
          <button
            onClick={onOpenFreshModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#ECEEF2] text-[#4B5563] text-xs font-semibold hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
            title="Start Fresh / Enter My Own Numbers"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Start Fresh
          </button>
          <button
            onClick={onExportJson}
            className="p-2 rounded-full bg-white border border-[#ECEEF2] text-[#4B5563] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
            title="Export JSON Backup"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-full bg-white border border-[#ECEEF2] text-[#4B5563] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
            title="Import JSON Backup"
          >
            <Upload className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* 5 Bento KPI Cards (1st Jet Black Hero + 4 Buckets) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Hero Jet Black Card: Total Wealth Owned */}
        <div
          onClick={() => onNavigate('growth')}
          className="rounded-[24px] bg-[#111315] text-white p-5 flex flex-col justify-between min-h-[168px] cursor-pointer hover:translate-y-[-2px] transition-all shadow-[0_8px_24px_rgba(17,19,21,0.14)]"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-2xl bg-[#DFF47A] text-[#111315] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <div className="text-xs font-medium text-white/65">Total Wealth Owned</div>
            <div className="font-display text-2xl font-extrabold tracking-tight mt-0.5">
              {fmt(m.totalWealth, true)}
            </div>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#DFF47A]">
              Assets + Stability
            </span>
            <div className="flex items-end gap-1 h-7">
              {MINI_BARS[0].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="w-1.5 rounded-full bg-white/85"
                />
              ))}
            </div>
          </div>
        </div>

        {/* 25% Growth KPI */}
        <div
          onClick={() => onNavigate('growth')}
          className="bento-card bento-card-hover p-5 flex flex-col justify-between min-h-[168px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-2xl bg-[#DFF47A] text-[#111315] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111315]">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <div className="text-xs font-medium text-[#6B7280]">25% Growth Assets</div>
            <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
              {fmt(m.totalGrowthAssets, true)}
            </div>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E8F896] text-[#111315]">
              {state.growthAssets.length} holdings
            </span>
            <div className="flex items-end gap-1 h-7">
              {MINI_BARS[1].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="w-1.5 rounded-full bg-[#B5DF3B]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* 15% Stability KPI */}
        <div
          onClick={() => onNavigate('stability')}
          className="bento-card bento-card-hover p-5 flex flex-col justify-between min-h-[168px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-2xl bg-[#DCD6FA] text-[#111315] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111315]">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <div className="text-xs font-medium text-[#6B7280]">15% Stability Vault</div>
            <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
              {fmt(m.stabilityBalance, true)}
            </div>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E5E0FC] text-[#111315]">
              {m.runwayMonths.toFixed(1)} / 5 mo
            </span>
            <div className="flex items-end gap-1 h-7">
              {MINI_BARS[2].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="w-1.5 rounded-full bg-[#A699F2]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* 50% Essentials KPI */}
        <div
          onClick={() => onNavigate('essentials')}
          className="bento-card bento-card-hover p-5 flex flex-col justify-between min-h-[168px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-2xl bg-[#F9E784] text-[#111315] flex items-center justify-center">
              <Home className="w-4 h-4" />
            </div>
            <span className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111315]">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <div className="text-xs font-medium text-[#6B7280]">50% Essentials Used</div>
            <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
              {m.essentialsPctOfIncome}%
            </div>
          </div>
          <div className="flex items-end justify-between">
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                m.essentialsPctOfIncome <= 50
                  ? 'bg-[#FCEFA8] text-[#111315]'
                  : 'bg-[#FEE2E2] text-[#991B1B]'
              }`}
            >
              {fmt(m.essentialsSpent, true)} / {fmt(m.essentialsBudget, true)}
            </span>
            <div className="flex items-end gap-1 h-7">
              {MINI_BARS[3].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="w-1.5 rounded-full bg-[#E6C73D]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* 10% Joy Jar KPI */}
        <div
          onClick={() => onNavigate('joy')}
          className="bento-card bento-card-hover p-5 flex flex-col justify-between min-h-[168px] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-2xl bg-[#D4EFE0] text-[#111315] flex items-center justify-center">
              <Heart className="w-4 h-4" />
            </div>
            <span className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111315]">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <div className="text-xs font-medium text-[#6B7280]">10% Joy Jar Balance</div>
            <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
              {fmt(state.buckets.joy, true)}
            </div>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E2F5EA] text-[#111315]">
              {m.experienceRatio}% experiences
            </span>
            <div className="flex items-end gap-1 h-7">
              {MINI_BARS[4].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="w-1.5 rounded-full bg-[#6BC99A]"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Live Paycheck Auto-Splitter (Left 7 cols) + Inline Soft-Lavender 1% Coach (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Paycheck Auto-Splitter */}
        <div className="lg:col-span-7 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111315]">
                Live Paycheck Auto-Splitter
              </h2>
              <p className="text-xs text-[#6B7280]">
                Split every salary, freelance gig, or bonus before lifestyle creep touches it.
              </p>
            </div>
            {previewSplit.overflowActive && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#DFF47A] text-[#111315]">
                Stability 100% Full · Overflow Active!
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4">
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                Income Amount ({state.currency})
              </label>
              <input
                type="number"
                min={0}
                value={splitInput}
                onChange={(e) => setSplitInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold text-base focus:outline-none focus:border-[#111315]"
                placeholder="90000"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                Source Label
              </label>
              <input
                type="text"
                value={splitSource}
                onChange={(e) => setSplitSource(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm font-medium focus:outline-none focus:border-[#111315]"
                placeholder="Monthly Salary"
              />
            </div>
            <div className="sm:col-span-3 flex items-end">
              <button
                onClick={() => {
                  if (parsedSplitAmount > 0) {
                    onQuickLogPaycheck(parsedSplitAmount, splitSource || 'Paycheck');
                  }
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#111315] text-white text-sm font-semibold hover:bg-[#1E2226] transition cursor-pointer"
              >
                Split & Log
              </button>
            </div>
          </div>

          {/* Segmented Visual Bar */}
          <div className="flex h-3 rounded-full overflow-hidden gap-1 mb-4">
            <div
              style={{ width: `${previewSplit.growthPct}%` }}
              className="bg-[#DFF47A] rounded-l-full transition-all"
            />
            {previewSplit.stabilityPct > 0 && (
              <div
                style={{ width: `${previewSplit.stabilityPct}%` }}
                className="bg-[#DCD6FA] transition-all"
              />
            )}
            <div
              style={{ width: `${previewSplit.essentialsPct}%` }}
              className="bg-[#F9E784] transition-all"
            />
            <div
              style={{ width: `${previewSplit.joyPct}%` }}
              className="bg-[#D4EFE0] rounded-r-full transition-all"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#E8F896]/60 border border-[#DFF47A]">
              <div className="text-[11px] font-bold text-[#3F4A18]">
                {previewSplit.growthPct}% GROWTH
              </div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.growth)}
              </div>
              <div className="text-[11px] text-[#4B5563] mt-0.5">Index & Skills</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#E5E0FC]/70 border border-[#DCD6FA]">
              <div className="text-[11px] font-bold text-[#3A3168]">
                {previewSplit.stabilityPct}% STABILITY
              </div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.stability)}
              </div>
              <div className="text-[11px] text-[#4B5563] mt-0.5">
                {previewSplit.stabilityPct === 0 ? '100% Funded!' : 'HYSA / Liquid'}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FCEFA8]/70 border border-[#F9E784]">
              <div className="text-[11px] font-bold text-[#5C4C0E]">
                {previewSplit.essentialsPct}% ESSENTIALS
              </div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.essentials)}
              </div>
              <div className="text-[11px] text-[#4B5563] mt-0.5">Core Needs Only</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#E2F5EA]/80 border border-[#D4EFE0]">
              <div className="text-[11px] font-bold text-[#1B4D35]">
                {previewSplit.joyPct}% JOY JAR
              </div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.joy)}
              </div>
              <div className="text-[11px] text-[#4B5563] mt-0.5">Guilt-Free Fun</div>
            </div>
          </div>
        </div>

        {/* Soft-Lavender Inline 1% Money Coach Card */}
        <div className="lg:col-span-5 rounded-[24px] bg-gradient-to-br from-[#EAE5FE] via-[#E5E0FC] to-[#F3F0FF] border border-[#DCD6FA] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 text-[#111315] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#5B4CE2]" />
                1% Money Coach Bot
              </div>
              <span className="text-[11px] font-semibold text-[#4E4299]">Live-Data Aware</span>
            </div>

            <p className="text-sm font-medium text-[#1F1B3A] leading-relaxed bg-white/65 rounded-2xl p-3.5 border border-white/80">
              {dynamicTip}
            </p>

            <div className="flex flex-wrap gap-1.5 mt-3">
              {[
                'Money health check',
                `Can I buy sneakers for ${fmt(12000)}?`,
                'Where should I park stability cash?',
                'Invest 25% for 25 years?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => onAskCoach(prompt)}
                  className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white/85 hover:bg-[#111315] hover:text-white text-[#2E2759] transition cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCoachSubmit} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              value={coachInput}
              onChange={(e) => setCoachInput(e.target.value)}
              placeholder="Ask anything about your money or the 25/15/50/10 rule..."
              className="flex-1 px-4 py-2.5 rounded-full bg-white border border-white/90 text-sm text-[#111315] placeholder:text-[#6B7280] focus:outline-none focus:border-[#111315]"
            />
            <button
              type="submit"
              className="w-10 h-10 rounded-full bg-[#111315] text-white flex items-center justify-center hover:bg-[#23272B] transition cursor-pointer shrink-0"
              title="Ask Coach"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Row 3: 4 Pastel Bucket Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Growth Card */}
        <div
          onClick={() => onNavigate('growth')}
          className="rounded-[24px] bg-[#E8F896] p-5 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-all border border-[#D8ED6E]"
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B4712]">
                Part 1 · 25%
              </span>
              <h3 className="font-display text-lg font-extrabold text-[#111315] mt-0.5">
                Growth Engine
              </h3>
            </div>
            <span className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xs text-[#2E380E] mt-2 leading-relaxed">
            The 25% that works for you. 3-fund pie ({state.threeFund.domesticIndex}/
            {state.threeFund.internationalIndex}/{state.threeFund.bonds}) + {state.skills.length}{' '}
            high-income skills.
          </p>
          <div className="mt-4 pt-3 border-t border-[#111315]/10 flex items-center justify-between text-xs font-bold text-[#111315]">
            <span>Moonshots: {m.alternativesPct}%</span>
            <span>{m.alternativesPct <= 10 ? 'Safe ≤10%' : 'Trim >10%'}</span>
          </div>
        </div>

        {/* Stability Card */}
        <div
          onClick={() => onNavigate('stability')}
          className="rounded-[24px] bg-[#E5E0FC] p-5 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-all border border-[#D5CDFA]"
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B3070]">
                Part 2 · 15%
              </span>
              <h3 className="font-display text-lg font-extrabold text-[#111315] mt-0.5">
                Stability Vault
              </h3>
            </div>
            <span className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xs text-[#2D2457] mt-2 leading-relaxed">
            5-month core target: {fmt(m.stabilityTarget)}. Stored ≤24h, zero risk, always earning.
          </p>
          <div className="mt-4">
            <div className="flex justify-between text-[11px] font-bold text-[#111315] mb-1">
              <span>{m.stabilityFundedPct}% Funded</span>
              <span>{m.runwayMonths.toFixed(1)} / 5.0 mo</span>
            </div>
            <div className="h-2 rounded-full bg-white/70 overflow-hidden">
              <div
                style={{ width: `${m.stabilityFundedPct}%` }}
                className="h-full bg-[#111315] rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Essentials Card */}
        <div
          onClick={() => onNavigate('essentials')}
          className="rounded-[24px] bg-[#FCEFA8] p-5 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-all border border-[#F2E07A]"
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C4B0C]">
                Part 3 · 50%
              </span>
              <h3 className="font-display text-lg font-extrabold text-[#111315] mt-0.5">
                Essentials Cap
              </h3>
            </div>
            <span className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xs text-[#4A3D0A] mt-2 leading-relaxed">
            Feeds you, not your ego. Housing is {m.housingPctOfIncome}% (goal ≤25%) & Transport is{' '}
            {m.transportPctOfIncome}%.
          </p>
          <div className="mt-4 pt-3 border-t border-[#111315]/10 flex items-center justify-between text-xs font-bold text-[#111315]">
            <span>{m.activeLeaks.length} leak(s) open</span>
            <span>{m.coolingItems.length} in 7-Day Gate</span>
          </div>
        </div>

        {/* Joy Jar Card */}
        <div
          onClick={() => onNavigate('joy')}
          className="rounded-[24px] bg-[#E2F5EA] p-5 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-all border border-[#CBEAD7]"
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1C4D35]">
                Part 4 · 10%
              </span>
              <h3 className="font-display text-lg font-extrabold text-[#111315] mt-0.5">
                Joy Jar Rewards
              </h3>
            </div>
            <span className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xs text-[#19402D] mt-2 leading-relaxed">
            Guilt-free fun that prevents burnout. Strict No Cheating rule active — {m.experienceRatio}%
            on experiences!
          </p>
          <div className="mt-4 pt-3 border-t border-[#111315]/10 flex items-center justify-between text-xs font-bold text-[#111315]">
            <span>{state.joyExpenses.length} memories logged</span>
            <span>{upcomingOccasions.length} upcoming gifts</span>
          </div>
        </div>
      </div>

      {/* Row 4: Daily Discipline Heatmap (7 cols) + Today / Coming Up Checklist (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pastel Lime Daily Discipline Heatmap */}
        <div className="lg:col-span-7 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#111315]">
                  Daily 1% Discipline Heatmap
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E8F896] text-[#111315]">
                  <Flame className="w-3.5 h-3.5" /> {m.streak}-day streak
                </span>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Every check-in builds the habit: auto-invest, zero leaks, 7-day gate respected.
              </p>
            </div>
            <button
              onClick={onCheckInToday}
              disabled={checkedInToday}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                checkedInToday
                  ? 'bg-[#E2F5EA] text-[#1B4D35] cursor-default'
                  : 'bg-[#111315] text-white hover:bg-[#1E2226]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {checkedInToday ? 'Checked in Today!' : 'Check In Today'}
            </button>
          </div>

          <div className="grid grid-cols-12 sm:grid-cols-14 md:grid-cols-21 gap-1.5">
            {heatmapDays.map((d) => (
              <div
                key={d.key}
                title={`${d.key}: Level ${d.level}`}
                className={`aspect-square rounded-[6px] ${heatColor(d.level)} transition-transform hover:scale-110`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between mt-3 text-[11px] text-[#6B7280]">
            <span>Last 12 weeks of consistency</span>
            <div className="flex items-center gap-1">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((l) => (
                <span key={l} className={`w-3 h-3 rounded-[4px] ${heatColor(l)}`} />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>

        {/* Today & Coming Up Checklist */}
        <div className="lg:col-span-5 bento-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#111315]">
              Today & Coming Up
            </h2>
            <span className="text-xs font-semibold text-[#6B7280]">Action Queue</span>
          </div>

          <div className="space-y-2.5">
            {m.activePromises.map((p) => (
              <div
                key={p.id}
                onClick={() => onNavigate('stability')}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#E5E0FC]/55 border border-[#DCD6FA] cursor-pointer hover:bg-[#E5E0FC]/80 transition"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#4E3FD4] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#111315]">Replacement Promise Due</div>
                    <div className="text-[11px] text-[#4B5563]">{p.reason}</div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#111315]">
                  {fmt(p.remainingAmount)}
                </span>
              </div>
            ))}

            {readyGateItems.map((g) => (
              <div
                key={g.id}
                onClick={() => onNavigate('gate')}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#FCEFA8]/65 border border-[#F9E784] cursor-pointer hover:bg-[#FCEFA8] transition"
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#8A6D0B] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#111315]">Day-7 Review Ready</div>
                    <div className="text-[11px] text-[#4B5563]">{g.name}</div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#111315]">{fmt(g.price)}</span>
              </div>
            ))}

            {upcomingOccasions.map((occ) => (
              <div
                key={occ.id}
                onClick={() => onNavigate('joy')}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#FADCE8]/55 border border-[#F5C6D9] cursor-pointer hover:bg-[#FADCE8]/85 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Gift className="w-4 h-4 text-[#9D2A5B] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#111315]">
                      {occ.person} · {occ.occasion}
                    </div>
                    <div className="text-[11px] text-[#4B5563]">Date: {occ.date}</div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#111315]">{fmt(occ.budget)}</span>
              </div>
            ))}

            {m.activePromises.length === 0 &&
              readyGateItems.length === 0 &&
              upcomingOccasions.length === 0 && (
                <div className="p-4 rounded-2xl bg-[#F6F7F9] text-center text-xs text-[#6B7280]">
                  All clear! Your 25/15/50/10 system is running smoothly.
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};
