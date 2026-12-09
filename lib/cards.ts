import 'server-only';
import { db } from './supabase';
import { loadProfileData } from './profile';
import { computeDna, type DnaRow } from './dna';
import { WINDOW_DAYS, lastSync } from './walletSync';
import { hasHelius } from './helius';
import { getMarketsByIds } from './coingecko';
import { callSentence, ledgerStats, listCalls, resolveDue, type Call } from './ledger';

/**
 * Mirror Cards: a frozen snapshot of one insight, rendered as a 1200×675 PNG.
 * The data is computed server-side from the user's own profile; nothing on a card comes from the browser.
 * Cards are written in the first person because the user is the one sharing them.
 */

export const CARD_KINDS = ['dna', 'call', 'move'] as const;
export type CardKind = (typeof CARD_KINDS)[number];
export const isCardKind = (k: string): k is CardKind => (CARD_KINDS as readonly string[]).includes(k);

export type DnaCard = {
  kind: 'dna';
  archetype: string | null;
  topLabel: string | null;
  rows: { label: string; declared: number; observed: number | null }[];
  wallet: boolean;
  line: string;
  source: string;
};
export type CallCard = {
  kind: 'call';
  title: 'MY BEST CALL' | 'MY LATEST CALL';
  sentence: string;
  asset: string;
  bench: string;
  assetReturn: number;
  benchReturn: number;
  hit: boolean;
  beat: boolean;
  lockedOn: string;
  scoredOn: string;
  record: { beat: number; resolved: number };
  source: string;
};
export type MoveCard = {
  kind: 'move';
  symbol: string;
  name: string;
  change7d: number;
  headline: string;
  source: string;
};
export type CardData = DnaCard | CallCard | MoveCard;

