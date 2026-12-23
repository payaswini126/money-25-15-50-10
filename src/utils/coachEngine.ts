import { AppState, ChatAction } from '../types';
import {
  computeMetrics,
  computeSplit,
  formatCurrency,
  futureValueMonthly,
} from './finance';

export interface CoachReply {
  text: string;
  action?: ChatAction;
}

function parseAmount(input: string): number | null {
  const cleaned = input.replace(/,/g, '');
  // Match currency-prefixed or k/lakh/L suffixed or standalone numbers >= 10
  const lakhMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|l)\b/i);
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);

  const kMatch = cleaned.match(/(?:[₹$£€]\s*)?(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);

  const currMatch = cleaned.match(/[₹$£€]\s*(\d+(?:\.\d+)?)/);
  if (currMatch) return Math.round(parseFloat(currMatch[1]));

  const numMatches = [...cleaned.matchAll(/\b(\d{2,9})\b/g)]
    .map((m) => parseInt(m[1], 10))
    .filter((n) => n !== 25 && n !== 15 && n !== 50 && n !== 10 && n !== 100 && n !== 7 && n !== 5);
  if (numMatches.length > 0) return numMatches[0];
  return null;
}

function parseYears(input: string): number | null {
  const m = input.match(/(\d+)\s*(?:year|years|yr|yrs)/i);
  return m ? parseInt(m[1], 10) : null;
}

function parseUses(input: string): number | null {
  const m = input.match(/(\d+)\s*(?:time|times|wear|wears|use|uses|days)/i);
  return m ? parseInt(m[1], 10) : null;
}

