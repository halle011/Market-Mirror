import { NextResponse } from 'next/server';
import bs58 from 'bs58';
import { writeNonce } from '@/lib/session';

/** Step 1 of wallet sign-in: build the exact message the wallet will sign. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { address?: unknown } | null;
  const address = typeof body?.address === 'string' ? body.address : '';
  let ok = false;
  try {
    ok = bs58.decode(address).length === 32;
  } catch {
    ok = false;
  }
  if (!ok) return NextResponse.json({ error: 'That is not a valid Solana address.' }, { status: 400 });

  const origin = new URL(req.url);
  const nonce = bs58.encode(crypto.getRandomValues(new Uint8Array(16)));
  const message = [
    `${origin.host} wants you to sign in with your Solana account:`,
    address,
    '',
    'Sign in to Market Mirror. This proves you own this wallet.',
    'It is a message, not a transaction: no fees, no access to your funds.',
    '',
    `URI: ${origin.origin}`,
    `Nonce: ${nonce}`,
    `Issued At: ${new Date().toISOString()}`,
  ].join('\n');

  await writeNonce({ message, address });
  return NextResponse.json({ message });
}
