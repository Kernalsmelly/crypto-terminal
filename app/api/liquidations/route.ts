import { NextResponse } from "next/server";

// fapi/v1/ returns 451 (geo-blocked). Use futures/data/ namespace which is unrestricted.
const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"];
const cache = { ts: 0, data: null as unknown };
const TTL = 60_000; // v3 debug

async function fetchTakerRatio(symbol: string) {
  // buySellRatio: taker buy vol / taker sell vol. >1 = aggressive buyers dominating
  const res = await fetch(
    `https://fapi.binance.com/futures/data/takerlongshortRatio?symbol=${symbol}&period=1h&limit=24`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`taker ${symbol} ${res.status}`);
  return res.json() as Promise<Array<{ buySellRatio: string; buyVol: string; sellVol: string; timestamp: number }>>;
}

async function fetchOIHistory(symbol: string) {
  const res = await fetch(
    `https://fapi.binance.com/futures/data/openInterestHist?symbol=${symbol}&period=1h&limit=24`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`oi ${symbol} ${res.status}`);
  return res.json() as Promise<Array<{ sumOpenInterest: string; sumOpenInterestValue: string; timestamp: number }>>;
}

export async function GET() {
  if (cache.ts && Date.now() - cache.ts < TTL) {
    return NextResponse.json(cache.data, { headers: { "X-Cache": "HIT" } });
  }

  const results = await Promise.allSettled(
    SYMBOLS.map(async (sym) => {
      const [takerRes, oiRes] = await Promise.allSettled([
        fetchTakerRatio(sym),
        fetchOIHistory(sym),
      ]);

      const taker = takerRes.status === "fulfilled" ? takerRes.value : [];
      const oi    = oiRes.status   === "fulfilled" ? oiRes.value   : [];

      // 24h taker buy vs sell volume totals
      const totalBuy  = taker.reduce((s, t) => s + parseFloat(t.buyVol),  0);
      const totalSell = taker.reduce((s, t) => s + parseFloat(t.sellVol), 0);
      const buySellRatio = totalSell > 0 ? totalBuy / totalSell : 1;

      // Latest taker ratio (most recent 1h interval)
      const latestRatio = taker.length > 0
        ? parseFloat(taker[taker.length - 1].buySellRatio)
        : null;

      // OI change: latest vs 24h ago (in USD value)
      const oiNow  = oi.length > 0  ? parseFloat(oi[oi.length - 1].sumOpenInterestValue)  : null;
      const oiPrev = oi.length > 0  ? parseFloat(oi[0].sumOpenInterestValue)               : null;
      const oiChange    = oiNow !== null && oiPrev !== null ? oiNow - oiPrev : null;
      const oiChangePct = oiPrev && oiPrev > 0 && oiChange !== null ? (oiChange / oiPrev) * 100 : null;

      // Hourly taker ratios for sparkline
      const takerSpark = taker.map(t => parseFloat(t.buySellRatio));

      const takerErr = takerRes.status === "rejected" ? String(takerRes.reason) : null;
      const oiErr    = oiRes.status   === "rejected" ? String(oiRes.reason)   : null;

      return {
        symbol: sym.replace("USDT", ""),
        takerErr, oiErr,
        buySellRatio,     // 24h aggregate
        latestRatio,      // most recent 1h
        totalBuyVol:  totalBuy,
        totalSellVol: totalSell,
        oiNow,
        oiChange,
        oiChangePct,
        takerSpark,
      };
    })
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const assets = (results.filter(r => r.status === "fulfilled") as PromiseFulfilledResult<any>[]).map(r => r.value);

  if (assets.length === 0 && cache.data) {
    return NextResponse.json(cache.data, { headers: { "X-Cache": "STALE" } });
  }

  const data = { assets, updatedAt: Date.now() };
  cache.ts = Date.now();
  cache.data = data;
  return NextResponse.json(data);
}
