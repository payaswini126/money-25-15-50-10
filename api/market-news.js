// Vercel Serverless Function: GET /api/market-news?market=india|us|global

const POSITIVE_WORDS = [
  'rally', 'rallies', 'surge', 'surges', 'gain', 'gains', 'jump', 'jumps', 'rise', 'rises',
  'record', 'high', 'highs', 'bull', 'bullish', 'soar', 'soars', 'rebound', 'rebounds',
  'boom', 'strong', 'beat', 'beats', 'upgrade', 'outperform', 'growth', 'optimism', 'upbeat',
  'profit', 'inflow', 'inflows', 'recovery', 'breakout', 'advance', 'advances'
];

const NEGATIVE_WORDS = [
  'fall', 'falls', 'drop', 'drops', 'slump', 'slumps', 'crash', 'crashes', 'plunge', 'plunges',
  'selloff', 'sell-off', 'bear', 'bearish', 'tumble', 'tumbles', 'sink', 'sinks', 'loss', 'losses',
  'fear', 'fears', 'recession', 'inflation', 'downgrade', 'warning', 'weak', 'decline', 'declines',
  'volatile', 'volatility', 'outflow', 'outflows', 'tariff', 'tariffs', 'crackdown', 'risk', 'dip'
];

function decodeXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, '')
    .trim();
}

function parseRssItems(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    let title = decodeXml(titleMatch ? titleMatch[1] : '');
    const source = decodeXml(sourceMatch ? sourceMatch[1] : '');
    if (source && title.endsWith(' - ' + source)) {
      title = title.slice(0, -(source.length + 3)).trim();
    }
    const link = decodeXml(linkMatch ? linkMatch[1] : '');
    const pubDate = decodeXml(pubDateMatch ? pubDateMatch[1] : '');

    if (title && link) {
      items.push({ title, link, source: source || 'Market News', pubDate });
    }
  }
  return items;
}

function scoreHeadline(title) {
  const words = title.toLowerCase().split(/[^a-z-]+/);
  let score = 0;
  for (const w of words) {
    if (POSITIVE_WORDS.includes(w)) score += 1;
    if (NEGATIVE_WORDS.includes(w)) score -= 1;
  }
  if (score > 0) return { score, sentiment: 'Positive' };
  if (score < 0) return { score, sentiment: 'Caution' };
  return { score: 0, sentiment: 'Neutral' };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  const rawMarket = String(req.query?.market || 'india').toLowerCase();
  const market = ['india', 'us', 'global'].includes(rawMarket) ? rawMarket : 'india';

  const feedConfig = {
    india: {
      label: 'India Market (Nifty 50 / Sensex)',
      url: 'https://news.google.com/rss/search?q=(Nifty+50+OR+Sensex+OR+%22Indian+stock+market%22)+when:2d&hl=en-IN&gl=IN&ceid=IN:en',
    },
    us: {
      label: 'US Market (S&P 500 / Nasdaq)',
      url: 'https://news.google.com/rss/search?q=(%22S%26P+500%22+OR+Nasdaq+OR+%22Wall+Street%22)+stock+market+when:2d&hl=en-US&gl=US&ceid=US:en',
    },
    global: {
      label: 'Global Markets',
      url: 'https://news.google.com/rss/search?q=(%22global+markets%22+OR+%22world+stocks%22+OR+%22Asian+markets%22)+when:2d&hl=en-IN&gl=IN&ceid=IN:en',
    },
  }[market];

  try {
    const response = await fetch(feedConfig.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Money25155010Bot/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    });

    if (!response.ok) {
      throw new Error(`Feed returned HTTP ${response.status}`);
    }

    const xml = await response.text();
    const parsed = parseRssItems(xml);

    // Deduplicate by normalized title prefix
    const seen = new Set();
    const articles = [];
    for (const item of parsed) {
      const key = item.title.toLowerCase().slice(0, 48);
      if (seen.has(key)) continue;
      seen.add(key);
      const { score, sentiment } = scoreHeadline(item.title);
      articles.push({ ...item, sentiment, score });
      if (articles.length >= 10) break;
    }

    const positiveCount = articles.filter((a) => a.sentiment === 'Positive').length;
    const cautionCount = articles.filter((a) => a.sentiment === 'Caution').length;
    const netScore = positiveCount - cautionCount;

    let mood = 'Neutral / Mixed';
    let buyAccumulate =
      'Stick to your scheduled 25% Growth SIP into broad Index Funds (Nifty 50 / S&P 500) — steady buying beats timing mixed markets.';
    let holdSteady =
      'Hold core index ETFs and quality blue-chip stocks. Let dividends auto-reinvest in Accumulation mode.';
    let watchTrim =
      'Avoid chasing sudden hype spikes or letting risky moonshots exceed 10% of your Growth portfolio.';

    if (netScore >= 2) {
      mood = 'Bullish';
      buyAccumulate =
        'Momentum is positive — continue your automated 25% index SIPs, and avoid lump-sum FOMO into overextended single stocks.';
      holdSteady =
        'Stay invested in broad index funds & quality leaders so compounding works in your favor during uptrends.';
      watchTrim =
        'Great time to rebalance or trim speculative / individual picks that have run far above your target allocation.';
    } else if (netScore <= -2) {
      mood = 'Cautious / Dip';
      buyAccumulate =
        'Market dips put broad index funds on sale! If your 5-month Stability Vault is funded, keep your 25% Growth SIP running steadily.';
      holdSteady =
        'Do NOT panic-sell long-term index funds during red days — volatility is normal and temporary.';
      watchTrim =
        'Review weak individual stocks facing real earnings or governance trouble, and keep emergency cash strictly out of equities.';
    }

    return res.status(200).json({
      market,
      marketLabel: feedConfig.label,
      updatedAt: new Date().toISOString(),
      mood,
      positiveCount,
      cautionCount,
      neutralCount: articles.length - positiveCount - cautionCount,
      signalSummary: {
        buyAccumulate,
        holdSteady,
        watchTrim,
        disclaimer:
          'Educational market signal summary based on live public news headlines — not licensed financial advice.',
      },
      articles: articles.map(({ score, ...rest }) => rest),
    });
  } catch (err) {
    return res.status(502).json({
      error: 'Unable to fetch live market news right now.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
