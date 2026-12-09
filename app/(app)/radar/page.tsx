import type { Metadata } from 'next';
import Link from 'next/link';
import { MomentumList } from '@/components/MomentumList';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { loadProfileData, type ProfileData } from '@/lib/profile';
import { coinCategories } from '@/lib/mapping';
import { categoryMomentum, type MomentumResult } from '@/lib/momentum';
import {
  getGlobal, getSolanaTrendingPools, getTrending, hasCoinGecko, sourceLine,
  type CgGlobal, type CgPoolsResponse, type CgTrending, type Sourced,
} from '@/lib/coingecko';
import { INTERESTS, interestLabel } from '@/lib/taxonomy';
import { fmtAge, fmtCompactUsd, fmtPct, fmtUsd } from '@/lib/format';
import s from './radar.module.css';

export const metadata: Metadata = { title: 'Radar — Market Mirror' };
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const BUBBLE_COUNT = 3;
const NEW_POOL_HOURS = 72;

export default async function RadarPage() {
  if (!hasCoinGecko()) {
    return <Offline />;
  }

  const session = await readSession();
  const profileP: Promise<ProfileData | null> = session && hasSupabase()
    ? loadProfileData(session.pid).then((p) => (p.interests.length ? p : null)).catch(() => null)
    : Promise.resolve(null);

  const [globalR, momentumR, trendingR, poolsR, profile] = await Promise.all([
    getGlobal().then(ok, fail<Sourced<CgGlobal>>),
    categoryMomentum().then(ok, fail<MomentumResult>),
    getTrending().then(ok, fail<Sourced<CgTrending>>),
    getSolanaTrendingPools().then(ok, fail<Sourced<CgPoolsResponse>>),
    profileP,
  ]);

  const followed = new Set(profile?.interests.map((i) => i.categoryId) ?? []);
  const watch = new Set(profile?.watchlist.map((w) => w.coinId) ?? []);
  const tracked = new Set<string>(INTERESTS.map((i) => i.categoryId));

  // which tracked categories each trending coin belongs to
  let trendingCats = new Map<string, string[]>();
  if (trendingR.ok && hasSupabase()) {
    trendingCats = await coinCategories(trendingR.v.data.coins.map((c) => c.item.id)).catch(() => new Map());
  }

  const now = new Date();
  const dateLine = now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <>
      <header className={s.head}>
        <div>
          <div className="kicker">Market Radar · {dateLine}</div>
          <h1 className="display chrome reflect">What’s moving <span className="serif holo">{profile ? 'for you.' : 'now.'}</span></h1>
        </div>
        {globalR.ok && <span className="pill"><span className="dot" />{sourceLine(globalR.v).replace('COINGECKO /global · ', 'COINGECKO · ')}</span>}
      </header>

      {/* market-wide context */}
      <section className={`glass ${s.global}`} aria-label="Global market">
        {globalR.ok ? (
          <>
            <Stat k="GLOBAL MCAP" v={fmtCompactUsd(globalR.v.data.data.total_market_cap.usd)} />
            <Stat k="MCAP · 24H" v={fmtPct(globalR.v.data.data.market_cap_change_percentage_24h_usd)} cls={globalR.v.data.data.market_cap_change_percentage_24h_usd >= 0 ? 'up' : 'down'} />
            <Stat k="VOLUME · 24H" v={fmtCompactUsd(globalR.v.data.data.total_volume.usd)} />
            <Stat k="BTC DOMINANCE" v={`${globalR.v.data.data.market_cap_percentage.btc.toFixed(1)}%`} />
            <Stat k="SOL DOMINANCE" v={globalR.v.data.data.market_cap_percentage.sol != null ? `${globalR.v.data.data.market_cap_percentage.sol.toFixed(2)}%` : '—'} />
            <div className={`src ${s.globalSrc}`}>{sourceLine(globalR.v)}</div>
          </>
        ) : (
          <p className={s.err} role="alert">Global market data is unavailable right now.</p>
        )}
      </section>

      <div className={s.grid}>
        {/* category momentum */}
        <section className={`glass ${s.card}`} aria-labelledby="momentum-title">
          <div className={s.row}>
            <div className="kicker" id="momentum-title">Category momentum · 7D</div>
            <span className="pill">M = 0.4R + 0.3V + 0.3B</span>
          </div>
          {!momentumR.ok ? (
            <p className={s.err} role="alert">Category data is unavailable right now. Try again in a minute.</p>
          ) : (
            <MomentumBlock m={momentumR.v} profile={profile} followed={followed} />
          )}
        </section>

        {/* trending coins */}
        <section className={`glass ${s.card}`} aria-labelledby="trending-title">
          <div className={s.row}>
            <div className="kicker" id="trending-title">Trending on CoinGecko</div>
            <span className="pill">24H</span>
          </div>
          {!trendingR.ok ? (
            <p className={s.err} role="alert">Trending coins are unavailable right now.</p>
          ) : (
            <>
              {profile && (() => {
                const n = trendingR.v.data.coins.filter((c) => watch.has(c.item.id) || (trendingCats.get(c.item.id) ?? []).some((x) => followed.has(x))).length;
                return <p className={s.summary}><b>{n}</b> of {trendingR.v.data.coins.length} trending coins are in your world.</p>;
              })()}
              <ul className={s.trending}>
                {trendingR.v.data.coins.slice(0, 12).map(({ item }) => {
                  const ch = item.data?.price_change_percentage_24h?.usd;
                  const cats = (trendingCats.get(item.id) ?? []).filter((c) => tracked.has(c));
                  const inFollowed = cats.find((c) => followed.has(c));
                  const tag = !profile ? (cats[0] ? interestLabel(cats[0]).toUpperCase() : null)
                    : watch.has(item.id) ? 'ON YOUR WATCHLIST'
                    : inFollowed ? `${interestLabel(inFollowed).toUpperCase()} · YOU FOLLOW`
                    : cats[0] ? `${interestLabel(cats[0]).toUpperCase()} · OUTSIDE YOUR BUBBLE` : null;
                  const mine = profile && (watch.has(item.id) || inFollowed);
                  return (
                    <li key={item.id} className={s.coinRow}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.small || item.thumb} alt="" width={30} height={30} />
                      <div className={s.coinName}>
                        <span>{item.name} <span className={s.sym}>{item.symbol.toUpperCase()}</span></span>
                        {tag && <span className={`src ${mine ? s.tagYou : ''}`}>{tag}</span>}
                      </div>
                      <span className="mono">{item.data?.price != null ? fmtUsd(item.data.price) : '—'}</span>
                      <span className={`delta ${ch == null ? '' : ch >= 0 ? 'up' : 'down'}`}>{fmtPct(ch)}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="src">{sourceLine(trendingR.v)} · RANKED BY COINGECKO SEARCH ACTIVITY</div>
            </>
          )}
        </section>
      </div>

      {/* Solana pools */}
      <section className={`glass ${s.card} ${s.pools}`} aria-labelledby="pools-title">
        <div className={s.row}>
          <div className="kicker" id="pools-title">Emerging on Solana · trending pools</div>
          <span className="pill">ONCHAIN · 24H</span>
        </div>
        {!poolsR.ok ? (
          <p className={s.err} role="alert">Solana pool data is unavailable right now.</p>
        ) : poolsR.v.data.data.length === 0 ? (
          <p className={s.err}>No trending pools right now.</p>
        ) : (
          <Pools data={poolsR.v} />
        )}
      </section>
    </>
  );
}

function MomentumBlock({ m, profile, followed }: { m: MomentumResult; profile: ProfileData | null; followed: Set<string> }) {
  const total = m.rows.length;
  const vNote = m.vSince
    ? `V COMPARES WITH OUR SNAPSHOT FROM ${new Date(m.vSince).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toUpperCase()}`
    : 'V IS BUILDING HISTORY (NEEDS A SNAPSHOT ≥ 24 H OLD), SO M = (0.4R + 0.3B) / 0.7 FOR NOW';
  const foot = (
    <div className={`src ${s.foot}`}>
      COINGECKO /coins/categories + /coins/markets?category= (TOP 50) · {vNote}
      {m.stale ? ' · LAST SNAPSHOT' : ''}
      {m.failed.length ? ` · ${m.failed.length} CATEGORIES UNAVAILABLE` : ''}
      <br />HOVER OR FOCUS A ROW FOR ITS R, V AND B
    </div>
  );

  if (!profile) {
    return (
      <>
        <p className={s.summary}>All ten categories Market Mirror tracks, ranked. <Link href="/onboarding">Build your Mirror</Link> to split them into what’s yours and what’s outside your bubble.</p>
        <MomentumList rows={m.rows} total={total} why={() => 'WHY: TRACKED CATEGORY'} />
        {foot}
      </>
    );
  }

  const mine = m.rows.filter((r) => followed.has(r.categoryId));
  const bubble = m.rows.filter((r) => !followed.has(r.categoryId)).slice(0, BUBBLE_COUNT);
  const best = mine[0];

  return (
    <>
      {best && (
        <p className={s.summary}>
          <b>{best.label}</b> is the strongest category you follow this week, #{best.rank} of {total}.
        </p>
      )}
      <h3 className={s.sub}><span className={s.youDot} />For you</h3>
      <MomentumList rows={mine} total={total} followed={followed} why={(r) => `WHY: YOU FOLLOW ${r.label.toUpperCase()}`} />
      {bubble.length > 0 && (
        <>
          <h3 className={s.sub}>Outside your bubble</h3>
          <MomentumList rows={bubble} total={total} why={(r) => `WHY: YOU DON’T FOLLOW ${r.label.toUpperCase()} · TOP ${BUBBLE_COUNT} YOU DON’T FOLLOW`} />
        </>
      )}
      {foot}
    </>
  );
}

function Pools({ data }: { data: Sourced<CgPoolsResponse> }) {
  const inc = new Map((data.data.included ?? []).map((i) => [i.id, i]));
  return (
    <>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr><th>POOL</th><th>DEX</th><th>24H</th><th>VOLUME 24H</th><th>LIQUIDITY</th><th>AGE</th></tr>
          </thead>
          <tbody>
            {data.data.data.slice(0, 10).map((p) => {
              const a = p.attributes;
              const token = inc.get(p.relationships?.base_token?.data.id ?? '');
              const dex = inc.get(p.relationships?.dex?.data.id ?? '');
              const ch = a.price_change_percentage.h24 != null ? Number(a.price_change_percentage.h24) : null;
              const ageH = a.pool_created_at ? (Date.now() - new Date(a.pool_created_at).getTime()) / 3.6e6 : null;
              return (
                <tr key={p.id}>
                  <td>
                    <div className={s.pool}>
                      {token?.attributes.image_url
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={token.attributes.image_url} alt="" width={26} height={26} />
                        : <span className={s.noImg} />}
                      <span>{a.name}</span>
                      {ageH != null && ageH < NEW_POOL_HOURS && <span className={s.newTag}>NEW</span>}
                    </div>
                  </td>
                  <td className={s.dex}>{dex?.attributes.name ?? p.relationships?.dex?.data.id ?? '—'}</td>
                  <td><span className={`delta ${ch == null ? '' : ch >= 0 ? 'up' : 'down'}`}>{fmtPct(ch)}</span></td>
                  <td className="mono">{fmtCompactUsd(a.volume_usd.h24 != null ? Number(a.volume_usd.h24) : null)}</td>
                  <td className="mono">{fmtCompactUsd(a.reserve_in_usd != null ? Number(a.reserve_in_usd) : null)}</td>
                  <td className="mono">{fmtAge(a.pool_created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="src">{sourceLine(data)} · /onchain/networks/solana/trending_pools · NEW = CREATED IN THE LAST {NEW_POOL_HOURS} H · NOT INVESTMENT ADVICE</div>
    </>
  );
}

function Stat({ k, v, cls = '' }: { k: string; v: string; cls?: string }) {
  return (
    <div className={s.stat}>
      <div className={`${s.v} ${cls}`}>{v}</div>
      <div className={s.k}>{k}</div>
    </div>
  );
}

function Offline() {
  return (
    <section className={`glass ${s.card}`} role="alert">
      <div className="kicker">Market Radar</div>
      <p className={s.err}>Market data isn’t connected right now.</p>
    </section>
  );
}

type Result<T> = { ok: true; v: T } | { ok: false };
function ok<T>(v: T): Result<T> { return { ok: true, v }; }
function fail<T>(e: unknown): Result<T> { console.error('[radar]', e); return { ok: false }; }
