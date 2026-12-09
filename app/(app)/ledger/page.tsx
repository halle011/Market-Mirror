import type { Metadata } from 'next';
import { EmptyState } from '@/components/EmptyState';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { loadProfileData } from '@/lib/profile';
import { callSentence, ledgerStats, listCalls, pctReturn, resolveDue, type Call } from '@/lib/ledger';
import { getMarketsByIds, hasCoinGecko, type CgMarket } from '@/lib/coingecko';
import { fmtPct, fmtUsd } from '@/lib/format';
import { CallForm, type CoinOption } from './CallForm';
import s from './ledger.module.css';

export const metadata: Metadata = { title: 'Ledger — Market Mirror' };
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export default async function LedgerPage() {
  if (!hasSupabase() || !hasCoinGecko()) {
    return <EmptyState tone="error" kicker="Not connected" title="The Ledger is" accent="offline." body="The database or market data isn’t connected, so calls can’t be made or scored right now." />;
  }
  const session = await readSession();

  let calls: Call[] = [];
  let watchlist: string[] = [];
  let loadFailed = false;
  if (session) {
    try {
      const [c, p] = await Promise.all([listCalls(session.pid), loadProfileData(session.pid)]);
      calls = await resolveDue(c);
      watchlist = p.watchlist.map((w) => w.coinId);
    } catch (e) {
      console.error('[ledger] load', e);
      loadFailed = true;
    }
  }

  const ids = Array.from(new Set([...watchlist, ...calls.flatMap((c) => [c.coinId, c.benchmarkId])]));
  let markets: CgMarket[] = [];
  try {
    if (ids.length) markets = (await getMarketsByIds(ids)).data;
  } catch (e) {
    console.error('[ledger] markets', e);
  }
  const m = (id: string) => markets.find((x) => x.id === id);
  const sym = (id: string) => m(id)?.symbol.toUpperCase() ?? id.toUpperCase();
  const suggestions: CoinOption[] = watchlist.slice(0, 8).map((id) => ({ id, name: m(id)?.name ?? id, symbol: sym(id), thumb: m(id)?.image ?? '' }));

  const stats = ledgerStats(calls);
  const open = calls.filter((c) => c.status === 'open');
  const resolved = calls.filter((c) => c.status === 'resolved');

  return (
    <>
      <header className={s.head}>
        <div className="kicker">Conviction Ledger · {session?.wallet ? 'Wallet connected' : 'Guest'}</div>
        <h1 className="display chrome reflect">Your calls, <span className="serif holo">on record.</span></h1>
        <p className={s.lede}>Say where a coin is going. The price is locked the moment you commit, nobody can edit it, and when time is up it is scored against simply holding a benchmark.</p>
      </header>

      <div className={s.grid}>
        <div className={s.col}>
          <section className={`glass ${s.card}`}>
            <div className="kicker">Your record</div>
            {loadFailed ? (
              <p className={s.note} role="alert">We couldn’t load your calls just now. Refresh the page to try again. Nothing has been lost.</p>
            ) : stats.resolved === 0 ? (
              <>
                <div className={s.recordRow}>
                  <div className={`${s.big} chrome reflect-soft`}>{stats.open}</div>
                  <div className={s.bigLabel}>{stats.open === 1 ? 'call' : 'calls'} open<br />{stats.open ? 'waiting for the deadline' : 'make your first one →'}</div>
                </div>
                <p className={s.small}>Your accuracy appears once your first call reaches its deadline.</p>
              </>
            ) : (
              <>
                <div className={s.recordRow}>
                  <div className={`${s.big} chrome reflect-soft`}>{stats.beat}<span className={s.of}>/{stats.resolved}</span></div>
                  <div className={s.bigLabel}>calls beat<br />their benchmark</div>
                </div>
                <div className={s.statRow}>
                  <Stat label="ACCURACY" value={`${Math.round((stats.beat / stats.resolved) * 100)}%`} />
                  <Stat label="TARGETS HIT" value={`${stats.hits}/${stats.resolved}`} />
                  <Stat label="OPEN" value={String(stats.open)} />
                </div>
                <p className={s.small}>Accuracy = calls that beat their benchmark ÷ resolved calls. Targets hit = calls that reached the % you named.</p>
              </>
            )}
          </section>

          {open.length > 0 && (
            <section className={`glass ${s.card}`}>
              <div className="kicker">Open · {open.length}</div>
              {open.map((c) => <CallCard key={c.id} c={c} sym={sym} m={m} />)}
            </section>
          )}

          {resolved.length > 0 && (
            <section className={`glass ${s.card}`}>
              <div className="kicker">Resolved · {resolved.length}</div>
              {resolved.map((c) => <CallCard key={c.id} c={c} sym={sym} m={m} />)}
            </section>
          )}

          {calls.length > 0 && (
            <div className="src">COINGECKO /simple/price (PRICE LOCK) · /coins/markets (LIVE) · /coins/{'{id}'}/market_chart/range (RESULT AT DEADLINE)</div>
          )}
        </div>

        <section className={`glass ${s.card} ${s.formCard}`}>
          <div className="kicker">New call</div>
          <CallForm suggestions={suggestions} />
          <details className={s.rules}>
            <summary>How calls are scored</summary>
            <ul>
              <li><b>Goes up:</b> a hit if the coin rose by at least your %. It beat the benchmark if it rose more than the benchmark did.</li>
              <li><b>Goes down:</b> a hit if the coin fell by at least your %. It beat the benchmark if it did worse than the benchmark.</li>
              <li><b>Beats benchmark:</b> a hit if the coin’s return was at least your number of points above the benchmark’s.</li>
              <li>Prices at the deadline are the closest CoinGecko data point to the exact minute. The same call always gets the same result.</li>
            </ul>
          </details>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={s.stat}>
      <div className={s.statLabel}>{label}</div>
      <div className={`${s.statValue} mono`}>{value}</div>
    </div>
  );
}

