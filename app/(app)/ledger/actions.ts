'use server';

import { revalidatePath } from 'next/cache';
import { hasSupabase } from '@/lib/supabase';
import { ensureProfile } from '@/lib/profile';
import { COIN_ID_RE } from '@/lib/taxonomy';
import { BENCHMARKS, DEADLINES, DIRECTIONS, LedgerError, createCall, type Direction } from '@/lib/ledger';
import { hasCoinGecko } from '@/lib/coingecko';

export type CreateCallResult = { ok: true; id: string } | { ok: false; error: string };

/** Creates and locks a call. Every field is re-validated here; the browser decides nothing. */
export async function createCallAction(input: {
  coinId: string;
  direction: string;
  targetPct: number;
  deadlineDays: number;
  benchmarkId: string;
}): Promise<CreateCallResult> {
  if (!hasSupabase() || !hasCoinGecko()) return { ok: false, error: 'The Ledger isn’t connected yet, so calls can’t be saved.' };

  const coinId = String(input.coinId ?? '');
  const direction = String(input.direction) as Direction;
  const targetPct = Math.round(Number(input.targetPct) * 10) / 10;
  const deadlineDays = Number(input.deadlineDays);
  const benchmarkId = input.benchmarkId === 'auto' ? null : String(input.benchmarkId);

  if (!COIN_ID_RE.test(coinId)) return { ok: false, error: 'Pick an asset first.' };
  if (!DIRECTIONS.includes(direction)) return { ok: false, error: 'Pick a direction.' };
  if (!(DEADLINES as readonly number[]).includes(deadlineDays)) return { ok: false, error: 'Pick 7, 14 or 30 days.' };
  if (!Number.isFinite(targetPct) || targetPct < 1 || targetPct > (direction === 'down' ? 95 : 500)) {
    return { ok: false, error: direction === 'down' ? 'Target must be between 1% and 95%.' : 'Target must be between 1% and 500%.' };
  }
  if (benchmarkId && !BENCHMARKS.some((b) => b.id === benchmarkId)) return { ok: false, error: 'Pick a benchmark from the list.' };

  try {
    const { pid } = await ensureProfile();
    const call = await createCall(pid, { coinId, direction, targetPct, deadlineDays, benchmarkId });
    revalidatePath('/ledger');
    revalidatePath('/mirror');
    return { ok: true, id: call.id };
  } catch (e) {
    if (e instanceof LedgerError) return { ok: false, error: e.message };
    console.error('[ledger/create]', e);
    return { ok: false, error: 'We couldn’t lock your call just now. Nothing was saved. Please try again.' };
  }
}
