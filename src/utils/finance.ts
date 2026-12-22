import { AppState, CurrencyCode } from '../types';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; locale: string; label: string; rateFromInr: number }
> = {
  INR: { symbol: '₹', locale: 'en-IN', label: '₹ INR', rateFromInr: 1 },
  USD: { symbol: '$', locale: 'en-US', label: '$ USD', rateFromInr: 0.012 },
  GBP: { symbol: '£', locale: 'en-GB', label: '£ GBP', rateFromInr: 0.0095 },
  EUR: { symbol: '€', locale: 'de-DE', label: '€ EUR', rateFromInr: 0.011 },
};

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  compact = false
): string {
  const meta = CURRENCY_META[currency];
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (compact) {
    if (currency === 'INR') {
      if (abs >= 10000000) return `${sign}${meta.symbol}${(abs / 10000000).toFixed(2)}Cr`;
      if (abs >= 100000) return `${sign}${meta.symbol}${(abs / 100000).toFixed(2)}L`;
      if (abs >= 1000) return `${sign}${meta.symbol}${(abs / 1000).toFixed(1)}k`;
    } else {
      if (abs >= 1000000) return `${sign}${meta.symbol}${(abs / 1000000).toFixed(2)}M`;
      if (abs >= 1000) return `${sign}${meta.symbol}${(abs / 1000).toFixed(1)}k`;
    }
  }
  const rounded = Math.round(abs);
  return `${sign}${meta.symbol}${rounded.toLocaleString(meta.locale)}`;
}

export function computeMonthlyBaseline(state: AppState): number {
  return state.coreBaseline.reduce((sum, item) => sum + Math.max(0, item.monthlyAmount), 0);
}

export function computeStabilityTarget(state: AppState): number {
  return computeMonthlyBaseline(state) * 5;
}

export function computeSplit(amount: number, state: AppState) {
  const target = computeStabilityTarget(state);
  const stabilityFull = target > 0 && state.buckets.stability >= target;

  let growthPct = 25;
  let stabilityPct = 15;
  const essentialsPct = 50;
  let joyPct = 10;

  if (stabilityFull) {
    if (state.overflowMode === 'growth') {
      growthPct = 40;
      stabilityPct = 0;
    } else if (state.overflowMode === 'joy') {
      joyPct = 25;
      stabilityPct = 0;
    } else {
      const toGrowth = Math.round((15 * state.customOverflowGrowthPct) / 100);
      const toJoy = 15 - toGrowth;
      growthPct = 25 + toGrowth;
      joyPct = 10 + toJoy;
      stabilityPct = 0;
    }
  }

  const growth = Math.round((amount * growthPct) / 100);
  const stability = Math.round((amount * stabilityPct) / 100);
  const essentials = Math.round((amount * essentialsPct) / 100);
  const joy = amount - growth - stability - essentials;

  return {
    growth,
    stability,
    essentials,
    joy,
    growthPct,
    stabilityPct,
    essentialsPct,
    joyPct,
    overflowActive: stabilityFull,
  };
}

export function computeCompoundSeries(
  monthlyContribution: number,
  annualRatePct: number,
  years: number
): { year: number; contributed: number; value: number }[] {
  const r = annualRatePct / 100 / 12;
  const series: { year: number; contributed: number; value: number }[] = [];
  let balance = 0;
  let contributed = 0;
  for (let y = 0; y <= years; y++) {
    series.push({
      year: y,
      contributed: Math.round(contributed),
      value: Math.round(balance),
    });
    for (let m = 0; m < 12; m++) {
      balance = (balance + monthlyContribution) * (1 + r);
      contributed += monthlyContribution;
    }
  }
  return series;
}

export function futureValueMonthly(
  monthlyContribution: number,
  annualRatePct: number,
  years: number
): { value: number; contributed: number; profit: number } {
  if (years <= 0) return { value: 0, contributed: 0, profit: 0 };
  const r = annualRatePct / 100 / 12;
  const n = years * 12;
  const value =
    r === 0
      ? monthlyContribution * n
      : monthlyContribution * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  const contributed = monthlyContribution * n;
  return {
    value: Math.round(value),
    contributed: Math.round(contributed),
    profit: Math.round(value - contributed),
  };
}

