import React, { useState } from 'react';
import { Heart, Plane, Palette, Music, Gift, Lock, Sparkles, Check, Plus } from 'lucide-react';
import { AppState, JoyCategory } from '../types';
import { computeMetrics, formatCurrency } from '../utils/finance';
import { HelpStrip } from './HelpStrip';

interface JoyJarViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onLogJoyExpense: (
    title: string,
    category: JoyCategory,
    amount: number,
    isExperience: boolean,
    note: string
  ) => boolean;
  onToast: (msg: string) => void;
}

const JOY_CATS: { id: JoyCategory; label: string; sub: string; bg: string; icon: React.ReactNode }[] = [
  { id: 'vacations', label: 'Vacations', sub: 'Anti-burnout & memories', bg: 'bg-[#E2F5EA]', icon: <Plane className="w-4 h-4" /> },
  { id: 'hobbies', label: 'Hobbies', sub: 'Keeps you passionate', bg: 'bg-[#E5E0FC]', icon: <Palette className="w-4 h-4" /> },
  { id: 'nights_out', label: 'Nights Out', sub: 'Strong social network', bg: 'bg-[#FCEFA8]', icon: <Music className="w-4 h-4" /> },
  { id: 'gifts', label: 'Gifts', sub: 'Loved ones & connection', bg: 'bg-[#FADCE8]', icon: <Gift className="w-4 h-4" /> },
];

