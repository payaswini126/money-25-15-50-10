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
  CartesianGrid,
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
  computeMonthlyCompoundSeries,
  computeMetrics,
  formatCurrency,
  futureValueMonthly,
} from '../utils/finance';
import { HelpStrip } from './HelpStrip';

interface GrowthViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

type HorizonKey = '1y' | '3y' | '5y' | '10y' | 'full';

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

  // Interactive Compound Growth Calculator
  const [currentAge, setCurrentAge] = useState(22);
  const [retireAge, setRetireAge] = useState(60);
  const [monthlyInv, setMonthlyInv] = useState(Math.max(2000, Math.round(state.monthlyIncome * 0.25)));
  const [returnPct, setReturnPct] = useState(10);
  const [horizon, setHorizon] = useState<HorizonKey>('1y');

  const billyYears = Math.max(5, retireAge - currentAge);
  const philYears = Math.max(1, billyYears - 10);
  const philMonthly = Math.round(monthlyInv * 1.5);

  const m1y = futureValueMonthly(monthlyInv, returnPct, 1);
  const m3y = futureValueMonthly(monthlyInv, returnPct, 3);
  const m5y = futureValueMonthly(monthlyInv, returnPct, 5);
  const m10y = futureValueMonthly(monthlyInv, returnPct, 10);
  const billyResult = futureValueMonthly(monthlyInv, returnPct, billyYears);
  const philResult = futureValueMonthly(philMonthly, returnPct, philYears);

  // Build zoomed chart data for the selected horizon
  const monthly1y = computeMonthlyCompoundSeries(monthlyInv, returnPct, 12);
  const billySeries = computeCompoundSeries(monthlyInv, returnPct, billyYears);
  const philSeries = computeCompoundSeries(philMonthly, returnPct, philYears);

  const chartData = (() => {
    if (horizon === '1y') {
      return monthly1y.map((pt) => ({
        xLabel: pt.label,
        totalValue: pt.value,
        contributed: pt.contributed,
        phil: 0,
      }));
    }
    if (horizon === '3y' || horizon === '5y' || horizon === '10y') {
      const yrs = horizon === '3y' ? 3 : horizon === '5y' ? 5 : 10;
      const pts = computeMonthlyCompoundSeries(monthlyInv, returnPct, yrs * 12);
      // Sample cleanly (every 3 months for 3y/5y, every 6 months for 10y) so curve is smooth & readable
      const step = horizon === '10y' ? 6 : 3;
      return pts
        .filter((p) => p.month % step === 0 || p.month === 1 || p.month === yrs * 12)
        .map((pt) => ({
          xLabel: pt.month % 12 === 0 ? `Yr ${pt.month / 12}` : `Mo ${pt.month}`,
          totalValue: pt.value,
          contributed: pt.contributed,
          phil: 0,
        }));
    }
    return billySeries.map((pt) => {
      const age = currentAge + pt.year;
      const philIdx = pt.year - 10;
      const philVal = philIdx >= 0 && philIdx < philSeries.length ? philSeries[philIdx].value : 0;
      return {
        xLabel: `Age ${age}`,
        totalValue: pt.value,
        contributed: pt.contributed,
        phil: philVal,
      };
    });
  })();

  const activeSummary = (() => {
    if (horizon === '1y')
      return {
        title: 'Year 1 Growth (Month 1 → Month 12)',
        contributed: m1y.contributed,
        value: m1y.value,
        profit: m1y.profit,
      };
    if (horizon === '3y')
      return { title: 'After 3 Years', contributed: m3y.contributed, value: m3y.value, profit: m3y.profit };
    if (horizon === '5y')
      return { title: 'After 5 Years', contributed: m5y.contributed, value: m5y.value, profit: m5y.profit };
    if (horizon === '10y')
      return { title: 'After 10 Years', contributed: m10y.contributed, value: m10y.value, profit: m10y.profit };
    return {
      title: `Full Journey (${billyYears} Years · Age ${currentAge} → ${retireAge})`,
      contributed: billyResult.contributed,
      value: billyResult.value,
      profit: billyResult.profit,
    };
  })();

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

  const HORIZON_BUTTONS: { id: HorizonKey; label: string }[] = [
    { id: '1y', label: '1 Year' },
    { id: '3y', label: '3 Years' },
    { id: '5y', label: '5 Years' },
    { id: '10y', label: '10 Years' },
    { id: 'full', label: `Full (${billyYears} Yrs)` },
  ];

  const MILESTONES: { id: HorizonKey; label: string; res: { value: number; contributed: number; profit: number } }[] = [
    { id: '1y', label: 'After 1 Year', res: m1y },
    { id: '3y', label: 'After 3 Years', res: m3y },
    { id: '5y', label: 'After 5 Years', res: m5y },
    { id: '10y', label: 'After 10 Years', res: m10y },
    { id: 'full', label: `At Age ${retireAge}`, res: billyResult },
  ];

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
            &ldquo;If you don&apos;t own something, you are what&apos;s owned.&rdquo; Automatically convert 25% of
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

      {/* Compound Growth Simulator (Zoomed 1Y / 3Y / 5Y / 10Y / Full + Billy vs Phil) */}
      <div className="bento-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#111315]">
              Compound Growth &amp; Billy vs. Phil Simulator
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              See both your zoomed Month-by-Month 1-Year growth and long-term compounding power.
            </p>
          </div>

          {/* Horizon Pill Toggles */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F6F7F9] border border-[#ECEEF2] rounded-full">
            {HORIZON_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                onClick={() => setHorizon(btn.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  horizon === btn.id
                    ? 'bg-[#111315] text-[#DFF47A] shadow-sm'
                    : 'text-[#4B5563] hover:text-[#111315]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <HelpStrip
          text="Move the sliders on the left to match your monthly investment and expected return (10% is the S&P 500 historical average). Click 1 Year, 3 Years, 5 Years, 10 Years, or Full above to zoom the chart in or out."
          className="mb-5"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sliders & Active Summary */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Monthly Investment (25% Growth)</span>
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Start Age</span>
                  <span className="font-bold">{currentAge} yrs</span>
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
            </div>

            {/* Active Timeframe Callout */}
            <div className="p-4 rounded-2xl bg-[#111315] text-white space-y-2">
              <div className="text-[11px] font-bold text-[#DFF47A] uppercase tracking-wider">
                {activeSummary.title}
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px] text-white/65">Total Worth</div>
                  <div className="font-display text-2xl font-extrabold">
                    {fmt(activeSummary.value)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-white/65">Free Compound Profit</div>
                  <div className="font-display text-lg font-extrabold text-[#DFF47A]">
                    +{fmt(activeSummary.profit)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-white/75 pt-1 border-t border-white/10">
                You put in <strong>{fmt(activeSummary.contributed)}</strong> → Worth{' '}
                <strong>{fmt(activeSummary.value)}</strong>
              </div>
            </div>

            {horizon === 'full' ? (
              <div className="p-3.5 rounded-2xl bg-[#E8F896]/70 text-xs font-semibold text-[#111315]">
                🚀 <strong>Billy vs. Phil:</strong> Starting now ({fmt(monthlyInv)}/mo) beats waiting 10
                years ({fmt(philMonthly)}/mo) by{' '}
                <span className="font-extrabold">
                  {fmt(Math.max(0, billyResult.value - philResult.value), true)}
                </span>{' '}
                — even though Phil invests 50% more every month!
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[#E8F896]/60 text-xs text-[#2E380E]">
                💡 Early years build your habit and snowball. Click <strong>Full ({billyYears} Yrs)</strong>{' '}
                above to see how starting now beats waiting 10 years (Billy vs. Phil)!
              </div>
            )}
          </div>

          {/* Zoomed Chart + Clear Color Legend */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center gap-4 mb-2 px-1 text-xs font-semibold text-[#374151]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#111315] border-2 border-[#94C91A]" />
                Total Value (Principal + Returns)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#9CA3AF]" />
                Amount You Put In
              </span>
              {horizon === 'full' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#6D5BD0]" />
                  Wait 10 Yrs (Phil · {fmt(philMonthly)}/mo)
                </span>
              )}
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                  <defs>
                    <linearGradient id="totalValGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#94C91A" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#DFF47A" stopOpacity={0.08} />
                    </linearGradient>
                    <linearGradient id="contribGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9CA3AF" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#E5E7EB" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="philGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B7CE8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#DCD6FA" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F5" vertical={false} />
                  <XAxis dataKey="xLabel" tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <YAxis
                    tickFormatter={(v) => fmt(Number(v), true)}
                    tick={{ fontSize: 11, fill: '#4B5563' }}
                    width={72}
                    domain={[0, 'auto']}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      fmt(Number(value ?? 0)),
                      name === 'totalValue'
                        ? 'Total Value (Worth)'
                        : name === 'contributed'
                        ? 'Amount You Put In'
                        : 'Wait 10 Yrs (Phil)',
                    ]}
                    contentStyle={{
                      borderRadius: 16,
                      border: '1px solid #ECEEF2',
                      fontSize: 12,
                      boxShadow: '0 8px 20px rgba(17,19,21,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="totalValue"
                    stroke="#111315"
                    strokeWidth={2.5}
                    fill="url(#totalValGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="contributed"
                    stroke="#6B7280"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    fill="url(#contribGrad)"
                  />
                  {horizon === 'full' && (
                    <Area
                      type="monotone"
                      dataKey="phil"
                      stroke="#6D5BD0"
                      strokeWidth={2}
                      fill="url(#philGrad)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Clickable Milestone Cards Row */}
        <div className="mt-5 pt-5 border-t border-[#ECEEF2]">
          <div className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2.5">
            Growth Milestones (Click any card to zoom the chart)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {MILESTONES.map((ms) => {
              const active = horizon === ms.id;
              return (
                <button
                  key={ms.id}
                  onClick={() => setHorizon(ms.id)}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-[#111315] text-white border-[#111315] shadow-sm'
                      : 'bg-[#F6F7F9] text-[#111315] border-[#ECEEF2] hover:bg-[#E8F896]/60'
                  }`}
                >
                  <div className={`text-[11px] font-bold ${active ? 'text-[#DFF47A]' : 'text-[#6B7280]'}`}>
                    {ms.label}
                  </div>
                  <div className="font-display text-lg font-extrabold mt-0.5">
                    {fmt(ms.res.value, true)}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'text-white/75' : 'text-[#1B4D35] font-semibold'}`}>
                    +{fmt(ms.res.profit, true)} profit
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Fund Portfolio Pie + Tax-Advantaged Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bento-card p-6">
          <div className="mb-3">
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              3-Fund Portfolio Pie &amp; Auto-Invest
            </h2>
            <p className="text-xs text-[#6B7280]">
              Simple, low-fee global diversification — automate and stop fiddling!
            </p>
          </div>

          <HelpStrip
            text="Pick an age-based preset below (younger = more stocks, older = more bonds), keep Accumulation selected so dividends auto-reinvest, and tick off the 4 payday automation steps."
            className="mb-4"
          />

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
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#ECEEF2] space-y-2">
            <div className="text-xs font-bold text-[#111315]">Payday Auto-Invest Checklist</div>
            {AUTO_INVEST_STEPS.map((step, idx) => {
              const done = state.threeFund.autoInvestChecked[idx];
              return (
                <label key={step} className="flex items-center gap-2.5 text-xs text-[#374151] cursor-pointer">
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

        {/* Tax-Advantaged Accounts */}
        <div className="lg:col-span-6 bento-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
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

            <HelpStrip
              text="Select your country (India, UK, or US) to track yearly tax-free investment limits. Tap +10% Contribution whenever you invest into these accounts."
              className="mb-4"
            />

            <div className="space-y-3">
              {countryTaxAccounts.map((acc) => {
                const pct = Math.min(100, Math.round((acc.contributed / Math.max(1, acc.annualLimit)) * 100));
                const taxSym = acc.country === 'IN' ? '₹' : acc.country === 'UK' ? '£' : '$';
                return (
                  <div key={acc.id} className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] space-y-2">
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
                      <div style={{ width: `${pct}%` }} className="h-full bg-[#111315] rounded-full transition-all" />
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
        <div className="lg:col-span-8 bento-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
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

          <HelpStrip
            text="Add your real investments below by picking a tier (1 = safest Index Funds, 6 = riskiest crypto/gold). The badge above warns you automatically if risky moonshots cross 10%."
            className="mb-4"
          />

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

        <div className="lg:col-span-4 bento-card p-6">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-[#4E3FD4]" />
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              High-Income Skills
            </h2>
          </div>

          <HelpStrip
            text="Track skills that increase your earning power (coding, AI, editing, sales). Log practice hours (+5 hrs) and monthly side income — then feed side cash into your 25% Growth bucket."
            className="mt-2 mb-4"
          />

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
