import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  Coins,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { AppState } from '../types';
import { computeMetrics, formatCurrency } from '../utils/finance';
import { HelpStrip } from './HelpStrip';

interface StabilityViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onToast: (msg: string) => void;
}

export const StabilityView: React.FC<StabilityViewProps> = ({
  state,
  onUpdateState,
  onToast,
}) => {
  const m = computeMetrics(state);
  const fmt = (n: number, compact = false) => formatCurrency(n, state.currency, compact);

  // Add core baseline item
  const [newBaseLabel, setNewBaseLabel] = useState('');
  const [newBaseAmt, setNewBaseAmt] = useState('');

  // Log emergency withdrawal (Replacement Promise)
  const [wdReason, setWdReason] = useState('');
  const [wdAmount, setWdAmount] = useState('');

  // Log round-up / cashback
  const [ruType, setRuType] = useState<'roundup' | 'cashback'>('roundup');
  const [ruAmount, setRuAmount] = useState('');
  const [ruNote, setRuNote] = useState('');

  const handleUpdateBaseline = (id: string, amount: number) => {
    onUpdateState((prev) => ({
      ...prev,
      coreBaseline: prev.coreBaseline.map((item) =>
        item.id === id ? { ...item, monthlyAmount: Math.max(0, amount) } : item
      ),
    }));
  };

  const handleAddBaseline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBaseLabel.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      coreBaseline: [
        ...prev.coreBaseline,
        {
          id: `cb-${Date.now()}`,
          label: newBaseLabel.trim(),
          monthlyAmount: Math.max(0, Number(newBaseAmt) || 0),
        },
      ],
    }));
    setNewBaseLabel('');
    setNewBaseAmt('');
  };

  const handleLogWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(wdAmount) || 0);
    if (!wdReason.trim() || amt <= 0) return;
    onUpdateState((prev) => ({
      ...prev,
      buckets: {
        ...prev.buckets,
        stability: Math.max(0, prev.buckets.stability - amt),
      },
      replacementPromises: [
        {
          id: `rp-${Date.now()}`,
          reason: wdReason.trim(),
          originalAmount: amt,
          remainingAmount: amt,
          date: new Date().toISOString().slice(0, 10),
          resolved: false,
        },
        ...prev.replacementPromises,
      ],
    }));
    setWdReason('');
    setWdAmount('');
    onToast(`Logged emergency withdrawal of ${fmt(amt)} + created Replacement Promise!`);
  };

  const handleFulfillPromise = (id: string, amt: number) => {
    onUpdateState((prev) => ({
      ...prev,
      buckets: {
        ...prev.buckets,
        stability: prev.buckets.stability + amt,
      },
      replacementPromises: prev.replacementPromises.map((p) =>
        p.id === id ? { ...p, remainingAmount: 0, resolved: true } : p
      ),
    }));
    onToast(`Replacement Promise fulfilled! Topped +${fmt(amt)} back into Stability.`);
  };

  const handleLogRoundUp = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(ruAmount) || 0);
    if (amt <= 0) return;
    onUpdateState((prev) => ({
      ...prev,
      buckets: {
        ...prev.buckets,
        stability: prev.buckets.stability + amt,
      },
      roundUps: [
        {
          id: `ru-${Date.now()}`,
          type: ruType,
          amount: amt,
          note: ruNote.trim() || (ruType === 'roundup' ? 'Spare change round-ups' : 'Card cashback sweep'),
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.roundUps,
      ],
    }));
    setRuAmount('');
    setRuNote('');
    onToast(`Swept +${fmt(amt)} from ${ruType === 'roundup' ? 'Round-Ups' : 'Cashback'} into Stability!`);
  };

  const totalAnnualInterest = state.stabilityAccounts.reduce(
    (sum, acc) => sum + Math.round((acc.balance * acc.apy) / 100),
    0
  );

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-[28px] bg-[#E5E0FC] border border-[#D5CDFA] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315] text-[#DCD6FA] text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> PART 2 · 15% STABILITY
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
            The 15% That Keeps You In The Game
          </h1>
          <p className="text-sm text-[#2D2457] mt-1 max-w-2xl">
            Most people don&apos;t have a money problem — they have a stability problem. Build a
            5-month core safety net so life&apos;s surprises never force you into debt or selling assets low.
          </p>
        </div>
        <div className="bg-white/85 rounded-2xl p-4 border border-white shrink-0 min-w-[230px]">
          <div className="text-[11px] font-bold text-[#6B7280] uppercase">Runway Status</div>
          <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
            {m.runwayMonths.toFixed(1)} / 5.0 Months
          </div>
          <div className="text-xs font-semibold text-[#4E3FD4] mt-1">
            {fmt(m.stabilityBalance)} / {fmt(m.stabilityTarget)} ({m.stabilityFundedPct}%)
          </div>
        </div>
      </div>

      {/* Row 1: Monthly Baseline x 5 Calculator + 3 Storage Rules Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Baseline x 5 */}
        <div className="lg:col-span-7 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#111315]">
                Step 1: Monthly Baseline × 5 Months
              </h2>
              <p className="text-xs text-[#6B7280]">
                Core survival costs only (rent, groceries, utilities, transport, work internet — NO Netflix or luxuries!).
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-bold text-[#6B7280]">5-Month Target</div>
              <div className="font-display text-lg font-extrabold text-[#111315]">
                {fmt(m.stabilityTarget)}
              </div>
            </div>
          </div>

          <HelpStrip text="Edit your monthly survival costs below (rent, groceries, utilities, basic transport). The app multiplies your total by 5 to calculate your exact emergency fund goal." className="mb-4" />

          {/* 5-Month Runway Bar */}
          <div className="mb-5 p-4 rounded-2xl bg-[#F6F7F9]">
            <div className="flex justify-between text-xs font-bold text-[#111315] mb-2">
              <span>Current: {fmt(m.stabilityBalance)}</span>
              <span>
                {m.stabilityShortfall > 0
                  ? `Shortfall: ${fmt(m.stabilityShortfall)} (~${m.monthsToStabilityGoal} mo at 15%)`
                  : '🎉 100% Bulletproof!'}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 h-3.5">
              {[1, 2, 3, 4, 5].map((mo) => {
                const fill = Math.max(0, Math.min(1, m.runwayMonths - (mo - 1)));
                return (
                  <div key={mo} className="rounded-full bg-[#E5E7EB] overflow-hidden">
                    <div
                      style={{ width: `${fill * 100}%` }}
                      className="h-full bg-[#111315] rounded-full transition-all"
                    />
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-5 text-[10px] font-semibold text-[#6B7280] mt-1.5 text-center">
              <span>Month 1</span>
              <span>Month 2</span>
              <span>Month 3</span>
              <span>Month 4</span>
              <span>Month 5 🎯</span>
            </div>
          </div>

          {/* Editable Baseline Items */}
          <div className="space-y-2">
            {state.coreBaseline.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2]"
              >
                <span className="text-xs font-semibold text-[#111315] pl-1">{item.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={item.monthlyAmount}
                    onChange={(e) => handleUpdateBaseline(item.id, Number(e.target.value))}
                    className="w-28 px-3 py-1.5 rounded-xl bg-white border border-[#E5E7EB] text-right font-display font-bold text-xs"
                  />
                  <button
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        coreBaseline: prev.coreBaseline.filter((c) => c.id !== item.id),
                      }))
                    }
                    className="p-1 text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddBaseline} className="mt-3 flex gap-2">
            <input
              type="text"
              placeholder="Add core survival expense..."
              value={newBaseLabel}
              onChange={(e) => setNewBaseLabel(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            />
            <input
              type="number"
              placeholder="Monthly"
              value={newBaseAmt}
              onChange={(e) => setNewBaseAmt(e.target.value)}
              className="w-28 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-2xl bg-[#111315] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Step 2: 3 Storage Rules Audit */}
        <div className="lg:col-span-5 bento-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#111315] mb-1">
              Step 2: 3 Non-Negotiable Storage Rules
            </h2>
            <p className="text-xs text-[#6B7280] mb-4">
              Where you park stability cash is just as important as having it.
            </p>

            <HelpStrip text="Tap the 3 green/red pills on each savings account to audit whether your emergency money is instant (≤24h), zero-risk, and earning interest." className="mb-4" />

            <div className="space-y-2.5 mb-5">
              {[
                {
                  title: '1. Easy Access (≤ 24 Hours)',
                  desc: 'Zero lock-ins or withdrawal penalties. Speed matters when emergencies hit.',
                },
                {
                  title: '2. Zero Risk',
                  desc: 'NEVER in stocks, crypto, or volatile assets that could crash right when you need cash.',
                },
                {
                  title: '3. Always Earning (HYSA / Liquid Fund)',
                  desc: 'Beat inflation with 4–7% APY in FDIC/insured HYSA or instant-redemption liquid funds.',
                },
              ].map((r) => (
                <div
                  key={r.title}
                  className="p-3 rounded-2xl bg-[#E5E0FC]/45 border border-[#DCD6FA] flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#4E3FD4] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#111315]">{r.title}</div>
                    <div className="text-[11px] text-[#4B5563]">{r.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              {state.stabilityAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="p-3.5 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-[#111315]">{acc.name}</span>
                    <span className="text-xs font-extrabold text-[#111315]">
                      {fmt(acc.balance)} · {acc.apy}% APY
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['accessWithin24h', 'zeroRisk', 'alwaysEarning'] as const).map((field) => {
                      const label =
                        field === 'accessWithin24h'
                          ? '≤24h Access'
                          : field === 'zeroRisk'
                          ? 'Zero Risk'
                          : 'Earning APY';
                      const ok = acc[field];
                      return (
                        <button
                          key={field}
                          onClick={() =>
                            onUpdateState((prev) => ({
                              ...prev,
                              stabilityAccounts: prev.stabilityAccounts.map((a) =>
                                a.id === acc.id ? { ...a, [field]: !a[field] } : a
                              ),
                            }))
                          }
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                            ok ? 'bg-[#E2F5EA] text-[#1B4D35]' : 'bg-[#FEE2E2] text-[#991B1B]'
                          }`}
                        >
                          {ok ? '✓' : '✕'} {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 p-3.5 rounded-2xl bg-[#111315] text-white flex items-center justify-between">
            <span className="text-xs text-white/80">Estimated Passive Interest / Year</span>
            <span className="font-display font-extrabold text-sm text-[#DFF47A]">
              +{fmt(totalAnnualInterest)}/yr
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Step 3 Fast-Stacking Tactics (Replacement Promise + Save-by-Spending) & 100%-Funded Overflow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Tactic 2: Replacement Promise */}
        <div className="lg:col-span-6 bento-card p-6">
          <div className="flex items-center gap-2 mb-1">
            <RefreshCw className="w-4 h-4 text-[#4E3FD4]" />
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              Replacement Promise Tracker
            </h2>
          </div>
          <p className="text-xs text-[#6B7280] mb-4">
            Dip into Stability for a real emergency? Promise to top that exact amount back up on your very next paycheck!
          </p>

          <HelpStrip text="Whenever you withdraw emergency cash, log it here. Next payday, click 'Top Back' to refill your safety net so it never stays half-empty." className="mb-4" />

          <form onSubmit={handleLogWithdrawal} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
            <input
              type="text"
              placeholder="Emergency reason (e.g. Car wing mirror)"
              value={wdReason}
              onChange={(e) => setWdReason(e.target.value)}
              className="sm:col-span-6 px-3.5 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            />
            <input
              type="number"
              placeholder="Amount"
              value={wdAmount}
              onChange={(e) => setWdAmount(e.target.value)}
              className="sm:col-span-3 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
            />
            <button
              type="submit"
              className="sm:col-span-3 py-2 rounded-2xl bg-[#111315] text-white text-xs font-bold cursor-pointer"
            >
              Log Dip
            </button>
          </form>

          <div className="space-y-2.5">
            {state.replacementPromises.map((p) => (
              <div
                key={p.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  p.resolved
                    ? 'bg-[#E2F5EA]/50 border-[#CBEAD7]'
                    : 'bg-[#FEF3C7]/60 border-[#FDE68A]'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-[#111315] flex items-center gap-1.5">
                    {!p.resolved && <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" />}
                    {p.reason}
                  </div>
                  <div className="text-[11px] text-[#6B7280]">{p.date}</div>
                </div>
                {p.resolved ? (
                  <span className="text-[11px] font-bold text-[#1B4D35]">✓ Replaced</span>
                ) : (
                  <button
                    onClick={() => handleFulfillPromise(p.id, p.remainingAmount)}
                    className="px-3 py-1.5 rounded-full bg-[#111315] text-[#DFF47A] text-xs font-bold hover:bg-[#23272B] transition cursor-pointer shrink-0"
                  >
                    Top Back +{fmt(p.remainingAmount)}
                  </button>
                )}
              </div>
            ))}
            {state.replacementPromises.length === 0 && (
              <div className="p-4 text-center text-xs text-[#6B7280] bg-[#F6F7F9] rounded-2xl">
                Zero active Replacement Promises — your safety net is intact!
              </div>
            )}
          </div>
        </div>

        {/* Tactic 3: Save-by-Spending Hack + Overflow Rule */}
        <div className="lg:col-span-6 space-y-5">
          {/* Save-by-Spending */}
          <div className="bento-card p-6">
            <div className="flex items-center gap-2 mb-1">
              <Coins className="w-4 h-4 text-[#111315]" />
              <h2 className="font-display text-lg font-extrabold text-[#111315]">
                Save-by-Spending Hack (Round-Ups &amp; Cashback)
              </h2>
            </div>
            <p className="text-xs text-[#6B7280] mb-3">
              Sweep spare-change round-ups &amp; full-paid credit card cashback directly into Stability.
            </p>
            <HelpStrip text="Log spare-change round-ups or credit card cashback rewards here — every sweep boosts your Stability Vault faster." className="mb-3" />
            <form onSubmit={handleLogRoundUp} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-3">
              <select
                value={ruType}
                onChange={(e) => setRuType(e.target.value as 'roundup' | 'cashback')}
                className="sm:col-span-3 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-semibold"
              >
                <option value="roundup">Round-Up</option>
                <option value="cashback">Cashback</option>
              </select>
              <input
                type="number"
                placeholder="Amount"
                value={ruAmount}
                onChange={(e) => setRuAmount(e.target.value)}
                className="sm:col-span-3 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
              />
              <input
                type="text"
                placeholder="Note (optional)"
                value={ruNote}
                onChange={(e) => setRuNote(e.target.value)}
                className="sm:col-span-4 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2 rounded-2xl bg-[#111315] text-white text-xs font-bold cursor-pointer"
              >
                Sweep
              </button>
            </form>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {state.roundUps.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="flex justify-between items-center text-xs px-3 py-2 rounded-xl bg-[#F6F7F9]"
                >
                  <span className="font-medium text-[#374151]">
                    <strong className="uppercase text-[10px] mr-1.5 text-[#4E3FD4]">{r.type}</strong>
                    {r.note}
                  </span>
                  <span className="font-extrabold text-[#111315]">+{fmt(r.amount)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 100%-Funded Overflow Rule */}
          <div className="bento-card p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-lg font-extrabold text-[#111315] flex items-center gap-2">
                <ArrowRight className="w-4 h-4" /> 100%-Funded Overflow Rule
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E5E0FC] text-[#3B3070]">
                {m.stabilityFundedPct >= 100 ? 'ACTIVE NOW' : 'Activates at 100%'}
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mb-3">
              Once your 5-month Stability Vault is full, where should future 15% paycheck sweeps flow?
            </p>
            <HelpStrip text="Pick where your 15% automatically overflows once you hit 5 months of savings: supercharge Growth (40%), boost Joy Jar (25%), or split both." className="mb-3" />
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'growth', title: 'Roll to Growth', sub: '40% Growth!' },
                { id: 'joy', title: 'Boost Joy Jar', sub: '25% Joy Jar!' },
                { id: 'custom', title: 'Custom Split', sub: `${state.customOverflowGrowthPct}% G / ${100 - state.customOverflowGrowthPct}% J` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      overflowMode: opt.id as AppState['overflowMode'],
                    }))
                  }
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    state.overflowMode === opt.id
                      ? 'bg-[#111315] text-white border-[#111315]'
                      : 'bg-[#F6F7F9] text-[#111315] border-[#ECEEF2] hover:bg-[#ECEEF2]'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.title}</div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      state.overflowMode === opt.id ? 'text-[#DFF47A]' : 'text-[#6B7280]'
                    }`}
                  >
                    {opt.sub}
                  </div>
                </button>
              ))}
            </div>
            {state.overflowMode === 'custom' && (
              <div className="mt-3">
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>To Growth: {state.customOverflowGrowthPct}% of overflow</span>
                  <span>To Joy Jar: {100 - state.customOverflowGrowthPct}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={90}
                  step={10}
                  value={state.customOverflowGrowthPct}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      customOverflowGrowthPct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#111315]"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
