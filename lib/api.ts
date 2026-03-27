// ─────────────────────────────────────────────────────────────────────────────
// Crypto Sentiment Terminal — API Layer
// All client fetchers call local Next.js API routes (server-side proxies).
// This avoids CORS, rate-limit bursts, and browser-fetch restrictions.
// ─────────────────────────────────────────────────────────────────────────────

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`API ${res.status}: ${url}`);
  return res.json();
}

export function fmt(n: number, decimals = 2) {
  return n.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

export function fmtCompact(n: number) {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${fmt(n)}`;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface GlobalMarket {
  total_market_cap: { usd: number };
  total_volume: { usd: number };
  market_cap_percentage: { btc: number; eth: number };
  market_cap_change_percentage_24h_usd: number;
  active_cryptocurrencies: number;
}

export interface Coin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency: number;
  total_volume: number;
  sparkline_in_7d: { price: number[] };
  ath: number;
  atl: number;
  high_24h: number;
  low_24h: number;
  market_cap_change_24h?: number;
  market_cap_change_percentage_24h?: number;
}

export interface FearGreedData {
  value: string;
  value_classification: string;
  timestamp: string;
}

export interface DefiProtocol {
  name: string;
  symbol: string;
  tvl: number;
  change_1d: number;
  change_7d: number;
  category: string;
  logo?: string;
}

export interface MarketChartPoint {
  time: number;
  price: number;
}

export interface EthGas {
  rapid: number;
  fast: number;
  standard: number;
  slow: number;
}

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  sentiment: "positive" | "negative" | "neutral";
}

export interface SectorData {
  id: string;
  name: string;
  market_cap_change_24h: number;
  top_3_coins: string[];
  market_cap: number;
}

// ─── Fetchers (all hit local API routes) ─────────────────────────────────────

export async function fetchGlobalMarket(): Promise<GlobalMarket> {
  const data = await get<{ data: GlobalMarket }>("/api/market?type=global");
  return data.data;
}

export async function fetchTopCoins(limit = 50): Promise<Coin[]> {
  return get<Coin[]>(`/api/market?type=coins&limit=${limit}`);
}

export async function fetchMarketChart(
  coinId = "bitcoin",
  days = 7
): Promise<MarketChartPoint[]> {
  const data = await get<{ prices: [number, number][] }>(
    `/api/market?type=chart&coin=${coinId}&days=${days}`
  );
  return data.prices.map(([time, price]) => ({ time, price }));
}

export async function fetchSectors(): Promise<SectorData[]> {
  const data = await get<SectorData[]>("/api/market?type=sectors");
  return data.slice(0, 12);
}

export async function fetchFearGreed(): Promise<FearGreedData> {
  const data = await get<{ data: FearGreedData[] }>("/api/feargreed?limit=1");
  return data.data[0];
}

export async function fetchFearGreedHistory(): Promise<
  { time: number; value: number }[]
> {
  const data = await get<{ data: { value: string; timestamp: string }[] }>(
    "/api/feargreed?limit=30"
  );
  return data.data
    .map((d) => ({ time: parseInt(d.timestamp) * 1000, value: parseInt(d.value) }))
    .reverse();
}

export async function fetchDefiProtocols(): Promise<DefiProtocol[]> {
  return get<DefiProtocol[]>("/api/defi?type=protocols");
}

export async function fetchChainTVL(): Promise<{ name: string; tvl: number }[]> {
  return get<{ name: string; tvl: number }[]>("/api/defi?type=chains");
}

export async function fetchEthGas(): Promise<EthGas> {
  return get<EthGas>("/api/gas");
}

export async function fetchCryptoNews(): Promise<NewsItem[]> {
  return get<NewsItem[]>("/api/news");
}
