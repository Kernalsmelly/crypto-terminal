import { NextResponse } from "next/server";

const DISPLAY: Record<string, { label: string; category: string }> = {
  "^GSPC":    { label: "S&P 500",   category: "index" },
  "^IXIC":    { label: "Nasdaq",    category: "index" },
  "^DJI":     { label: "Dow Jones", category: "index" },
  "^VIX":     { label: "VIX",       category: "index" },
  "NVDA":     { label: "NVDA",      category: "stock" },
  "AAPL":     { label: "AAPL",      category: "stock" },
  "MSFT":     { label: "MSFT",      category: "stock" },
  "META":     { label: "META",      category: "stock" },
  "GOOGL":    { label: "GOOGL",     category: "stock" },
  "TSLA":     { label: "TSLA",      category: "stock" },
  "AMZN":     { label: "AMZN",      category: "stock" },
  "GC=F":     { label: "Gold",      category: "commodity" },
  "CL=F":     { label: "Crude Oil", category: "commodity" },
  "SI=F":     { label: "Silver",    category: "commodity" },
  "NG=F":     { label: "Nat Gas",   category: "commodity" },
  "EURUSD=X": { label: "EUR/USD",   category: "forex" },
  "GBPUSD=X": { label: "GBP/USD",   category: "forex" },
  "JPY=X":    { label: "USD/JPY",   category: "forex" },
};

const SYMBOLS = Object.keys(DISPLAY);

// ── In-memory cache ───────────────────────────────────────────────────────────
const cache = { ts: 0, data: null as unknown };
const TTL = 60_000;

async function fetchSymbol(symbol: string) {
  const encoded = encodeURIComponent(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?interval=1d&range=5d`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`${symbol}: ${res.status}`);
  const json = await res.json();
  const meta = json?.chart?.result?.[0]?.meta;
  if (!meta) throw new Error(`${symbol}: no meta`);

  const price = meta.regularMarketPrice ?? 0;
  const prevClose = meta.chartPreviousClose ?? meta.regularMarketPreviousClose ?? price;
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : 0;

  const rawCloses: (number | null)[] =
    json?.chart?.result?.[0]?.indicators?.quote?.[0]?.close ?? [];
  const sparkline = rawCloses.filter((v): v is number => v != null);

  return {
    symbol,
    label: DISPLAY[symbol]?.label ?? meta.shortName ?? symbol,
    category: DISPLAY[symbol]?.category ?? "stock",
    price,
    change,
    changePct,
    volume: meta.regularMarketVolume ?? 0,
    dayHigh: meta.regularMarketDayHigh ?? price,
    dayLow: meta.regularMarketDayLow ?? price,
    week52High: meta.fiftyTwoWeekHigh ?? price,
    week52Low: meta.fiftyTwoWeekLow ?? price,
    sparkline,
  };
}

export async function GET() {
  if (cache.ts && Date.now() - cache.ts < TTL) {
    return NextResponse.json(cache.data, { headers: { "X-Cache": "HIT" } });
  }

  // Fetch all symbols in parallel, skip failures
  const results = await Promise.allSettled(SYMBOLS.map(fetchSymbol));
  const data = results
    .filter((r): r is PromiseFulfilledResult<ReturnType<typeof fetchSymbol> extends Promise<infer T> ? T : never> => r.status === "fulfilled")
    .map((r) => r.value);

  if (data.length === 0) {
    if (cache.data) return NextResponse.json(cache.data, { headers: { "X-Cache": "STALE" } });
    return NextResponse.json({ error: "all symbols failed" }, { status: 502 });
  }

  cache.ts = Date.now();
  cache.data = data;
  return NextResponse.json(data, { headers: { "X-Cache": "MISS", "Cache-Control": "s-maxage=60" } });
}
