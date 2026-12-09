import 'server-only';
import { unstable_cache } from 'next/cache';
import { db, hasSupabase } from './supabase';

/**
 * Every CoinGecko call goes through here:
 *  - typed responses, Pro API key from env
 *  - cached with a per-endpoint revalidate window
 *  - important observations written to `market_snapshots` (our own history)
 *  - on a CoinGecko error, the last snapshot is served instead, flagged `stale`
 */

const BASE = 'https://pro-api.coingecko.com/api/v3';

export class CoinGeckoError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'CoinGeckoError';
  }
}

/** Data plus where it came from, so every surface can print its source line. */
export type Sourced<T> = { data: T; endpoint: string; fetchedAt: string; stale: boolean };

type Params = Record<string, string | number | boolean | undefined>;

export function hasCoinGecko(): boolean {
  return Boolean(process.env.COINGECKO_API_KEY);
}

async function request<T>(path: string, params: Params | undefined, revalidate: number | false): Promise<T> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new CoinGeckoError('COINGECKO_API_KEY is not set');
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: { 'x-cg-pro-api-key': key, accept: 'application/json' },
    ...(revalidate === 0 ? { cache: 'no-store' as const } : { next: { revalidate, tags: ['coingecko'] } }),
  });
  if (!res.ok) throw new CoinGeckoError(`CoinGecko ${path} responded ${res.status}`, res.status);
  return (await res.json()) as T;
}

// ── snapshots ─────────────────────────────────────────────────────────────

type SnapshotSpec<T> = {
  kind: string;
  key?: string;
  /** keep snapshots small: store only what we need later. Must return the same shape (T) so it can be served as a fallback. */
  pick?: (data: T) => T;
  /** don't write more often than this (seconds) */
  minIntervalSec?: number;
};

async function saveSnapshot(kind: string, key: string, data: unknown, minIntervalSec: number): Promise<void> {
  if (!hasSupabase()) return;
  try {
    const since = new Date(Date.now() - minIntervalSec * 1000).toISOString();
    const { data: recent } = await db()
      .from('market_snapshots').select('id').eq('kind', kind).eq('key', key).gte('ts', since).limit(1);
    if (recent && recent.length) return;
    await db().from('market_snapshots').insert({ kind, key, data });
  } catch (e) {
    console.error('[coingecko] snapshot write failed', kind, key, e);
  }
}

export async function lastSnapshot<T>(kind: string, key = ''): Promise<{ data: T; ts: string } | null> {
  if (!hasSupabase()) return null;
  const { data, error } = await db()
    .from('market_snapshots').select('data, ts').eq('kind', kind).eq('key', key)
    .order('ts', { ascending: false }).limit(1).maybeSingle();
  if (error || !data) return null;
  return { data: data.data as T, ts: data.ts as string };
}

/** Snapshots of one kind/key within a time range, oldest first (for 7d history we build ourselves). */
export async function snapshotHistory<T>(kind: string, key: string, sinceIso: string): Promise<{ data: T; ts: string }[]> {
  if (!hasSupabase()) return [];
  const { data, error } = await db()
    .from('market_snapshots').select('data, ts').eq('kind', kind).eq('key', key).gte('ts', sinceIso)
    .order('ts', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ data: r.data as T, ts: r.ts as string }));
}

// ── the cached caller ─────────────────────────────────────────────────────

async function cg<T>(opts: {
  path: string;
  params?: Params;
  revalidate: number | false;
  snapshot?: SnapshotSpec<T>;
}): Promise<Sourced<T>> {
  const { path, params, revalidate, snapshot } = opts;
  const endpoint = path;

  // live (no cache) calls, e.g. locking an entry price
  if (revalidate === 0) {
    const data = await request<T>(path, params, 0);
    return { data, endpoint, fetchedAt: new Date().toISOString(), stale: false };
  }

  const load = unstable_cache(
    async () => {
      const data = await request<T>(path, params, revalidate);
      const fetchedAt = new Date().toISOString();
      if (snapshot) {
        await saveSnapshot(
          snapshot.kind,
          snapshot.key ?? '',
          snapshot.pick ? snapshot.pick(data) : data,
          snapshot.minIntervalSec ?? (revalidate || 3600),
        );
      }
      return { data, fetchedAt };
    },
    ['cg', path, JSON.stringify(params ?? {})],
    { revalidate, tags: ['coingecko'] },
  );

  try {
    const r = await load();
    return { ...r, endpoint, stale: false };
  } catch (e) {
    // Serve the last thing we saw, clearly marked as stale.
    if (snapshot) {
      const last = await lastSnapshot<T>(snapshot.kind, snapshot.key ?? '');
      if (last) return { data: last.data, endpoint, fetchedAt: last.ts, stale: true };
    }
    throw e;
  }
}

// ── response types (only the fields we use) ──────────────────────────────

