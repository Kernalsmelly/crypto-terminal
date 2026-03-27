import { NextResponse } from "next/server";

const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"];

const cache = { ts: 0, data: null as unknown };
const TTL = 30_000; // funding updates every 8h but rate drifts continuously

async function fetchFunding(symbol: string) {
  // premiumIndex gives current funding rate + next funding time
  const res = await fetch(
    `https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${symbol}`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`funding ${symbol} ${res.status}`);
  return res.json();
}

async function fetchLongShort(symbol: string) {
  const res = await fetch(
    `https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=${symbol}&period=1h&limit=1`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`ls ${symbol} ${res.status}`);
  const data = await res.json();
  return data[0] ?? null;
}

async function fetchOpenInterest(symbol: string) {
  const res = await fetch(
    `https://fapi.binance.com/fapi/v1/openInterest?symbol=${symbol}`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`oi ${symbol} ${res.status}`);
  return res.json();
}

export async function GET() {
  if (cache.ts && Date.now() - cache.ts < TTL) {
    return NextResponse.json(cache.data, { headers: { "X-Cache": "HIT" } });
  }

  const results = await Promise.allSettled(
    SYMBOLS.map(async (sym) => {
      const [funding, ls, oi] = await Promise.allSettled([
        fetchFunding(sym),
        fetchLongShort(sym),
        fetchOpenInterest(sym),
      ]);

      const f = funding.status === "fulfilled" ? funding.value : null;
      const l = ls.status === "fulfilled" ? ls.value : null;
      const o = oi.status === "fulfilled" ? oi.value : null;

      const fundingRate = f ? parseFloat(f.lastFundingRate) * 100 : null; // in %
      const nextFundingTime = f ? f.nextFundingTime : null;
      const markPrice = f ? parseFloat(f.markPrice) : null;

      return {
        symbol: sym.replace("USDT", ""),
        fundingRate,            // e.g. 0.01 = 0.01% per 8h
        fundingRateAnnualized:  fundingRate !== null ? fundingRate * 3 * 365 : null, // 3x daily × 365
        nextFundingTime,
        markPrice,
        longPct:   l ? parseFloat(l.longAccount) * 100 : null,
        shortPct:  l ? parseFloat(l.shortAccount) * 100 : null,
        lsRatio:   l ? parseFloat(l.longShortRatio) : null,
        openInterest: o ? parseFloat(o.openInterest) : null,
      };
    })
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = (results.filter(r => r.status === "fulfilled") as PromiseFulfilledResult<any>[]).map(r => r.value);

  if (data.length === 0 && cache.data) {
    return NextResponse.json(cache.data, { headers: { "X-Cache": "STALE" } });
  }

  cache.ts = Date.now();
  cache.data = data;
  return NextResponse.json(data, {
    headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" },
  });
}
