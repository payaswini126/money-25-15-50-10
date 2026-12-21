import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Award,
  Layers,
} from 'lucide-react';
import { AppState, AssetTier, TaxCountry } from '../types';
import {
  computeCompoundSeries,
  computeMetrics,
  formatCurrency,
  futureValueMonthly,
} from '../utils/finance';

interface GrowthViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const TIER_META: Record<
  AssetTier,
  { label: string; risk: string; badgeBg: string; desc: string; order: number }
> = {
  index_funds: {
    label: '1. Index Funds',
    risk: 'Low–Steady · Foundation',
    badgeBg: 'bg-[#E8F896]',
    desc: 'Own a slice of the whole market (S&P 500 / Nifty 50 / MSCI World). Quiet compounding.',
    order: 1,
  },
  real_estate: {
    label: '2. Real Estate / REITs',
    risk: 'Moderate · Cashflow',
    badgeBg: 'bg-[#E2F5EA]',
    desc: 'Rental property or REITs — own shares of real buildings without massive capital.',
    order: 2,
  },
  skills: {
    label: '3. High-Income Skills',
    risk: 'Fastest ROI · Unstealable',
    badgeBg: 'bg-[#E5E0FC]',
    desc: 'Coding, AI, sales, copywriting, editing — no one can take it away from you.',
    order: 3,
  },
  online_business: {
    label: '4. Online Businesses',
    risk: 'High Effort · Big Upside',
    badgeBg: 'bg-[#FCEFA8]',
    desc: 'Digital products, micro-SaaS, e-commerce — expect iterations before traction.',
    order: 4,
  },
  individual_stocks: {
    label: '5. Individual Stocks',
    risk: 'Higher Risk · Keep Small',
    badgeBg: 'bg-[#FFE8D6]',
    desc: 'Treat like a hobby unless deeply researched — never your main foundation.',
    order: 5,
  },
  alternatives: {
    label: '6. Alternatives / Moonshots',
    risk: 'Very High Risk · ≤10% Cap',
    badgeBg: 'bg-[#FADCE8]',
    desc: 'Bitcoin, Ethereum, gold, collectibles — fun moonshots, never risk more than you can lose.',
    order: 6,
  },
};

const AUTO_INVEST_STEPS = [
  'Open low-cost index broker / tax-advantaged account',
  'Select Accumulation (Acc) funds so dividends auto-reinvest',
  'Schedule automatic payday transfer (25% of income)',
  'Stop fiddling with charts — focus on growing income!',
];