export const JoyJarView: React.FC<JoyJarViewProps> = ({
  state,
  onUpdateState,
  onLogJoyExpense,
  onToast,
}) => {
  const m = computeMetrics(state);
  const fmt = (n: number) => formatCurrency(n, state.currency);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<JoyCategory>('vacations');
  const [isExperience, setIsExperience] = useState(true);
  const [memoryNote, setMemoryNote] = useState('');
  const [blockedMsg, setBlockedMsg] = useState('');

  // Add Occasion
  const [occPerson, setOccPerson] = useState('');
  const [occName, setOccName] = useState('Birthday');
  const [occDate, setOccDate] = useState('');
  const [occBudget, setOccBudget] = useState('2000');

  const monthlyJoyInflow = Math.max(1, Math.round(state.monthlyIncome * 0.1));

  const handleLogJoy = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(amount) || 0);
    if (!title.trim() || amt <= 0) return;

    const ok = onLogJoyExpense(title.trim(), category, amt, isExperience, memoryNote.trim());
    if (!ok) {
      const shortfall = amt - state.buckets.joy;
      const paychecksNeeded = Math.ceil(shortfall / monthlyJoyInflow);
      setBlockedMsg(
        `🚫 Strict No-Cheating Guardrail: Your Joy Jar only has ${fmt(state.buckets.joy)} (short by ${fmt(shortfall)}). Never borrow from Growth, Stability, or Essentials — wait ${paychecksNeeded} paycheck(s) to enjoy this 100% guilt-free!`
      );
      return;
    }

    setBlockedMsg('');
    setTitle('');
    setAmount('');
    setMemoryNote('');
  };

  const handleAddOccasion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!occPerson.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      occasions: [
        ...prev.occasions,
        {
          id: `occ-${Date.now()}`,
          person: occPerson.trim(),
          occasion: occName.trim() || 'Birthday',
          date: occDate || new Date().toISOString().slice(0, 10),
          budget: Math.max(0, Number(occBudget) || 0),
          gifted: false,
        },
      ],
    }));
    setOccPerson('');
    onToast('Added birthday / occasion reminder to your Joy Jar!');
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-[28px] bg-gradient-to-r from-[#D4EFE0] via-[#E2F5EA] to-[#FADCE8] border border-[#CBEAD7] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315] text-[#D4EFE0] text-[11px] font-bold">
            <Heart className="w-3.5 h-3.5" /> PART 4 · 10% JOY JAR (REWARDS)
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] mt-2">
            The 10% That Keeps You Sane
          </h1>
          <p className="text-sm text-[#19402D] mt-1 max-w-2xl">
            92% of people overspend after strict saving sprints because saving without joy feels like punishment.
            Spend this 10% completely guilt-free — prioritize Experiences over stuff, and NEVER cheat!
          </p>
        </div>

        <div className="bg-white/90 rounded-2xl p-4 border border-white shrink-0 min-w-[230px]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1B4D35] uppercase">
            <Lock className="w-3.5 h-3.5" /> Strict Joy Jar Balance
          </div>
          <div className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">
            {fmt(state.buckets.joy)}
          </div>
          <div className="text-xs font-semibold text-[#6B7280] mt-0.5">
            +{fmt(monthlyJoyInflow)}/mo auto-preload
          </div>
        </div>
      </div>

      {/* 4 Guilt-Free Category Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {JOY_CATS.map((cat) => {
          const spent = state.joyExpenses
            .filter((j) => j.category === cat.id)
            .reduce((s, j) => s + j.amount, 0);
          return (
            <div key={cat.id} className={`rounded-[24px] p-5 border border-black/5 ${cat.bg}`}>
              <div className="w-9 h-9 rounded-2xl bg-white/80 text-[#111315] flex items-center justify-center mb-3">
                {cat.icon}
              </div>
              <div className="font-display font-extrabold text-base text-[#111315]">{cat.label}</div>
              <div className="text-[11px] text-[#374151]">{cat.sub}</div>
              <div className="font-display font-extrabold text-lg text-[#111315] mt-2">
                {fmt(spent)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Log Guilt-Free Joy Spend (with Hard No-Cheating Guardrail) */}
        <div className="lg:col-span-6 bento-card p-6">
          <h2 className="font-display text-lg font-extrabold text-[#111315] mb-1">
            Spend Guilt-Free (Strict No-Cheating Guardrail)
          </h2>
          <p className="text-xs text-[#6B7280] mb-4">
            If your Joy Jar hits zero, this guardrail blocks borrowing from Growth, Stability, or Essentials.
          </p>

          <HelpStrip text="Log guilt-free fun spending here and tag it as an Experience or Material Item. If it costs more than your Joy Jar balance, the app blocks it and tells you how many paychecks to wait." className="mb-4" />

          <form onSubmit={handleLogJoy} className="space-y-3">
            <input
              type="text"
              required
              placeholder="What's the experience or treat?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                required
                min={1}
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as JoyCategory)}
                className="px-3 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-semibold"
              >
                <option value="vacations">Vacations</option>
                <option value="hobbies">Hobbies</option>
                <option value="nights_out">Nights Out</option>
                <option value="gifts">Gifts</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsExperience(true)}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  isExperience ? 'bg-[#111315] text-[#D4EFE0]' : 'bg-[#F6F7F9] text-[#6B7280]'
                }`}
              >
                ✨ Experience / Memory
              </button>
              <button
                type="button"
                onClick={() => setIsExperience(false)}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  !isExperience ? 'bg-[#111315] text-white' : 'bg-[#F6F7F9] text-[#6B7280]'
                }`}
              >
                📦 Material Item
              </button>
            </div>

            <input
              type="text"
              placeholder="Memory note (optional — capture why it felt great!)"
              value={memoryNote}
              onChange={(e) => setMemoryNote(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
            />

            {blockedMsg && (
              <div className="p-3.5 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-xs font-semibold text-[#991B1B]">
                {blockedMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[#111315] text-white text-sm font-bold hover:bg-[#23272B] transition cursor-pointer"
            >
              Log Guilt-Free Spend
            </button>
          </form>

          {/* Experiences over Stuff Meter */}
          <div className="mt-5 p-4 rounded-2xl bg-[#E2F5EA]/65 border border-[#CBEAD7]">
            <div className="flex items-center justify-between text-xs font-bold text-[#111315] mb-1.5">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1B4D35]" /> Experiences-Over-Stuff Ratio
              </span>
              <span>{m.experienceRatio}% Experiences</span>
            </div>
            <div className="h-2.5 rounded-full bg-white overflow-hidden">
              <div
                style={{ width: `${m.experienceRatio}%` }}
                className="h-full bg-[#111315] rounded-full"
              />
            </div>
            <p className="text-[11px] text-[#1B4D35] mt-1.5">
              "Designer gear looks rich, but experiences feel rich and stay with you forever."
            </p>
          </div>
        </div>

        {/* Memory Log + Upcoming Birthdays & Occasions */}
        <div className="lg:col-span-6 space-y-5">
          {/* Upcoming Birthdays & Gifts */}
          <div className="bento-card p-6">
            <h2 className="font-display text-lg font-extrabold text-[#111315] mb-1 flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#9D2A5B]" /> Upcoming Birthdays &amp; Occasions
            </h2>
            <p className="text-xs text-[#6B7280] mb-3">
              Never get so locked on future wealth that you forget loved ones in the present!
            </p>

            <HelpStrip text="Add birthdays and anniversaries with a gift budget so they show up on your Dashboard ahead of time. Tap 'Mark Gifted' once done." className="mb-3" />

            <form onSubmit={handleAddOccasion} className="grid grid-cols-12 gap-1.5 mb-3">
              <input
                type="text"
                placeholder="Person"
                value={occPerson}
                onChange={(e) => setOccPerson(e.target.value)}
                className="col-span-4 px-3 py-2 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
              />
              <input
                type="text"
                placeholder="Occasion"
                value={occName}
                onChange={(e) => setOccName(e.target.value)}
                className="col-span-3 px-2.5 py-2 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs"
              />
              <input
                type="date"
                value={occDate}
                onChange={(e) => setOccDate(e.target.value)}
                className="col-span-3 px-2 py-2 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] text-[11px]"
              />
              <button
                type="submit"
                className="col-span-2 py-2 rounded-xl bg-[#111315] text-white flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2">
              {state.occasions.map((occ) => (
                <div
                  key={occ.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                    occ.gifted ? 'bg-[#F6F7F9] border-[#ECEEF2] opacity-70' : 'bg-[#FADCE8]/45 border-[#F5C6D9]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[#111315]">
                      {occ.person} · {occ.occasion}
                    </div>
                    <div className="text-[11px] text-[#6B7280]">
                      {occ.date} · Budget {fmt(occ.budget)}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        occasions: prev.occasions.map((o) =>
                          o.id === occ.id ? { ...o, gifted: !o.gifted } : o
                        ),
                      }))
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      occ.gifted
                        ? 'bg-[#E2F5EA] text-[#1B4D35]'
                        : 'bg-[#111315] text-white'
                    }`}
                  >
                    <Check className="w-3 h-3" /> {occ.gifted ? 'Gifted' : 'Mark Gifted'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Cheerful Memory Log */}
          <div className="bento-card p-6">
            <h3 className="font-display text-base font-extrabold text-[#111315] mb-3">
              Joy Jar Memory Log
            </h3>
            <HelpStrip text="Your cheerful timeline of experiences and treats funded guilt-free from your 10% bucket." className="mb-3" />
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {state.joyExpenses.map((j) => (
                <div
                  key={j.id}
                  className="p-3.5 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-[#111315]">{j.title}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          j.isExperience
                            ? 'bg-[#D4EFE0] text-[#1B4D35]'
                            : 'bg-[#FCEFA8] text-[#5C4B0C]'
                        }`}
                      >
                        {j.isExperience ? 'Experience' : 'Item'}
                      </span>
                    </div>
                    {j.memoryNote && (
                      <p className="text-[11px] text-[#4B5563] mt-1">{j.memoryNote}</p>
                    )}
                    <div className="text-[10px] text-[#9CA3AF] mt-0.5 capitalize">
                      {j.category.replace('_', ' ')} · {j.date}
                    </div>
                  </div>
                  <span className="font-display font-extrabold text-sm text-[#111315] shrink-0">
                    {fmt(j.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
