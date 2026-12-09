import Link from 'next/link';
import { LogoMark } from '@/components/Logo';
import { getCategories, getGlobal, getMarketsByIds, hasCoinGecko } from '@/lib/coingecko';
import { fmtCompactUsd, fmtPct } from '@/lib/format';
import s from './page.module.css';

export const dynamic = 'force-dynamic';

/** The market side of the hero mirror: three live numbers from CoinGecko, "—" if unavailable. */
async function marketStats() {
  const empty = { mcap: '—', ai: '—', aiUp: true, sol: '—', solUp: true, source: '' };
  if (!hasCoinGecko()) return empty;
  const [g, c, m] = await Promise.allSettled([getGlobal(), getCategories(), getMarketsByIds(['solana'])]);
  const out = { ...empty };
  const parts: string[] = [];
  if (g.status === 'fulfilled') {
    out.mcap = fmtCompactUsd(g.value.data.data.total_market_cap.usd);
    parts.push('/global');
  }
  if (c.status === 'fulfilled') {
    const ai = c.value.data.find((x) => x.id === 'artificial-intelligence');
    if (ai?.market_cap_change_24h != null) {
      out.ai = fmtPct(ai.market_cap_change_24h);
      out.aiUp = ai.market_cap_change_24h >= 0;
    }
    parts.push('/coins/categories');
  }
  if (m.status === 'fulfilled') {
    const sol = m.value.data[0]?.price_change_percentage_24h;
    if (sol != null) {
      out.sol = fmtPct(sol);
      out.solUp = sol >= 0;
    }
    parts.push('/coins/markets');
  }
  out.source = parts.length ? `COINGECKO ${parts.join(' · ')} · LIVE` : '';
  return out;
}

// The mirrored market curve from design/landing.html. The right half is the same path flipped.
const CURVE = 'M0 150 C60 140 90 160 140 128 S230 100 270 118 S360 70 410 84 S500 40 560 52 L620 46';
const AREA = `${CURVE} L620 210 L0 210Z`;

export default async function Landing() {
  const m = await marketStats();
  return (
    <>
      <nav className="nav">
        <Link href="/" className="brand" aria-label="Market Mirror home">
          <LogoMark />
          Market Mirror
        </Link>
        <div className="spacer" />
        <div className={s.navLinks}>
          <a className="tab" href="#how">How it works</a>
          <Link className="tab" href="/radar">Radar</Link>
          <Link className="tab" href="/ledger">Ledger</Link>
        </div>
        <Link className={`btn btn-chrome ${s.navCta}`} href="/onboarding">
          <span className={s.ctaLong}>Discover your Mirror →</span>
          <span className={s.ctaShort}>Start →</span>
        </Link>
      </nav>

      <main>
        <section className={s.hero}>
          <div className={`pill ${s.livePill}`}>
            <span className="dot" />
            LIVE · COINGECKO × SOLANA
          </div>
          <h1 className={`display ${s.title}`}>
            <span className="chrome">See the market.</span>
            <span className={`${s.line2} reflect`}>
              <span className="chrome">Understand</span>{' '}
              <span className={`serif holo ${s.accent}`}>yourself.</span>
            </span>
          </h1>
          <p className={s.lead}>
            CoinGecko knows the market. Market Mirror knows your relationship with it: what you hold, what you follow,
            what you called, and how it all played out.
          </p>
          <div className={s.ctas}>
            <Link className="btn btn-chrome" href="/onboarding">Discover your Mirror →</Link>
            <Link className="btn btn-ghost" href="/onboarding?guest=1">Explore without a wallet</Link>
          </div>
        </section>

        <section className={`${s.split} glass reflect-soft`} aria-label="The market and you, side by side">
          <div className={s.side}>
            <div className="kicker">The market</div>
            <h3 className="chrome">What&apos;s happening</h3>
            <div className={s.stats}>
              <Stat v={m.mcap} k="GLOBAL MCAP" />
              <Stat v={m.ai} k="AI · 24H" vClass={m.ai === '—' ? '' : m.aiUp ? 'up' : 'down'} />
              <Stat v={m.sol} k="SOL · 24H" vClass={m.sol === '—' ? '' : m.solUp ? 'up' : 'down'} />
            </div>
            {m.source && <div className={`src ${s.src}`}>{m.source}</div>}
          </div>
          <div className={`${s.side} ${s.you}`}>
            <div className="kicker">You</div>
            <h3 className="holo">How it relates to you</h3>
            <div className={s.stats}>
              <Stat v="DeFi Explorer" k="YOUR CRYPTO DNA" vClass="holo" />
              <Stat v="4 / 6" k="CALLS BEAT BENCHMARK" />
            </div>
          </div>
          <svg className={s.chart} viewBox="0 0 1240 210" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="mm-l-sg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e4e7eb" stopOpacity=".22" />
                <stop offset="1" stopColor="#e4e7eb" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="mm-l-hg" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#7cf3ff" />
                <stop offset=".5" stopColor="#9e8bff" />
                <stop offset="1" stopColor="#ff8ad6" />
              </linearGradient>
              <linearGradient id="mm-l-hgf" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#9e8bff" stopOpacity=".25" />
                <stop offset="1" stopColor="#9e8bff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={CURVE} fill="none" stroke="#e4e7eb" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            <path d={AREA} fill="url(#mm-l-sg)" />
            <g transform="translate(1240 0) scale(-1 1)">
              <path d={AREA} fill="url(#mm-l-hgf)" />
              <path d={CURVE} fill="none" stroke="url(#mm-l-hg)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" className={s.holoLine} />
            </g>
          </svg>
          <div className={s.seam} />
          <div className={s.seamLabel}>MIRROR</div>
        </section>

        <section id="how" className={s.qs}>
          <Question n="01 · IDENTITY" title="Who am I in crypto?">
            Your wallet shows what you do. Your interests show what you care about. Your Mirror puts both side by side.
          </Question>
          <Question n="02 · INTELLIGENCE" title="What matters to me?">
            Live CoinGecko data, filtered through your Mirror. Every insight shows the numbers and the time window behind it.
          </Question>
          <Question n="03 · MEMORY" title="Was I right?">
            Record a call, lock the price, set a benchmark. Your accuracy builds over time, and nobody can edit it.
          </Question>
        </section>
      </main>
    </>
  );
}

function Stat({ v, k, vClass = '' }: { v: string; k: string; vClass?: string }) {
  return (
    <div className={s.stat}>
      <div className={`${s.v} ${vClass}`}>{v}</div>
      <div className={s.k}>{k}</div>
    </div>
  );
}

function Question({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className={`${s.q} glass`}>
      <div className={s.n}>{n}</div>
      <h4 className="chrome">{title}</h4>
      <p>{children}</p>
    </div>
  );
}
