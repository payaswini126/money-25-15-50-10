import React, { useState, useRef, useEffect } from 'react';
import { X, Sparkles, Send, Trash2, ArrowRight } from 'lucide-react';
import { ChatAction, ChatMessage, CurrencyCode } from '../types';
import { formatCurrency } from '../utils/finance';

interface CoachDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onClear: () => void;
  onExecuteAction: (action: ChatAction) => void;
  currency: CurrencyCode;
  monthlyIncome: number;
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <p key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-bold text-[#111315]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*')) {
            return (
              <em key={idx} className="italic text-[#4B5563]">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
      </p>
    );
  });
}

export const CoachDrawer: React.FC<CoachDrawerProps> = ({
  open,
  onClose,
  messages,
  onSend,
  onClear,
  onExecuteAction,
  currency,
  monthlyIncome,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!open) return null;

  const fmt = (n: number) => formatCurrency(n, currency);
  const suggestions = [
    `Give me a money health check`,
    `Can I buy a watch for ${fmt(15000)}?`,
    `How should I split ${fmt(monthlyIncome)} salary?`,
    `If I invest ${fmt(Math.round(monthlyIncome * 0.25))}/mo for 25 years?`,
    `Is my rent too expensive?`,
    `How much emergency fund do I need?`,
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#F6F7F9] h-full shadow-2xl flex flex-col border-l border-[#ECEEF2]">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#ECEEF2] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#111315] text-[#DFF47A] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-[#111315]">
                25/15/50/10 Money Coach
              </h3>
              <p className="text-[11px] text-[#6B7280]">
                Smart, logical answers grounded in your live numbers
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onClear}
              className="p-2 rounded-full text-[#6B7280] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
              title="Clear chat history"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-[#6B7280] hover:text-[#111315] hover:bg-[#F3F4F6] transition cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-[13px] ${
                  msg.role === 'user'
                    ? 'bg-[#111315] text-white rounded-br-md'
                    : 'bg-white border border-[#ECEEF2] text-[#272B30] rounded-bl-md shadow-[0_2px_8px_rgba(17,19,21,0.03)]'
                }`}
              >
                {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}
                {msg.action && (
                  <button
                    onClick={() => onExecuteAction(msg.action!)}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DFF47A] hover:bg-[#d2ec5a] text-[#111315] text-xs font-bold transition cursor-pointer"
                  >
                    <span>{msg.action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-[10px] text-[#9CA3AF] mt-1 px-1">{msg.timestamp}</span>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Quick Chips */}
        <div className="px-4 py-2 bg-[#F6F7F9] border-t border-[#ECEEF2] flex gap-1.5 overflow-x-auto no-scrollbar">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => onSend(s)}
              className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white border border-[#E5E7EB] text-[#374151] hover:bg-[#111315] hover:text-white transition whitespace-nowrap cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3 bg-white border-t border-[#ECEEF2] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a money question..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#F6F7F9] border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#111315]"
          />
          <button
            type="submit"
            className="w-10 h-10 rounded-full bg-[#111315] text-white flex items-center justify-center hover:bg-[#23272B] transition cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