export type CgGlobal = {
  data: {
    active_cryptocurrencies: number;
    markets: number;
    total_market_cap: Record<string, number>;
    total_volume: Record<string, number>;
    market_cap_percentage: Record<string, number>;
    market_cap_change_percentage_24h_usd: number;
    updated_at: number;
  };
};

export type CgCategory = {
  id: string;
  name: string;
  market_cap: number | null;
  market_cap_change_24h: number | null;
  volume_24h: number | null;
  top_3_coins_id?: string[];
  top_3_coins?: string[];
  updated_at: string | null;
};

export type CgTrending = {
  coins: {
    item: {
      id: string;
      coin_id: number;
      name: string;
      symbol: string;
      market_cap_rank: number | null;
      thumb: string;
      small: string;
      score: number;
      data?: {
        price?: number;
        price_change_percentage_24h?: Record<string, number>;
        market_cap?: string;
        total_volume?: string;
        sparkline?: string;
      };
    };
  }[];
  categories?: { id: number; name: string; slug: string; market_cap_1h_change?: number; coins_count?: string }[];
};

export type CgMarket = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
  sparkline_in_7d?: { price: number[] };
};

export type CgSearch = {
  coins: { id: string; name: string; api_symbol: string; symbol: string; market_cap_rank: number | null; thumb: string; large: string }[];
};

export type CgChart = { prices: [number, number][]; market_caps: [number, number][]; total_volumes: [number, number][] };

export type CgSimplePrice = Record<string, { usd: number; usd_24h_change?: number; last_updated_at?: number }>;

export type CgCoinListItem = { id: string; symbol: string; name: string; platforms?: Record<string, string | null> };

export type CgCoin = {
  id: string;
  symbol: string;
  name: string;
  categories: string[];
  platforms?: Record<string, string | null>;
  image?: { thumb: string; small: string; large: string };
};

export type CgPool = {
  id: string;
  type: string;
  attributes: {
    name: string;
    address: string;
    base_token_price_usd: string | null;
    reserve_in_usd: string | null;
    fdv_usd: string | null;
    market_cap_usd: string | null;
    pool_created_at: string | null;
    price_change_percentage: Partial<Record<'m5' | 'h1' | 'h6' | 'h24', string>>;
    volume_usd: Partial<Record<'m5' | 'h1' | 'h6' | 'h24', string>>;
    transactions?: Partial<Record<'h1' | 'h24', { buys: number; sells: number; buyers?: number; sellers?: number }>>;
  };
  relationships?: {
    base_token?: { data: { id: string } };
    quote_token?: { data: { id: string } };
    dex?: { data: { id: string } };
  };
};

export type CgTokenInfo = {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      image_url: string | null;
      coingecko_coin_id: string | null;
      categories?: string[];
      description?: string | null;
      gt_score?: number | null;
    };
  };
};

// ── endpoints ─────────────────────────────────────────────────────────────

/** /global — market-wide context on landing and Radar. */
export const getGlobal = () =>
  cg<CgGlobal>({ path: '/global', revalidate: 300, snapshot: { kind: 'global' } });

/** /search/trending — Radar trending coins. */
export const getTrending = () =>
  cg<CgTrending>({ path: '/search/trending', revalidate: 300, snapshot: { kind: 'trending', minIntervalSec: 3600 } });

/** /coins/categories — momentum and DNA benchmarks. Snapshotted hourly so we can compute 7d changes ourselves. */
export const getCategories = () =>
  cg<CgCategory[]>({
    path: '/coins/categories',
    revalidate: 600,
    snapshot: {
      kind: 'categories',
      minIntervalSec: 3600,
      // ~95 KB instead of ~350 KB per hourly snapshot
      pick: (cats) => cats.map((c) => ({
        id: c.id, name: c.name, market_cap: c.market_cap, market_cap_change_24h: c.market_cap_change_24h,
        volume_24h: c.volume_24h, updated_at: c.updated_at,
      })),
    },
  });

/** /coins/markets?ids=… — watchlist prices with 24h/7d/30d returns. */
export function getMarketsByIds(ids: string[], opts: { sparkline?: boolean } = {}) {
  const sorted = Array.from(new Set(ids)).sort();
  if (!sorted.length) {
    return Promise.resolve<Sourced<CgMarket[]>>({ data: [], endpoint: '/coins/markets', fetchedAt: new Date().toISOString(), stale: false });
  }
  return cg<CgMarket[]>({
    path: '/coins/markets',
    params: {
      vs_currency: 'usd',
      ids: sorted.join(','),
      price_change_percentage: '24h,7d,30d',
      sparkline: opts.sparkline ? true : undefined,
      per_page: 250,
    },
    revalidate: 120,
  });
}

