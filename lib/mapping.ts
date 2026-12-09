import 'server-only';
import { db } from './supabase';
import { fetchCoinsListWithPlatforms, getCategories, getCoin, getSolanaTokenInfo } from './coingecko';
import { SOL_MINT } from './helius';

/**
 * Solana mint → CoinGecko coin id → CoinGecko category ids.
 *  - mint_map is filled from /coins/list?include_platform=true (refreshed every 24 h)
 *  - mints CoinGecko's list doesn't know are looked up via /onchain/.../tokens/{address}/info
 *  - coin_categories caches each coin's categories from /coins/{id}, translated from names to category ids
 */

const DAY_MS = 24 * 60 * 60 * 1000;

let refreshing: Promise<void> | null = null;

/** Makes sure mint_map is filled. Only waits when it is empty; a stale map is refreshed without blocking the request. */
export async function syncMintMap(): Promise<void> {
  const { data: latest } = await db().from('mint_map').select('updated_at').order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (latest && Date.now() - new Date(latest.updated_at as string).getTime() < DAY_MS) return;
  if (!refreshing) refreshing = refreshMintMap().finally(() => { refreshing = null; });
  if (!latest) await refreshing;
  else refreshing.catch((e) => console.error('[mint_map] background refresh failed', e));
}

async function refreshMintMap(): Promise<void> {

  const list = await fetchCoinsListWithPlatforms();
  const now = new Date().toISOString();
  const rows = new Map<string, { mint: string; coin_id: string; updated_at: string }>();
  for (const c of list) {
    const mint = c.platforms?.solana;
    if (mint && !rows.has(mint)) rows.set(mint, { mint, coin_id: c.id, updated_at: now });
  }
  // wrapped SOL and native SOL both count as SOL itself
  rows.set(SOL_MINT, { mint: SOL_MINT, coin_id: 'solana', updated_at: now });

  const all = Array.from(rows.values());
  for (let i = 0; i < all.length; i += 1000) {
    const { error } = await db().from('mint_map').upsert(all.slice(i, i + 1000), { onConflict: 'mint' });
    if (error) throw error;
  }
}

/** Resolves mints to CoinGecko ids. Unknown mints: up to `lookupLimit` of the most frequent are checked on-chain. */
export async function resolveMints(mintCounts: Map<string, number>, lookupLimit = 10): Promise<Map<string, string>> {
  const mints = Array.from(mintCounts.keys());
  const out = new Map<string, string>();
  for (let i = 0; i < mints.length; i += 300) {
    const { data, error } = await db().from('mint_map').select('mint, coin_id').in('mint', mints.slice(i, i + 300));
    if (error) throw error;
    for (const r of data ?? []) out.set(r.mint as string, r.coin_id as string);
  }

  const unknown = mints.filter((m) => !out.has(m)).sort((a, b) => (mintCounts.get(b) ?? 0) - (mintCounts.get(a) ?? 0)).slice(0, lookupLimit);
  await Promise.all(
    unknown.map(async (mint) => {
      try {
        const info = await getSolanaTokenInfo(mint);
        const id = info.data.data.attributes.coingecko_coin_id;
        if (id) {
          out.set(mint, id);
          await db().from('mint_map').upsert({ mint, coin_id: id, updated_at: new Date().toISOString() }, { onConflict: 'mint' });
        }
      } catch {
        /* token unknown to CoinGecko: it simply stays unmapped */
      }
    }),
  );
  return out;
}

/**
 * CoinGecko category ids for each coin, cached in coin_categories for 24 h.
 * Pass coin ids with repeats (one per occurrence): uncached coins are fetched most-frequent first,
 * at most `maxFetch` per call, so one very diverse wallet can't stall a page. The rest fill in on later views.
 */
export async function coinCategories(coinIds: string[], maxFetch = 40): Promise<Map<string, string[]>> {
  const freq = new Map<string, number>();
  for (const id of coinIds) freq.set(id, (freq.get(id) ?? 0) + 1);
  const ids = Array.from(freq.keys());
  const out = new Map<string, string[]>();
  if (!ids.length) return out;

  const { data, error } = await db().from('coin_categories').select('coin_id, categories, updated_at').in('coin_id', ids);
  if (error) throw error;
  const fresh = new Set<string>();
  for (const r of data ?? []) {
    out.set(r.coin_id as string, r.categories as string[]);
    if (Date.now() - new Date(r.updated_at as string).getTime() < DAY_MS) fresh.add(r.coin_id as string);
  }

  const missing = ids
    .filter((id) => !fresh.has(id))
    .sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0))
    .slice(0, maxFetch);
  if (!missing.length) return out;

  // /coins/{id} gives category *names*; translate them to ids via /coins/categories
  const cats = await getCategories();
  const nameToId = new Map(cats.data.map((c) => [c.name.toLowerCase(), c.id]));

  for (let i = 0; i < missing.length; i += 10) {
    await Promise.all(
      missing.slice(i, i + 10).map(async (id) => {
        try {
          const coin = await getCoin(id);
          const catIds = (coin.data.categories ?? [])
            .map((n) => nameToId.get(n.toLowerCase()))
            .filter((x): x is string => Boolean(x));
          out.set(id, catIds);
          await db().from('coin_categories').upsert({ coin_id: id, categories: catIds, updated_at: new Date().toISOString() }, { onConflict: 'coin_id' });
        } catch {
          if (!out.has(id)) out.set(id, []);
        }
      }),
    );
  }
  return out;
}
