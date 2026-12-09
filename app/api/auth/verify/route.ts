import { NextResponse } from 'next/server';
import bs58 from 'bs58';
import nacl from 'tweetnacl';
import { db, hasSupabase } from '@/lib/supabase';
import { readSession, takeNonce, writeSession } from '@/lib/session';

/**
 * Step 2 of wallet sign-in: verify the ed25519 signature over the message from step 1,
 * then link the wallet to a profile:
 *  - wallet already has a profile → switch to it (merging the current guest profile into it)
 *  - current guest profile, new wallet → the guest profile becomes the wallet profile
 *  - otherwise → a new wallet profile
 */
export async function POST(req: Request) {
  if (!hasSupabase()) return NextResponse.json({ error: 'The database is not connected yet.' }, { status: 503 });

  const body = (await req.json().catch(() => null)) as { address?: unknown; signature?: unknown } | null;
  const address = typeof body?.address === 'string' ? body.address : '';
  const signature = typeof body?.signature === 'string' ? body.signature : '';

  const pending = await takeNonce();
  if (!pending || pending.address !== address) {
    return NextResponse.json({ error: 'This sign-in request expired. Please try again.' }, { status: 400 });
  }

  let pub: Uint8Array, sig: Uint8Array;
  try {
    pub = bs58.decode(address);
    sig = bs58.decode(signature);
  } catch {
    return NextResponse.json({ error: 'Malformed signature.' }, { status: 400 });
  }
  if (pub.length !== 32 || sig.length !== 64 ||
      !nacl.sign.detached.verify(new TextEncoder().encode(pending.message), sig, pub)) {
    return NextResponse.json({ error: 'The signature did not match this wallet.' }, { status: 401 });
  }

  try {
    const current = await readSession();
    const guestId = current && !current.wallet ? current.pid : null;

    const { data: existing, error: findErr } = await db().from('profiles').select('id').eq('wallet', address).maybeSingle();
    if (findErr) throw findErr;

    let pid: string | null = null;
    if (existing) {
      pid = existing.id as string;
      if (guestId && guestId !== pid) {
        const { error } = await db().rpc('merge_profiles', { p_from: guestId, p_into: pid });
        if (error) throw error;
      }
    } else if (guestId) {
      const { data: promoted, error } = await db()
        .from('profiles').update({ wallet: address }).eq('id', guestId).is('wallet', null).select('id').maybeSingle();
      if (error) throw error;
      pid = (promoted?.id as string | undefined) ?? null;
    }
    if (!pid) {
      const { data: created, error } = await db().from('profiles').insert({ wallet: address }).select('id').single();
      if (error) throw error;
      pid = created.id as string;
    }

    await writeSession({ pid, wallet: address });
    return NextResponse.json({ ok: true, wallet: address });
  } catch (e) {
    console.error('[auth/verify]', e);
    return NextResponse.json({ error: 'Signed, but we could not save your profile. Please try again.' }, { status: 500 });
  }
}
