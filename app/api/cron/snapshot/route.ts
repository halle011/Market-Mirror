import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { getCategories, getCategoryMarkets, getGlobal, getSolanaTrendingPools, getTrending } from '@/lib/coingecko';
import { INTERESTS } from '@/lib/taxonomy';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Daily job (vercel.json): refreshes CoinGecko data so `market_snapshots` keeps growing even when nobody visits.
 * That history is what lets Radar compute 7-day volume change (V), which CoinGecko does not provide per category.
 * Vercel sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  revalidateTag('coingecko'); // force fresh fetches so new snapshots are written
  const jobs = {
    global: getGlobal(),
    categories: getCategories(),
    trending: getTrending(),
    pools: getSolanaTrendingPools(),
    ...Object.fromEntries(INTERESTS.map((i) => [`markets:${i.categoryId}`, getCategoryMarkets(i.categoryId, 50)])),
  } as Record<string, Promise<unknown>>;

  const names = Object.keys(jobs);
  const results = await Promise.allSettled(Object.values(jobs));
  const report = Object.fromEntries(names.map((n, i) => [n, results[i].status === 'fulfilled' ? 'ok' : 'failed']));
  return NextResponse.json({ at: new Date().toISOString(), report });
}
