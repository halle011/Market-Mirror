import 'server-only';
import { unstable_cache } from 'next/cache';
import { db } from './supabase';
import { coinCategories, resolveMints, syncMintMap } from './mapping';
import { fetchWalletActions } from './helius';
import { WINDOW_DAYS } from './walletSync';
import { INTERESTS } from './taxonomy';
import type { ProfileData } from './profile';

/**
 * Crypto DNA, per CoinGecko category (deterministic, explainable):
 *   declared = 1 if picked in onboarding, +0.5 per watchlist coin in that category, capped at 1
 *   observed = share of the window's wallet transactions (by count) that touched that category
 *
 * Two modes:
 *   self    — your declared side vs your own signed-in wallet
 *   preview — your declared side (if you have a Mirror) vs any public wallet, read live and never saved
 */

export type DnaRow = {
  categoryId: string;
  label: string;
  declared: number; // 0–1
  picked: boolean;
  watchCount: number;
  observed: number | null; // 0–1 share, null when there is no wallet side
  observedCount: number;
};

export type Dna = {
  mode: 'self' | 'preview';
  rows: DnaRow[];
  archetype: { name: string; label: string; why: string } | null;
  gap: string | null;
  source: string;
  wallet: boolean; // is there a wallet side
  hasDeclared: boolean; // is there a "you said" side
  txCount: number;
  untouchedCount: number;
  labels: { left: string; right: string };
};

const MAX_ROWS = 6;
const shortAddr = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
const fmtDay = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// ── entry points ─────────────────────────────────────────────────────────

/** Your own Mirror: declared vs the activity stored for your signed-in wallet. */
export async function computeDna(pid: string, profile: ProfileData, hasWallet: boolean): Promise<Dna> {
  const since = windowStart();
  let txCoinIds: string[][] | null = null;
  if (hasWallet) {
    const { data, error } = await db().from('wallet_activity').select('coin_ids').eq('profile_id', pid).gte('ts', since.toISOString());
    if (error) throw error;
    txCoinIds = (data ?? []).map((r) => r.coin_ids as string[]);
  }
  return build({ mode: 'self', profile, txCoinIds, since });
}

/** Any public wallet, read live from Helius (cached 10 min), compared with the viewer's declared side if any. */
export async function computePreviewDna(address: string, viewer: ProfileData | null): Promise<Dna & { partial: boolean }> {
  const { txCoinIds, complete, oldest } = await readPublicWallet(address);
  // a very active wallet hits the page limit: report the window we actually read, not 90 days
  const since = !complete && oldest ? new Date(oldest) : windowStart();
  const dna = await build({ mode: 'preview', profile: viewer, txCoinIds, since, address, partial: !complete });
  return { ...dna, partial: !complete };
}

const readPublicWallet = (address: string) =>
  unstable_cache(
    async () => {
      const sinceSec = Math.floor(windowStart().getTime() / 1000);
      const { actions, complete } = await fetchWalletActions(address, { sinceSec, maxPages: 6 });
      const oldest = actions.length ? actions[actions.length - 1].ts : null;
      if (!actions.length) return { txCoinIds: [] as string[][], complete, oldest };
      await syncMintMap();
      const counts = new Map<string, number>();
      for (const a of actions) for (const m of a.mints) counts.set(m, (counts.get(m) ?? 0) + 1);
      const mintToCoin = await resolveMints(counts);
      const txCoinIds = actions.map((a) => Array.from(new Set(a.mints.map((m) => mintToCoin.get(m)).filter((x): x is string => Boolean(x)))));
      return { txCoinIds, complete, oldest };
    },
    ['preview-wallet-v2', address],
    { revalidate: 600 },
  )();

function windowStart() {
  return new Date(Date.now() - WINDOW_DAYS * 86400 * 1000);
}

// ── the calculation ──────────────────────────────────────────────────────

