import React, { useState } from 'react';
import {
  Home,
  Car,
  Scissors,
  Plus,
  Trash2,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AppState, EssentialCategory, TabId } from '../types';
import { computeMetrics, formatCurrency } from '../utils/finance';
import { HelpStrip } from './HelpStrip';

interface EssentialsViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onNavigate: (tab: TabId) => void;
  onToast: (msg: string) => void;
}

const HOUSING_TACTICS = [
  'Renegotiate rent 60 days before lease renewal (landlords prefer keeping good tenants)',
  'Consider house-hacking: split a flat, rent a spare room, or stay with family while stacking',
  'Keep total housing ≤ half of Essentials (≤ 25% of take-home income)',
  'Never upgrade housing automatically when salary rises (beat lifestyle creep!)',
];

export const EssentialsView: React.FC<EssentialsViewProps> = ({
  state,
  onUpdateState,
  onNavigate,
  onToast,
}) => {
  const m = computeMetrics(state);
  const fmt = (n: number) => formatCurrency(n, state.currency);

  const [filterCat, setFilterCat] = useState<'all' | EssentialCategory>('all');
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<EssentialCategory>('groceries');
  const [expAmt, setExpAmt] = useState('');

  const [subName, setSubName] = useState('');
  const [subCost, setSubCost] = useState('');
  const [subTag, setSubTag] = useState<'essential' | 'leak'>('leak');

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(expAmt) || 0);
    if (!expTitle.trim() || amt <= 0) return;
    onUpdateState((prev) => ({
      ...prev,
      buckets: {
        ...prev.buckets,
        essentials: Math.max(0, prev.buckets.essentials - amt),
      },
      essentialExpenses: [
        {
          id: `ee-${Date.now()}`,
          title: expTitle.trim(),
          category: expCat,
          amount: amt,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.essentialExpenses,
      ],
    }));
    setExpTitle('');
    setExpAmt('');
    onToast(`Logged ${fmt(amt)} essential expense.`);
  };

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Math.max(0, Number(subCost) || 0);
    if (!subName.trim() || cost <= 0) return;
    onUpdateState((prev) => ({
      ...prev,
      subscriptions: [
        {
          id: `sub-${Date.now()}`,
          name: subName.trim(),
          monthlyCost: cost,
          tag: subTag,
          cancelled: false,
          note: subTag === 'leak' ? 'Flagged during bank statement audit' : 'Core recurring essential',
        },
        ...prev.subscriptions,
      ],
    }));
    setSubName('');
    setSubCost('');
  };

  const filteredExpenses =
    filterCat === 'all'
      ? state.essentialExpenses
      : state.essentialExpenses.filter((e) => e.category === filterCat);

  const overCap = m.essentialsPctOfIncome > 50;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-[28px] bg-[#FCEFA8] border border-[#F2E07A] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315] text-[#F9E784] text-[11px] font-bold">
            <Home className="w-3.5 h-3.5" /> PART 3 · 50% ESSENTIALS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
            The 50% That Feeds You, Not Your Ego
          </h1>
          <p className="text-sm text-[#4A3D0A] mt-1 max-w-2xl">
            Wealth isn&apos;t what you see, it&apos;s what you don&apos;t see. Lock lifestyle costs at ≤50%,
            shrink Housing &amp; Transport, cut subscription leaks, and use Rules — not willpower.
          </p>
        </div>
        <button
          onClick={() => onNavigate('gate')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#111315] text-white text-xs font-bold hover:bg-[#23272B] transition cursor-pointer shrink-0"
        >
          Open 7-Day Purchase Gate ({m.coolingItems.length})
          <ArrowUpRight className="w-4 h-4 text-[#DFF47A]" />
        </button>
      </div>

      {/* 50% Cap Guardrail + Shrink Two Key Categories (Housing & Transport) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Housing Monitor */}
        <div className="lg:col-span-6 bento-card p-6">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-[#111315]" />
                <h2 className="font-display text-lg font-extrabold text-[#111315]">
                  Key Category 1: Housing Monitor
                </h2>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Target: ≤ half of Essentials (≤ 25% of take-home income).
              </p>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                m.housingPctOfIncome <= 25
                  ? 'bg-[#E2F5EA] text-[#1B4D35]'
                  : 'bg-[#FEE2E2] text-[#991B1B]'
              }`}
            >
              {m.housingPctOfIncome}% of Income
            </span>
          </div>

          <HelpStrip text="Checks your housing cost against the ≤25% of income rule. Tick off the rent-saving tactics below whenever you renegotiate or house-hack." className="mb-3" />

          <div className="p-4 rounded-2xl bg-[#F6F7F9] mb-4">
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span>Current Housing: {fmt(m.housingSpent)}/mo</span>
              <span>Target ≤ {fmt(Math.round(state.monthlyIncome * 0.25))}/mo</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5E7EB] overflow-hidden">
              <div
                style={{ width: `${Math.min(100, (m.housingPctOfIncome / 25) * 100)}%` }}
                className={`h-full rounded-full ${
                  m.housingPctOfIncome <= 25 ? 'bg-[#111315]' : 'bg-[#DC2626]'
                }`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[#111315]">
              Rent Renegotiation &amp; House-Hacking Checklist
            </div>
            {HOUSING_TACTICS.map((tactic, idx) => (
              <label key={tactic} className="flex items-start gap-2 text-xs text-[#374151] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(state.housingChecklist[idx])}
                  onChange={() =>
                    onUpdateState((prev) => {
                      const next = [...prev.housingChecklist];
                      next[idx] = !next[idx];
                      return { ...prev, housingChecklist: next };
                    })
                  }
                  className="mt-0.5 rounded accent-[#111315]"
                />
                <span className={state.housingChecklist[idx] ? 'line-through text-[#9CA3AF]' : ''}>
                  {tactic}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Transport Monitor + Overall 50% Cap */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bento-card p-6">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-[#111315]" />
                  <h2 className="font-display text-lg font-extrabold text-[#111315]">
                    Key Category 2: Transport Monitor
                  </h2>
                </div>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  EMI + fuel + insurance + maintenance + parking. Avoid new-car status debt!
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  m.transportPctOfEssentials < 30
                    ? 'bg-[#E2F5EA] text-[#1B4D35]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {m.transportPctOfIncome}% of Income
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F7F9]">
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span>Monthly Transport: {fmt(m.transportSpent)}</span>
                <span>{m.transportPctOfEssentials}% of Essentials Budget</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#E5E7EB] overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, m.transportPctOfEssentials)}%` }}
                  className="h-full bg-[#111315] rounded-full"
                />
              </div>
              <p className="text-[11px] text-[#6B7280] mt-2">
                How to use: Log all transport costs under Essentials to see if commuting eats too much of your 50% budget. Mark&apos;s Rule: Buy reliable used cars past major depreciation — or go car-free in walkable/metro cities.
              </p>
            </div>
          </div>

          <div className="bento-card p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-base font-extrabold text-[#111315]">
                Overall 50% Essentials Guardrail
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                  overCap ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#E8F896] text-[#111315]'
                }`}
              >
                {overCap ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                {m.essentialsPctOfIncome}% / 50% Cap
              </span>
            </div>
            <div className="h-3 rounded-full bg-[#EEF1F5] overflow-hidden">
              <div
                style={{ width: `${Math.min(100, (m.essentialsPctOfIncome / 50) * 100)}%` }}
                className={`h-full rounded-full ${overCap ? 'bg-[#DC2626]' : 'bg-[#111315]'}`}
              />
            </div>
            <div className="flex justify-between text-xs text-[#6B7280] mt-2">
              <span>Spent: {fmt(m.essentialsSpent)}</span>
              <span>50% Cap: {fmt(m.essentialsBudget)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Essentials Ledger + Subscription Leak Auditor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Essentials Ledger */}
        <div className="lg:col-span-7 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              Essentials Expense Ledger
            </h2>
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value as 'all' | EssentialCategory)}
              className="px-3 py-1.5 rounded-full bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-semibold"
            >
              <option value="all">All Categories</option>
              <option value="housing">Housing</option>
              <option value="transport">Transport</option>
              <option value="groceries">Groceries</option>
              <option value="utilities">Utilities</option>
              <option value="insurance">Insurance</option>
              <option value="clothes">Clothes</option>
              <option value="other">Other</option>
            </select>
          </div>

          <HelpStrip text="Record only real living needs here (rent, groceries, utilities, transport, insurance). Use the filter dropdown to inspect any category." className="mb-3" />

          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
            <input
              type="text"
              placeholder="Expense (e.g. Monthly groceries)"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              className="sm:col-span-5 px-3.5 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            />
            <select
              value={expCat}
              onChange={(e) => setExpCat(e.target.value as EssentialCategory)}
              className="sm:col-span-3 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            >
              <option value="housing">Housing</option>
              <option value="groceries">Groceries</option>
              <option value="transport">Transport</option>
              <option value="utilities">Utilities</option>
              <option value="insurance">Insurance</option>
              <option value="clothes">Clothes</option>
              <option value="other">Other</option>
            </select>
            <input
              type="number"
              placeholder="Amount"
              value={expAmt}
              onChange={(e) => setExpAmt(e.target.value)}
              className="sm:col-span-3 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
            />
            <button
              type="submit"
              className="sm:col-span-1 py-2 rounded-2xl bg-[#111315] text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {filteredExpenses.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2]"
              >
                <div>
                  <div className="text-xs font-bold text-[#111315]">{e.title}</div>
                  <div className="text-[11px] text-[#6B7280] capitalize">
                    {e.category} · {e.date}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-extrabold text-sm text-[#111315]">
                    {fmt(e.amount)}
                  </span>
                  <button
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        essentialExpenses: prev.essentialExpenses.filter((x) => x.id !== e.id),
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
        </div>

        {/* Subscription & Bank Statement Leak Auditor */}
        <div className="lg:col-span-5 bento-card p-6">
          <div className="flex items-center gap-2 mb-1">
            <Scissors className="w-4 h-4 text-[#111315]" />
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              Subscription Leak Auditor
            </h2>
          </div>
          <p className="text-xs text-[#6B7280] mb-3">
            Audit bank statements: cancel unused apps, streaming bundles &amp; forgotten trials.
          </p>

          <HelpStrip text="Add recurring charges, mark unused ones as 'Leak', and click Cancel to track how much money you save every year!" className="mb-3" />

          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <div className="p-3 rounded-2xl bg-[#FEE2E2]/65">
              <div className="text-[10px] font-bold uppercase text-[#991B1B]">Active Leaks</div>
              <div className="font-display text-lg font-extrabold text-[#991B1B]">
                {fmt(m.activeLeakMonthly)}/mo
              </div>
              <div className="text-[10px] text-[#991B1B]">
                {fmt(m.activeLeakMonthly * 12)}/yr draining
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#E2F5EA]">
              <div className="text-[10px] font-bold uppercase text-[#1B4D35]">Reclaimed</div>
              <div className="font-display text-lg font-extrabold text-[#1B4D35]">
                {fmt(m.reclaimedMonthly)}/mo
              </div>
              <div className="text-[10px] text-[#1B4D35]">
                +{fmt(m.reclaimedMonthly * 12)}/yr saved!
              </div>
            </div>
          </div>

          <form onSubmit={handleAddSub} className="grid grid-cols-12 gap-1.5 mb-3">
            <input
              type="text"
              placeholder="Subscription name"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="col-span-5 px-3 py-2 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            />
            <input
              type="number"
              placeholder="Monthly"
              value={subCost}
              onChange={(e) => setSubCost(e.target.value)}
              className="col-span-3 px-2.5 py-2 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
            />
            <select
              value={subTag}
              onChange={(e) => setSubTag(e.target.value as 'essential' | 'leak')}
              className="col-span-2 px-1.5 py-2 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] text-[11px]"
            >
              <option value="leak">Leak</option>
              <option value="essential">Need</option>
            </select>
            <button
              type="submit"
              className="col-span-2 py-2 rounded-xl bg-[#111315] text-white text-xs font-bold cursor-pointer"
            >
              Add
            </button>
          </form>

          <div className="space-y-2 max-h-[240px] overflow-y-auto">
            {state.subscriptions.map((sub) => (
              <div
                key={sub.id}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                  sub.cancelled
                    ? 'bg-[#F6F7F9] border-[#ECEEF2] opacity-70'
                    : sub.tag === 'leak'
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : 'bg-[#F6F7F9] border-[#ECEEF2]'
                }`}
              >
                <div>
                  <div className={`text-xs font-bold ${sub.cancelled ? 'line-through text-[#6B7280]' : 'text-[#111315]'}`}>
                    {sub.name}
                  </div>
                  <div className="text-[10px] text-[#6B7280]">
                    {fmt(sub.monthlyCost)}/mo · {sub.tag === 'leak' ? 'Lifestyle Leak' : 'True Essential'}
                  </div>
                </div>
                <button
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      subscriptions: prev.subscriptions.map((s) =>
                        s.id === sub.id ? { ...s, cancelled: !s.cancelled } : s
                      ),
                    }))
                  }
                  className={`text-[11px] font-bold px-3 py-1 rounded-full cursor-pointer transition ${
                    sub.cancelled
                      ? 'bg-white border border-[#E5E7EB] text-[#6B7280]'
                      : 'bg-[#111315] text-white hover:bg-[#23272B]'
                  }`}
                >
                  {sub.cancelled ? 'Undo' : 'Cancel'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
