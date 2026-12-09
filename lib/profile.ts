import 'server-only';
import { db } from './supabase';
import { readSession, writeSession, type Session } from './session';

/**
 * Returns the current profile, creating an anonymous guest profile (and its cookie) if there is none.
 * Only callable from a Route Handler or Server Action, because it may set a cookie.
 */
export async function ensureProfile(): Promise<Session> {
  const s = await readSession();
  if (s) {
    const { data, error } = await db().from('profiles').select('id, wallet').eq('id', s.pid).maybeSingle();
    if (error) throw error;
    if (data) return { pid: data.id, wallet: data.wallet };
  }
  const { data, error } = await db().from('profiles').insert({}).select('id').single();
  if (error) throw error;
  const fresh: Session = { pid: data.id, wallet: null };
  await writeSession(fresh);
  return fresh;
}

export type ProfileData = {
  types: string[];
  interests: { categoryId: string; weight: number }[];
  watchlist: { coinId: string; addedAt: string }[];
};

export async function loadProfileData(pid: string): Promise<ProfileData> {
  const [t, i, w] = await Promise.all([
    db().from('profile_types').select('type').eq('profile_id', pid),
    db().from('interests').select('category_id, weight').eq('profile_id', pid),
    db().from('watchlist').select('coin_id, added_at').eq('profile_id', pid).order('added_at'),
  ]);
  const err = t.error ?? i.error ?? w.error;
  if (err) throw err;
  return {
    types: (t.data ?? []).map((r) => r.type as string),
    interests: (i.data ?? []).map((r) => ({ categoryId: r.category_id as string, weight: Number(r.weight) })),
    watchlist: (w.data ?? []).map((r) => ({ coinId: r.coin_id as string, addedAt: r.added_at as string })),
  };
}