function extractItemName(input: string): string {
  const m = input.match(/(?:buy|afford|get|purchase)\s+(?:a|an|the|this|new)?\s*([a-zA-Z0-9\s-]{2,32}?)(?:\s+(?:for|worth|costing|at|of|with|\?|₹|\$|£|€|\d)|$)/i);
  if (m && m[1].trim().length >= 2) {
    return m[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return 'Potential Purchase';
}

export function generateCoachReply(question: string, state: AppState): CoachReply {
  const q = question.trim();
  const lower = q.toLowerCase();
  const c = state.currency;
  const fmt = (n: number) => formatCurrency(n, c);
  const m = computeMetrics(state);
  const amount = parseAmount(q);


  // 0. Stock Market / Daily News / What I Invested In / Buy or Sell Signals
  if (
    /(stock market|market news|nifty|sensex|nasdaq|what to buy|when to buy|when to sell|my stocks|my investments|what i invested|daily news|tcs|hdfc|reliance|apple|nvda)/i.test(
      lower
    )
  ) {
    const tracked = state.myInvestments || [];
    const trackedList =
      tracked.length > 0
        ? tracked
            .map((inv) => `• **${inv.name}**${inv.investedAmount ? ` (${fmt(inv.investedAmount)})` : ''}${inv.note ? ` — ${inv.note}` : ''}`)
            .join('\n')
        : '• *None added yet — add your stocks or funds in the Market & Stocks tab!*';
    const lines = [
      `**Market & Stocks Radar + Your Investments**`,
      `You are currently tracking **${tracked.length} investment(s)** for daily news:`,
      trackedList,
      `\n**How the 1% Rule handles Buy vs. Sell decisions:**`,
      `• **Buy / Accumulate:** Keep your automated 25% Growth SIP running into broad Index Funds — market dips are discounts!`,
      `• **Hold Steady:** Never panic-sell core index funds on red days.`,
      `• **Watch / Trim:** Only review or trim individual stocks if fundamentals break or risky moonshots exceed 10% of Growth.`,
      `\nOpen **Market & Stocks** to read today's live headlines and signal badges for each of your investments!`,
    ];
    return {
      text: lines.join('\n'),
      action: {
        type: 'switch_tab',
        label: 'Open Market & Stocks Live Feed',
        payload: { tab: 'market' },
      },
    };
  }

  // 1. Purchase Gate / "Can I buy / afford X for Y?"
  if (
    /(can i buy|should i buy|afford|worth buying|want to buy|buy a|buy an|purchase|shopping|impulse|7-day|7 day|cost per wear|cost-per-wear)/i.test(
      lower
    )
  ) {
    const item = extractItemName(q);
    const price = amount ?? 5000;
    const uses = parseUses(q);
    const joyBal = state.buckets.joy;
    const monthlyJoy = Math.max(1, Math.round(state.monthlyIncome * 0.1));
    const canAffordJoy = joyBal >= price;
    const shortfall = Math.max(0, price - joyBal);
    const paychecksNeeded = shortfall > 0 ? Math.ceil(shortfall / monthlyJoy) : 0;

    let lines: string[] = [];
    lines.push(`**4-Step Purchase Gate Audit — ${item} (${fmt(price)})**`);

    if (!canAffordJoy) {
      lines.push(
        `🚫 **Strict No-Cheating Verdict:** Your **10% Joy Jar** currently has **${fmt(joyBal)}**, which is **${fmt(shortfall)} short**. Under the 25/15/50/10 rule, you **never borrow** from Growth (25%), Stability (15%), or Essentials (50%).`
      );
      lines.push(
        `⏳ At your current 10% Joy Jar inflow (${fmt(monthlyJoy)}/mo), wait **${paychecksNeeded} paycheck${paychecksNeeded > 1 ? 's' : ''}** to buy it 100% guilt-free!`
      );
    } else {
      lines.push(
        `✅ **Joy Jar Check:** You have **${fmt(joyBal)}** in your 10% Joy Jar, so it fits without touching Growth, Stability, or Essentials.`
      );
    }

    lines.push(`\n**Run the 4-Step Filter (Rules, Not Willpower):**`);
    lines.push(`1. **Impulse Check → 7-Day Rule:** Pause for 7 days first. Most dopamine urges fade before Day 7.`);
    if (uses && uses > 0) {
      const cpw = price / uses;
      lines.push(
        `2. **Brand vs Value (Cost-Per-Use):** ${fmt(price)} ÷ ${uses} uses = **${fmt(Math.round(cpw))}/use**. Chase durability & quality, not a logo.`
      );
    } else {
      lines.push(
        `2. **Brand vs Value:** Calculate **Cost-Per-Use** (Price ÷ expected uses). If you're paying for marketing/brand, pick an unbranded high-quality alternative.`
      );
    }
    lines.push(
      `3. **Life Improvement Test:** Will this genuinely improve your life or create a lasting experience, or is it just boredom/ego?`
    );

    if (m.activePromisesTotal > 0) {
      lines.push(
        `\n⚠️ *Heads-up:* You also have an active **Replacement Promise** of **${fmt(m.activePromisesTotal)}** due back to your Stability fund.`
      );
    }

    return {
      text: lines.join('\n'),
      action: {
        type: 'add_gate',
        label: `Add "${item}" (${fmt(price)}) to 7-Day Queue`,
        payload: { name: item, price, expectedUses: uses || 30 },
      },
    };
  }

  // 2. Paycheck / Income Split
  if (/(split|paycheck|salary|income|bonus|freelance|earned|got paid|divide)/i.test(lower)) {
    const pay = amount ?? state.monthlyIncome;
    const sp = computeSplit(pay, state);
    const lines = [
      `**25 / 15 / 50 / 10 Auto-Split for ${fmt(pay)}**`,
      sp.overflowActive
        ? `🎉 Your 5-month Stability fund is **100% funded**, so your **Overflow Rule (${state.overflowMode})** is active!`
        : `Every rupee/dollar gets a job the second it lands — before willpower or lifestyle creep can touch it:`,
      `• **${sp.growthPct}% Growth (Assets):** **${fmt(sp.growth)}** → Auto-invest into Index Funds / Skills`,
      `• **${sp.stabilityPct}% Stability (Safety Net):** **${fmt(sp.stability)}** → HYSA / Liquid Fund`,
      `• **${sp.essentialsPct}% Essentials (Needs):** **${fmt(sp.essentials)}** → Rent, groceries, utilities, transport`,
      `• **${sp.joyPct}% Joy Jar (Guilt-Free):** **${fmt(sp.joy)}** → Vacations, hobbies, nights out, gifts`,
    ];
    if (m.activePromisesTotal > 0) {
      lines.push(
        `\n🔁 **Replacement Promise Reminder:** Top back **${fmt(m.activePromisesTotal)}** into Stability first so your safety net stays bulletproof!`
      );
    }
    return {
      text: lines.join('\n'),
      action: {
        type: 'log_paycheck',
        label: `Log ${fmt(pay)} Paycheck Now`,
        payload: { amount: pay, source: 'Paycheck via Coach' },
      },
    };
  }

  // 3. Compound Growth / Investing / Billy vs Phil / 3-Fund / Tax Accounts
  if (
    /(invest|compound|billy|phil|index|s&p|nifty|3-fund|three fund|pie|stock|crypto|reit|skill|retire|tax|isa|roth|401k|ppf|elss|nps|accumulation|distribution|growth|25%)/i.test(
      lower
    )
  ) {
    const monthly = amount ?? Math.max(1000, Math.round(state.monthlyIncome * 0.25));
    const years = parseYears(q) ?? 25;
    const rate = 10; // S&P 500 100-year historical average
    const startNow = futureValueMonthly(monthly, rate, years);
    const wait10 = futureValueMonthly(monthly, rate, Math.max(1, years - 10));
    const costOfWaiting = startNow.value - wait10.value;

    const lines = [
      `**25% Growth Plan — "The 25% That Works For You"**`,
      `At **${fmt(monthly)}/month** compounding at **10%/yr** (S&P 500 100-yr historical average) over **${years} years**:`,
      `• **Start Now (Billy):** You contribute ${fmt(startNow.contributed)} → grows to **${fmt(startNow.value)}** (+${fmt(startNow.profit)} pure compound growth!)`,
      years > 10
        ? `• **Wait 10 Years (Phil):** Drops to **${fmt(wait10.value)}** — waiting costs you **${fmt(costOfWaiting)}**!`
        : `• Starting early beats investing more later — time in the market is your superpower.`,
      `\n**Your Action Playbook:**`,
      `1. **Foundation First:** Build with **Index Funds** (60% Domestic/US Index + 30% International + 10% Bonds, **Accumulation** mode so dividends auto-reinvest) & **High-Income Skills** (fastest ROI).`,
      `2. **Tax Shield:** Max tax-advantaged accounts first (${state.taxCountry === 'IN' ? 'PPF, ELSS, EPF/NPS + employer match' : state.taxCountry === 'UK' ? 'Stocks & Shares ISA £20k + Workplace Pension match' : '401(k) employer match + Roth IRA'}).`,
      `3. **Risk Guardrail:** Keep Moonshots/Alternatives (crypto, gold, collectibles) ≤10% of portfolio (currently **${m.alternativesPct}%**).`
    ];
    return {
      text: lines.join('\n'),
      action: {
        type: 'switch_tab',
        label: 'Open 25% Growth Lab',
        payload: { tab: 'buckets', bucket: 'growth' },
      },
    };
  }

  // 4. Emergency / Stability Fund / 15%
  if (
    /(emergency|stability|safety net|runway|hysa|liquid|where to keep|park|replacement promise|round up|round-up|cashback|overflow|15%)/i.test(
      lower
    )
  ) {
    const lines = [
      `**15% Stability Audit — "The 15% That Keeps You In The Game"**`,
      `• **Your Core Monthly Baseline:** **${fmt(m.monthlyBaseline)}/mo** (strictly survival essentials — no luxuries)`,
      `• **5-Month Ideal Target:** **${fmt(m.stabilityTarget)}**`,
      `• **Current Stability Fund:** **${fmt(m.stabilityBalance)}** (**${m.runwayMonths.toFixed(1)} months** runway • **${m.stabilityFundedPct}% funded**)`,
      m.stabilityShortfall > 0
        ? `• **Shortfall:** **${fmt(m.stabilityShortfall)}** — at 15% (${fmt(m.monthlyStabilitySweep)}/mo), you hit 100% in **~${m.monthsToStabilityGoal} months**.`
        : `• 🎉 **100% Funded!** Your 15% now overflows into **${state.overflowMode === 'growth' ? 'Growth (40% total!)' : state.overflowMode === 'joy' ? 'Joy Jar (25% total!)' : 'your custom Growth/Joy split'}**.`,
      `\n**3 Storage Rules (Non-Negotiable):**`,
      `1. **Easy Access ≤ 24h** (never lock in 5-yr penalties)`,
      `2. **Zero Risk** (never put emergency cash in stocks or crypto)`,
      `3. **Always Earning** (HYSA or instant Liquid Fund earning 4–7% so inflation doesn't eat it)`,
      `\n**3 Fast-Stacking Tactics:** Paycheck Sweep (auto 15%) + **Replacement Promise** (${m.activePromisesTotal > 0 ? `you owe ${fmt(m.activePromisesTotal)} back!` : 'all caught up!'}) + **Save-by-Spending** (round-ups & cashback).`
    ];
    return {
      text: lines.join('\n'),
      action: {
        type: 'switch_tab',
        label: 'Open 15% Stability Vault',
        payload: { tab: 'buckets', bucket: 'stability' },
      },
    };
  }

  // 5. Housing / Transport / Essentials / Subscriptions / Lifestyle Creep
  if (
    /(rent|housing|house|car|transport|emi|essential|subscription|leak|lifestyle creep|50%|budget|overspend)/i.test(
      lower
    )
  ) {
    const housingOk = m.housingPctOfIncome <= 25;
    const essentialsOk = m.essentialsPctOfIncome <= 50;
    const lines = [
      `**50% Essentials Audit — "Feeds You, Not Your Ego"**`,
      `• **Essentials Spend:** **${fmt(m.essentialsSpent)}** / ${fmt(m.essentialsBudget)} cap (**${m.essentialsPctOfIncome}%** of income) ${essentialsOk ? '✅ Under 50% cap!' : '⚠️ Over 50% cap — time to trim leaks!'}`,
      `• **Housing:** **${fmt(m.housingSpent)}** (**${m.housingPctOfIncome}%** of income / ${m.housingPctOfEssentials}% of Essentials) ${housingOk ? '✅ Right inside the ≤25% target!' : '⚠️ Above the ≤25% target — try rent renegotiation or house-hacking!'}`,
      `• **Transport:** **${fmt(m.transportSpent)}** (**${m.transportPctOfIncome}%** of income / ${m.transportPctOfEssentials}% of Essentials) — keep well under half of Essentials; avoid new-car debt traps.`,
      m.activeLeaks.length > 0
        ? `• 🚰 **Subscription Leaks Detected:** ${m.activeLeaks.length} leak(s) costing **${fmt(m.activeLeakMonthly)}/mo** (**${fmt(m.activeLeakMonthly * 12)}/yr**). Cancel them right away!`
        : `• ✨ **Zero Active Subscription Leaks!** You've reclaimed **${fmt(m.reclaimedMonthly * 12)}/yr**.`,
    ];
    return {
      text: lines.join('\n'),
      action: {
        type: 'switch_tab',
        label: 'Open 50% Essentials Auditor',
        payload: { tab: 'buckets', bucket: 'essentials' },
      },
    };
  }

  // 6. Joy Jar / Rewards / Burnout / Experiences / Gifts
  if (/(joy|reward|vacation|trip|hobby|hobbies|night out|gift|birthday|experience|burnout|cheat|fun|10%)/i.test(lower)) {
    const lines = [
      `**10% Joy Jar — "The 10% That Keeps You Sane"**`,
      `92% of people overspend after intense saving sprints because saving without joy feels like punishment. Your 10% Joy Jar makes wealth-building sustainable!`,
      `• **Available Balance:** **${fmt(state.buckets.joy)}** (strict **No Cheating** — when it hits 0, wait for next paycheck)`,
      `• **Experience Ratio:** **${m.experienceRatio}%** spent on Experiences & Memories over stuff ${m.experienceRatio >= 70 ? '🌟 Amazing!' : '💡 Try shifting more into experiences!'}`,
      `• **4 Guilt-Free Categories:** Vacations (anti-burnout), Hobbies (keeps you passionate), Nights Out (social network), Gifts (loved ones & birthdays).`,
    ];
    return {
      text: lines.join('\n'),
      action: {
        type: 'switch_tab',
        label: 'Open 10% Joy Jar',
        payload: { tab: 'buckets', bucket: 'joy' },
      },
    };
  }

  // 7. Health Check / Summary / What should I fix first?
  if (/(health|audit|check|status|summary|fix|first|score|how am i doing|advice|tip|help|overview|diagnostic)/i.test(lower)) {
    const actions: string[] = [];
    if (m.activePromisesTotal > 0) {
      actions.push(`1. **Fulfill your Replacement Promise** of **${fmt(m.activePromisesTotal)}** back into Stability on your next paycheck.`);
    }
    if (m.activeLeaks.length > 0) {
      actions.push(`${actions.length + 1}. **Cancel ${m.activeLeaks.length} subscription leak(s)** to reclaim **${fmt(m.activeLeakMonthly * 12)}/yr**.`);
    }
    if (m.stabilityShortfall > 0) {
      actions.push(`${actions.length + 1}. **Stack Stability** to 5 months (${fmt(m.stabilityShortfall)} left — ~${m.monthsToStabilityGoal} months at 15% + round-ups).`);
    }
    if (m.alternativesPct > 10) {
      actions.push(`${actions.length + 1}. **Trim Moonshots/Alternatives** (currently ${m.alternativesPct}%) back under 10% and feed Index Funds.`);
    }
    if (m.housingPctOfIncome > 25) {
      actions.push(`${actions.length + 1}. **Shrink Housing** (${m.housingPctOfIncome}% of income) toward ≤25% via renegotiation or house-hacking.`);
    }
    if (actions.length === 0) {
      actions.push(`1. **Increase Income via High-Income Skills** and keep automating your 25% into your 3-Fund Accumulation pie!`);
    }

    const lines = [
      `**1% Money Health Check — Score: ${m.disciplineScore}/100**`,
      `• **Total Wealth Owned:** **${fmt(m.totalWealth)}** (Assets + Growth + Stability)`,
      `• **25% Growth:** ${fmt(m.totalGrowthAssets)} invested (${m.alternativesPct}% moonshots)`,
      `• **15% Stability:** ${m.runwayMonths.toFixed(1)} / 5.0 months (${m.stabilityFundedPct}% funded)`,
      `• **50% Essentials:** ${m.essentialsPctOfIncome}% of income (Housing ${m.housingPctOfIncome}%, Transport ${m.transportPctOfIncome}%)`,
      `• **10% Joy Jar:** ${fmt(state.buckets.joy)} available • ${m.experienceRatio}% Experiences`,
      `\n**Top Priorities Right Now:**`,
      ...actions.slice(0, 3),
    ];
    return { text: lines.join('\n') };
  }

  // Default smart overview grounded in the 25/15/50/10 rule
  return {
    text: [
      `**25 / 15 / 50 / 10 Money Coach**`,
      `Remember Mark Tilbury's core principle: *"If you don't own something, you are what's owned."* Your live snapshot right now:`,
      `• **25% Growth:** ${fmt(m.totalGrowthAssets)} in assets working for you`,
      `• **15% Stability:** ${m.runwayMonths.toFixed(1)}/5 months runway (${fmt(m.stabilityBalance)})`,
      `• **50% Essentials:** ${m.essentialsPctOfIncome}% of income used`,
      `• **10% Joy Jar:** ${fmt(state.buckets.joy)} guilt-free balance`,
      `\nTry asking me something specific like:`,
      `• *"Can I buy headphones for ${fmt(12000)}?"*`,
      `• *"How should I split ${fmt(state.monthlyIncome)} salary?"*`,
      `• *"If I invest ${fmt(Math.round(state.monthlyIncome * 0.25))}/month for 25 years, what will it grow to?"*`,
      `• *"Give me a money health check — what should I fix first?"*`,
    ].join('\n'),
  };
}