const fmtDate = (iso: string, time = false) =>
  new Date(iso)
    .toLocaleString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC', ...(time ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}) })
    .toUpperCase() + (time ? ' UTC' : '');

function CallCard({ c, sym, m }: { c: Call; sym: (id: string) => string; m: (id: string) => CgMarket | undefined }) {
  const a = sym(c.coinId);
  const b = sym(c.benchmarkId);
  const isOpen = c.status === 'open';
  const assetNow = isOpen ? m(c.coinId)?.current_price : c.exitPrice;
  const benchNow = isOpen ? m(c.benchmarkId)?.current_price : c.benchmarkExitPrice;
  const ra = isOpen ? (assetNow ? pctReturn(c.entryPrice, assetNow) : null) : c.assetReturn;
  const rb = isOpen ? (benchNow ? pctReturn(c.benchmarkEntryPrice, benchNow) : null) : c.benchmarkReturn;
  const scale = Math.max(Math.abs(ra ?? 0), Math.abs(rb ?? 0), 1);

  const start = new Date(c.entryTs).getTime();
  const end = new Date(c.deadlineAt).getTime();
  const day = Math.min(c.deadlineDays, Math.max(1, Math.ceil((Date.now() - start) / 86400_000)));
  const due = isOpen && Date.now() >= end;

  return (
    <article className={s.call}>
      <div className={s.callTop}>
        <span className="src">
          {isOpen ? (due ? `DEADLINE PASSED · SCORING SOON` : `OPEN · DAY ${day} OF ${c.deadlineDays} · ENDS ${fmtDate(c.deadlineAt, true)}`) : `RESOLVED · ${fmtDate(c.deadlineAt, true)}`}
        </span>
        {!isOpen && (
          <span className={s.badges}>
            <span className={`delta ${c.hit ? 'up' : 'down'}`}>{c.hit ? 'HIT' : 'MISS'}</span>
            <span className={`delta ${c.beatBenchmark ? 'up' : 'down'}`}>{c.beatBenchmark ? `BEAT ${b}` : `DIDN’T BEAT ${b}`}</span>
          </span>
        )}
      </div>
      <div className={s.callText}>{callSentence(c, a, b)}</div>
      <div className={s.race} aria-label={`${a} ${fmtPct(ra)} versus ${b} ${fmtPct(rb)}`}>
        <Lane label={a} r={ra} scale={scale} you />
        <Lane label={b} r={rb} scale={scale} />
      </div>
      <div className={s.lock}>
        LOCKED {fmtDate(c.entryTs, true)} · {a} {fmtUsd(c.entryPrice)} · {b} {fmtUsd(c.benchmarkEntryPrice)}
        {isOpen ? ' · SO FAR, LIVE' : ` · AT DEADLINE ${a} ${fmtUsd(c.exitPrice)} · ${b} ${fmtUsd(c.benchmarkExitPrice)}`}
      </div>
    </article>
  );
}

function Lane({ label, r, scale, you = false }: { label: string; r: number | null; scale: number; you?: boolean }) {
  const w = r == null ? 0 : Math.max(2, (Math.abs(r) / scale) * 100);
  return (
    <div className={s.lane}>
      <span>{label}</span>
      <div className={s.track}><div className={s.fill} style={{ width: `${w}%`, background: you ? 'var(--holo)' : 'var(--chrome-h)' }} /></div>
      <span className={r == null ? '' : r >= 0 ? 'up' : 'down'}>{fmtPct(r)}</span>
    </div>
  );
}