async function build({ mode, profile, txCoinIds, since, address, partial }: {
  mode: 'self' | 'preview';
  profile: ProfileData | null;
  txCoinIds: string[][] | null;
  since: Date;
  address?: string;
  partial?: boolean;
}): Promise<Dna> {
  const hasWallet = txCoinIds !== null;
  const hasDeclared = Boolean(profile && profile.interests.length);
  const watchIds = profile?.watchlist.map((w) => w.coinId) ?? [];
  const picked = new Set(profile?.interests.map((i) => i.categoryId) ?? []);
  const activity = txCoinIds ?? [];
  const N = activity.length;
  // the window in words: "in the last 90 days", or the real span when only the latest transactions were read
  const span = partial ? `since ${fmtDay(since)}` : `in the last ${WINDOW_DAYS} days`;

  const cats = await coinCategories([...watchIds, ...activity.flat()]);
  const txCats = activity.map((ids) => new Set(ids.flatMap((id) => cats.get(id) ?? [])));

  const all: DnaRow[] = INTERESTS.map((i) => {
    const watchCount = watchIds.filter((id) => (cats.get(id) ?? []).includes(i.categoryId)).length;
    const isPicked = picked.has(i.categoryId);
    const observedCount = txCats.filter((s) => s.has(i.categoryId)).length;
    return {
      categoryId: i.categoryId,
      label: i.label,
      picked: isPicked,
      watchCount,
      declared: Math.min(1, (isPicked ? 1 : 0) + 0.5 * watchCount),
      observed: hasWallet ? (N ? observedCount / N : 0) : null,
      observedCount,
    };
  });

  const score = (r: DnaRow) => r.declared + (r.observed ?? 0);
  const rows = all
    .filter((r) => r.declared > 0 || (r.observed ?? 0) > 0)
    .sort((a, b) => score(b) - score(a) || b.watchCount - a.watchCount)
    .slice(0, MAX_ROWS);

  const untouchedCount = txCats.filter((s) => !INTERESTS.some((i) => s.has(i.categoryId))).length;

  return {
    mode,
    rows,
    archetype: mode === 'self' ? selfArchetype(rows, hasWallet, N, span) : walletArchetype(all, N, span),
    gap: hasWallet ? gapSentence(all, N, mode, hasDeclared, span) : null,
    source: sourceText({ profile, hasWallet, N, since, mode, address, partial }),
    wallet: hasWallet,
    hasDeclared,
    txCount: N,
    untouchedCount,
    labels: {
      left: 'YOU SAID ◂',
      right: mode === 'self' ? '▸ YOUR WALLET' : '▸ THIS WALLET',
    },
  };
}

function selfArchetype(rows: DnaRow[], hasWallet: boolean, N: number, span: string): Dna['archetype'] {
  const top = rows[0];
  if (!top) return null;
  const name = INTERESTS.find((i) => i.categoryId === top.categoryId)!.archetype;
  const said = [top.picked ? 'you picked it' : null, top.watchCount ? `${top.watchCount} of your watchlist coins ${top.watchCount === 1 ? 'is' : 'are'} in it` : null]
    .filter(Boolean).join(' and ');
  let why: string;
  if (hasWallet && N) {
    why = `A label from your data, not a judgement: ${top.label} has the highest combined score. ${said ? capitalise(said) + ', and ' : ''}${top.observedCount} of your ${N} transactions ${span} touched it.`;
  } else {
    why = `A label from what you said: ${top.label} ranks highest because ${said || 'it scores highest'}.${hasWallet ? '' : ' Connect a wallet to check it against what you actually do.'}`;
  }
  return { name, label: top.label, why };
}

/** Preview: the wallet's label comes from what it did only, never from the viewer's interests. */
function walletArchetype(all: DnaRow[], N: number, span: string): Dna['archetype'] {
  if (!N) return null;
  const top = [...all].sort((a, b) => b.observedCount - a.observedCount)[0];
  if (!top || top.observedCount === 0) return null;
  const name = INTERESTS.find((i) => i.categoryId === top.categoryId)!.archetype;
  return {
    name,
    label: top.label,
    why: `A label from this wallet’s activity only: ${top.label} tokens were in ${top.observedCount} of the ${N} transactions it signed ${span}, more than any other category.`,
  };
}

