import { NextResponse } from 'next/server';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { hasHelius } from '@/lib/helius';
import { lastSync, syncWallet } from '@/lib/walletSync';

export const maxDuration = 60;

const MIN_GAP_MS = 10 * 60 * 1000;

/** Reads the signed-in wallet's recent Solana activity. Throttled to once per 10 minutes. */
export async function POST() {
  const session = await readSession();
  if (!session?.wallet) return NextResponse.json({ error: 'Sign in with a wallet first.' }, { status: 401 });
  if (!hasSupabase() || !hasHelius()) return NextResponse.json({ error: 'Wallet data is not connected yet.' }, { status: 503 });

  try {
    const prev = await lastSync(session.pid);
    if (prev && Date.now() - new Date(prev.at).getTime() < MIN_GAP_MS) {
      return NextResponse.json({ ok: true, skipped: true, state: prev });
    }
    const state = await syncWallet(session.pid, session.wallet);
    return NextResponse.json({ ok: true, state });
  } catch (e) {
    console.error('[wallet/sync]', e);
    return NextResponse.json({ error: 'We couldn’t read your wallet history right now. Please try again in a minute.' }, { status: 502 });
  }
}
