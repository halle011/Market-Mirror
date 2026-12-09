import 'server-only';
import { db, hasSupabase } from './supabase';
import { getCategories, getCategoryMarkets, type CgCategory, type CgMarket } from './coingecko';
import { INTERESTS } from './taxonomy';

/**
 * Category momentum over 7 days:  M = 0.4·R + 0.3·V + 0.3·B, each component min-max normalised 0–1 across categories.
 *   R  ≈ 7d market-cap change: market-cap-weighted 7d return of the category's top 50 coins (/coins/markets?category=)
 *   V  = volume change: the category's 24h volume now vs our own /coins/categories snapshot from ~7 days ago
 *        (CoinGecko only gives a 24h view, so we build this history ourselves). Until a snapshot ≥ 24 h old exists,
 *        V is "building history" and M = (0.4·R + 0.3·B) / 0.7.
 *   B  = breadth: share of those top 50 coins with a positive 7d return
 */

export type MomentumRow = {
  categoryId: string;
  label: string;
  rank: number;
  M: number; // 0–1
  R: number | null; // % (raw)
  V: number | null; // % (raw)
  B: number | null; // 0–1 (raw)
  Rn: number | null;
  Vn: number | null;
  Bn: number | null;
  marketCap: number | null;
  volume24h: number | null;
  counted: number; // constituents with a 7d return
  top: Pick<CgMarket, 'id' | 'symbol' | 'image' | 'price_change_percentage_7d_in_currency'>[];
};

export type MomentumResult = {
  rows: MomentumRow[];
  /** when V is available: the timestamp of the snapshot volume is compared with */
  vSince: string | null;
  fetchedAt: string;
  stale: boolean;
  failed: string[]; // category ids we could not load
};

const DAY = 86400 * 1000;

export async function categoryMomentum(): Promise<MomentumResult> {
  const [cats, ...markets] = await Promise.allSettled([
    getCategories(),
    ...INTERESTS.map((i) => getCategoryMarkets(i.categoryId, 50)),
  ]);
  if (cats.status === 'rejected') throw cats.reason;
  const catById = new Map(cats.value.data.map((c) => [c.id, c]));
  const then = await volumeBaseline();

  const failed: string[] = [];
  let stale = cats.value.stale;
  const raw = INTERESTS.map((interest, idx) => {
    const m = markets[idx];
    const cat = catById.get(interest.categoryId);
    let R: number | null = null, B: number | null = null, counted = 0;
    let top: MomentumRow['top'] = [];
    if (m.status === 'fulfilled') {
      stale ||= m.value.stale;
      const coins = m.value.data.filter((c) => c.price_change_percentage_7d_in_currency != null && c.market_cap);
      counted = coins.length;
      if (counted) {
        const capSum = coins.reduce((s, c) => s + (c.market_cap ?? 0), 0);
        R = coins.reduce((s, c) => s + (c.market_cap ?? 0) * (c.price_change_percentage_7d_in_currency ?? 0), 0) / capSum;
        B = coins.filter((c) => (c.price_change_percentage_7d_in_currency ?? 0) > 0).length / counted;
      }
      top = m.value.data.slice(0, 3).map((c) => ({ id: c.id, symbol: c.symbol, image: c.image, price_change_percentage_7d_in_currency: c.price_change_percentage_7d_in_currency }));
    } else {
      failed.push(interest.categoryId);
    }
    const prevVol = then?.vols.get(interest.categoryId);
    const V = cat?.volume_24h && prevVol ? ((cat.volume_24h - prevVol) / prevVol) * 100 : null;
    return { categoryId: interest.categoryId, label: interest.label, R, V, B, counted, top, marketCap: cat?.market_cap ?? null, volume24h: cat?.volume_24h ?? null };
  });

  const Rn = normalise(raw.map((r) => r.R));
  const Vn = normalise(raw.map((r) => r.V));
  const Bn = normalise(raw.map((r) => r.B));
  const hasV = raw.some((r) => r.V != null);

  const rows: MomentumRow[] = raw
    .map((r, i) => {
      const parts = hasV && Vn[i] != null
        ? 0.4 * (Rn[i] ?? 0) + 0.3 * (Vn[i] ?? 0) + 0.3 * (Bn[i] ?? 0)
        : (0.4 * (Rn[i] ?? 0) + 0.3 * (Bn[i] ?? 0)) / 0.7;
      return { ...r, Rn: Rn[i], Vn: Vn[i], Bn: Bn[i], M: r.R == null ? 0 : parts, rank: 0 };
    })
    .sort((a, b) => b.M - a.M)
    .map((r, i) => ({ ...r, rank: i + 1 }));

  return { rows, vSince: hasV ? then!.ts : null, fetchedAt: cats.value.fetchedAt, stale, failed };
}

function normalise(values: (number | null)[]): (number | null)[] {
  const nums = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!nums.length) return values.map(() => null);
  const min = Math.min(...nums), max = Math.max(...nums);
  return values.map((v) => (v == null ? null : max === min ? 0.5 : (v - min) / (max - min)));
}

/** Category volumes from our snapshot closest to 7 days ago (at least 24 h old), or null if we have none yet. */
async function volumeBaseline(): Promise<{ ts: string; vols: Map<string, number> } | null> {
  if (!hasSupabase()) return null;
  const sevenAgo = new Date(Date.now() - 7 * DAY).toISOString();
  const dayAgo = new Date(Date.now() - DAY).toISOString();
  // newest snapshot at or before 7 days ago; otherwise the oldest one that is at least a day old
  let { data } = await db().from('market_snapshots').select('data, ts').eq('kind', 'categories').eq('key', '')
    .lte('ts', sevenAgo).order('ts', { ascending: false }).limit(1).maybeSingle();
  if (!data) {
    ({ data } = await db().from('market_snapshots').select('data, ts').eq('kind', 'categories').eq('key', '')
      .lte('ts', dayAgo).order('ts', { ascending: true }).limit(1).maybeSingle());
  }
  if (!data) return null;
  const wanted = new Set<string>(INTERESTS.map((i) => i.categoryId));
  const vols = new Map<string, number>();
  for (const c of data.data as CgCategory[]) if (wanted.has(c.id) && c.volume_24h) vols.set(c.id, c.volume_24h);
  return { ts: data.ts as string, vols };
}