function gapSentence(rows: DnaRow[], N: number, mode: 'self' | 'preview', hasDeclared: boolean, span: string): string {
  const who = mode === 'self' ? 'Your wallet' : 'This wallet';
  if (!N) return `${who} hasn’t signed any transactions in the last ${WINDOW_DAYS} days, so there’s nothing to compare yet.`;

  if (mode === 'preview' && !hasDeclared) {
    const top = [...rows].sort((a, b) => b.observedCount - a.observedCount)[0];
    if (!top || top.observedCount === 0) return `None of this wallet’s ${N} transactions ${span} touched the ten categories Market Mirror tracks.`;
    return `This wallet’s most active category is ${top.label}: ${top.observedCount} of its ${N} transactions ${span} (${pct(top.observedCount, N)}%). Build your own Mirror to compare it with what you say you care about.`;
  }

  const candidates = rows.filter((r) => r.declared > 0 || r.observedCount > 0);
  if (!candidates.length) return `None of ${mode === 'self' ? 'your' : 'this wallet’s'} transactions ${span} touched the categories you follow.`;
  const biggest = candidates.reduce((a, b) => (Math.abs(b.declared - (b.observed ?? 0)) > Math.abs(a.declared - (a.observed ?? 0)) ? b : a));
  const k = biggest.observedCount;
  const X = biggest.label;

  if (mode === 'self') {
    if (biggest.declared > (biggest.observed ?? 0)) {
      const reason = biggest.picked ? `You say ${X} matters to you` : `You watch ${biggest.watchCount} ${X} coin${biggest.watchCount === 1 ? '' : 's'}`;
      return k === 0
        ? `${reason}, but none of your ${N} transactions ${span} touched ${X} tokens.`
        : `${reason}, but only ${k} of your ${N} transactions ${span} touched ${X} tokens.`;
    }
    return biggest.declared === 0
      ? `You didn’t pick ${X}, yet ${k} of your ${N} transactions (${pct(k, N)}%) ${span} touched ${X} tokens.`
      : `${X} shows up in ${k} of your ${N} transactions (${pct(k, N)}%), more than what you said suggests.`;
  }

  // preview with the viewer's declared side
  if (biggest.declared > (biggest.observed ?? 0)) {
    return k === 0
      ? `You say ${X} matters to you; this wallet touched no ${X} tokens in its ${N} transactions ${span}.`
      : `You say ${X} matters to you; this wallet touched ${X} tokens in only ${k} of its ${N} transactions ${span}.`;
  }
  return `You didn’t pick ${X}, but this wallet touched ${X} tokens in ${k} of its ${N} transactions (${pct(k, N)}%) ${span}.`;
}

function sourceText(o: { profile: ProfileData | null; hasWallet: boolean; N: number; since: Date; mode: 'self' | 'preview'; address?: string; partial?: boolean }): string {
  const fmt = (d: Date) => fmtDay(d).toUpperCase();
  const parts: string[] = [];
  if (o.profile && o.profile.interests.length) {
    const n = o.profile.interests.length;
    parts.push(`${o.mode === 'preview' ? 'YOUR ' : ''}${n} DECLARED INTEREST${n === 1 ? '' : 'S'}`);
    const w = o.profile.watchlist.length;
    if (w) parts.push(`${w} WATCHLIST COIN${w === 1 ? '' : 'S'}`);
  }
  if (o.hasWallet) {
    const who = o.mode === 'self' ? 'YOU SIGNED' : `SIGNED BY ${o.address ? shortAddr(o.address) : 'THIS WALLET'}`;
    parts.push(`${o.partial ? 'LATEST ' : ''}${o.N} SOLANA TRANSACTION${o.N === 1 ? '' : 'S'} ${who}`);
  }
  const window = o.hasWallet ? ` · ${fmt(o.since)} – ${fmt(new Date())}` : '';
  const prefix = o.mode === 'preview' ? 'READ-ONLY PREVIEW · ' : '';
  return `${prefix}BASED ON ${parts.join(' + ')}${window} · ${o.hasWallet ? 'HELIUS + ' : ''}COINGECKO CATEGORIES`;
}

function pct(k: number, n: number) {
  return Math.round((k / n) * 100);
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