export function computeMetrics(state: AppState) {
  const totalGrowthAssets = state.growthAssets.reduce((s, a) => s + a.value, 0);
  const totalWealth = totalGrowthAssets + state.buckets.growth + state.buckets.stability;
  const monthlyBaseline = computeMonthlyBaseline(state);
  const stabilityTarget = monthlyBaseline * 5;
  const stabilityBalance = state.buckets.stability;
  const runwayMonths = monthlyBaseline > 0 ? stabilityBalance / monthlyBaseline : 0;
  const stabilityFundedPct =
    stabilityTarget > 0 ? Math.min(100, Math.round((stabilityBalance / stabilityTarget) * 100)) : 100;
  const stabilityShortfall = Math.max(0, stabilityTarget - stabilityBalance);
  const monthlyStabilitySweep = Math.round(state.monthlyIncome * 0.15);
  const monthsToStabilityGoal =
    stabilityShortfall > 0 && monthlyStabilitySweep > 0
      ? Math.ceil(stabilityShortfall / monthlyStabilitySweep)
      : 0;

  const activePromises = state.replacementPromises.filter((p) => !p.resolved && p.remainingAmount > 0);
  const activePromisesTotal = activePromises.reduce((s, p) => s + p.remainingAmount, 0);

  const essentialsSpent = state.essentialExpenses.reduce((s, e) => s + e.amount, 0);
  const essentialsBudget = Math.round(state.monthlyIncome * 0.5);
  const essentialsPctOfIncome =
    state.monthlyIncome > 0 ? Math.round((essentialsSpent / state.monthlyIncome) * 100) : 0;

  const housingSpent = state.essentialExpenses
    .filter((e) => e.category === 'housing')
    .reduce((s, e) => s + e.amount, 0);
  const transportSpent = state.essentialExpenses
    .filter((e) => e.category === 'transport')
    .reduce((s, e) => s + e.amount, 0);

  const housingPctOfIncome =
    state.monthlyIncome > 0 ? Math.round((housingSpent / state.monthlyIncome) * 100) : 0;
  const housingPctOfEssentials =
    essentialsBudget > 0 ? Math.round((housingSpent / essentialsBudget) * 100) : 0;
  const transportPctOfIncome =
    state.monthlyIncome > 0 ? Math.round((transportSpent / state.monthlyIncome) * 100) : 0;
  const transportPctOfEssentials =
    essentialsBudget > 0 ? Math.round((transportSpent / essentialsBudget) * 100) : 0;

  const activeLeaks = state.subscriptions.filter((s) => s.tag === 'leak' && !s.cancelled);
  const cancelledLeaks = state.subscriptions.filter((s) => s.cancelled);
  const activeLeakMonthly = activeLeaks.reduce((s, l) => s + l.monthlyCost, 0);
  const reclaimedMonthly = cancelledLeaks.reduce((s, l) => s + l.monthlyCost, 0);

  const coolingItems = state.gateItems.filter((g) => g.status === 'cooling');
  const resistedItems = state.gateItems.filter((g) => g.status === 'resisted');
  const impulseSavedTotal = resistedItems.reduce((s, g) => s + g.price, 0);

  const joySpentTotal = state.joyExpenses.reduce((s, j) => s + j.amount, 0);
  const joyExperienceSpent = state.joyExpenses
    .filter((j) => j.isExperience)
    .reduce((s, j) => s + j.amount, 0);
  const experienceRatio =
    joySpentTotal > 0 ? Math.round((joyExperienceSpent / joySpentTotal) * 100) : 100;

  const altValue = state.growthAssets
    .filter((a) => a.tier === 'alternatives')
    .reduce((s, a) => s + a.value, 0);
  const alternativesPct =
    totalGrowthAssets > 0 ? Math.round((altValue / totalGrowthAssets) * 100) : 0;

  const sideHustleMonthly = state.skills.reduce((s, sk) => s + sk.monthlySideIncome, 0);

  // Streak calculation from today backwards
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 120; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if ((state.disciplineLog[key] || 0) > 0) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }

  // 1% Discipline Score (0-100)
  let score = 50;
  if (totalGrowthAssets > 0) score += 12;
  if (alternativesPct <= 10) score += 5;
  score += Math.round((stabilityFundedPct / 100) * 15);
  if (essentialsPctOfIncome <= 50) score += 10;
  if (housingPctOfIncome <= 25) score += 5;
  if (activeLeaks.length === 0) score += 3;
  score = Math.min(100, Math.max(10, score));

  return {
    totalGrowthAssets,
    totalWealth,
    monthlyBaseline,
    stabilityTarget,
    stabilityBalance,
    runwayMonths,
    stabilityFundedPct,
    stabilityShortfall,
    monthlyStabilitySweep,
    monthsToStabilityGoal,
    activePromises,
    activePromisesTotal,
    essentialsSpent,
    essentialsBudget,
    essentialsPctOfIncome,
    housingSpent,
    transportSpent,
    housingPctOfIncome,
    housingPctOfEssentials,
    transportPctOfIncome,
    transportPctOfEssentials,
    activeLeaks,
    cancelledLeaks,
    activeLeakMonthly,
    reclaimedMonthly,
    coolingItems,
    resistedItems,
    impulseSavedTotal,
    joySpentTotal,
    experienceRatio,
    alternativesPct,
    sideHustleMonthly,
    streak,
    disciplineScore: score,
  };
}

export function getDaysInQueue(item: { createdAt: string; daysSimulated: number }): number {
  const created = new Date(item.createdAt).getTime();
  const elapsedDays = Math.floor((Date.now() - created) / (1000 * 60 * 60 * 24));
  return Math.max(0, elapsedDays) + (item.daysSimulated || 0);
}

export function computeMonthlyCompoundSeries(
  monthlyContribution: number,
  annualRatePct: number,
  months: number
): { month: number; label: string; contributed: number; value: number; profit: number }[] {
  const r = annualRatePct / 100 / 12;
  const series: { month: number; label: string; contributed: number; value: number; profit: number }[] = [];
  let balance = 0;
  let contributed = 0;
  for (let m = 1; m <= months; m++) {
    balance = (balance + monthlyContribution) * (1 + r);
    contributed += monthlyContribution;
    series.push({
      month: m,
      label: `Mo ${m}`,
      contributed: Math.round(contributed),
      value: Math.round(balance),
      profit: Math.round(balance - contributed),
    });
  }
  return series;
}
