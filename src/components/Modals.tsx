import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AppState, CurrencyCode, EssentialCategory, JoyCategory } from '../types';
import { computeSplit, formatCurrency } from '../utils/finance';

export const PaycheckModal: React.FC<{
  open: boolean;
  onClose: () => void;
  state: AppState;
  onSubmit: (amount: number, source: string) => void;
}> = ({ open, onClose, state, onSubmit }) => {
  const [amount, setAmount] = useState(String(state.monthlyIncome));
  const [source, setSource] = useState('Monthly Salary');
  if (!open) return null;

  const num = Math.max(0, Number(amount) || 0);
  const split = computeSplit(num, state);
  const fmt = (n: number) => formatCurrency(n, state.currency);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border border-[#ECEEF2]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-extrabold text-[#111315]">
            Log & Auto-Split Paycheck
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#F3F4F6] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Source</label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm font-medium"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Amount ({state.currency})</label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold text-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="p-3 rounded-2xl bg-[#E8F896]/70">
              <div className="text-[11px] font-bold">{split.growthPct}% Growth</div>
              <div className="font-display font-extrabold">{fmt(split.growth)}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#E5E0FC]/80">
              <div className="text-[11px] font-bold">{split.stabilityPct}% Stability</div>
              <div className="font-display font-extrabold">{fmt(split.stability)}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FCEFA8]/80">
              <div className="text-[11px] font-bold">{split.essentialsPct}% Essentials</div>
              <div className="font-display font-extrabold">{fmt(split.essentials)}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#E2F5EA]/80">
              <div className="text-[11px] font-bold">{split.joyPct}% Joy Jar</div>
              <div className="font-display font-extrabold">{fmt(split.joy)}</div>
            </div>
          </div>

          <button
            onClick={() => {
              if (num > 0) {
                onSubmit(num, source || 'Paycheck');
                onClose();
              }
            }}
            className="mt-3 w-full py-3 rounded-2xl bg-[#111315] text-white font-semibold text-sm hover:bg-[#23272B] transition cursor-pointer"
          >
            Confirm & Split Paycheck
          </button>
        </div>
      </div>
    </div>
  );
};

export const QuickExpenseModal: React.FC<{
  open: boolean;
  onClose: () => void;
  state: AppState;
  onLogEssential: (title: string, category: EssentialCategory, amount: number) => void;
  onLogJoy: (
    title: string,
    category: JoyCategory,
    amount: number,
    isExperience: boolean,
    note: string
  ) => boolean;
}> = ({ open, onClose, state, onLogEssential, onLogJoy }) => {
  const [bucket, setBucket] = useState<'essentials' | 'joy'>('essentials');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [essCat, setEssCat] = useState<EssentialCategory>('groceries');
  const [joyCat, setJoyCat] = useState<JoyCategory>('nights_out');
  const [isExp, setIsExp] = useState(true);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(0, Number(amount) || 0);
    if (!title.trim() || num <= 0) return;

    if (bucket === 'essentials') {
      onLogEssential(title.trim(), essCat, num);
      setTitle('');
      setAmount('');
      setError('');
      onClose();
    } else {
      const ok = onLogJoy(title.trim(), joyCat, num, isExp, '');
      if (!ok) {
        setError(
          `No Cheating! Joy Jar only has ${formatCurrency(state.buckets.joy, state.currency)}. Wait for next paycheck!`
        );
      } else {
        setTitle('');
        setAmount('');
        setError('');
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border border-[#ECEEF2]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-extrabold text-[#111315]">Log Expense</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#F3F4F6] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-[#F6F7F9] rounded-2xl mb-4">
          <button
            type="button"
            onClick={() => {
              setBucket('essentials');
              setError('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              bucket === 'essentials' ? 'bg-[#111315] text-white' : 'text-[#6B7280]'
            }`}
          >
            50% Essentials
          </button>
          <button
            type="button"
            onClick={() => {
              setBucket('joy');
              setError('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              bucket === 'joy' ? 'bg-[#111315] text-white' : 'text-[#6B7280]'
            }`}
          >
            10% Joy Jar ({formatCurrency(state.buckets.joy, state.currency)})
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Description</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={bucket === 'essentials' ? 'Weekly groceries' : 'Dinner with friends'}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Amount ({state.currency})</label>
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold"
            />
          </div>

          {bucket === 'essentials' ? (
            <div>
              <label className="text-xs font-semibold text-[#6B7280]">Essential Category</label>
              <select
                value={essCat}
                onChange={(e) => setEssCat(e.target.value as EssentialCategory)}
                className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
              >
                <option value="housing">Housing / Rent</option>
                <option value="groceries">Groceries</option>
                <option value="transport">Transport</option>
                <option value="utilities">Utilities & Work Internet</option>
                <option value="insurance">Insurance</option>
                <option value="clothes">Essential Clothes</option>
                <option value="other">Other Essential</option>
              </select>
            </div>
          ) : (
            <>
              <div>
                <label className="text-xs font-semibold text-[#6B7280]">Guilt-Free Category</label>
                <select
                  value={joyCat}
                  onChange={(e) => setJoyCat(e.target.value as JoyCategory)}
                  className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
                >
                  <option value="vacations">Vacations (Anti-Burnout)</option>
                  <option value="hobbies">Hobbies (Passion)</option>
                  <option value="nights_out">Nights Out (Social)</option>
                  <option value="gifts">Gifts (Loved Ones)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#374151] pt-1">
                <input
                  type="checkbox"
                  checked={isExp}
                  onChange={(e) => setIsExp(e.target.checked)}
                  className="rounded"
                />
                This is an Experience / Memory (prioritize over material stuff!)
              </label>
            </>
          )}

          {error && (
            <div className="p-3 rounded-2xl bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-[#111315] text-white font-semibold text-sm hover:bg-[#23272B] transition cursor-pointer"
          >
            Save Expense
          </button>
        </form>
      </div>
    </div>
  );
};

export const StartFreshModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: (name: string, currency: CurrencyCode, monthlyIncome: number) => void;
  onLoadDemo: () => void;
}> = ({ open, onClose, onConfirm, onLoadDemo }) => {
  const [name, setName] = useState('Payaswini');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [income, setIncome] = useState('90000');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border border-[#ECEEF2]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-extrabold text-[#111315]">
            Start Fresh with Your Numbers
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#F3F4F6] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[#6B7280] mb-4">
          Reset the dashboard to your real monthly income and start tracking from Day 1, or restore
          the rich starter showcase anytime.
        </p>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Primary Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm"
            >
              <option value="INR">₹ INR (Indian Rupee)</option>
              <option value="USD">$ USD (US Dollar)</option>
              <option value="GBP">£ GBP (British Pound)</option>
              <option value="EUR">€ EUR (Euro)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6B7280]">Monthly Take-Home Income</label>
            <input
              type="number"
              min={1}
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] font-display font-bold"
            />
          </div>

          <button
            onClick={() => {
              const inc = Math.max(1, Number(income) || 50000);
              onConfirm(name, currency, inc);
              onClose();
            }}
            className="w-full py-3 rounded-2xl bg-[#111315] text-white font-semibold text-sm hover:bg-[#23272B] transition cursor-pointer"
          >
            Start Fresh with My Numbers
          </button>

          <button
            onClick={() => {
              onLoadDemo();
              onClose();
            }}
            className="w-full py-2.5 rounded-2xl bg-[#F6F7F9] text-[#4B5563] font-semibold text-xs hover:bg-[#ECEEF2] transition cursor-pointer"
          >
            Restore Rich Starter Showcase Data
          </button>
        </div>
      </div>
    </div>
  );
};
