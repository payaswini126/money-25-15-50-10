import { AppState, CurrencyCode } from '../types';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function buildStarterHeatmap(): Record<string, number> {
  const map: Record<string, number> = {};
  const pattern = [2, 3, 1, 4, 2, 0, 3, 4, 2, 1, 3, 2, 4, 3, 1, 0, 2, 3, 4, 3, 2];
  for (let i = 0; i < 84; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map[key] = i === 0 ? 3 : i < 12 ? (pattern[i % pattern.length] || 2) : pattern[i % pattern.length];
  }
  return map;
}

export function createDefaultState(): AppState {
  return {
    userName: 'Payaswini',
    currency: 'INR',
    monthlyIncome: 90000,
    buckets: {
      growth: 48500,
      stability: 145000,
      essentials: 11200,
      joy: 14800,
    },
    paychecks: [
      {
        id: 'pay-1',
        source: 'Monthly Salary',
        amount: 90000,
        date: daysAgoIso(18),
        growthAmount: 22500,
        stabilityAmount: 13500,
        essentialsAmount: 45000,
        joyAmount: 9000,
      },
      {
        id: 'pay-2',
        source: 'Freelance UI Sprint',
        amount: 18000,
        date: daysAgoIso(7),
        growthAmount: 4500,
        stabilityAmount: 2700,
        essentialsAmount: 9000,
        joyAmount: 1800,
      },
    ],
    growthAssets: [
      {
        id: 'ga-1',
        name: 'Nifty 50 + S&P 500 Index Funds',
        tier: 'index_funds',
        value: 285000,
        monthlyContribution: 15000,
        notes: 'Accumulation mode — auto-SIP on 2nd of every month',
      },
      {
        id: 'ga-2',
        name: 'Embassy / Mindspace REITs',
        tier: 'real_estate',
        value: 68000,
        monthlyContribution: 3500,
        notes: 'Quarterly distributions reinvested into index pie',
      },
      {
        id: 'ga-3',
        name: 'Full-Stack AI & Product Design Skill Stack',
        tier: 'skills',
        value: 45000,
        monthlyContribution: 2500,
        notes: 'Fastest ROI asset — fuels freelance side income',
      },
      {
        id: 'ga-4',
        name: 'Digital Templates & Micro-SaaS',
        tier: 'online_business',
        value: 24000,
        monthlyContribution: 1000,
        notes: 'Early traction digital products',
      },
      {
        id: 'ga-5',
        name: 'Blue-Chip Conviction Picks (Hobby)',
        tier: 'individual_stocks',
        value: 32000,
        monthlyContribution: 500,
        notes: 'Kept small as a learning hobby',
      },
      {
        id: 'ga-6',
        name: 'Digital Gold & BTC Moonshot',
        tier: 'alternatives',
        value: 26000,
        monthlyContribution: 0,
        notes: 'Capped safely under 10% of portfolio',
      },
    ],
    skills: [
      {
        id: 'sk-1',
        skill: 'React / TypeScript & AI Systems',
        hoursInvested: 82,
        targetHours: 120,
        monthlySideIncome: 18000,
      },
      {
        id: 'sk-2',
        skill: 'Storytelling & YouTube Growth (Moral Genie)',
        hoursInvested: 54,
        targetHours: 100,
        monthlySideIncome: 6500,
      },
    ],
    threeFund: {
      domesticIndex: 60,
      internationalIndex: 30,
      bonds: 10,
      dividendMode: 'accumulation',
      autoInvestChecked: [true, true, false, true],
    },
    taxCountry: 'IN',
    taxAccounts: [
      {
        id: 'tax-in-1',
        country: 'IN',
        name: 'PPF (Public Provident Fund)',
        annualLimit: 150000,
        contributed: 75000,
        employerMatch: false,
        benefitNote: 'EEE tax-free compounding (Sec 80C)',
      },
      {
        id: 'tax-in-2',
        country: 'IN',
        name: 'ELSS Equity Mutual Fund',
        annualLimit: 150000,
        contributed: 60000,
        employerMatch: false,
        benefitNote: 'Shortest 3-yr lock-in tax saver equity',
      },
      {
        id: 'tax-in-3',
        country: 'IN',
        name: 'EPF / NPS Tier-1',
        annualLimit: 50000,
        contributed: 32000,
        employerMatch: true,
        benefitNote: 'Employer match = instant 100% free return',
      },
      {
        id: 'tax-uk-1',
        country: 'UK',
        name: 'Stocks & Shares ISA',
        annualLimit: 20000,
        contributed: 8500,
        employerMatch: false,
        benefitNote: 'Up to £20,000/yr completely tax-free gains',
      },
      {
        id: 'tax-uk-2',
        country: 'UK',
        name: 'Workplace Pension (Employer Match)',
        annualLimit: 60000,
        contributed: 5400,
        employerMatch: true,
        benefitNote: 'Never leave free employer match on the table',
      },
      {
        id: 'tax-us-1',
        country: 'US',
        name: 'Roth IRA',
        annualLimit: 7000,
        contributed: 3500,
        employerMatch: false,
        benefitNote: 'Tax-free growth & withdrawals in retirement',
      },
      {
        id: 'tax-us-2',
        country: 'US',
        name: '401(k) Employer Match',
        annualLimit: 23000,
        contributed: 9200,
        employerMatch: true,
        benefitNote: 'Contribute at least up to full employer match',
      },
    ],
    coreBaseline: [
      { id: 'cb-1', label: 'Housing / Rent', monthlyAmount: 18500 },
      { id: 'cb-2', label: 'Groceries & Basics', monthlyAmount: 9500 },
      { id: 'cb-3', label: 'Utilities (Power, Water, Gas)', monthlyAmount: 3200 },
      { id: 'cb-4', label: 'Essential Transport / Commute', monthlyAmount: 4800 },
      { id: 'cb-5', label: 'Work Internet & Phone', monthlyAmount: 1500 },
    ],
    stabilityAccounts: [
      {
        id: 'sa-1',
        name: 'High-Yield Savings Account (HYSA)',
        balance: 95000,
        apy: 5.5,
        accessWithin24h: true,
        zeroRisk: true,
        alwaysEarning: true,
      },
      {
        id: 'sa-2',
        name: 'Instant-Redemption Liquid Fund',
        balance: 50000,
        apy: 6.8,
        accessWithin24h: true,
        zeroRisk: true,
        alwaysEarning: true,
      },
    ],
    replacementPromises: [
      {
        id: 'rp-1',
        reason: 'Emergency Laptop Battery & Charger Replacement',
        originalAmount: 6500,
        remainingAmount: 6500,
        date: daysAgoIso(5),
        resolved: false,
      },
    ],
    roundUps: [
      {
        id: 'ru-1',
        type: 'roundup',
        amount: 640,
        note: 'Weekly UPI & card spare-change round-ups',
        date: daysAgoIso(3),
      },
      {
        id: 'ru-2',
        type: 'cashback',
        amount: 1250,
        note: 'Credit card statement cashback (paid in full)',
        date: daysAgoIso(10),
      },
    ],
    overflowMode: 'growth',
    customOverflowGrowthPct: 70,
    essentialExpenses: [
      { id: 'ee-1', title: 'Apartment Rent', category: 'housing', amount: 18500, date: daysAgoIso(16) },
      { id: 'ee-2', title: 'Monthly Groceries & Produce', category: 'groceries', amount: 8800, date: daysAgoIso(11) },
      { id: 'ee-3', title: 'Metro Pass + Fuel + Maintenance', category: 'transport', amount: 4600, date: daysAgoIso(9) },
      { id: 'ee-4', title: 'Electricity, Water & Fiber Internet', category: 'utilities', amount: 4400, date: daysAgoIso(6) },
      { id: 'ee-5', title: 'Health Insurance Monthly Share', category: 'insurance', amount: 2200, date: daysAgoIso(14) },
      { id: 'ee-6', title: 'Work Basics & Essentials', category: 'clothes', amount: 1800, date: daysAgoIso(4) },
    ],
    subscriptions: [
      { id: 'sub-1', name: 'Fiber Work Internet', monthlyCost: 999, tag: 'essential', cancelled: false, note: 'Needed for work' },
      { id: 'sub-2', name: 'Active Gym Membership (4x/wk)', monthlyCost: 1500, tag: 'essential', cancelled: false, note: 'Used consistently for health' },
      { id: 'sub-3', name: 'Unused 4K Streaming Bundle', monthlyCost: 649, tag: 'leak', cancelled: false, note: 'Barely opened this month' },
      { id: 'sub-4', name: 'Impulse Cloud & App Add-ons', monthlyCost: 499, tag: 'leak', cancelled: false, note: 'Forgot free trial auto-renewed' },
      { id: 'sub-5', name: 'Old Magazine & Delivery Pass', monthlyCost: 399, tag: 'leak', cancelled: true, note: 'Cancelled after bank statement audit!' },
    ],
    housingChecklist: [true, false, false, true],
    gateItems: [
      {
        id: 'gate-1',
        name: 'Noise-Cancelling Over-Ear Headphones',
        price: 16500,
        category: 'Tech',
        createdAt: daysAgoIso(5),
        daysSimulated: 0,
        expectedUses: 300,
        isBrandDriven: false,
        improvesLife: true,
        status: 'cooling',
        notes: 'Check unbranded/value model after 7 days',
      },
      {
        id: 'gate-2',
        name: 'Limited-Edition Designer Sneakers',
        price: 12999,
        category: 'Fashion',
        createdAt: daysAgoIso(8),
        daysSimulated: 0,
        expectedUses: 15,
        isBrandDriven: true,
        improvesLife: false,
        status: 'cooling',
        notes: 'Ready for Day-7 verdict! Cost per wear looks steep.',
      },
      {
        id: 'gate-3',
        name: 'Flash-Sale Espresso Machine',
        price: 18500,
        category: 'Home',
        createdAt: daysAgoIso(19),
        daysSimulated: 0,
        expectedUses: 40,
        isBrandDriven: true,
        improvesLife: false,
        status: 'resisted',
        notes: 'Excitement faded after 7 days — saved ₹18,500!',
      },
    ],
    joyExpenses: [
      {
        id: 'joy-1',
        title: 'Coorg Weekend Coffee Estate Getaway',
        category: 'vacations',
        amount: 6800,
        isExperience: true,
        date: daysAgoIso(12),
        memoryNote: 'Total reset in misty hills — came back energized & zero burnout.',
      },
      {
        id: 'joy-2',
        title: 'Pottery & Illustration Workshop',
        category: 'hobbies',
        amount: 2200,
        isExperience: true,
        date: daysAgoIso(8),
        memoryNote: 'Sparked new creative ideas for Moral Genie!',
      },
      {
        id: 'joy-3',
        title: 'Live Acoustic Dinner with Friends',
        category: 'nights_out',
        amount: 1950,
        isExperience: true,
        date: daysAgoIso(4),
        memoryNote: 'Best laughs in months — investing in friendships.',
      },
      {
        id: 'joy-4',
        title: 'Handcrafted Tea Set for Mom',
        category: 'gifts',
        amount: 1600,
        isExperience: false,
        date: daysAgoIso(15),
        memoryNote: 'Thoughtful surprise — she loved it.',
      },
    ],
    myInvestments: [
      {
        id: 'inv-1',
        name: 'Nifty 50 Index',
        investedAmount: 185000,
        note: 'Core monthly SIP (25% Growth foundation)',
        addedAt: daysAgoIso(30),
      },
      {
        id: 'inv-2',
        name: 'TCS',
        investedAmount: 45000,
        note: 'Long-term IT blue-chip holding',
        addedAt: daysAgoIso(14),
      },
      {
        id: 'inv-3',
        name: 'Apple (AAPL)',
        investedAmount: 35000,
        note: 'Global tech exposure',
        addedAt: daysAgoIso(10),
      },
    ],
    occasions: [
      { id: 'occ-1', person: 'Best Friend Ananya', occasion: 'Birthday', date: daysAgoIso(-9), budget: 2500, gifted: false },
      { id: 'occ-2', person: 'Parents', occasion: 'Anniversary Dinner', date: daysAgoIso(-21), budget: 4000, gifted: false },
      { id: 'occ-3', person: 'Cousin Rohan', occasion: 'Graduation Gift', date: daysAgoIso(-35), budget: 1800, gifted: false },
    ],
    disciplineLog: buildStarterHeatmap(),
  };
}

