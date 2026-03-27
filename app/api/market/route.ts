import { NextRequest, NextResponse } from "next/server";

const CG = "https://api.coingecko.com/api/v3";
const KEY = process.env.COINGECKO_API_KEY;

// ── In-memory cache ───────────────────────────────────────────────────────────
const cache = new Map<string, { ts: number; data: unknown }>();
const TTL: Record<string, number> = {
  global: 60_000, coins: 45_000, chart: 120_000, sectors: 120_000,
};

// ── Static fallback coins (used only when API is unavailable) ─────────────────
const FALLBACK_COINS = [
  { id:"bitcoin",    symbol:"btc",  name:"Bitcoin",   market_cap_rank:1,  current_price:68000,  price_change_percentage_24h:-2.1, price_change_percentage_7d_in_currency:-3.2, total_volume:28e9,  market_cap:1.34e12, image:"https://coin-images.coingecko.com/coins/images/1/thumb/bitcoin.png",    sparkline_in_7d:{price:[]} },
  { id:"ethereum",   symbol:"eth",  name:"Ethereum",  market_cap_rank:2,  current_price:1780,   price_change_percentage_24h:-2.8, price_change_percentage_7d_in_currency:-5.1, total_volume:12e9,  market_cap:214e9,   image:"https://coin-images.coingecko.com/coins/images/279/thumb/ethereum.png",   sparkline_in_7d:{price:[]} },
  { id:"tether",     symbol:"usdt", name:"Tether",    market_cap_rank:3,  current_price:1.00,   price_change_percentage_24h:0.01, price_change_percentage_7d_in_currency:0.02,  total_volume:60e9,  market_cap:143e9,   image:"https://coin-images.coingecko.com/coins/images/325/thumb/Tether.png",     sparkline_in_7d:{price:[]} },
  { id:"binancecoin",symbol:"bnb",  name:"BNB",       market_cap_rank:4,  current_price:580,    price_change_percentage_24h:-1.4, price_change_percentage_7d_in_currency:-2.3, total_volume:1.8e9, market_cap:84e9,    image:"https://coin-images.coingecko.com/coins/images/825/thumb/bnb-icon2_2x.png", sparkline_in_7d:{price:[]} },
  { id:"solana",     symbol:"sol",  name:"Solana",    market_cap_rank:5,  current_price:130,    price_change_percentage_24h:-3.2, price_change_percentage_7d_in_currency:-7.1, total_volume:3.2e9, market_cap:67e9,    image:"https://coin-images.coingecko.com/coins/images/4128/thumb/solana.png",    sparkline_in_7d:{price:[]} },
  { id:"usd-coin",   symbol:"usdc", name:"USDC",      market_cap_rank:6,  current_price:1.00,   price_change_percentage_24h:0.01, price_change_percentage_7d_in_currency:0.0,   total_volume:7e9,   market_cap:61e9,    image:"https://coin-images.coingecko.com/coins/images/6319/thumb/usdc.png",      sparkline_in_7d:{price:[]} },
  { id:"ripple",     symbol:"xrp",  name:"XRP",       market_cap_rank:7,  current_price:0.52,   price_change_percentage_24h:-1.9, price_change_percentage_7d_in_currency:-4.5, total_volume:2.1e9, market_cap:58e9,    image:"https://coin-images.coingecko.com/coins/images/44/thumb/xrp-symbol-white-128.png", sparkline_in_7d:{price:[]} },
  { id:"cardano",    symbol:"ada",  name:"Cardano",   market_cap_rank:8,  current_price:0.39,   price_change_percentage_24h:-2.5, price_change_percentage_7d_in_currency:-6.2, total_volume:480e6, market_cap:13.8e9,  image:"https://coin-images.coingecko.com/coins/images/975/thumb/cardano.png",    sparkline_in_7d:{price:[]} },
  { id:"avalanche-2",symbol:"avax", name:"Avalanche", market_cap_rank:9,  current_price:22,     price_change_percentage_24h:-4.1, price_change_percentage_7d_in_currency:-9.3, total_volume:390e6, market_cap:9.1e9,   image:"https://coin-images.coingecko.com/coins/images/12559/thumb/Avalanche_Circle_RedWhite_Trans.png", sparkline_in_7d:{price:[]} },
  { id:"dogecoin",   symbol:"doge", name:"Dogecoin",  market_cap_rank:10, current_price:0.14,   price_change_percentage_24h:-3.8, price_change_percentage_7d_in_currency:-8.4, total_volume:1.1e9, market_cap:20.5e9,  image:"https://coin-images.coingecko.com/coins/images/5/thumb/dogecoin.png",    sparkline_in_7d:{price:[]} },
  { id:"polkadot",   symbol:"dot",  name:"Polkadot",  market_cap_rank:11, current_price:5.8,    price_change_percentage_24h:-2.9, price_change_percentage_7d_in_currency:-6.7, total_volume:280e6, market_cap:8.6e9,   image:"https://coin-images.coingecko.com/coins/images/12171/thumb/polkadot.png", sparkline_in_7d:{price:[]} },
  { id:"chainlink",  symbol:"link", name:"Chainlink", market_cap_rank:12, current_price:12.4,   price_change_percentage_24h:-2.2, price_change_percentage_7d_in_currency:-5.8, total_volume:420e6, market_cap:7.8e9,   image:"https://coin-images.coingecko.com/coins/images/877/thumb/chainlink-new-logo.png", sparkline_in_7d:{price:[]} },
  { id:"uniswap",    symbol:"uni",  name:"Uniswap",   market_cap_rank:13, current_price:7.2,    price_change_percentage_24h:-3.1, price_change_percentage_7d_in_currency:-7.3, total_volume:210e6, market_cap:5.4e9,   image:"https://coin-images.coingecko.com/coins/images/12504/thumb/uni.jpg",      sparkline_in_7d:{price:[]} },
  { id:"shiba-inu",  symbol:"shib", name:"Shiba Inu", market_cap_rank:14, current_price:0.0000121,price_change_percentage_24h:-4.2,price_change_percentage_7d_in_currency:-9.1,total_volume:520e6,market_cap:7.1e9,   image:"https://coin-images.coingecko.com/coins/images/11939/thumb/shiba.png",   sparkline_in_7d:{price:[]} },
  { id:"litecoin",   symbol:"ltc",  name:"Litecoin",  market_cap_rank:15, current_price:78,     price_change_percentage_24h:-1.8, price_change_percentage_7d_in_currency:-4.2, total_volume:350e6, market_cap:5.8e9,   image:"https://coin-images.coingecko.com/coins/images/2/thumb/litecoin.png",    sparkline_in_7d:{price:[]} },
];

