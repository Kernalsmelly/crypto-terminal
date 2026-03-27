import { NextResponse } from "next/server";

const FALLBACK = [
  { title: "Bitcoin holds key support as bulls defend $60K level", source: "CoinDesk", sentiment: "positive" },
  { title: "DeFi TVL surges 12% this week amid renewed retail interest", source: "The Block", sentiment: "positive" },
  { title: "Ethereum network fees spike amid memecoin activity", source: "Decrypt", sentiment: "neutral" },
  { title: "Altcoin season metrics show market rotation underway", source: "Blockworks", sentiment: "neutral" },
  { title: "Layer 2 networks post record transaction volumes", source: "CoinDesk", sentiment: "positive" },
  { title: "Crypto exchange volumes recover after weekend lull", source: "The Block", sentiment: "neutral" },
  { title: "AI tokens lead sector gains with double-digit pumps", source: "Decrypt", sentiment: "positive" },
  { title: "Regulatory clarity boosts institutional crypto inflows", source: "Blockworks", sentiment: "positive" },
];

export async function GET() {
  try {
    const res = await fetch(
      "https://cryptopanic.com/api/v1/posts/?auth_token=public&public=true&kind=news",
      { next: { revalidate: 90 } }
    );
    if (!res.ok) throw new Error("cryptopanic " + res.status);
    const json = await res.json();
    const items = json.results?.slice(0, 8).map(
      (item: {
        title: string;
        url: string;
        source: { title: string };
        published_at: string;
        votes: { positive: number; negative: number };
      }) => {
        const pos = item.votes?.positive ?? 0;
        const neg = item.votes?.negative ?? 0;
        return {
          title: item.title,
          url: item.url,
          source: item.source?.title ?? "News",
          publishedAt: item.published_at,
          sentiment: pos > neg + 2 ? "positive" : neg > pos + 2 ? "negative" : "neutral",
        };
      }
    );
    return NextResponse.json(items, {
      headers: { "Cache-Control": "s-maxage=90, stale-while-revalidate=180" },
    });
  } catch {
    const now = Date.now();
    return NextResponse.json(
      FALLBACK.map((h, i) => ({
        ...h,
        url: "#",
        publishedAt: new Date(now - i * 3600000).toISOString(),
      })),
      { headers: { "Cache-Control": "s-maxage=90" } }
    );
  }
}
