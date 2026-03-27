import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") ?? "protocols";
  const url =
    type === "chains"
      ? "https://api.llama.fi/v2/chains"
      : "https://api.llama.fi/protocols";
  try {
    const res = await fetch(url, { next: { revalidate: 120 } });
    const raw = await res.json();
    const data = Array.isArray(raw)
      ? raw.filter((p: { tvl: number }) => p.tvl > 0)
             .sort((a: { tvl: number }, b: { tvl: number }) => b.tvl - a.tvl)
             .slice(0, type === "chains" ? 10 : 15)
      : raw;
    return NextResponse.json(data, {
      headers: { "Cache-Control": "s-maxage=120, stale-while-revalidate=240" },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 502 });
  }
}