export const GrowthView: React.FC<GrowthViewProps> = ({ state, onUpdateState }) => {
  const m = computeMetrics(state);
  const fmt = (n: number, compact = false) => formatCurrency(n, state.currency, compact);

  // Billy vs Phil interactive calculator
  const [currentAge, setCurrentAge] = useState(22);
  const [retireAge, setRetireAge] = useState(60);
  const [monthlyInv, setMonthlyInv] = useState(Math.max(2000, Math.round(state.monthlyIncome * 0.25)));
  const [returnPct, setReturnPct] = useState(10);

  const billyYears = Math.max(5, retireAge - currentAge);
  const philYears = Math.max(1, billyYears - 10);
  const philMonthly = Math.round(monthlyInv * 1.5); // Phil invests 50% more to try catching up!

  const billyResult = futureValueMonthly(monthlyInv, returnPct, billyYears);
  const philResult = futureValueMonthly(philMonthly, returnPct, philYears);

  const billySeries = computeCompoundSeries(monthlyInv, returnPct, billyYears);
  const philSeries = computeCompoundSeries(philMonthly, returnPct, philYears);

  const chartData = billySeries.map((pt) => {
    const age = currentAge + pt.year;
    const philIdx = pt.year - 10;
    const philVal = philIdx >= 0 && philIdx < philSeries.length ? philSeries[philIdx].value : 0;
    return {
      age,
      billy: pt.value,
      phil: philVal,
      contributed: pt.contributed,
    };
  });

  // Add Asset form
  const [assetName, setAssetName] = useState('');
  const [assetTier, setAssetTier] = useState<AssetTier>('index_funds');
  const [assetValue, setAssetValue] = useState('');
  const [assetMonthly, setAssetMonthly] = useState('');

  // Add Skill form
  const [skillName, setSkillName] = useState('');
  const [skillHours, setSkillHours] = useState('20');
  const [skillSide, setSkillSide] = useState('5000');

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    const val = Math.max(0, Number(assetValue) || 0);
    const mo = Math.max(0, Number(assetMonthly) || 0);
    onUpdateState((prev) => ({
      ...prev,
      growthAssets: [
        ...prev.growthAssets,
        {
          id: `ga-${Date.now()}`,
          name: assetName.trim(),
          tier: assetTier,
          value: val,
          monthlyContribution: mo,
        },
      ],
    }));
    setAssetName('');
    setAssetValue('');
    setAssetMonthly('');
  };

  const handleDeleteAsset = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      growthAssets: prev.growthAssets.filter((a) => a.id !== id),
    }));
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          id: `sk-${Date.now()}`,
          skill: skillName.trim(),
          hoursInvested: Math.max(0, Number(skillHours) || 0),
          targetHours: 100,
          monthlySideIncome: Math.max(0, Number(skillSide) || 0),
        },
      ],
    }));
    setSkillName('');
  };

  const setPiePreset = (dom: number, intl: number, bonds: number) => {
    onUpdateState((prev) => ({
      ...prev,
      threeFund: { ...prev.threeFund, domesticIndex: dom, internationalIndex: intl, bonds },
    }));
  };

  const pieData = [
    { name: 'US / Domestic Index', value: state.threeFund.domesticIndex, color: '#111315' },
    { name: 'International Index', value: state.threeFund.internationalIndex, color: '#C4E94B' },
    { name: 'Bonds (Stability)', value: state.threeFund.bonds, color: '#B4A7F5' },
  ];

  const countryTaxAccounts = state.taxAccounts.filter((t) => t.country === state.taxCountry);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-[28px] bg-[#E8F896] border border-[#D8ED6E] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315] text-[#DFF47A] text-[11px] font-bold">
            <TrendingUp className="w-3.5 h-3.5" /> PART 1 · 25% GROWTH
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
            The 25% That Works For You
          </h1>
          <p className="text-sm text-[#354010] mt-1 max-w-2xl">
            "If you don&apos;t own something, you are what&apos;s owned." Automatically convert 25% of
            every paycheck into assets that compound quietly while you build high-income skills.
          </p>
        </div>
        <div className="bg-white/85 rounded-2xl p-4 border border-white shrink-0 min-w-[210px]">
          <div className="text-[11px] font-bold text-[#6B7280] uppercase">Total Growth Portfolio</div>
          <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
            {fmt(m.totalGrowthAssets)}
          </div>
          <div className="text-xs font-semibold text-[#3B4712] mt-1">
            +{fmt(m.sideHustleMonthly)}/mo from Skills
          </div>
        </div>
      </div>

      {/* Billy vs Phil Compound Growth Calculator */}
      <div className="bento-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#111315]">
              Billy vs. Phil Compound Growth Simulator
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Start Now (Billy: {fmt(monthlyInv)}/mo) vs Wait 10 Years (Phil: {fmt(philMonthly)}/mo —
              50% MORE each month!) at {returnPct}% avg annual return.
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#E8F896] text-[#111315]">
            S&amp;P 500 100-yr avg ≈ 10%/yr
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sliders & Outcomes */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Start Age (Billy)</span>
                <span className="font-bold">{currentAge} yrs (Phil starts at {currentAge + 10})</span>
              </div>
              <input
                type="range"
                min={18}
                max={45}
                value={currentAge}
                onChange={(e) => setCurrentAge(Number(e.target.value))}
                className="w-full accent-[#111315]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Target Age</span>
                <span className="font-bold">{retireAge} yrs</span>
              </div>
              <input
                type="range"
                min={Math.max(currentAge + 12, 40)}
                max={75}
                value={retireAge}
                onChange={(e) => setRetireAge(Number(e.target.value))}
                className="w-full accent-[#111315]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Billy&apos;s Monthly Investment</span>
                <span className="font-bold">{fmt(monthlyInv)}/mo</span>
              </div>
              <input
                type="range"
                min={500}
                max={Math.max(100000, state.monthlyIncome)}
                step={500}
                value={monthlyInv}
                onChange={(e) => setMonthlyInv(Number(e.target.value))}
                className="w-full accent-[#111315]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Expected Annual Return</span>
                <span className="font-bold">{returnPct}% / yr</span>
              </div>
              <input
                type="range"
                min={5}
                max={15}
                step={0.5}
                value={returnPct}
                onChange={(e) => setReturnPct(Number(e.target.value))}
                className="w-full accent-[#111315]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-[#111315] text-white">
                <div className="text-[11px] font-bold text-[#DFF47A]">START NOW (BILLY)</div>
                <div className="font-display text-xl font-extrabold mt-1">
                  {fmt(billyResult.value, true)}
                </div>
                <div className="text-[11px] text-white/70 mt-1">
                  Put in: {fmt(billyResult.contributed, true)}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB]">
                <div className="text-[11px] font-bold text-[#6B7280]">WAIT 10 YRS (PHIL)</div>
                <div className="font-display text-xl font-extrabold text-[#111315] mt-1">
                  {fmt(philResult.value, true)}
                </div>
                <div className="text-[11px] text-[#6B7280] mt-1">
                  Put in: {fmt(philResult.contributed, true)}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#E8F896]/65 text-xs font-semibold text-[#111315]">
              🚀 Starting now beats waiting 10 years by{' '}
              <span className="font-extrabold">
                {fmt(Math.max(0, billyResult.value - philResult.value), true)}
              </span>{' '}
              — even though Phil invests 50% more every single month!
            </div>
          </div>

          {/* Chart */}
          <div className="lg:col-span-7 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="billyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#94C91A" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#DFF47A" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="philGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B7CE8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#DCD6FA" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="age" tickFormatter={(v) => `Age ${v}`} tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => fmt(v, true)} tick={{ fontSize: 11 }} width={72} />
                <Tooltip
                  formatter={(value, name) => [
                    fmt(Number(value ?? 0)),
                    name === 'billy'
                      ? 'Start Now (Billy)'
                      : name === 'phil'
                      ? 'Wait 10 Yrs (Phil)'
                      : 'Billy Contributed',
                  ]}
                  labelFormatter={(l) => `Age ${l}`}
                  contentStyle={{ borderRadius: 16, border: '1px solid #ECEEF2' }}
                />
                <Area
                  type="monotone"
                  dataKey="billy"
                  stroke="#111315"
                  strokeWidth={2.5}
                  fill="url(#billyGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="phil"
                  stroke="#6D5BD0"
                  strokeWidth={2}
                  fill="url(#philGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3-Fund Portfolio Pie + Tax-Advantaged Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 3-Fund Portfolio Pie & Auto-Invest */}
        <div className="lg:col-span-6 bento-card p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#111315]">
                3-Fund Portfolio Pie &amp; Auto-Invest
              </h2>
              <p className="text-xs text-[#6B7280]">
                Simple, low-fee global diversification — automate and stop fiddling!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-4">
            {[
              { label: 'Aggressive 90/10 (60/30/10)', d: 60, i: 30, b: 10 },
              { label: 'Moderate 80/20 (50/30/20)', d: 50, i: 30, b: 20 },
              { label: 'Conservative 70/30 (45/25/30)', d: 45, i: 25, b: 30 },
            ].map((p) => (
              <button
                key={p.label}
                onClick={() => setPiePreset(p.d, p.i, p.b)}
                className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-[#F6F7F9] hover:bg-[#111315] hover:text-white transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${Number(v ?? 0)}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>US / Domestic Index</span>
                  <span>{state.threeFund.domesticIndex}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  value={state.threeFund.domesticIndex}
                  onChange={(e) => {
                    const dom = Number(e.target.value);
                    const rem = 100 - dom;
                    const intl = Math.round(rem * 0.7);
                    setPiePreset(dom, intl, rem - intl);
                  }}
                  className="w-full accent-[#111315]"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>International Index (MSCI World)</span>
                  <span>{state.threeFund.internationalIndex}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  value={state.threeFund.internationalIndex}
                  onChange={(e) => {
                    const intl = Number(e.target.value);
                    const bonds = Math.max(0, 100 - state.threeFund.domesticIndex - intl);
                    setPiePreset(100 - intl - bonds, intl, bonds);
                  }}
                  className="w-full accent-[#94C91A]"
                />
              </div>
              <div className="flex justify-between font-bold text-[#4E4299]">
                <span>Bonds (Treasury / G-Sec)</span>
                <span>{state.threeFund.bonds}%</span>
              </div>

              {/* Accumulation vs Distribution */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      threeFund: { ...prev.threeFund, dividendMode: 'accumulation' },
                    }))
                  }
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                    state.threeFund.dividendMode === 'accumulation'
                      ? 'bg-[#111315] text-[#DFF47A]'
                      : 'bg-[#F6F7F9] text-[#6B7280]'
                  }`}
                >
                  Accumulation ✓
                </button>
                <button
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      threeFund: { ...prev.threeFund, dividendMode: 'distribution' },
                    }))
                  }
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                    state.threeFund.dividendMode === 'distribution'
                      ? 'bg-[#111315] text-white'
                      : 'bg-[#F6F7F9] text-[#6B7280]'
                  }`}
                >
                  Distribution
                </button>
              </div>
              <p className="text-[11px] text-[#6B7280]">
                {state.threeFund.dividendMode === 'accumulation'
                  ? 'Recommended: Accumulation automatically reinvests dividends to supercharge compounding.'
                  : 'Distribution pays dividends as cash. Switch to Accumulation for hands-free growth!'}
              </p>
            </div>
          </div>

          {/* Payday Auto-Invest Checklist */}
          <div className="mt-4 pt-4 border-t border-[#ECEEF2] space-y-2">
            <div className="text-xs font-bold text-[#111315]">Payday Auto-Invest Checklist</div>
            {AUTO_INVEST_STEPS.map((step, idx) => {
              const done = state.threeFund.autoInvestChecked[idx];
              return (
                <label
                  key={step}
                  className="flex items-center gap-2.5 text-xs text-[#374151] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(done)}
                    onChange={() =>
                      onUpdateState((prev) => {
                        const next = [...prev.threeFund.autoInvestChecked];
                        next[idx] = !next[idx];
                        return { ...prev, threeFund: { ...prev.threeFund, autoInvestChecked: next } };
                      })
                    }
                    className="rounded accent-[#111315]"
                  />
                  <span className={done ? 'line-through text-[#9CA3AF]' : ''}>{step}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Tax-Advantaged Accounts Tracker */}
        <div className="lg:col-span-6 bento-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#111315]">
                  Tax-Advantaged Accounts
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Legally keep more of your compounding returns — never miss employer match!
                </p>
              </div>
              <div className="inline-flex p-1 bg-[#F6F7F9] rounded-full">
                {(['IN', 'UK', 'US'] as TaxCountry[]).map((code) => (
                  <button
                    key={code}
                    onClick={() => onUpdateState((prev) => ({ ...prev, taxCountry: code }))}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      state.taxCountry === code
                        ? 'bg-[#111315] text-white'
                        : 'text-[#6B7280] hover:text-[#111315]'
                    }`}
                  >
                    {code === 'IN' ? '🇮🇳 India' : code === 'UK' ? '🇬🇧 UK' : '🇺🇸 US'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {countryTaxAccounts.map((acc) => {
                const pct = Math.min(100, Math.round((acc.contributed / Math.max(1, acc.annualLimit)) * 100));
                const taxSym = acc.country === 'IN' ? '₹' : acc.country === 'UK' ? '£' : '$';
                return (
                  <div
                    key={acc.id}
                    className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#111315]">{acc.name}</span>
                          {acc.employerMatch && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F896] text-[#111315]">
                              Employer Match
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6B7280] mt-0.5">{acc.benefitNote}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-extrabold text-[#111315]">
                          {taxSym}
                          {acc.contributed.toLocaleString()} / {taxSym}
                          {acc.annualLimit.toLocaleString()}
                        </div>
                        <div className="text-[11px] font-semibold text-[#6B7280]">{pct}% maxed</div>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-white overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#111315] rounded-full transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() =>
                          onUpdateState((prev) => ({
                            ...prev,
                            taxAccounts: prev.taxAccounts.map((t) =>
                              t.id === acc.id
                                ? {
                                    ...t,
                                    contributed: Math.min(
                                      t.annualLimit,
                                      t.contributed + Math.round(t.annualLimit * 0.1)
                                    ),
                                  }
                                : t
                            ),
                          }))
                        }
                        className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#111315] hover:text-white transition cursor-pointer"
                      >
                        +10% Contribution
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 p-3.5 rounded-2xl bg-[#E5E0FC]/60 text-xs text-[#2D2457] font-medium flex items-center gap-2">
            <Award className="w-4 h-4 shrink-0 text-[#4E3FD4]" />
            Tip: Always capture 100% of any Employer Match first — it is an instant, risk-free 100% return.
          </div>
        </div>
      </div>

      {/* 6-Tier Growth Asset Risk-Reward Ladder + High-Income Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 6-Tier Asset Ladder & Portfolio */}
        <div className="lg:col-span-8 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#111315] flex items-center gap-2">
                <Layers className="w-5 h-5" /> 6-Tier Growth Asset Risk Ladder
              </h2>
              <p className="text-xs text-[#6B7280]">
                Build your foundation on Index Funds &amp; Skills first; cap Moonshots at ≤10%.
              </p>
            </div>
            {m.alternativesPct > 10 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEE2E2] text-[#991B1B] text-xs font-bold">
                <AlertTriangle className="w-3.5 h-3.5" /> Moonshots at {m.alternativesPct}% (&gt;10% cap!)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2F5EA] text-[#1B4D35] text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Moonshots safely at {m.alternativesPct}% (≤10%)
              </span>
            )}
          </div>

          {/* Add Asset Form */}
          <form onSubmit={handleAddAsset} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
            <input
              type="text"
              placeholder="Asset name (e.g. Nifty 50 Index)"
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              className="sm:col-span-4 px-3.5 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-medium"
            />
            <select
              value={assetTier}
              onChange={(e) => setAssetTier(e.target.value as AssetTier)}
              className="sm:col-span-3 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-medium"
            >
              {(Object.keys(TIER_META) as AssetTier[]).map((k) => (
                <option key={k} value={k}>
                  {TIER_META[k].label}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Current Value"
              value={assetValue}
              onChange={(e) => setAssetValue(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
            />
            <input
              type="number"
              placeholder="Monthly SIP"
              value={assetMonthly}
              onChange={(e) => setAssetMonthly(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-bold"
            />
            <button
              type="submit"
              className="sm:col-span-1 py-2 rounded-2xl bg-[#111315] text-white flex items-center justify-center hover:bg-[#23272B] cursor-pointer"
              title="Add Asset"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          {/* Holdings List */}
          <div className="space-y-2.5">
            {state.growthAssets.map((a) => {
              const meta = TIER_META[a.tier];
              const pct =
                m.totalGrowthAssets > 0 ? Math.round((a.value / m.totalGrowthAssets) * 100) : 0;
              return (
                <div
                  key={a.id}
                  className="p-3.5 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${meta.badgeBg} text-[#111315]`}>
                        {meta.label}
                      </span>
                      <span className="text-sm font-bold text-[#111315]">{a.name}</span>
                    </div>
                    <div className="text-[11px] text-[#6B7280]">{a.notes || meta.desc}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-display font-extrabold text-sm text-[#111315]">
                        {fmt(a.value)}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        {pct}% · +{fmt(a.monthlyContribution)}/mo
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteAsset(a.id)}
                      className="p-1.5 rounded-full text-[#9CA3AF] hover:text-[#DC2626] hover:bg-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {state.growthAssets.length === 0 && (
              <div className="p-6 text-center text-xs text-[#6B7280] bg-[#F6F7F9] rounded-2xl">
                No growth assets logged yet. Start with an Index Fund or High-Income Skill above!
              </div>
            )}
          </div>
        </div>

        {/* High-Income Skills & Side Hustle Tracker */}
        <div className="lg:col-span-4 bento-card p-6">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-[#4E3FD4]" />
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              High-Income Skills
            </h2>
          </div>
          <p className="text-xs text-[#6B7280] mb-4">
            Fastest ROI asset on the ladder — grow your income, then feed side cash into Index Funds!
          </p>

          <form onSubmit={handleAddSkill} className="space-y-2 mb-4">
            <input
              type="text"
              placeholder="Skill (e.g. Copywriting, Coding, Video Editing)"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Hours practiced"
                value={skillHours}
                onChange={(e) => setSkillHours(e.target.value)}
                className="px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
              />
              <input
                type="number"
                placeholder="Monthly side income"
                value={skillSide}
                onChange={(e) => setSkillSide(e.target.value)}
                className="px-3 py-2 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-2xl bg-[#111315] text-white text-xs font-bold hover:bg-[#23272B] cursor-pointer"
            >
              + Track High-Income Skill
            </button>
          </form>

          <div className="space-y-3">
            {state.skills.map((sk) => {
              const pct = Math.min(100, Math.round((sk.hoursInvested / Math.max(1, sk.targetHours)) * 100));
              return (
                <div key={sk.id} className="p-3.5 rounded-2xl bg-[#E5E0FC]/45 border border-[#DCD6FA]">
                  <div className="flex justify-between items-start">
                    <div className="font-bold text-xs text-[#111315]">{sk.skill}</div>
                    <span className="text-[11px] font-extrabold text-[#3B3070]">
                      +{fmt(sk.monthlySideIncome)}/mo
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden">
                    <div style={{ width: `${pct}%` }} className="h-full bg-[#111315] rounded-full" />
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-[11px] text-[#4B5563]">
                      {sk.hoursInvested} / {sk.targetHours} hrs
                    </span>
                    <button
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          skills: prev.skills.map((item) =>
                            item.id === sk.id
                              ? { ...item, hoursInvested: item.hoursInvested + 5 }
                              : item
                          ),
                        }))
                      }
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#111315] hover:bg-[#111315] hover:text-white transition cursor-pointer"
                    >
                      +5 hrs
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
