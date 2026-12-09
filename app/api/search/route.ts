import { NextResponse } from 'next/server';
import { hasCoinGecko, searchCoins, sourceLine } from '@/lib/coingecko';

export type SearchResult = { id: string; name: string; symbol: string; thumb: string; rank: number | null };

/** Onboarding asset search, proxied so the CoinGecko key never reaches the browser. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 50);
  if (q.length < 2) return NextResponse.json({ results: [] as SearchResult[] });
  if (!hasCoinGecko()) return NextResponse.json({ error: 'Market data is not connected yet.' }, { status: 503 });
  try {
    const r = await searchCoins(q);
    const results: SearchResult[] = r.data.coins.slice(0, 8).map((c) => ({
      id: c.id, name: c.name, symbol: c.symbol.toUpperCase(), thumb: c.thumb, rank: c.market_cap_rank,
    }));
    return NextResponse.json({ results, source: sourceLine(r) });
  } catch (e) {
    console.error('[search]', e);
    return NextResponse.json({ error: 'Search is unavailable right now.' }, { status: 502 });
  }
}
