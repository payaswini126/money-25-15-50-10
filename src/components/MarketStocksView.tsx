import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart,
  Plus,
  RefreshCw,
  ExternalLink,
  Trash2,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  Newspaper,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AppState, MyInvestment } from '../types';
import { formatCurrency } from '../utils/finance';

interface MarketArticle {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  sentiment: 'Positive' | 'Neutral' | 'Caution';
}

interface MarketNewsResponse {
  market: string;
  marketLabel: string;
  updatedAt: string;
  mood: 'Bullish' | 'Neutral / Mixed' | 'Cautious / Dip';
  positiveCount: number;
  cautionCount: number;
  neutralCount: number;
  signalSummary: {
    buyAccumulate: string;
    holdSteady: string;
    watchTrim: string;
    disclaimer: string;
  };
  articles: MarketArticle[];
}

interface StockNewsResponse {
  query: string;
  updatedAt: string;
  signal: 'Buy / Accumulate' | 'Hold Steady' | 'Watch Closely' | 'Review / Consider Trim';
  signalReason: string;
  positiveCount: number;
  negativeCount: number;
  articles: MarketArticle[];
}

interface MarketStocksViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onToast: (msg: string) => void;
}

function relativeTime(pubDate: string): string {
  const ts = Date.parse(pubDate);
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function signalBadgeStyle(signal: StockNewsResponse['signal']): string {
  switch (signal) {
    case 'Buy / Accumulate':
      return 'bg-[#DFF47A] text-[#111315]';
    case 'Hold Steady':
      return 'bg-[#E5E0FC] text-[#3B3070]';
    case 'Watch Closely':
      return 'bg-[#FCEFA8] text-[#5C4B0C]';
    case 'Review / Consider Trim':
      return 'bg-[#FEE2E2] text-[#991B1B]';
  }
}

function sentimentBadgeStyle(s: MarketArticle['sentiment']): string {
  if (s === 'Positive') return 'bg-[#E2F5EA] text-[#1B4D35]';
  if (s === 'Caution') return 'bg-[#FEE2E2] text-[#991B1B]';
  return 'bg-[#F3F4F6] text-[#4B5563]';
}

export const MarketStocksView: React.FC<MarketStocksViewProps> = ({
  state,
  onUpdateState,
  onToast,
}) => {
  const fmt = (n: number) => formatCurrency(n, state.currency);

  // "What I Invested In" form
  const [invName, setInvName] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invNote, setInvNote] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(
    state.myInvestments[0]?.id ?? null
  );

  // Per-investment live news cache
  const [stockNewsMap, setStockNewsMap] = useState<Record<string, StockNewsResponse>>({});
  const [stockLoadingMap, setStockLoadingMap] = useState<Record<string, boolean>>({});

  // Market news state
  const [market, setMarket] = useState<'india' | 'us' | 'global'>('india');
  const [marketData, setMarketData] = useState<MarketNewsResponse | null>(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState('');

  const fetchMarketNews = useCallback(async (selectedMarket: 'india' | 'us' | 'global') => {
    setMarketLoading(true);
    setMarketError('');
    try {
      const res = await fetch(`/api/market-news?market=${selectedMarket}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as MarketNewsResponse;
      setMarketData(data);
    } catch {
      setMarketError('Could not load live market news right now. Please tap Refresh.');
    } finally {
      setMarketLoading(false);
    }
  }, []);

  const fetchStockNews = useCallback(async (inv: MyInvestment) => {
    setStockLoadingMap((prev) => ({ ...prev, [inv.id]: true }));
    try {
      const res = await fetch(`/api/stock-news?q=${encodeURIComponent(inv.name)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as StockNewsResponse;
      setStockNewsMap((prev) => ({ ...prev, [inv.id]: data }));
    } catch {
      // keep existing or show retry
    } finally {
      setStockLoadingMap((prev) => ({ ...prev, [inv.id]: false }));
    }
  }, []);

  useEffect(() => {
    fetchMarketNews(market);
  }, [market, fetchMarketNews]);

  useEffect(() => {
    state.myInvestments.forEach((inv) => {
      if (!stockNewsMap[inv.id] && !stockLoadingMap[inv.id]) {
        fetchStockNews(inv);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.myInvestments.length]);

  const handleAddInvestment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = invName.trim();
    if (!cleaned) return;
    const newItem: MyInvestment = {
      id: `inv-${Date.now()}`,
      name: cleaned,
      investedAmount: invAmount ? Math.max(0, Number(invAmount) || 0) : undefined,
      note: invNote.trim() || undefined,
      addedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateState((prev) => ({
      ...prev,
      myInvestments: [newItem, ...(prev.myInvestments || [])],
    }));
    setInvName('');
    setInvAmount('');
    setInvNote('');
    setExpandedId(newItem.id);
    fetchStockNews(newItem);
    onToast(`Added "${cleaned}" — fetching today's live news!`);
  };

  const handleRemoveInvestment = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      myInvestments: (prev.myInvestments || []).filter((i) => i.id !== id),
    }));
  };

  const handleRefreshAllStocks = () => {
    state.myInvestments.forEach((inv) => fetchStockNews(inv));
    onToast('Refreshing daily news for all your investments...');
  };

  return (
    <div className="space-y-7">
      {/* Top Section: "What I Invested In" Personal Tracker + Daily Live News */}
      <section className="bento-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F896] text-[#111315] text-[11px] font-bold">
              <Newspaper className="w-3.5 h-3.5" /> YOUR PERSONAL WATCHLIST
            </span>
            <h1 className="font-display text-2xl font-extrabold text-[#111315] mt-2">
              What I Invested In — Daily News Feed
            </h1>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Write any stock, ETF, or mutual fund you own to get live daily headlines and a Buy / Hold / Watch / Trim signal.
            </p>
          </div>
          <button
            onClick={handleRefreshAllStocks}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F6F7F9] hover:bg-[#111315] hover:text-white text-xs font-bold text-[#111315] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh All
          </button>
        </div>

        {/* Clean 1-Row Add Form */}
        <form onSubmit={handleAddInvestment} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-5">
          <input
            type="text"
            required
            placeholder="Stock, ETF, or Fund (e.g. TCS, HDFC Bank, Nifty 50, NVDA)"
            value={invName}
            onChange={(e) => setInvName(e.target.value)}
            className="sm:col-span-5 px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm font-medium focus:outline-none focus:border-[#111315]"
          />
          <input
            type="number"
            min={0}
            placeholder={`Invested (${state.currency}, optional)`}
            value={invAmount}
            onChange={(e) => setInvAmount(e.target.value)}
            className="sm:col-span-3 px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm font-bold focus:outline-none focus:border-[#111315]"
          />
          <input
            type="text"
            placeholder="Short note (optional)"
            value={invNote}
            onChange={(e) => setInvNote(e.target.value)}
            className="sm:col-span-3 px-4 py-2.5 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#111315]"
          />
          <button
            type="submit"
            className="sm:col-span-1 py-2.5 rounded-2xl bg-[#111315] text-white font-bold text-sm flex items-center justify-center gap-1 hover:bg-[#23272B] transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="sm:hidden">Add</span>
          </button>
        </form>

        {/* Tracked Investment Cards */}
        <div className="space-y-3">
          {(state.myInvestments || []).map((inv) => {
            const news = stockNewsMap[inv.id];
            const loading = stockLoadingMap[inv.id];
            const expanded = expandedId === inv.id;

            return (
              <div
                key={inv.id}
                className="rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] overflow-hidden"
              >
                <div
                  onClick={() => setExpandedId(expanded ? null : inv.id)}
                  className="p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-[#F0F2F6] transition"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display font-extrabold text-base text-[#111315]">
                      {inv.name}
                    </span>
                    {inv.investedAmount ? (
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[#374151]">
                        {fmt(inv.investedAmount)}
                      </span>
                    ) : null}
                    {news ? (
                      <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full ${signalBadgeStyle(
                          news.signal
                        )}`}
                      >
                        {news.signal}
                      </span>
                    ) : loading ? (
                      <span className="text-[11px] font-semibold text-[#6B7280]">
                        Fetching today&apos;s news...
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fetchStockNews(inv);
                      }}
                      className="p-1.5 rounded-full bg-white text-[#4B5563] hover:text-[#111315] cursor-pointer"
                      title="Refresh news for this investment"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveInvestment(inv.id);
                      }}
                      className="p-1.5 rounded-full bg-white text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-[#6B7280]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#6B7280]" />
                    )}
                  </div>
                </div>

                {expanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-[#ECEEF2] bg-white space-y-3">
                    {inv.note && (
                      <div className="text-xs text-[#6B7280]">
                        <strong>Your note:</strong> {inv.note}
                      </div>
                    )}

                    {news ? (
                      <>
                        <div className="p-3 rounded-xl bg-[#F6F7F9] text-xs text-[#111315] font-medium">
                          <strong>Today&apos;s Takeaway:</strong> {news.signalReason}
                        </div>

                        {news.articles.length > 0 ? (
                          <div className="space-y-2">
                            {news.articles.map((art, idx) => (
                              <a
                                key={idx}
                                href={art.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-start justify-between gap-3 p-3 rounded-xl border border-[#ECEEF2] hover:border-[#111315] transition group"
                              >
                                <div className="space-y-1">
                                  <div className="text-xs font-bold text-[#111315] group-hover:underline leading-snug">
                                    {art.title}
                                  </div>
                                  <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
                                    <span>{art.source}</span>
                                    {art.pubDate && <span>· {relativeTime(art.pubDate)}</span>}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sentimentBadgeStyle(
                                      art.sentiment
                                    )}`}
                                  >
                                    {art.sentiment}
                                  </span>
                                  <ExternalLink className="w-3.5 h-3.5 text-[#9CA3AF] group-hover:text-[#111315]" />
                                </div>
                              </a>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-[#6B7280]">
                            No major headlines in the last 7 days for {inv.name}.
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-[#6B7280] py-2">
                        {loading ? 'Loading live headlines...' : 'Tap the refresh icon to load today’s news.'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {(!state.myInvestments || state.myInvestments.length === 0) && (
            <div className="p-6 rounded-2xl bg-[#F6F7F9] text-center text-xs text-[#6B7280]">
              No investments added yet. Type any stock, ETF, or mutual fund above to track its daily news!
            </div>
          )}
        </div>
      </section>

      {/* Bottom Section: Today's Stock Market News & Buy/Sell Signal Radar */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#111315] flex items-center gap-2">
              <LineChart className="w-5 h-5" /> Today&apos;s Stock Market Radar
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Live daily headlines with Buy / Hold / Watch / Trim guidance aligned with your 25% Growth rule.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 bg-white border border-[#ECEEF2] rounded-full">
              {(
                [
                  { id: 'india', label: '🇮🇳 India' },
                  { id: 'us', label: '🇺🇸 US' },
                  { id: 'global', label: '🌍 Global' },
                ] as const
              ).map((mOpt) => (
                <button
                  key={mOpt.id}
                  onClick={() => setMarket(mOpt.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    market === mOpt.id
                      ? 'bg-[#111315] text-white'
                      : 'text-[#4B5563] hover:text-[#111315]'
                  }`}
                >
                  {mOpt.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => fetchMarketNews(market)}
              className="p-2 rounded-full bg-white border border-[#ECEEF2] text-[#4B5563] hover:text-[#111315] cursor-pointer"
              title="Refresh market news"
            >
              <RefreshCw className={`w-4 h-4 ${marketLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {marketError && (
          <div className="p-4 rounded-2xl bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold">
            {marketError}
          </div>
        )}

        {/* Today's Market Pulse Hero Card */}
        {marketData && (
          <div className="rounded-[26px] bg-[#111315] text-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  {marketData.marketLabel}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="font-display text-2xl font-extrabold">
                    Market Mood: {marketData.mood}
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      marketData.mood === 'Bullish'
                        ? 'bg-[#DFF47A] text-[#111315]'
                        : marketData.mood === 'Cautious / Dip'
                        ? 'bg-[#FCEFA8] text-[#111315]'
                        : 'bg-[#DCD6FA] text-[#111315]'
                    }`}
                  >
                    {marketData.positiveCount} Positive · {marketData.cautionCount} Caution
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-white/55">
                Live feed · Updated just now
              </div>
            </div>

            {/* 3 Clear Signal Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-white/10 border border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#DFF47A] mb-1.5">
                  <TrendingUp className="w-4 h-4" /> Buy / Accumulate
                </div>
                <p className="text-xs text-white/85 leading-relaxed">
                  {marketData.signalSummary.buyAccumulate}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 border border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#DCD6FA] mb-1.5">
                  <ShieldCheck className="w-4 h-4" /> Hold Steady
                </div>
                <p className="text-xs text-white/85 leading-relaxed">
                  {marketData.signalSummary.holdSteady}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 border border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#FCEFA8] mb-1.5">
                  <AlertTriangle className="w-4 h-4" /> Watch / Consider Trim
                </div>
                <p className="text-xs text-white/85 leading-relaxed">
                  {marketData.signalSummary.watchTrim}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-white/50">
              {marketData.signalSummary.disclaimer}
            </p>
          </div>
        )}

        {/* Live Market Headlines */}
        <div className="bento-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-extrabold text-[#111315]">
              Today&apos;s Live Headlines
            </h3>
            {marketLoading && <span className="text-xs text-[#6B7280]">Loading live feed...</span>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(marketData?.articles || []).map((art, i) => (
              <a
                key={i}
                href={art.link}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] hover:border-[#111315] hover:bg-white transition flex flex-col justify-between gap-2.5 group"
              >
                <div className="text-xs sm:text-[13px] font-bold text-[#111315] group-hover:underline leading-snug">
                  {art.title}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#6B7280]">
                    {art.source} {art.pubDate ? `· ${relativeTime(art.pubDate)}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${sentimentBadgeStyle(
                        art.sentiment
                      )}`}
                    >
                      {art.sentiment}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#9CA3AF] group-hover:text-[#111315]" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
