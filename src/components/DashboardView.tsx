import React, { useState, useRef } from 'react';
import {
  ArrowRight,
  Plus,
  Sparkles,
  CheckCircle2,
  Flame,
  Download,
  Upload,
  RotateCcw,
  Send,
  AlertCircle,
  Clock,
  Gift,
  ChevronDown,
  ChevronUp,
  LineChart,
} from 'lucide-react';
import { AppState, BucketTabId, TabId } from '../types';
import {
  computeMetrics,
  computeSplit,
  formatCurrency,
  getDaysInQueue,
} from '../utils/finance';

interface DashboardViewProps {
  state: AppState;
  onNavigateTab: (tab: TabId) => void;
  onOpenBucket: (bucket: BucketTabId) => void;
  onOpenPaycheckModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenFreshModal: () => void;
  onQuickLogPaycheck: (amount: number, source: string) => void;
  onCheckInToday: () => void;
  onAskCoach: (question: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigateTab,
  onOpenBucket,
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
  const [coachInput, setCoachInput] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedSplitAmount = Math.max(0, Number(splitInput) || 0);
  const previewSplit = computeSplit(parsedSplitAmount, state);

  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = (state.disciplineLog[todayKey] || 0) >= 3;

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

  const readyGateItems = m.coolingItems.filter((g) => getDaysInQueue(g) >= 7);
  const upcomingOccasions = state.occasions.filter((o) => !o.gifted).slice(0, 2);
  const reminderCount = m.activePromises.length + readyGateItems.length + upcomingOccasions.length;

  const handleCoachSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachInput.trim()) return;
    onAskCoach(coachInput.trim());
    setCoachInput('');
  };

  return (
    <div className="space-y-7">
      {/* Row 1: Calm Greeting + 2 Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111315]">
            Hi, {state.userName}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Split every paycheck into 4 simple buckets: <strong>25% Growth</strong> ·{' '}
            <strong>15% Stability</strong> · <strong>50% Essentials</strong> ·{' '}
            <strong>10% Joy Jar</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenPaycheckModal}
            className="inline-flex items-center gap-2 pl-2.5 pr-4 py-2.5 rounded-full bg-[#111315] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E2226] transition cursor-pointer shadow-sm"
          >
            <span className="w-6 h-6 rounded-full bg-[#DFF47A] text-[#111315] flex items-center justify-center">
              <Plus className="w-3.5 h-3.5" />
            </span>
            Log Paycheck
          </button>
          <button
            onClick={onOpenExpenseModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#ECEEF2] text-[#111315] text-xs sm:text-sm font-semibold hover:bg-[#F3F4F6] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </button>
          <button
            onClick={onOpenFreshModal}
            className="p-2.5 rounded-full bg-white border border-[#ECEEF2] text-[#6B7280] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
            title="Start Fresh / Enter My Real Numbers"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onExportJson}
            className="p-2.5 rounded-full bg-white border border-[#ECEEF2] text-[#6B7280] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
            title="Export JSON Backup"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-full bg-white border border-[#ECEEF2] text-[#6B7280] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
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

      {/* Row 2: 1 Sleek Hero Summary Bar + 4 Clean Pastel Bucket Cards */}
      <div className="space-y-4">
        {/* Jet Black Hero Summary Bar */}
        <div className="rounded-[26px] bg-[#111315] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-[0_8px_24px_rgba(17,19,21,0.12)]">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
              Total Wealth Owned (Investments + Emergency Savings)
            </div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
              {fmt(m.totalWealth)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[11px] text-white/55 font-medium">1% Score</div>
              <div className="font-display text-xl font-extrabold text-[#DFF47A]">
                {m.disciplineScore}/100
              </div>
            </div>
            <div className="h-8 w-px bg-white/10 hidden sm:block" />
            <div>
              <div className="text-[11px] text-white/55 font-medium">Safety Runway</div>
              <div className="font-display text-xl font-extrabold">
                {m.runwayMonths.toFixed(1)} <span className="text-xs font-medium text-white/65">/ 5 mo</span>
              </div>
            </div>
            <div className="h-8 w-px bg-white/10 hidden sm:block" />
            <button
              onClick={() => onNavigateTab('market')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-[#DFF47A] hover:text-[#111315] text-white text-xs font-bold transition cursor-pointer"
            >
              <LineChart className="w-3.5 h-3.5" />
              Today&apos;s Market &amp; Stocks
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Clean Pastel Bucket Cards (Minimal, Airy, Zero Clutter) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 25% Growth */}
          <div
            onClick={() => onOpenBucket('growth')}
            className="rounded-[24px] bg-[#E8F896] border border-[#D8ED6E] p-6 flex flex-col justify-between min-h-[178px] cursor-pointer hover:translate-y-[-2px] transition-all"
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#3B4712]">
                25% Growth
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
                {fmt(m.totalGrowthAssets, true)}
              </div>
              <p className="text-xs text-[#354010] mt-1">
                Investments that grow your wealth.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between text-xs font-bold text-[#111315]">
              <span>{state.growthAssets.length} assets</span>
              <span className="inline-flex items-center gap-1">
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* 15% Stability */}
          <div
            onClick={() => onOpenBucket('stability')}
            className="rounded-[24px] bg-[#E5E0FC] border border-[#D5CDFA] p-6 flex flex-col justify-between min-h-[178px] cursor-pointer hover:translate-y-[-2px] transition-all"
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#3B3070]">
                15% Stability
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
                {fmt(m.stabilityBalance, true)}
              </div>
              <p className="text-xs text-[#2D2457] mt-1">
                Emergency fund ({m.stabilityFundedPct}% of 5-mo goal).
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-1.5 rounded-full bg-white/75 overflow-hidden">
                <div style={{ width: `${m.stabilityFundedPct}%` }} className="h-full bg-[#111315] rounded-full" />
              </div>
              <div className="flex items-center justify-end text-xs font-bold text-[#111315] gap-1">
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* 50% Essentials */}
          <div
            onClick={() => onOpenBucket('essentials')}
            className="rounded-[24px] bg-[#FCEFA8] border border-[#F2E07A] p-6 flex flex-col justify-between min-h-[178px] cursor-pointer hover:translate-y-[-2px] transition-all"
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#5C4B0C]">
                50% Essentials
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
                {m.essentialsPctOfIncome}% <span className="text-sm font-semibold text-[#5C4B0C]">used</span>
              </div>
              <p className="text-xs text-[#4A3D0A] mt-1">
                Rent, groceries &amp; bills (cap: 50%).
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-1.5 rounded-full bg-white/75 overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, (m.essentialsPctOfIncome / 50) * 100)}%` }}
                  className={`h-full rounded-full ${m.essentialsPctOfIncome > 50 ? 'bg-[#DC2626]' : 'bg-[#111315]'}`}
                />
              </div>
              <div className="flex items-center justify-end text-xs font-bold text-[#111315] gap-1">
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* 10% Joy Jar */}
          <div
            onClick={() => onOpenBucket('joy')}
            className="rounded-[24px] bg-[#E2F5EA] border border-[#CBEAD7] p-6 flex flex-col justify-between min-h-[178px] cursor-pointer hover:translate-y-[-2px] transition-all"
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1C4D35]">
                10% Joy Jar
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
                {fmt(state.buckets.joy, true)}
              </div>
              <p className="text-xs text-[#19402D] mt-1">
                Guilt-free fun money (never borrow!).
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between text-xs font-bold text-[#111315]">
              <span>{m.experienceRatio}% experiences</span>
              <span className="inline-flex items-center gap-1">
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: 2-Column Clean Layout (Paycheck Auto-Splitter + 1% Money Coach) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Paycheck Auto-Splitter */}
        <div className="lg:col-span-7 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#111315]">
                Quick Paycheck Splitter
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Type any income you receive and click Split &amp; Save to update all 4 buckets.
              </p>
            </div>
            {previewSplit.overflowActive && (
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#E8F896] text-[#111315]">
                Overflow Active
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 mb-5">
            <input
              type="number"
              min={0}
              value={splitInput}
              onChange={(e) => setSplitInput(e.target.value)}
              className="flex-1 px-4 py-3 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold text-lg focus:outline-none focus:border-[#111315]"
              placeholder="Enter paycheck amount"
            />
            <button
              onClick={() => {
                if (parsedSplitAmount > 0) {
                  onQuickLogPaycheck(parsedSplitAmount, 'Monthly Paycheck');
                }
              }}
              className="px-6 py-3 rounded-2xl bg-[#111315] text-white text-sm font-bold hover:bg-[#1E2226] transition cursor-pointer shrink-0"
            >
              Split &amp; Save
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#E8F896]/55">
              <div className="text-[11px] font-bold text-[#3B4712]">{previewSplit.growthPct}% Growth</div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.growth)}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#E5E0FC]/65">
              <div className="text-[11px] font-bold text-[#3B3070]">{previewSplit.stabilityPct}% Stability</div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.stability)}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FCEFA8]/65">
              <div className="text-[11px] font-bold text-[#5C4B0C]">{previewSplit.essentialsPct}% Essentials</div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.essentials)}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#E2F5EA]/75">
              <div className="text-[11px] font-bold text-[#1B4D35]">{previewSplit.joyPct}% Joy Jar</div>
              <div className="font-display text-lg font-extrabold text-[#111315] mt-1">
                {fmt(previewSplit.joy)}
              </div>
            </div>
          </div>
        </div>

        {/* Soft-Lavender 1% Money Coach */}
        <div className="lg:col-span-5 rounded-[24px] bg-gradient-to-br from-[#EAE5FE] via-[#E5E0FC] to-[#F3F0FF] border border-[#DCD6FA] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 text-[#111315] text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#5B4CE2]" />
              1% Money Coach
            </div>
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              Ask anything about your money
            </h2>
            <p className="text-xs text-[#3B3070] mt-1">
              Get instant, logical answers based on your live balances and the 25/15/50/10 rule.
            </p>

            <div className="flex flex-wrap gap-2 mt-4">
              {[
                'Money health check',
                `Can I buy shoes for ${fmt(8000)}?`,
                'Check my investments',
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => onAskCoach(prompt)}
                  className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-white/85 hover:bg-[#111315] hover:text-white text-[#2E2759] transition cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCoachSubmit} className="mt-5 flex items-center gap-2">
            <input
              type="text"
              value={coachInput}
              onChange={(e) => setCoachInput(e.target.value)}
              placeholder="Ask anything..."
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

      {/* Row 4: Compact Collapsible Streak & Reminders Drawer */}
      <div className="bento-card overflow-hidden">
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#E8F896] text-[#111315]">
              <Flame className="w-3.5 h-3.5" /> {m.streak}-day streak
            </span>
            <span className="text-xs font-medium text-[#6B7280]">
              {reminderCount > 0
                ? `${reminderCount} upcoming reminder(s) · ${fmt(m.impulseSavedTotal)} saved via 7-Day Gate`
                : `All caught up · ${fmt(m.impulseSavedTotal)} saved via 7-Day Gate`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onCheckInToday}
              disabled={checkedInToday}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                checkedInToday
                  ? 'bg-[#E2F5EA] text-[#1B4D35] cursor-default'
                  : 'bg-[#111315] text-white hover:bg-[#1E2226]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {checkedInToday ? 'Checked In' : 'Check In Today'}
            </button>

            <button
              onClick={() => setShowDetails((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F6F7F9] hover:bg-[#ECEEF2] text-xs font-semibold text-[#374151] transition cursor-pointer"
            >
              {showDetails ? 'Hide Details' : 'Streak & Reminders'}
              {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {showDetails && (
          <div className="px-6 pb-6 pt-2 border-t border-[#ECEEF2] grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Heatmap */}
            <div className="lg:col-span-7">
              <div className="text-xs font-bold text-[#111315] mb-3">
                Last 12 Weeks Discipline Heatmap
              </div>
              <div className="grid grid-cols-12 sm:grid-cols-14 md:grid-cols-21 gap-1.5">
                {heatmapDays.map((d) => (
                  <div
                    key={d.key}
                    title={`${d.key}: Level ${d.level}`}
                    className={`aspect-square rounded-[6px] ${heatColor(d.level)}`}
                  />
                ))}
              </div>
            </div>

            {/* Coming Up */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-bold text-[#111315] mb-2">Coming Up</div>
              {m.activePromises.map((p) => (
                <div
                  key={p.id}
                  onClick={() => onOpenBucket('stability')}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#E5E0FC]/50 cursor-pointer hover:bg-[#E5E0FC]/80 transition"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111315]">
                    <AlertCircle className="w-4 h-4 text-[#4E3FD4]" />
                    <span>{p.reason}</span>
                  </div>
                  <span className="text-xs font-extrabold">{fmt(p.remainingAmount)}</span>
                </div>
              ))}
              {readyGateItems.map((g) => (
                <div
                  key={g.id}
                  onClick={() => onNavigateTab('gate')}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#FCEFA8]/65 cursor-pointer hover:bg-[#FCEFA8] transition"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111315]">
                    <Clock className="w-4 h-4 text-[#8A6D0B]" />
                    <span>Day-7 Ready: {g.name}</span>
                  </div>
                  <span className="text-xs font-extrabold">{fmt(g.price)}</span>
                </div>
              ))}
              {upcomingOccasions.map((occ) => (
                <div
                  key={occ.id}
                  onClick={() => onOpenBucket('joy')}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#FADCE8]/55 cursor-pointer hover:bg-[#FADCE8]/85 transition"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111315]">
                    <Gift className="w-4 h-4 text-[#9D2A5B]" />
                    <span>
                      {occ.person} · {occ.occasion}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold">{fmt(occ.budget)}</span>
                </div>
              ))}
              {reminderCount === 0 && (
                <div className="p-3 rounded-2xl bg-[#F6F7F9] text-xs text-[#6B7280]">
                  No pending reminders right now.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
