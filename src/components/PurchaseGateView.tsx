import React, { useState } from 'react';
import { Clock, ShieldAlert, Trophy, FastForward, Calculator, Check, XCircle } from 'lucide-react';
import { AppState } from '../types';
import { computeMetrics, formatCurrency, getDaysInQueue } from '../utils/finance';
import { HelpStrip } from './HelpStrip';

interface PurchaseGateViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onToast: (msg: string) => void;
}

export const PurchaseGateView: React.FC<PurchaseGateViewProps> = ({
  state,
  onUpdateState,
  onToast,
}) => {
  const m = computeMetrics(state);
  const fmt = (n: number) => formatCurrency(n, state.currency);

  // 4-Step Gate Form
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Tech');
  const [isImpulse, setIsImpulse] = useState<'yes' | 'no'>('yes');
  const [expectedUses, setExpectedUses] = useState('50');
  const [brandOrValue, setBrandOrValue] = useState<'value' | 'brand'>('value');
  const [improvesLife, setImprovesLife] = useState<'yes' | 'no'>('yes');

  const numPrice = Math.max(0, Number(price) || 0);
  const numUses = Math.max(1, Number(expectedUses) || 1);
  const costPerUse = numPrice / numUses;

  const handleSubmitGate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || numPrice <= 0) return;

    if (isImpulse === 'yes') {
      onUpdateState((prev) => ({
        ...prev,
        gateItems: [
          {
            id: `gate-${Date.now()}`,
            name: name.trim(),
            price: numPrice,
            category,
            createdAt: new Date().toISOString().slice(0, 10),
            daysSimulated: 0,
            expectedUses: numUses,
            isBrandDriven: brandOrValue === 'brand',
            improvesLife: improvesLife === 'yes',
            status: 'cooling',
            notes: `Cost-per-use: ${fmt(Math.round(costPerUse))}/use`,
          },
          ...prev.gateItems,
        ],
      }));
      onToast(`"${name.trim()}" sent to the 7-Day Cooling-Off Queue!`);
    } else if (brandOrValue === 'brand' || improvesLife === 'no') {
      onUpdateState((prev) => ({
        ...prev,
        gateItems: [
          {
            id: `gate-${Date.now()}`,
            name: name.trim(),
            price: numPrice,
            category,
            createdAt: new Date().toISOString().slice(0, 10),
            daysSimulated: 7,
            expectedUses: numUses,
            isBrandDriven: brandOrValue === 'brand',
            improvesLife: improvesLife === 'yes',
            status: 'resisted',
            notes: 'Blocked by 4-Step Purchase Gate (Brand/Ego trap)!',
          },
          ...prev.gateItems,
        ],
      }));
      onToast(`Nice discipline! Blocked ego/brand purchase & saved ${fmt(numPrice)}!`);
    } else {
      onUpdateState((prev) => ({
        ...prev,
        gateItems: [
          {
            id: `gate-${Date.now()}`,
            name: name.trim(),
            price: numPrice,
            category,
            createdAt: new Date().toISOString().slice(0, 10),
            daysSimulated: 7,
            expectedUses: numUses,
            isBrandDriven: false,
            improvesLife: true,
            status: 'bought',
            notes: 'Passed all 4 intentional purchase checks!',
          },
          ...prev.gateItems,
        ],
      }));
      onToast(`Approved intentional purchase: "${name.trim()}" (${fmt(numPrice)}).`);
    }

    setName('');
    setPrice('');
  };

  const handleSimulate7Days = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      gateItems: prev.gateItems.map((g) =>
        g.id === id ? { ...g, daysSimulated: Math.max(7, g.daysSimulated + 7) } : g
      ),
    }));
    onToast('Simulated 7 days passed — ready for your Day-7 verdict!');
  };

  const handleMarkStatus = (id: string, status: 'resisted' | 'bought') => {
    const item = state.gateItems.find((g) => g.id === id);
    onUpdateState((prev) => ({
      ...prev,
      gateItems: prev.gateItems.map((g) => (g.id === id ? { ...g, status } : g)),
    }));
    if (item) {
      onToast(
        status === 'resisted'
          ? `🏆 Resisted "${item.name}" — added ${fmt(item.price)} to Impulse Savings!`
          : `Marked "${item.name}" as an intentional purchase.`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-[28px] bg-[#111315] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DFF47A] text-[#111315] text-[11px] font-bold">
            <Clock className="w-3.5 h-3.5" /> RULES, NOT WILLPOWER
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-2">
            4-Step Purchase Gate &amp; 7-Day Cooling-Off Queue
          </h1>
          <p className="text-sm text-white/70 mt-1 max-w-2xl">
            When you&apos;re tired, stressed, or bored, willpower vanishes. Run every non-essential item
            through Mark&apos;s 4-question filter &amp; Cost-Per-Wear calculator before paying.
          </p>
        </div>

        <div className="rounded-2xl bg-[#DFF47A] text-[#111315] p-4 shrink-0 min-w-[220px]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase">
            <Trophy className="w-3.5 h-3.5" /> Impulse Money Saved
          </div>
          <div className="font-display text-2xl font-extrabold mt-0.5">
            {fmt(m.impulseSavedTotal)}
          </div>
          <div className="text-xs font-semibold mt-0.5">
            {m.resistedItems.length} impulse buy(s) resisted!
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive 4-Step Purchase Gate + Cost-Per-Wear */}
        <div className="lg:col-span-6 bento-card p-6">
          <h2 className="font-display text-lg font-extrabold text-[#111315] mb-1">
            Run the 4-Step Purchase Gate
          </h2>
          <p className="text-xs text-[#6B7280] mb-4">
            Not about being tight — it&apos;s about being 100% intentional with every rupee/dollar.
          </p>

          <HelpStrip text="Before buying anything non-essential, enter its name, price, and expected uses to see Cost-Per-Wear. Impulse wants go straight into your 7-Day Queue!" className="mb-4" />

          <form onSubmit={handleSubmitGate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                required
                placeholder="Item you're tempted to buy..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="sm:col-span-6 px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="sm:col-span-3 px-3.5 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="sm:col-span-3 px-3 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-xs font-semibold"
              >
                <option value="Tech">Tech</option>
                <option value="Fashion">Fashion</option>
                <option value="Home">Home</option>
                <option value="Lifestyle">Lifestyle</option>
              </select>
            </div>

            {/* Step 1 */}
            <div className="p-3.5 rounded-2xl bg-[#FCEFA8]/55 border border-[#F9E784]">
              <div className="text-xs font-bold text-[#111315] mb-2">
                Step 1: Is this an impulse purchase?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsImpulse('yes')}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    isImpulse === 'yes' ? 'bg-[#111315] text-[#DFF47A]' : 'bg-white text-[#4B5563]'
                  }`}
                >
                  Yes → Pause 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setIsImpulse('no')}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    isImpulse === 'no' ? 'bg-[#111315] text-white' : 'bg-white text-[#4B5563]'
                  }`}
                >
                  No, planned for weeks
                </button>
              </div>
            </div>

            {/* Step 3: Brand vs Value + Cost-Per-Wear */}
            <div className="p-3.5 rounded-2xl bg-[#E5E0FC]/50 border border-[#DCD6FA] space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#111315] flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" /> Step 3: Brand vs Value (Cost-Per-Wear)
                </div>
                {numPrice > 0 && (
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-white text-[#111315]">
                    {fmt(Math.round(costPerUse))} / use
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <label className="text-[11px] font-semibold text-[#4B5563] whitespace-nowrap">
                  Expected Uses / Wears:
                </label>
                <input
                  type="number"
                  min={1}
                  value={expectedUses}
                  onChange={(e) => setExpectedUses(e.target.value)}
                  className="w-24 px-3 py-1.5 rounded-xl bg-white border border-[#E5E7EB] text-xs font-bold"
                />
                <span className="text-[11px] text-[#4B5563]">
                  {numPrice > 0 && costPerUse <= numPrice * 0.02
                    ? 'Great long-term value!'
                    : numPrice > 0 && costPerUse >= numPrice * 0.1
                    ? 'Steep cost per wear!'
                    : 'Chase quality, not logo.'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBrandOrValue('value')}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    brandOrValue === 'value' ? 'bg-[#111315] text-[#DFF47A]' : 'bg-white text-[#4B5563]'
                  }`}
                >
                  Buying for Quality / Value
                </button>
                <button
                  type="button"
                  onClick={() => setBrandOrValue('brand')}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    brandOrValue === 'brand' ? 'bg-[#DC2626] text-white' : 'bg-white text-[#4B5563]'
                  }`}
                >
                  Paying for Brand / Hype
                </button>
              </div>
            </div>

            {/* Step 4 */}
            <div className="p-3.5 rounded-2xl bg-[#E2F5EA]/60 border border-[#CBEAD7]">
              <div className="text-xs font-bold text-[#111315] mb-2">
                Step 4: Will this genuinely improve your life?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setImprovesLife('yes')}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    improvesLife === 'yes' ? 'bg-[#111315] text-[#DFF47A]' : 'bg-white text-[#4B5563]'
                  }`}
                >
                  Yes — Intentional Upgrade
                </button>
                <button
                  type="button"
                  onClick={() => setImprovesLife('no')}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    improvesLife === 'no' ? 'bg-[#DC2626] text-white' : 'bg-white text-[#4B5563]'
                  }`}
                >
                  No — Boredom / Ego Hit
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[#111315] text-white text-sm font-bold hover:bg-[#23272B] transition cursor-pointer"
            >
              {isImpulse === 'yes'
                ? 'Send to 7-Day Cooling-Off Queue'
                : brandOrValue === 'brand' || improvesLife === 'no'
                ? 'Block Purchase & Bank the Savings!'
                : 'Approve Intentional Purchase'}
            </button>
          </form>
        </div>

        {/* Live 7-Day Cooling-Off Queue */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bento-card p-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#111315]">
                  Live 7-Day Cooling-Off Queue
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Step 2: After 7 days, ask again — do you still genuinely want it?
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FCEFA8] text-[#111315]">
                {m.coolingItems.length} cooling
              </span>
            </div>

            <HelpStrip text="Wait 7 days before buying. Want to try it right now? Click 'Simulate 7 Days Passed', then click 'Resisted!' to add the price to your Impulse Savings trophy!" className="mb-3" />

            <div className="space-y-3">
              {m.coolingItems.map((item) => {
                const days = getDaysInQueue(item);
                const left = Math.max(0, 7 - days);
                const ready = left === 0;
                const cpw = Math.round(item.price / Math.max(1, item.expectedUses));
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#111315]">{item.name}</div>
                        <div className="text-[11px] text-[#6B7280]">
                          {item.category} · Est. {fmt(cpw)}/use ({item.expectedUses} uses)
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-display font-extrabold text-sm text-[#111315]">
                          {fmt(item.price)}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            ready
                              ? 'bg-[#DFF47A] text-[#111315]'
                              : 'bg-[#E5E0FC] text-[#3B3070]'
                          }`}
                        >
                          {ready ? 'Day 7 Reached!' : `${left} day(s) left`}
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-white overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, (days / 7) * 100)}%` }}
                        className="h-full bg-[#111315] rounded-full"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {!ready && (
                        <button
                          onClick={() => handleSimulate7Days(item.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#E5E7EB] text-[11px] font-bold text-[#374151] hover:bg-[#111315] hover:text-white transition cursor-pointer"
                        >
                          <FastForward className="w-3 h-3" /> Simulate 7 Days Passed
                        </button>
                      )}
                      <button
                        onClick={() => handleMarkStatus(item.id, 'resisted')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E2F5EA] text-[#1B4D35] text-[11px] font-bold hover:bg-[#111315] hover:text-[#DFF47A] transition cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Resisted! Save {fmt(item.price)}
                      </button>
                      {ready && (
                        <button
                          onClick={() => handleMarkStatus(item.id, 'bought')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#111315] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Still Want It (Intentional)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {m.coolingItems.length === 0 && (
                <div className="p-6 rounded-2xl bg-[#F6F7F9] text-center text-xs text-[#6B7280]">
                  Your 7-Day Cooling-Off Queue is empty! Add any tempting purchase on the left.
                </div>
              )}
            </div>
          </div>

          {/* Resisted Trophy Log */}
          <div className="bento-card p-6">
            <h3 className="font-display text-base font-extrabold text-[#111315] mb-3 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#1B4D35]" /> Resisted Impulse Wins
            </h3>
            <div className="space-y-2">
              {m.resistedItems.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#E2F5EA]/55 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#111315]">{r.name}</div>
                    <div className="text-[11px] text-[#1B4D35]">{r.notes || 'Resisted after cooling off'}</div>
                  </div>
                  <span className="font-display font-extrabold text-[#1B4D35]">+{fmt(r.price)}</span>
                </div>
              ))}
              {m.resistedItems.length === 0 && (
                <div className="text-xs text-[#6B7280]">No resisted items yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
