export type CurrencyCode = 'INR' | 'USD' | 'GBP' | 'EUR';

export type TabId = 'home' | 'buckets' | 'gate' | 'market';
export type BucketTabId = 'growth' | 'stability' | 'essentials' | 'joy';

export interface MyInvestment {
  id: string;
  name: string;
  investedAmount?: number;
  note?: string;
  addedAt: string;
}

export type AssetTier =
  | 'index_funds'
  | 'real_estate'
  | 'skills'
  | 'online_business'
  | 'individual_stocks'
  | 'alternatives';

export interface GrowthAsset {
  id: string;
  name: string;
  tier: AssetTier;
  value: number;
  monthlyContribution: number;
  notes?: string;
}

export interface SkillTrack {
  id: string;
  skill: string;
  hoursInvested: number;
  targetHours: number;
  monthlySideIncome: number;
}

export type TaxCountry = 'IN' | 'UK' | 'US';

export interface TaxAccount {
  id: string;
  country: TaxCountry;
  name: string;
  annualLimit: number;
  contributed: number;
  employerMatch: boolean;
  benefitNote: string;
}

export interface CoreBaselineItem {
  id: string;
  label: string;
  monthlyAmount: number;
}

export interface StabilityAccount {
  id: string;
  name: string;
  balance: number;
  apy: number;
  accessWithin24h: boolean;
  zeroRisk: boolean;
  alwaysEarning: boolean;
}

export interface ReplacementPromise {
  id: string;
  reason: string;
  originalAmount: number;
  remainingAmount: number;
  date: string;
  resolved: boolean;
}

export interface RoundUpLog {
  id: string;
  type: 'roundup' | 'cashback';
  amount: number;
  note: string;
  date: string;
}

export type EssentialCategory =
  | 'housing'
  | 'transport'
  | 'groceries'
  | 'utilities'
  | 'insurance'
  | 'clothes'
  | 'other';

export interface EssentialExpense {
  id: string;
  title: string;
  category: EssentialCategory;
  amount: number;
  date: string;
}

export interface SubscriptionItem {
  id: string;
  name: string;
  monthlyCost: number;
  tag: 'essential' | 'leak';
  cancelled: boolean;
  note: string;
}

export interface GateItem {
  id: string;
  name: string;
  price: number;
  category: string;
  createdAt: string; // ISO date
  daysSimulated: number;
  expectedUses: number;
  isBrandDriven: boolean;
  improvesLife: boolean;
  status: 'cooling' | 'resisted' | 'bought';
  notes?: string;
}

export type JoyCategory = 'vacations' | 'hobbies' | 'nights_out' | 'gifts';

export interface JoyExpense {
  id: string;
  title: string;
  category: JoyCategory;
  amount: number;
  isExperience: boolean;
  date: string;
  memoryNote: string;
}

export interface OccasionReminder {
  id: string;
  person: string;
  occasion: string;
  date: string;
  budget: number;
  gifted: boolean;
}

export interface PaycheckLog {
  id: string;
  source: string;
  amount: number;
  date: string;
  growthAmount: number;
  stabilityAmount: number;
  essentialsAmount: number;
  joyAmount: number;
}

export interface ChatAction {
  type: 'add_gate' | 'log_paycheck' | 'switch_tab';
  label: string;
  payload: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  action?: ChatAction;
}

export interface AppState {
  userName: string;
  currency: CurrencyCode;
  monthlyIncome: number;
  buckets: {
    growth: number;
    stability: number;
    essentials: number;
    joy: number;
  };
  paychecks: PaycheckLog[];
  // Part 1: Growth
  growthAssets: GrowthAsset[];
  skills: SkillTrack[];
  threeFund: {
    domesticIndex: number;
    internationalIndex: number;
    bonds: number;
    dividendMode: 'accumulation' | 'distribution';
    autoInvestChecked: boolean[];
  };
  taxCountry: TaxCountry;
  taxAccounts: TaxAccount[];
  // Part 2: Stability
  coreBaseline: CoreBaselineItem[];
  stabilityAccounts: StabilityAccount[];
  replacementPromises: ReplacementPromise[];
  roundUps: RoundUpLog[];
  overflowMode: 'growth' | 'joy' | 'custom';
  customOverflowGrowthPct: number; // % of the 15% that goes to growth when custom
  // Part 3: Essentials
  essentialExpenses: EssentialExpense[];
  subscriptions: SubscriptionItem[];
  housingChecklist: boolean[];
  // Purchase Gate
  gateItems: GateItem[];
  // Part 4: Joy Jar
  joyExpenses: JoyExpense[];
  occasions: OccasionReminder[];
  // Personal "What I Invested In" tracker for daily news
  myInvestments: MyInvestment[];
  // Discipline heatmap YYYY-MM-DD -> 0..4
  disciplineLog: Record<string, number>;
}
