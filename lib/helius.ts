import 'server-only';

/** Helius Enhanced Transactions API: parsed Solana history for one address. */

export const SOL_MINT = 'So11111111111111111111111111111111111111112';

type HeliusTx = {
  signature: string;
  timestamp: number; // seconds
  type: string;
  source?: string;
  feePayer: string;
  transactionError?: unknown;
  nativeTransfers?: { fromUserAccount: string | null; toUserAccount: string | null; amount: number }[];
  tokenTransfers?: { fromUserAccount: string | null; toUserAccount: string | null; mint: string; tokenAmount: number }[];
};

/** One thing the wallet did: a transaction it signed and paid for, and the token mints it moved. */
export type WalletAction = { signature: string; ts: string; type: string; mints: string[] };

const MIN_SOL_LAMPORTS = 1_000_000; // 0.001 SOL: ignore rent and fee dust

export class HeliusError extends Error {}

export function hasHelius(): boolean {
  return Boolean(process.env.HELIUS_API_KEY);
}

/**
 * Reads the wallet's history newest-first until `sinceSec`, or until it reaches a signature we already stored.
 * Only transactions the wallet itself paid for count: airdropped spam and incoming dust are not things it *did*.
 */
export async function fetchWalletActions(
  address: string,
  opts: { sinceSec: number; stopAtSignatures?: Set<string>; maxPages?: number },
): Promise<{ actions: WalletAction[]; complete: boolean }> {
  const key = process.env.HELIUS_API_KEY;
  if (!key) throw new HeliusError('HELIUS_API_KEY is not set');
  const maxPages = opts.maxPages ?? 12;
  const actions: WalletAction[] = [];
  let before: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    const url = new URL(`https://api.helius.xyz/v0/addresses/${address}/transactions`);
    url.searchParams.set('api-key', key);
    url.searchParams.set('limit', '100');
    if (before) url.searchParams.set('before', before);

    const txs = await fetchPage(url);
    if (!txs.length) return { actions, complete: true };

    for (const tx of txs) {
      if (tx.timestamp < opts.sinceSec) return { actions, complete: true };
      if (opts.stopAtSignatures?.has(tx.signature)) return { actions, complete: true };
      if (tx.feePayer !== address || tx.transactionError) continue;
      actions.push({ signature: tx.signature, ts: new Date(tx.timestamp * 1000).toISOString(), type: tx.type || 'UNKNOWN', mints: mintsTouched(tx, address) });
    }
    before = txs[txs.length - 1].signature;
  }
  return { actions, complete: false };
}

function mintsTouched(tx: HeliusTx, address: string): string[] {
  const mints = new Set<string>();
  for (const t of tx.tokenTransfers ?? []) {
    if ((t.fromUserAccount === address || t.toUserAccount === address) && t.mint) mints.add(t.mint);
  }
  for (const n of tx.nativeTransfers ?? []) {
    if ((n.fromUserAccount === address || n.toUserAccount === address) && n.amount >= MIN_SOL_LAMPORTS) mints.add(SOL_MINT);
  }
  return Array.from(mints);
}

/** One page of history. Retries rate limits, 5xx and dropped connections (up to 3 tries). */
async function fetchPage(url: URL, tries = 3): Promise<HeliusTx[]> {
  for (let i = 0; ; i++) {
    const last = i >= tries - 1;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) return (await res.json()) as HeliusTx[];
      if (last || (res.status !== 429 && res.status < 500)) throw new HeliusError(`Helius responded ${res.status}`);
    } catch (e) {
      if (last || e instanceof HeliusError) throw e;
    }
    await new Promise((r) => setTimeout(r, 800 * (i + 1)));
  }
}