async function cgFetch(path: string) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (KEY) headers["x-cg-demo-api-key"] = KEY;
  const res = await fetch(`${CG}${path}`, { headers });
  if (res.status === 429) throw Object.assign(new Error("rate_limited"), { status: 429 });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  return res.json();
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const type   = searchParams.get("type") ?? "coins";
  const coin   = searchParams.get("coin") ?? "bitcoin";
  const days   = searchParams.get("days") ?? "7";
  const limit  = searchParams.get("limit") ?? "50";
  const cacheKey = `${type}:${coin}:${days}:${limit}`;
  const ttl    = TTL[type] ?? 60_000;

  // Serve from cache if fresh
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < ttl) {
    return NextResponse.json(cached.data, { headers: { "X-Cache": "HIT" } });
  }

  try {
    let data: unknown;
    if (type === "global")       data = await cgFetch("/global");
    else if (type === "chart")   data = await cgFetch(`/coins/${coin}/market_chart?vs_currency=usd&days=${days}`);
    else if (type === "sectors") data = await cgFetch("/coins/categories?order=market_cap_desc");
    else data = await cgFetch(
      `/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=true&price_change_percentage=24h,7d`
    );

    cache.set(cacheKey, { ts: Date.now(), data });
    return NextResponse.json(data, { headers: { "X-Cache": "MISS" } });

  } catch {
    // Stale cache first
    if (cached) return NextResponse.json(cached.data, { headers: { "X-Cache": "STALE" } });
    // Then static fallback for coins
    if (type === "coins") return NextResponse.json(FALLBACK_COINS, { headers: { "X-Cache": "FALLBACK" } });
    // Everything else: propagate the error with empty safe defaults
    if (type === "global") return NextResponse.json({ data: { total_market_cap:{usd:0}, total_volume:{usd:0}, market_cap_percentage:{btc:0,eth:0}, market_cap_change_percentage_24h_usd:0, active_cryptocurrencies:0 } });
    if (type === "chart")  return NextResponse.json({ prices: [] });
    if (type === "sectors") return NextResponse.json([]);
    return NextResponse.json([], { status: 200 });
  }
}
