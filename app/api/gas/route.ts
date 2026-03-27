import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://beaconcha.in/api/v1/execution/gasnow", {
      next: { revalidate: 30 },
    });
    const json = await res.json();
    const toGwei = (n: number) => Math.round(n / 1e9);
    const d = json.data;
    return NextResponse.json(
      {
        rapid: toGwei(d.rapid),
        fast: toGwei(d.fast),
        standard: toGwei(d.standard),
        slow: toGwei(d.slow),
      },
      { headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" } }
    );
  } catch {
    // fallback defaults
    return NextResponse.json({ rapid: 25, fast: 18, standard: 12, slow: 8 });
  }
}