const day = (iso: string | Date) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`;

/** Why a card can't be made yet, in one sentence, with the one action that fixes it. */
export type Unavailable = { reason: string; action: { href: string; label: string } };

export async function buildCard(pid: string, wallet: string | null, kind: CardKind): Promise<CardData | Unavailable> {
  if (kind === 'dna') return dnaCard(pid, wallet);
  if (kind === 'call') return callCard(pid);
  return moveCard(pid);
}

export const isUnavailable = (x: CardData | Unavailable): x is Unavailable => 'reason' in x;

async function dnaCard(pid: string, wallet: string | null): Promise<DnaCard | Unavailable> {
  const profile = await loadProfileData(pid);
  if (!profile.interests.length) return { reason: 'Pick your interests first, so the card has something to reflect.', action: { href: '/onboarding', label: 'Finish setup' } };
  const hasWallet = Boolean(wallet) && hasHelius() && (await lastSync(pid)) != null;
  const dna = await computeDna(pid, profile, hasWallet);
  const line = dna.wallet ? firstPersonGap(dna.rows, dna.txCount) : 'Based on what I said I care about. No wallet connected yet.';
  return {
    kind: 'dna',
    archetype: dna.archetype?.name ?? null,
    topLabel: dna.archetype?.label ?? null,
    rows: dna.rows.slice(0, 5).map((r) => ({ label: r.label, declared: r.declared, observed: r.observed })),
    wallet: dna.wallet,
    line,
    source: dna.source,
  };
}

/** The largest gap between what I said and what my wallet did, in the first person (same rule as the Mirror's gap sentence). */
function firstPersonGap(rows: DnaRow[], N: number): string {
  if (!N) return `My wallet signed no transactions in the last ${WINDOW_DAYS} days.`;
  if (!rows.length) return `None of my ${N} transactions touched the categories Market Mirror tracks.`;
  const g = rows.reduce((a, b) => (Math.abs(b.declared - (b.observed ?? 0)) > Math.abs(a.declared - (a.observed ?? 0)) ? b : a));
  const k = g.observedCount;
  const pct = Math.round((k / N) * 100);
  const span = `in the last ${WINDOW_DAYS} days`;
  if (g.declared > (g.observed ?? 0)) {
    const said = g.picked ? `I said ${g.label} matters to me` : `I watch ${g.watchCount} ${g.label} coin${g.watchCount === 1 ? '' : 's'}`;
    return k === 0 ? `${said}, but none of my ${N} transactions ${span} touched it.` : `${said}, but only ${k} of my ${N} transactions ${span} touched it.`;
  }
  return g.declared === 0
    ? `I didn’t pick ${g.label}, yet it was in ${k} of my ${N} transactions (${pct}%) ${span}.`
    : `${g.label} was in ${k} of my ${N} transactions (${pct}%) ${span}, more than I said.`;
}

async function callCard(pid: string): Promise<CallCard | Unavailable> {
  const calls = await resolveDue(await listCalls(pid));
  const stats = ledgerStats(calls);
  const resolved = calls.filter((c) => c.status === 'resolved');
  if (!resolved.length) {
    const next = calls.filter((c) => c.status === 'open').sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt))[0];
    return next
      ? { reason: `Your first call is scored on ${day(next.deadlineAt)}. The card unlocks then.`, action: { href: '/ledger', label: 'See my calls' } }
      : { reason: 'Make a call in the Ledger. Once it’s scored, you can share it.', action: { href: '/ledger', label: 'Make a call' } };
  }
  const c: Call = stats.best ?? resolved.sort((a, b) => b.deadlineAt.localeCompare(a.deadlineAt))[0];
  const { data: markets } = await getMarketsByIds([c.coinId, c.benchmarkId]).catch(() => ({ data: [] as { id: string; symbol: string }[] }));
  const sym = (id: string) => markets.find((m) => m.id === id)?.symbol.toUpperCase() ?? id.toUpperCase();
  const a = sym(c.coinId);
  const b = sym(c.benchmarkId);
  return {
    kind: 'call',
    title: stats.best ? 'MY BEST CALL' : 'MY LATEST CALL',
    sentence: callSentence(c, a, b),
    asset: a,
    bench: b,
    assetReturn: c.assetReturn ?? 0,
    benchReturn: c.benchmarkReturn ?? 0,
    hit: Boolean(c.hit),
    beat: Boolean(c.beatBenchmark),
    lockedOn: day(c.entryTs),
    scoredOn: day(c.deadlineAt),
    record: { beat: stats.beat, resolved: stats.resolved },
    source: 'PRICE LOCKED VIA COINGECKO /simple/price · SCORED VIA /market_chart/range',
  };
}

async function moveCard(pid: string): Promise<MoveCard | Unavailable> {
  const { data: rows, error } = await db().from('watchlist').select('coin_id, added_at').eq('profile_id', pid);
  if (error) throw error;
  if (!rows?.length) return { reason: 'Add coins to your watchlist and your biggest weekly move shows up here.', action: { href: '/onboarding', label: 'Add coins' } };
  const markets = await getMarketsByIds(rows.map((r) => r.coin_id as string));
  const withMove = markets.data.filter((m) => m.price_change_percentage_7d_in_currency != null);
  if (!withMove.length) return { reason: 'Market data for your watchlist is unavailable right now. Try again shortly.', action: { href: '/moments', label: 'Try again' } };
  const top = withMove.sort((x, y) => Math.abs(y.price_change_percentage_7d_in_currency!) - Math.abs(x.price_change_percentage_7d_in_currency!))[0];
  const change = top.price_change_percentage_7d_in_currency!;
  const addedAt = new Date(rows.find((r) => r.coin_id === top.id)!.added_at as string);
  const before = Date.now() - addedAt.getTime() >= 7 * 86400_000;
  const S = top.symbol.toUpperCase();
  const headline = before
    ? change >= 0 ? `I watched ${S} before its ${signed(change)} week.` : `I watched ${S} through its ${signed(change)} week.`
    : `${S} moved ${signed(change)} this week. It’s on my watchlist.`;
  return {
    kind: 'move',
    symbol: S,
    name: top.name,
    change7d: change,
    headline,
    source: `COINGECKO /coins/markets · 7D CHANGE · ON MY WATCHLIST SINCE ${day(addedAt)} · ${day(new Date())}`,
  };
}

/** Freezes a card so it can be shared publicly. Only the card's own text is stored, never a wallet address. */
export async function saveCard(pid: string, data: CardData): Promise<string> {
  const { data: row, error } = await db().from('mirror_cards').insert({ profile_id: pid, kind: data.kind, data }).select('id').single();
  if (error) throw error;
  return row.id as string;
}

export async function loadSavedCard(id: string): Promise<{ data: CardData; createdAt: string } | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const { data, error } = await db().from('mirror_cards').select('data, created_at').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return { data: data.data as CardData, createdAt: data.created_at as string };
}

export async function sharesToday(pid: string): Promise<number> {
  const { count } = await db().from('mirror_cards').select('id', { count: 'exact', head: true })
    .eq('profile_id', pid).gte('created_at', new Date(Date.now() - 86400_000).toISOString());
  return count ?? 0;
}

/** The words that go with a shared link (X / Telegram). */
export function shareText(d: CardData): string {
  if (d.kind === 'dna') return d.archetype ? `My Crypto DNA: ${d.archetype}. What I say vs what my wallet does, on Market Mirror.` : 'My Crypto DNA on Market Mirror.';
  if (d.kind === 'call') return `${d.title === 'MY BEST CALL' ? 'My best call' : 'My latest call'}: “${d.sentence}”. Price locked, scored against ${d.bench}. ${d.record.beat}/${d.record.resolved} of my calls beat their benchmark.`;
  return `${d.headline} Tracked on Market Mirror.`;
}

export const signedPct = signed;