/** /coins/markets?category=… — a category's top constituents (breadth). */
export const getCategoryMarkets = (categoryId: string, perPage = 50) =>
  cg<CgMarket[]>({
    path: '/coins/markets',
    params: { vs_currency: 'usd', category: categoryId, order: 'market_cap_desc', per_page: perPage, price_change_percentage: '7d' },
    revalidate: 120,
    snapshot: {
      kind: 'category_markets',
      key: categoryId,
      minIntervalSec: 3600,
      pick: (coins) => coins.map((c) => ({
        id: c.id, symbol: c.symbol, name: c.name, image: c.image, current_price: c.current_price,
        market_cap: c.market_cap, market_cap_rank: c.market_cap_rank, total_volume: c.total_volume,
        price_change_percentage_24h: c.price_change_percentage_24h,
        price_change_percentage_7d_in_currency: c.price_change_percentage_7d_in_currency,
      })),
    },
  });

/** /search — onboarding asset search. */
export const searchCoins = (query: string) =>
  cg<CgSearch>({ path: '/search', params: { query: query.trim().toLowerCase() }, revalidate: 3600 });

/** /coins/{id}/market_chart — sparklines and 7d/30d returns. */
export const getMarketChart = (coinId: string, days: 7 | 30 | 90) =>
  cg<CgChart>({ path: `/coins/${encodeURIComponent(coinId)}/market_chart`, params: { vs_currency: 'usd', days }, revalidate: 1800 });

/**
 * /coins/{id}/market_chart/range — resolving a ledger call at its exact deadline.
 * Once the window is fully in the past the answer never changes, so it is cached permanently.
 */
export function getMarketChartRange(coinId: string, fromSec: number, toSec: number) {
  const past = toSec * 1000 < Date.now() - 60 * 60 * 1000;
  return cg<CgChart>({
    path: `/coins/${encodeURIComponent(coinId)}/market_chart/range`,
    params: { vs_currency: 'usd', from: Math.floor(fromSec), to: Math.floor(toSec) },
    revalidate: past ? false : 300,
  });
}

/** /simple/price — live, uncached. Used to lock entry prices when a call is created. */
export async function getLivePrices(ids: string[]) {
  const r = await cg<CgSimplePrice>({
    path: '/simple/price',
    params: { ids: Array.from(new Set(ids)).join(','), vs_currencies: 'usd', include_24hr_change: true, include_last_updated_at: true },
    revalidate: 0,
  });
  await saveSnapshot('price', Array.from(new Set(ids)).sort().join(','), r.data, 0);
  return r;
}

/** /coins/{id} — the coin's CoinGecko categories (for mapping wallet tokens to categories). */
export const getCoin = (coinId: string) =>
  cg<CgCoin>({
    path: `/coins/${encodeURIComponent(coinId)}`,
    params: { localization: false, tickers: false, market_data: false, community_data: false, developer_data: false, sparkline: false },
    revalidate: 86400,
  });

/**
 * /coins/list?include_platform=true — too large for the fetch cache (several MB),
 * so it is fetched directly and its Solana mints are stored in the `mint_map` table instead.
 */
export async function fetchCoinsListWithPlatforms(): Promise<CgCoinListItem[]> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new CoinGeckoError('COINGECKO_API_KEY is not set');
  const res = await fetch(`${BASE}/coins/list?include_platform=true`, {
    headers: { 'x-cg-pro-api-key': key, accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) throw new CoinGeckoError(`CoinGecko /coins/list responded ${res.status}`, res.status);
  return (await res.json()) as CgCoinListItem[];
}

export type CgPoolsResponse = {
  data: CgPool[];
  included?: { id: string; type: 'token' | 'dex' | string; attributes: { name?: string; symbol?: string; image_url?: string | null } }[];
};

/** /onchain/networks/solana/trending_pools — Radar: emerging Solana pools. */
export const getSolanaTrendingPools = () =>
  cg<CgPoolsResponse>({
    path: '/onchain/networks/solana/trending_pools',
    params: { include: 'base_token,dex' },
    revalidate: 300,
    snapshot: { kind: 'sol_trending_pools', minIntervalSec: 3600 },
  });

/** /onchain/networks/solana/tokens/{address}/info — context for wallet tokens without a CoinGecko id. */
export const getSolanaTokenInfo = (address: string) =>
  cg<CgTokenInfo>({ path: `/onchain/networks/solana/tokens/${encodeURIComponent(address)}/info`, revalidate: 86400 });

// ── helpers ───────────────────────────────────────────────────────────────

/** "COINGECKO /coins/categories · 4 MIN AGO" (or "· LAST SEEN …" when stale). */
export function sourceLine(s: Pick<Sourced<unknown>, 'endpoint' | 'fetchedAt' | 'stale'>, extra?: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(s.fetchedAt).getTime()) / 60000));
  const age = mins < 1 ? 'JUST NOW' : mins < 60 ? `${mins} MIN AGO` : `${Math.round(mins / 60)} H AGO`;
  return ['COINGECKO ' + s.endpoint, extra, s.stale ? `LAST SNAPSHOT · ${age}` : age].filter(Boolean).join(' · ');
}
