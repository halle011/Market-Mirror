'use server';

import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { buildCard, isCardKind, isUnavailable, saveCard, shareText, sharesToday } from '@/lib/cards';

export type ShareResult = { ok: true; url: string; text: string } | { ok: false; error: string };

const MAX_SHARES_PER_DAY = 20;

/** Freezes the current card into a public link. Only the card's own text is stored. */
export async function shareCardAction(kind: string): Promise<ShareResult> {
  if (!isCardKind(kind)) return { ok: false, error: 'Unknown card.' };
  const session = await readSession();
  if (!session || !hasSupabase()) return { ok: false, error: 'Build your Mirror first.' };
  try {
    if ((await sharesToday(session.pid)) >= MAX_SHARES_PER_DAY) return { ok: false, error: `You can create up to ${MAX_SHARES_PER_DAY} share links a day.` };
    const data = await buildCard(session.pid, session.wallet, kind);
    if (isUnavailable(data)) return { ok: false, error: data.reason };
    const id = await saveCard(session.pid, data);
    const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
    return { ok: true, url: `${base}/m/${id}`, text: shareText(data) };
  } catch (e) {
    console.error('[moments/share]', kind, e);
    return { ok: false, error: 'We couldn’t create a share link just now. Please try again.' };
  }
}
