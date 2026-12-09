import 'server-only';
import { db } from './supabase';
import { getLivePrices, getMarketChartRange } from './coingecko';

/**
 * Conviction Ledger. A call is locked at creation (entry prices from /simple/price, server time)
 * and resolved deterministically after its deadline from /market_chart/range (closest point).
 * The database trigger `calls_guard` refuses any edit to the terms and any second resolution.
 */

export const DIRECTIONS = ['up', 'down', 'outperform'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export const DEADLINES = [7, 14, 30] as const;
export const BENCHMARKS = [
  { id: 'bitcoin', label: 'Bitcoin', symbol: 'BTC' },
  { id: 'solana', label: 'Solana', symbol: 'SOL' },
  { id: 'ethereum', label: 'Ethereum', symbol: 'ETH' },
] as const;
export const MAX_CALLS_PER_DAY = 10;

export type Call = {
  id: string;
  coinId: string;
  direction: Direction;
  targetPct: number;
  deadlineDays: number;
  benchmarkId: string;
  entryPrice: number;
  benchmarkEntryPrice: number;
  entryTs: string;
  deadlineAt: string;
  status: 'open' | 'resolved';
  exitPrice: number | null;
  benchmarkExitPrice: number | null;
  exitTs: string | null;
  assetReturn: number | null;
  benchmarkReturn: number | null;
  hit: boolean | null;
  beatBenchmark: boolean | null;
};

type Row = Record<string, unknown>;
const num = (v: unknown) => (v == null ? null : Number(v));

function toCall(r: Row): Call {
  return {
    id: r.id as string,
    coinId: r.coin_id as string,
    direction: r.direction as Direction,
    targetPct: Number(r.target_pct),
    deadlineDays: Number(r.deadline_days),
    benchmarkId: r.benchmark_id as string,
    entryPrice: Number(r.entry_price),
    benchmarkEntryPrice: Number(r.benchmark_entry_price),
    entryTs: r.entry_ts as string,
    deadlineAt: r.deadline_at as string,
    status: r.status as Call['status'],
    exitPrice: num(r.exit_price),
    benchmarkExitPrice: num(r.benchmark_exit_price),
    exitTs: (r.exit_ts as string) ?? null,
    assetReturn: num(r.asset_return),
    benchmarkReturn: num(r.benchmark_return),
    hit: (r.hit as boolean) ?? null,
    beatBenchmark: (r.beat_benchmark as boolean) ?? null,
  };
}

/** Return in percent, e.g. 12.5 for +12.5%. */
export const pctReturn = (from: number, to: number) => ((to - from) / from) * 100;

/**
 * The rules, in one place (also shown to the user):
 *  up         → hit if the asset rose at least target%;            beat if asset return > benchmark return
 *  down       → hit if the asset fell at least target%;            beat if asset return < benchmark return
 *  outperform → hit if asset beat the benchmark by ≥ target points; beat if asset return > benchmark return
 */
export function judge(direction: Direction, targetPct: number, asset: number, bench: number) {
  const hit =
    direction === 'up' ? asset >= targetPct : direction === 'down' ? asset <= -targetPct : asset - bench >= targetPct;
  const beatBenchmark = direction === 'down' ? asset < bench : asset > bench;
  return { hit, beatBenchmark };
}

/** Default benchmark: SOL for Solana assets, BTC otherwise; never the asset itself. */
export async function defaultBenchmark(coinId: string): Promise<string> {
  if (coinId === 'solana') return 'bitcoin';
  if (coinId === 'bitcoin') return 'solana';
  const { data } = await db().from('mint_map').select('mint').eq('coin_id', coinId).limit(1);
  return data && data.length ? 'solana' : 'bitcoin';
}

export async function listCalls(pid: string): Promise<Call[]> {
  const { data, error } = await db().from('calls').select('*').eq('profile_id', pid).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toCall);
}

export type CreateInput = { coinId: string; direction: Direction; targetPct: number; deadlineDays: number; benchmarkId: string | null };

export async function createCall(pid: string, input: CreateInput): Promise<Call> {
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await db().from('calls').select('id', { count: 'exact', head: true }).eq('profile_id', pid).gte('created_at', since);
  if ((count ?? 0) >= MAX_CALLS_PER_DAY) throw new LedgerError(`You can make up to ${MAX_CALLS_PER_DAY} calls a day.`);

  const benchmarkId = input.benchmarkId ?? (await defaultBenchmark(input.coinId));
  if (benchmarkId === input.coinId) throw new LedgerError('Pick a benchmark that is different from the asset.');

  // Lock both prices from one live request, server-side, with the server's clock.
  const live = await getLivePrices([input.coinId, benchmarkId]);
  const entry = live.data[input.coinId]?.usd;
  const benchEntry = live.data[benchmarkId]?.usd;
  if (!entry || !benchEntry) throw new LedgerError('CoinGecko has no live price for this asset right now, so the call can’t be locked.');

  const entryTs = new Date();
  const deadlineAt = new Date(entryTs.getTime() + input.deadlineDays * 86400_000);
  const { data, error } = await db()
    .from('calls')
    .insert({
      profile_id: pid,
      coin_id: input.coinId,
      direction: input.direction,
      target_pct: input.targetPct,
      deadline_days: input.deadlineDays,
      benchmark_id: benchmarkId,
      entry_price: entry,
      benchmark_entry_price: benchEntry,
      entry_ts: entryTs.toISOString(),
      deadline_at: deadlineAt.toISOString(),
    })
    .select('*')
    .single();
  if (error) throw error;
  return toCall(data);
}

