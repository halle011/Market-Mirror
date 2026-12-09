import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'mm_session';
export const NONCE_COOKIE = 'mm_nonce';

/** pid = profile id. wallet is null for guests. */
export type Session = { pid: string; wallet: string | null };

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET is missing or too short.');
  return new TextEncoder().encode(s);
}

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export async function readSession(): Promise<Session | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string') return null;
    return { pid: payload.sub, wallet: typeof payload.wallet === 'string' ? payload.wallet : null };
  } catch {
    return null;
  }
}

/** Only callable from a Route Handler or Server Action. */
export async function writeSession(s: Session): Promise<void> {
  const token = await new SignJWT({ wallet: s.wallet })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(s.pid)
    .setIssuedAt()
    .setExpirationTime('90d')
    .sign(secret());
  cookies().set(SESSION_COOKIE, token, { ...cookieBase, maxAge: 60 * 60 * 24 * 90 });
}

export function clearSession(): void {
  cookies().set(SESSION_COOKIE, '', { ...cookieBase, maxAge: 0 });
}

/** A pending sign-in: the exact message the wallet must sign, valid for 5 minutes. */
export type PendingSignIn = { message: string; address: string };

export async function writeNonce(p: PendingSignIn): Promise<void> {
  const token = await new SignJWT({ message: p.message, address: p.address })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(secret());
  cookies().set(NONCE_COOKIE, token, { ...cookieBase, maxAge: 60 * 5 });
}

/** Reads and consumes the pending sign-in (single use). */
export async function takeNonce(): Promise<PendingSignIn | null> {
  const token = cookies().get(NONCE_COOKIE)?.value;
  cookies().set(NONCE_COOKIE, '', { ...cookieBase, maxAge: 0 });
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    if (typeof payload.message !== 'string' || typeof payload.address !== 'string') return null;
    return { message: payload.message, address: payload.address };
  } catch {
    return null;
  }
}