export function createFreshState(
  userName: string,
  currency: CurrencyCode,
  monthlyIncome: number
): AppState {
  const today = new Date().toISOString().slice(0, 10);
  const g = Math.round(monthlyIncome * 0.25);
  const s = Math.round(monthlyIncome * 0.15);
  const e = Math.round(monthlyIncome * 0.5);
  const j = monthlyIncome - g - s - e;

  return {
    userName: userName.trim() || 'Payaswini',
    currency,
    monthlyIncome,
    buckets: {
      growth: g,
      stability: s,
      essentials: e,
      joy: j,
    },
    paychecks: [
      {
        id: 'pay-fresh-1',
        source: 'Starting Monthly Income',
        amount: monthlyIncome,
        date: today,
        growthAmount: g,
        stabilityAmount: s,
        essentialsAmount: e,
        joyAmount: j,
      },
    ],
    growthAssets: [],
    skills: [],
    threeFund: {
      domesticIndex: 60,
      internationalIndex: 30,
      bonds: 10,
      dividendMode: 'accumulation',
      autoInvestChecked: [false, false, false, false],
    },
    taxCountry: currency === 'INR' ? 'IN' : currency === 'GBP' ? 'UK' : 'US',
    taxAccounts: createDefaultState().taxAccounts.map((t) => ({ ...t, contributed: 0 })),
    coreBaseline: [
      { id: 'cb-1', label: 'Housing / Rent', monthlyAmount: Math.round(monthlyIncome * 0.22) },
      { id: 'cb-2', label: 'Groceries & Basics', monthlyAmount: Math.round(monthlyIncome * 0.1) },
      { id: 'cb-3', label: 'Utilities (Power, Water, Gas)', monthlyAmount: Math.round(monthlyIncome * 0.04) },
      { id: 'cb-4', label: 'Essential Transport', monthlyAmount: Math.round(monthlyIncome * 0.06) },
      { id: 'cb-5', label: 'Work Internet & Phone', monthlyAmount: Math.round(monthlyIncome * 0.02) },
    ],
    stabilityAccounts: [
      {
        id: 'sa-fresh-1',
        name: 'High-Yield Savings Account',
        balance: s,
        apy: 5.0,
        accessWithin24h: true,
        zeroRisk: true,
        alwaysEarning: true,
      },
    ],
    replacementPromises: [],
    roundUps: [],
    overflowMode: 'growth',
    customOverflowGrowthPct: 70,
    essentialExpenses: [],
    subscriptions: [],
    housingChecklist: [false, false, false, false],
    gateItems: [],
    joyExpenses: [],
    myInvestments: [],
    occasions: [],
    disciplineLog: { [today]: 2 },
  };
}
