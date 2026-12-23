// Vercel Serverless Function: GET /api/stock-news?q=<stock or fund name>

const POSITIVE_WORDS = [
  'rally', 'rallies', 'surge', 'surges', 'gain', 'gains', 'jump', 'jumps', 'rise', 'rises',
  'record', 'high', 'bullish', 'soar', 'soars', 'rebound', 'strong', 'beat', 'beats',
  'upgrade', 'upgrades', 'outperform', 'buy', 'growth', 'profit', 'profits', 'order', 'deal',
  'win', 'wins', 'breakout', 'dividend', 'expansion', 'launch', 'boost'
];

const NEGATIVE_WORDS = [
  'fall', 'falls', 'drop', 'drops', 'slump', 'slumps', 'crash', 'plunge', 'plunges',
  'selloff', 'sell-off', 'bearish', 'tumble', 'tumbles', 'sink', 'loss', 'losses',
  'downgrade', 'downgrades', 'warning', 'weak', 'decline', 'declines', 'probe', 'penalty',
  'fine', 'lawsuit', 'layoff', 'layoffs', 'miss', 'misses', 'cut', 'cuts', 'risk', 'sell'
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
      items.push({ title, link, source: source || 'News', pubDate });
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

  const query = String(req.query?.q || '').trim();
  if (!query) {
    return res.status(400).json({ error: 'Missing ?q= stock or fund name.' });
  }

  const encoded = encodeURIComponent(`"${query}" (stock OR share OR market OR ETF OR fund) when:7d`);
  const url = `https://news.google.com/rss/search?q=${encoded}&hl=en-IN&gl=IN&ceid=IN:en`;

  try {
    const response = await fetch(url, {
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

    const seen = new Set();
    const articles = [];
    for (const item of parsed) {
      const key = item.title.toLowerCase().slice(0, 48);
      if (seen.has(key)) continue;
      seen.add(key);
      const { score, sentiment } = scoreHeadline(item.title);
      articles.push({ ...item, sentiment, score });
      if (articles.length >= 6) break;
    }

    const positiveCount = articles.filter((a) => a.sentiment === 'Positive').length;
    const negativeCount = articles.filter((a) => a.sentiment === 'Caution').length;
    const net = positiveCount - negativeCount;

    let signal = 'Hold Steady';
    let signalReason = `Recent coverage for ${query} is balanced — stay steady with your plan and avoid emotional trades.`;

    if (articles.length === 0) {
      signal = 'Hold Steady';
      signalReason = `No major breaking headlines for ${query} in the last 7 days — quiet news usually means stick to your regular plan.`;
    } else if (net >= 2) {
      signal = 'Buy / Accumulate';
      signalReason = `${positiveCount} of ${articles.length} recent headlines for ${query} show positive momentum — good candidate for steady SIP/accumulation if it fits your 25% Growth allocation.`;
    } else if (net <= -2) {
      signal = 'Review / Consider Trim';
      signalReason = `${negativeCount} of ${articles.length} recent headlines flag caution or downside pressure for ${query} — check fundamentals and ensure it isn't oversized in your portfolio.`;
    } else if (negativeCount > 0 && positiveCount > 0) {
      signal = 'Watch Closely';
      signalReason = `Mixed headlines (${positiveCount} positive, ${negativeCount} cautious) for ${query} — wait for clarity before adding extra capital.`;
    }

    return res.status(200).json({
      query,
      updatedAt: new Date().toISOString(),
      signal,
      signalReason,
      positiveCount,
      negativeCount,
      articles: articles.map(({ score, ...rest }) => rest),
    });
  } catch (err) {
    return res.status(502).json({
      error: 'Unable to fetch stock news right now.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
