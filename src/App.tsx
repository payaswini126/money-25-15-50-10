import React, { useState, useEffect } from 'react';
import {
  AppState,
  BucketTabId,
  ChatAction,
  ChatMessage,
  CurrencyCode,
  EssentialCategory,
  JoyCategory,
  TabId,
} from './types';
import { createDefaultState, createFreshState } from './data/defaultState';
import { computeMetrics, computeSplit, formatCurrency } from './utils/finance';
import { generateCoachReply } from './utils/coachEngine';
import { TopNav } from './components/TopNav';
import { DashboardView } from './components/DashboardView';
import { GrowthView } from './components/GrowthView';
import { StabilityView } from './components/StabilityView';
import { EssentialsView } from './components/EssentialsView';
import { PurchaseGateView } from './components/PurchaseGateView';
import { JoyJarView } from './components/JoyJarView';
import { MarketStocksView } from './components/MarketStocksView';
import { CoachDrawer } from './components/CoachDrawer';
import { PaycheckModal, QuickExpenseModal, StartFreshModal } from './components/Modals';
import { HowItWorksModal } from './components/HelpStrip';

const STORAGE_KEY = 'money_25_15_50_10_state_v1';
const CHAT_KEY = 'money_25_15_50_10_chat_v1';

function loadInitialState(): AppState {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && parsed.buckets && parsed.coreBaseline) {
        return {
          ...defaults,
          ...parsed,
          myInvestments: Array.isArray(parsed.myInvestments)
            ? parsed.myInvestments
            : defaults.myInvestments,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return defaults;
}

function defaultWelcomeMessages(userName: string): ChatMessage[] {
  return [
    {
      id: 'bot-welcome',
      role: 'bot',
      text: `**Hey ${userName}! I'm your 25/15/50/10 Money Coach.**\nAsk me anything about your balances, affordability (*"Can I buy X for ₹12,000?"*), paycheck splits, compound growth, emergency runway, or your tracked stocks!`,
      timestamp: 'Just now',
    },
  ];
}

function loadInitialChat(userName: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return defaultWelcomeMessages(userName);
}

const BUCKET_PILLS: { id: BucketTabId; label: string; activeBg: string }[] = [
  { id: 'growth', label: '25% Growth', activeBg: 'bg-[#E8F896] text-[#111315]' },
  { id: 'stability', label: '15% Stability', activeBg: 'bg-[#E5E0FC] text-[#111315]' },
  { id: 'essentials', label: '50% Essentials', activeBg: 'bg-[#FCEFA8] text-[#111315]' },
  { id: 'joy', label: '10% Joy Jar', activeBg: 'bg-[#E2F5EA] text-[#111315]' },
];

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeBucket, setActiveBucket] = useState<BucketTabId>('growth');
  const [coachOpen, setCoachOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadInitialChat(loadInitialState().userName)
  );

  const [paycheckModalOpen, setPaycheckModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [freshModalOpen, setFreshModalOpen] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-50)));
    } catch {
      // ignore
    }
  }, [messages]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const openBucket = (bucket: BucketTabId) => {
    setActiveBucket(bucket);
    setActiveTab('buckets');
  };

  const bumpTodayDiscipline = (prev: AppState): Record<string, number> => {
    const today = new Date().toISOString().slice(0, 10);
    const cur = prev.disciplineLog[today] || 0;
    return { ...prev.disciplineLog, [today]: Math.min(4, cur + 1) };
  };

  const handleLogPaycheck = (amount: number, source: string) => {
    const split = computeSplit(amount, state);
    setState((prev) => ({
      ...prev,
      buckets: {
        growth: prev.buckets.growth + split.growth,
        stability: prev.buckets.stability + split.stability,
        essentials: prev.buckets.essentials + split.essentials,
        joy: prev.buckets.joy + split.joy,
      },
      paychecks: [
        {
          id: `pay-${Date.now()}`,
          source,
          amount,
          date: new Date().toISOString().slice(0, 10),
          growthAmount: split.growth,
          stabilityAmount: split.stability,
          essentialsAmount: split.essentials,
          joyAmount: split.joy,
        },
        ...prev.paychecks,
      ],
      disciplineLog: bumpTodayDiscipline(prev),
    }));
    showToast(
      `Split ${formatCurrency(amount, state.currency)} → ${split.growthPct}% Growth, ${split.stabilityPct}% Stability, 50% Essentials, ${split.joyPct}% Joy Jar!`
    );
  };

  const handleLogEssential = (title: string, category: EssentialCategory, amount: number) => {
    setState((prev) => ({
      ...prev,
      buckets: {
        ...prev.buckets,
        essentials: Math.max(0, prev.buckets.essentials - amount),
      },
      essentialExpenses: [
        {
          id: `ee-${Date.now()}`,
          title,
          category,
          amount,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.essentialExpenses,
      ],
      disciplineLog: bumpTodayDiscipline(prev),
    }));
    showToast(`Logged ${formatCurrency(amount, state.currency)} in Essentials.`);
  };

  const handleLogJoyExpense = (
    title: string,
    category: JoyCategory,
    amount: number,
    isExperience: boolean,
    memoryNote: string
  ): boolean => {
    if (amount > state.buckets.joy) {
      return false;
    }
    setState((prev) => ({
      ...prev,
      buckets: {
        ...prev.buckets,
        joy: prev.buckets.joy - amount,
      },
      joyExpenses: [
        {
          id: `joy-${Date.now()}`,
          title,
          category,
          amount,
          isExperience,
          date: new Date().toISOString().slice(0, 10),
          memoryNote,
        },
        ...prev.joyExpenses,
      ],
      disciplineLog: bumpTodayDiscipline(prev),
    }));
    showToast(`Logged guilt-free Joy Jar spend: ${formatCurrency(amount, state.currency)}!`);
    return true;
  };

  const handleAskCoach = (question: string) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
      timestamp: now,
    };
    const reply = generateCoachReply(question, state);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      role: 'bot',
      text: reply.text,
      timestamp: now,
      action: reply.action,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setCoachOpen(true);
  };

  const handleExecuteChatAction = (action: ChatAction) => {
    if (action.type === 'add_gate') {
      const name = String(action.payload.name || 'Potential Purchase');
      const price = Number(action.payload.price || 0);
      const expectedUses = Number(action.payload.expectedUses || 30);
      setState((prev) => ({
        ...prev,
        gateItems: [
          {
            id: `gate-${Date.now()}`,
            name,
            price,
            category: 'Coach Queue',
            createdAt: new Date().toISOString().slice(0, 10),
            daysSimulated: 0,
            expectedUses,
            isBrandDriven: false,
            improvesLife: true,
            status: 'cooling',
            notes: 'Added via 1% Money Coach Bot',
          },
          ...prev.gateItems,
        ],
      }));
      setCoachOpen(false);
      setActiveTab('gate');
      showToast(`Added "${name}" to your 7-Day Cooling-Off Queue!`);
    } else if (action.type === 'log_paycheck') {
      const amt = Number(action.payload.amount || 0);
      const source = String(action.payload.source || 'Paycheck');
      if (amt > 0) handleLogPaycheck(amt, source);
    } else if (action.type === 'switch_tab') {
      const tab = action.payload.tab as TabId;
      const bucket = action.payload.bucket as BucketTabId | undefined;
      if (bucket) setActiveBucket(bucket);
      if (tab) {
        setActiveTab(tab);
        setCoachOpen(false);
      }
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `money-25-15-50-10-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported JSON backup!');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && parsed.buckets && parsed.coreBaseline) {
          setState(parsed);
          showToast('Restored your 25/15/50/10 backup!');
        } else {
          showToast('Invalid backup file format.');
        }
      } catch {
        showToast('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const m = computeMetrics(state);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111315] pb-16">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currency={state.currency}
        onChangeCurrency={(c: CurrencyCode) => setState((prev) => ({ ...prev, currency: c }))}
        onOpenCoach={() => setCoachOpen(true)}
        onOpenHowItWorks={() => setHowItWorksOpen(true)}
        coolingCount={m.coolingItems.length}
      />

      <main className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-5">
        {/* Subtle 1-Line Sample Data Strip */}
        {!bannerDismissed && state.paychecks.some((p) => p.id === 'pay-1') && (
          <div className="mb-6 px-4 py-2.5 rounded-2xl bg-white border border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
            <span>
              Viewing sample numbers so you can explore right away.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFreshModalOpen(true)}
                className="px-3 py-1 rounded-full bg-[#111315] text-[#DFF47A] font-bold hover:bg-[#23272B] transition cursor-pointer"
              >
                Enter My Real Numbers
              </button>
              <button
                onClick={() => setBannerDismissed(true)}
                className="px-1.5 text-[#9CA3AF] hover:text-[#111315] font-bold cursor-pointer"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {activeTab === 'home' && (
          <DashboardView
            state={state}
            onNavigateTab={setActiveTab}
            onOpenBucket={openBucket}
            onOpenPaycheckModal={() => setPaycheckModalOpen(true)}
            onOpenExpenseModal={() => setExpenseModalOpen(true)}
            onOpenFreshModal={() => setFreshModalOpen(true)}
            onQuickLogPaycheck={handleLogPaycheck}
            onCheckInToday={() => {
              const today = new Date().toISOString().slice(0, 10);
              setState((prev) => ({
                ...prev,
                disciplineLog: { ...prev.disciplineLog, [today]: 4 },
              }));
              showToast('🔥 Daily 1% Discipline Check-In logged!');
            }}
            onAskCoach={handleAskCoach}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
          />
        )}

        {activeTab === 'buckets' && (
          <div className="space-y-6">
            {/* Clean Internal Segmented Switcher for the 4 Buckets */}
            <div className="flex justify-center">
              <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#ECEEF2] rounded-full shadow-[0_2px_10px_rgba(17,19,21,0.03)]">
                {BUCKET_PILLS.map((bp) => {
                  const isActive = activeBucket === bp.id;
                  return (
                    <button
                      key={bp.id}
                      onClick={() => setActiveBucket(bp.id)}
                      className={`px-4 py-2 rounded-full text-xs sm:text-[13px] font-bold transition cursor-pointer ${
                        isActive
                          ? `${bp.activeBg} shadow-sm`
                          : 'text-[#6B7280] hover:text-[#111315] hover:bg-[#F6F7F9]'
                      }`}
                    >
                      {bp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeBucket === 'growth' && <GrowthView state={state} onUpdateState={setState} />}
            {activeBucket === 'stability' && (
              <StabilityView state={state} onUpdateState={setState} onToast={showToast} />
            )}
            {activeBucket === 'essentials' && (
              <EssentialsView
                state={state}
                onUpdateState={setState}
                onNavigate={setActiveTab}
                onToast={showToast}
              />
            )}
            {activeBucket === 'joy' && (
              <JoyJarView
                state={state}
                onUpdateState={setState}
                onLogJoyExpense={handleLogJoyExpense}
                onToast={showToast}
              />
            )}
          </div>
        )}

        {activeTab === 'gate' && (
          <PurchaseGateView state={state} onUpdateState={setState} onToast={showToast} />
        )}

        {activeTab === 'market' && (
          <MarketStocksView state={state} onUpdateState={setState} onToast={showToast} />
        )}
      </main>

      {/* Slide-over Coach Bot Drawer */}
      <CoachDrawer
        open={coachOpen}
        onClose={() => setCoachOpen(false)}
        messages={messages}
        onSend={handleAskCoach}
        onClear={() => setMessages(defaultWelcomeMessages(state.userName))}
        onExecuteAction={handleExecuteChatAction}
        currency={state.currency}
        monthlyIncome={state.monthlyIncome}
      />

      {/* Modals */}
      <PaycheckModal
        open={paycheckModalOpen}
        onClose={() => setPaycheckModalOpen(false)}
        state={state}
        onSubmit={handleLogPaycheck}
      />

      <QuickExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        state={state}
        onLogEssential={handleLogEssential}
        onLogJoy={handleLogJoyExpense}
      />

      <StartFreshModal
        open={freshModalOpen}
        onClose={() => setFreshModalOpen(false)}
        onConfirm={(name, currency, income) => {
          setState(createFreshState(name, currency, income));
          setMessages(defaultWelcomeMessages(name));
          showToast(`Started fresh for ${name} with ${formatCurrency(income, currency)}/mo!`);
        }}
        onLoadDemo={() => {
          const demo = createDefaultState();
          setState(demo);
          setMessages(defaultWelcomeMessages(demo.userName));
          showToast('Restored rich starter showcase data!');
        }}
      />

      <HowItWorksModal open={howItWorksOpen} onClose={() => setHowItWorksOpen(false)} />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#111315] text-white text-xs sm:text-sm font-semibold shadow-xl border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}
