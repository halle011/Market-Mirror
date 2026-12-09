'use server';

import { db, hasSupabase } from '@/lib/supabase';
import { ensureProfile } from '@/lib/profile';
import { COIN_ID_RE, INTEREST_IDS, MAX_WATCHLIST, TYPE_IDS } from '@/lib/taxonomy';

export type SaveResult = { ok: true } | { ok: false; error: string };

/** Saves what the user SAID: participation types, interests and watchlist. Creates a guest profile if needed. */
export async function saveOnboarding(input: { types: string[]; interests: string[]; watchlist: string[] }): Promise<SaveResult> {
  if (!hasSupabase()) return { ok: false, error: 'The database is not connected yet, so your choices can’t be saved.' };

  const types = Array.from(new Set(input.types)).filter((t) => TYPE_IDS.has(t));
  const interests = Array.from(new Set(input.interests)).filter((i) => INTEREST_IDS.has(i));
  const watchlist = Array.from(new Set(input.watchlist)).filter((c) => COIN_ID_RE.test(c)).slice(0, MAX_WATCHLIST);
  if (!interests.length) return { ok: false, error: 'Pick at least one interest.' };

  try {
    const { pid } = await ensureProfile();
    const d = db();

    // replace declared types and interests
    let r = await d.from('profile_types').delete().eq('profile_id', pid);
    if (r.error) throw r.error;
    if (types.length) {
      r = await d.from('profile_types').insert(types.map((type) => ({ profile_id: pid, type })));
      if (r.error) throw r.error;
    }
    r = await d.from('interests').delete().eq('profile_id', pid);
    if (r.error) throw r.error;
    r = await d.from('interests').insert(interests.map((category_id) => ({ profile_id: pid, category_id, weight: 1 })));
    if (r.error) throw r.error;

    // watchlist: keep added_at for coins that stay, add new ones, drop removed ones
    const { data: existing, error: wErr } = await d.from('watchlist').select('coin_id').eq('profile_id', pid);
    if (wErr) throw wErr;
    const had = new Set((existing ?? []).map((w) => w.coin_id as string));
    const removed = Array.from(had).filter((c) => !watchlist.includes(c));
    if (removed.length) {
      r = await d.from('watchlist').delete().eq('profile_id', pid).in('coin_id', removed);
      if (r.error) throw r.error;
    }
    const added = watchlist.filter((c) => !had.has(c));
    if (added.length) {
      r = await d.from('watchlist').insert(added.map((coin_id) => ({ profile_id: pid, coin_id })));
      if (r.error) throw r.error;
    }
    return { ok: true };
  } catch (e) {
    console.error('[onboarding/save]', e);
    return { ok: false, error: 'We couldn’t save your choices. Please try again.' };
  }
}
