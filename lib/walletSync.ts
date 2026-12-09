import 'server-only';
import { db } from './supabase';
import { fetchWalletActions } from './helius';
import { coinCategories, resolveMints, syncMintMap } from './mapping';

export const WINDOW_DAYS = 90;
const SYNC_KIND = 'wallet_sync'; // sync bookkeeping lives in market_snapshots (kind, key = profile id)

export type SyncState = { at: string; complete: boolean; added: number };

export async function lastSync(pid: string): Promise<SyncState | null> {
  const { data } = await db().from('market_snapshots').select('data').eq('kind', SYNC_KIND).eq('key', pid)
    .order('ts', { ascending: false }).limit(1).maybeSingle();
  return (data?.data as SyncState | undefined) ?? null;
}

/** Pulls new wallet activity from Helius, maps it to CoinGecko coins, and stores it. Idempotent. */
export async function syncWallet(pid: string, address: string): Promise<SyncState> {
  const sinceSec = Math.floor(Date.now() / 1000) - WINDOW_DAYS * 86400;

  const { data: known, error: kErr } = await db().from('wallet_activity').select('signature')
    .eq('profile_id', pid).gte('ts', new Date(sinceSec * 1000).toISOString());
  if (kErr) throw kErr;
  const stopAt = new Set((known ?? []).map((r) => r.signature as string));

  const { actions, complete } = await fetchWalletActions(address, { sinceSec, stopAtSignatures: stopAt });

  if (actions.length) {
    await syncMintMap();
    const counts = new Map<string, number>();
    for (const a of actions) for (const m of a.mints) counts.set(m, (counts.get(m) ?? 0) + 1);
    const mintToCoin = await resolveMints(counts);

    const rows = actions.map((a) => ({
      profile_id: pid,
      signature: a.signature,
      ts: a.ts,
      type: a.type,
      mints: a.mints,
      coin_ids: Array.from(new Set(a.mints.map((m) => mintToCoin.get(m)).filter((x): x is string => Boolean(x)))),
      usd_value: null, // not estimated: we don't show numbers we can't stand behind
    }));
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db().from('wallet_activity').upsert(rows.slice(i, i + 500), { onConflict: 'profile_id,signature', ignoreDuplicates: true });
      if (error) throw error;
    }
    await coinCategories(rows.flatMap((r) => r.coin_ids));
  }

  const state: SyncState = { at: new Date().toISOString(), complete, added: actions.length };
  await db().from('market_snapshots').delete().eq('kind', SYNC_KIND).eq('key', pid);
  await db().from('market_snapshots').insert({ kind: SYNC_KIND, key: pid, data: state });
  return state;
}