export class LedgerError extends Error {}

/** Price at the point closest to `atMs`, from a ±3h /market_chart/range window. Null if no point within 90 minutes. */
async function priceAt(coinId: string, atMs: number): Promise<{ price: number; ts: number } | null> {
  const r = await getMarketChartRange(coinId, atMs / 1000 - 3 * 3600, atMs / 1000 + 3 * 3600);
  let best: [number, number] | null = null;
  for (const p of r.data.prices) if (!best || Math.abs(p[0] - atMs) < Math.abs(best[0] - atMs)) best = p;
  if (!best || Math.abs(best[0] - atMs) > 90 * 60_000) return null;
  return { ts: best[0], price: best[1] };
}

/**
 * Resolves every open call past its deadline. Deterministic, so it is safe to run on page view:
 * the same deadline always reads the same historical points. Calls whose data isn't available yet stay open.
 */
export async function resolveDue(calls: Call[]): Promise<Call[]> {
  const now = Date.now();
  // CoinGecko's 5-minute data needs a little time to settle after the deadline.
  const due = calls.filter((c) => c.status === 'open' && new Date(c.deadlineAt).getTime() < now - 10 * 60_000);
  if (!due.length) return calls;

  const resolved = new Map<string, Call>();
  await Promise.all(
    due.slice(0, 10).map(async (c) => {
      try {
        const at = new Date(c.deadlineAt).getTime();
        const [a, b] = await Promise.all([priceAt(c.coinId, at), priceAt(c.benchmarkId, at)]);
        if (!a || !b) return;
        const assetReturn = pctReturn(c.entryPrice, a.price);
        const benchmarkReturn = pctReturn(c.benchmarkEntryPrice, b.price);
        const { hit, beatBenchmark } = judge(c.direction, c.targetPct, assetReturn, benchmarkReturn);
        const { data, error } = await db()
          .from('calls')
          .update({
            status: 'resolved',
            exit_price: a.price,
            benchmark_exit_price: b.price,
            exit_ts: new Date(a.ts).toISOString(),
            asset_return: assetReturn,
            benchmark_return: benchmarkReturn,
            hit,
            beat_benchmark: beatBenchmark,
            resolved_at: new Date().toISOString(),
          })
          .eq('id', c.id)
          .eq('status', 'open')
          .select('*')
          .maybeSingle();
        if (error) throw error;
        if (data) resolved.set(c.id, toCall(data));
      } catch (e) {
        console.error('[ledger] resolve failed', c.id, e);
      }
    }),
  );
  if (!resolved.size) return calls;
  // anything resolved concurrently by another request: re-read
  return calls.map((c) => resolved.get(c.id) ?? c);
}

export type LedgerStats = { total: number; open: number; resolved: number; beat: number; hits: number; best: Call | null };

export function ledgerStats(calls: Call[]): LedgerStats {
  const done = calls.filter((c) => c.status === 'resolved');
  const edge = (c: Call) =>
    c.direction === 'down' ? (c.benchmarkReturn ?? 0) - (c.assetReturn ?? 0) : (c.assetReturn ?? 0) - (c.benchmarkReturn ?? 0);
  const best = done.filter((c) => c.beatBenchmark).sort((x, y) => edge(y) - edge(x))[0] ?? null;
  return {
    total: calls.length,
    open: calls.length - done.length,
    resolved: done.length,
    beat: done.filter((c) => c.beatBenchmark).length,
    hits: done.filter((c) => c.hit).length,
    best,
  };
}

/** "SOL up 10% in 14 days" — the call in plain words. */
export function callSentence(c: Pick<Call, 'direction' | 'targetPct' | 'deadlineDays'>, sym: string, benchSym: string): string {
  const t = `${trimNum(c.targetPct)}%`;
  if (c.direction === 'up') return `${sym} rises ${t} or more in ${c.deadlineDays} days`;
  if (c.direction === 'down') return `${sym} falls ${t} or more in ${c.deadlineDays} days`;
  return `${sym} beats ${benchSym} by ${trimNum(c.targetPct)} points or more in ${c.deadlineDays} days`;
}

const trimNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
