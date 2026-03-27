import { NextResponse } from "next/server";

const cache = { ts: 0, data: null as unknown };
const TTL = 300_000; // 5 min — v2: fixed 2-digit year parsing

const MONTHS: Record<string, number> = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

function parseExpiry(name: string): { expiry: number; expiryStr: string; strike: number; type: "C" | "P" } | null {
  // BTC-28MAR2025-80000-C
  const parts = name.split("-");
  if (parts.length !== 4) return null;
  const [, expiryStr, strikeStr, type] = parts;
  if (type !== "C" && type !== "P") return null;
  const strike = parseInt(strikeStr);
  if (isNaN(strike)) return null;
  const day = parseInt(expiryStr.slice(0, 2));
  const mon = MONTHS[expiryStr.slice(2, 5)];
  const rawYear = parseInt(expiryStr.slice(5));
  if (isNaN(day) || mon === undefined || isNaN(rawYear)) return null;
  const year = rawYear < 100 ? 2000 + rawYear : rawYear; // "25" → 2025
  return { expiry: new Date(year, mon, day).getTime(), expiryStr, strike, type };
}

function computeMaxPain(options: Array<{ strike: number; type: "C" | "P"; oi: number }>): number {
  const strikes = [...new Set(options.map(o => o.strike))].sort((a, b) => a - b);
  let minPain = Infinity;
  let result = strikes[Math.floor(strikes.length / 2)];
  for (const s of strikes) {
    let pain = 0;
    for (const o of options) {
      if (o.type === "C" && s > o.strike) pain += (s - o.strike) * o.oi;
      else if (o.type === "P" && s < o.strike) pain += (o.strike - s) * o.oi;
    }
    if (pain < minPain) { minPain = pain; result = s; }
  }
  return result;
}

export async function GET() {
  if (cache.ts && Date.now() - cache.ts < TTL) {
    return NextResponse.json(cache.data, { headers: { "X-Cache": "HIT" } });
  }

  try {
    const res = await fetch(
      "https://www.deribit.com/api/v2/public/get_book_summary_by_currency?currency=BTC&kind=option",
      { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12_000) }
    );
    if (!res.ok) throw new Error(`deribit ${res.status}`);

    const json = await res.json();
    const summaries: Array<{
      instrument_name: string; open_interest: number;
      volume: number; underlying_price: number;
    }> = json.result ?? [];

    const now = Date.now();
    const cutoff = now + 75 * 24 * 60 * 60 * 1000; // 75 days

    const parsed = summaries
      .map(s => {
        const info = parseExpiry(s.instrument_name);
        if (!info || info.expiry < now || info.expiry > cutoff) return null;
        return { ...info, oi: s.open_interest, volume: s.volume, underlying: s.underlying_price };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const totalCallOI  = parsed.filter(o => o.type === "C").reduce((s, o) => s + o.oi, 0);
    const totalPutOI   = parsed.filter(o => o.type === "P").reduce((s, o) => s + o.oi, 0);
    const totalCallVol = parsed.filter(o => o.type === "C").reduce((s, o) => s + o.volume, 0);
    const totalPutVol  = parsed.filter(o => o.type === "P").reduce((s, o) => s + o.volume, 0);

    const pcRatioOI  = totalCallOI  > 0 ? totalPutOI  / totalCallOI  : null;
    const pcRatioVol = totalCallVol > 0 ? totalPutVol / totalCallVol : null;

    const expiries = [...new Set(parsed.map(o => o.expiry))].sort((a, b) => a - b);
    const nearestExpiry    = expiries[0] ?? null;
    const nearestExpiryStr = parsed.find(o => o.expiry === nearestExpiry)?.expiryStr ?? null;

    const nearestOpts = parsed.filter(o => o.expiry === nearestExpiry);
    const maxPain = nearestOpts.length > 0 ? computeMaxPain(nearestOpts) : null;
    const spotPrice = parsed[0]?.underlying ?? null;

    const byExpiry = expiries.slice(0, 5).map(exp => {
      const opts = parsed.filter(o => o.expiry === exp);
      const callOI = opts.filter(o => o.type === "C").reduce((s, o) => s + o.oi, 0);
      const putOI  = opts.filter(o => o.type === "P").reduce((s, o) => s + o.oi, 0);
      return { expiryStr: opts[0]?.expiryStr ?? "", callOI, putOI, totalOI: callOI + putOI };
    }).sort((a, b) => b.totalOI - a.totalOI).slice(0, 4);

    const data = { pcRatioOI, pcRatioVol, totalCallOI, totalPutOI, maxPain, nearestExpiry: nearestExpiryStr, spotPrice, byExpiry, updatedAt: now };
    cache.ts = now;
    cache.data = data;
    return NextResponse.json(data);
  } catch (e) {
    if (cache.data) return NextResponse.json(cache.data, { headers: { "X-Cache": "STALE" } });
    return NextResponse.json({ error: String(e) }, { status: 502 });
  }
}
