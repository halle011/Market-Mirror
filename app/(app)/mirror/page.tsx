import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState } from '@/components/EmptyState';
import { DnaMirror, DnaSkeleton } from '@/components/DnaMirror';
import { WalletSync } from '@/components/WalletSync';
import { PreviewForm } from '@/components/PreviewForm';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { loadProfileData, type ProfileData } from '@/lib/profile';
import { computeDna, type Dna } from '@/lib/dna';
import { lastSync } from '@/lib/walletSync';
import { hasHelius } from '@/lib/helius';
import { getMarketsByIds, hasCoinGecko, sourceLine, type CgMarket, type Sourced } from '@/lib/coingecko';
import { fmtPct, fmtUsd } from '@/lib/format';
import { ledgerStats, listCalls } from '@/lib/ledger';
import s from './mirror.module.css';

export const metadata: Metadata = { title: 'My Mirror — Market Mirror' };
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const RESYNC_AFTER_MS = 10 * 60 * 1000;

export default async function MirrorPage() {
  const session = await readSession();
  if (!hasSupabase()) {
    return <EmptyState tone="error" kicker="Not connected" title="Your Mirror is" accent="offline." body="The database isn't connected yet, so there's nothing to show." />;
  }
  if (!session) {
    return <EmptyState kicker="Your Mirror" title="Nothing to" accent="reflect yet." body="Tell us what you care about and what you're watching. It takes a minute, and a wallet is optional." action={{ href: '/onboarding', label: 'Build my Mirror →' }} />;
  }

  let profile: ProfileData;
  try {
    profile = await loadProfileData(session.pid);
  } catch {
    return <EmptyState tone="error" kicker="Something went wrong" title="Couldn't load your" accent="Mirror." body="We couldn't read your profile. Refresh the page to try again." action={{ href: '/mirror', label: 'Try again' }} />;
  }
  if (!profile.interests.length) {
    return <EmptyState kicker="Your Mirror" title="Finish setting up" accent="first." body="Pick at least one interest so your Mirror knows what to compare." action={{ href: '/onboarding', label: 'Continue setup →' }} />;
  }

  const hasWallet = Boolean(session.wallet) && hasHelius();
  const sync = hasWallet ? await lastSync(session.pid) : null;
  const firstSync = hasWallet && !sync;
  const stale = hasWallet && sync != null && Date.now() - new Date(sync.at).getTime() > RESYNC_AFTER_MS;

  const [dnaResult, marketsResult, callsResult] = await Promise.allSettled([
    firstSync ? Promise.resolve(null) : computeDna(session.pid, profile, hasWallet),
    profile.watchlist.length && hasCoinGecko() ? getMarketsByIds(profile.watchlist.map((w) => w.coinId)) : Promise.resolve(null),
    listCalls(session.pid),
  ]);
  const ledger = callsResult.status === 'fulfilled' ? ledgerStats(callsResult.value) : null;
  const dna: Dna | null = dnaResult.status === 'fulfilled' ? dnaResult.value : null;
  const markets: Sourced<CgMarket[]> | null = marketsResult.status === 'fulfilled' ? marketsResult.value : null;
  if (dnaResult.status === 'rejected') console.error('[mirror] dna', dnaResult.reason);

  return (
    <>
      <header className={s.head}>
        <div className="kicker">Your Mirror · {session.wallet ? 'Wallet connected' : 'Guest'}</div>
        <h1 className="display chrome reflect">Your Mirror.</h1>
      </header>

      <div className={s.grid}>
        {firstSync ? (
          <DnaSkeleton><WalletSync first /></DnaSkeleton>
        ) : dna ? (
          <DnaMirror dna={dna} syncing={stale ? <WalletSync first={false} /> : null} />
        ) : (
          <section className={`glass ${s.card}`} role="alert">
            <div className="kicker">Your Crypto DNA</div>
            <p className={s.note}>We couldn’t calculate your Crypto DNA just now. Refresh the page to try again.</p>
          </section>
        )}

        <section className={`glass ${s.card}`}>
          <div className={s.row}><div className="kicker">Watchlist</div><span className="pill">24H · 7D</span></div>
          {profile.watchlist.length === 0 ? (
            <div className={s.emptyInline}>
              <p>Your watchlist is empty. Add the coins you follow and your Mirror tracks each one.</p>
              <Link href="/onboarding" className="btn btn-ghost">Add coins</Link>
            </div>
          ) : !markets ? (
            <div className={s.emptyInline} role="alert">
              <p>Live prices are unavailable right now. Your {profile.watchlist.length} coins are saved and will show here once market data is back.</p>
            </div>
          ) : (
            <>
              <table className={s.table}>
                <thead><tr><th>ASSET</th><th>PRICE</th><th>24H</th><th>7D</th></tr></thead>
                <tbody>
                  {profile.watchlist.map((w) => {
                    const m = markets.data.find((x) => x.id === w.coinId);
                    return (
                      <tr key={w.coinId}>
                        <td>
                          <div className={s.coin}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {m?.image ? <img src={m.image} alt="" width={28} height={28} /> : null}
                            {m ? m.symbol.toUpperCase() : w.coinId}
                          </div>
                        </td>
                        <td className="mono">{fmtUsd(m?.current_price)}</td>
                        <Pct v={m?.price_change_percentage_24h} />
                        <Pct v={m?.price_change_percentage_7d_in_currency} />
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="src">{sourceLine(markets)} · WHY: ON YOUR WATCHLIST</div>
            </>
          )}
        </section>

        <section className={`glass ${s.card}`}>
          <div className={s.row}><div className="kicker">Conviction Ledger</div><Link href="/ledger" className="src">LEDGER →</Link></div>
          {!ledger ? (
            <p className={s.note} role="alert">Your calls couldn’t be loaded just now. They’re safe; refresh to try again.</p>
          ) : ledger.resolved > 0 ? (
            <>
              <div className={s.ledgerRow}>
                <div className={`${s.big} chrome reflect-soft`}>{ledger.beat}<span className={s.of}>/{ledger.resolved}</span></div>
                <div className={s.bigLabel}>calls beat<br />their benchmark</div>
              </div>
              <div className="src">{ledger.open} OPEN · {ledger.hits}/{ledger.resolved} TARGETS HIT · WHY: YOUR LOCKED CALLS</div>
            </>
          ) : (
            <div className={s.emptyInline}>
              <p>{ledger.open ? `${ledger.open} ${ledger.open === 1 ? 'call is' : 'calls are'} open. Your accuracy appears when the first one reaches its deadline.` : 'Make a call on any coin. The price is locked, nobody can edit it, and it’s scored against a benchmark when time is up.'}</p>
              <Link href="/ledger" className="btn btn-ghost">{ledger.open ? 'See my calls' : 'Make a call'}</Link>
            </div>
          )}
        </section>

        <section className={`glass ${s.card}`}>
          <PreviewForm />
          <p className={s.hint}>
            Put what you said next to any public Solana wallet, for example a fund, a builder or a friend. The right side of the mirror is read live from that wallet’s last 90 days.
          </p>
        </section>
      </div>
    </>
  );
}

function Pct({ v }: { v: number | null | undefined }) {
  const cls = v == null ? '' : v >= 0 ? 'up' : 'down';
  return <td className={`mono ${cls}`}>{fmtPct(v)}</td>;
}
