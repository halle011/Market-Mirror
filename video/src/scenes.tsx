import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { C, fonts, gradText, sec } from './theme';
import { BrowserFrame, Caption, Headline, Kicker, Logo, Pill, Pop, Spot, clamp, ease, useIn } from './components';
import data from '../public/shots/data.json';
import sizes from '../public/shots/sizes.json';

const S = sizes as unknown as Record<string, [number, number]>;
const shot = (name: string) => ({ src: `shots/${name}.png`, imgW: S[`${name}.png`][0], imgH: S[`${name}.png`][1] });

// ── 1 · Cold open ───────────────────────────────────────────────────────────
export const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [6, 48], [0, 1], { ...clamp, easing: ease });
  const logoUp = interpolate(f, [150, 190], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Pop at={8} kind="long" volume={0.4} />
      <Pop at={60} kind="bubble" />
      <Pop at={110} kind="bubble" volume={0.5} />
      <Pop at={196} kind="light" volume={0.45} />
      <div style={{ position: 'absolute', top: 210 - logoUp * 60, opacity: 1 - logoUp * 0.0 }}>
        <Logo size={150 - logoUp * 40} draw={draw} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, marginTop: 160, opacity: interpolate(f, [140, 160], [1, 0], clamp) }}>
        <Line delay={58} text="CoinGecko knows the market." grad={C.chrome} />
        <Line delay={108} text="Market Mirror knows you." grad={C.holo} serif />
      </div>
      <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, marginTop: 120, opacity: interpolate(f, [192, 210], [0, 1], clamp) }}>
        <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 150, letterSpacing: '-0.05em', ...gradText(C.chrome) }}>Market Mirror</div>
        <Kicker>See the market · Understand yourself</Kicker>
      </div>
    </AbsoluteFill>
  );
};
const Line: React.FC<{ delay: number; text: string; grad: string; serif?: boolean }> = ({ delay, text, grad, serif }) => {
  const p = useIn(delay);
  return (
    <div
      style={{
        fontFamily: serif ? fonts.serif : fonts.display, fontStyle: serif ? 'italic' : 'normal', fontWeight: serif ? 400 : 800,
        fontSize: serif ? 112 : 96, letterSpacing: serif ? '-0.01em' : '-0.045em', opacity: p, transform: `translateY(${(1 - p) * 30}px)`,
        ...gradText(grad), paddingRight: 10,
      }}
    >
      {text}
    </div>
  );
};

// ── 2 · The problem ─────────────────────────────────────────────────────────
export const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const lines = [
    { t: 'You say you’re a long-term holder.', who: 'YOU SAID', grad: C.chrome, d: 15 },
    { t: 'Your wallet trades memecoins every week.', who: 'WALLET', grad: C.holo, d: 95 },
    { t: 'No app shows you the gap.', who: '', grad: C.chrome, d: 185 },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: 'center', paddingLeft: 180 }}>
      {lines.map((l) => <Pop key={l.d} at={l.d} kind={l.d === 185 ? 'long' : 'dry'} volume={0.45} />)}
      <Kicker style={{ marginBottom: 40, opacity: interpolate(f, [0, 15], [0, 1], clamp) }}>The problem</Kicker>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
        {lines.map((l) => {
          const p = useInLocal(f, l.d);
          return (
            <div key={l.t} style={{ display: 'flex', alignItems: 'center', gap: 30, opacity: p, transform: `translateX(${(1 - p) * -60}px)` }}>
              <div style={{ width: 170, fontFamily: fonts.mono, fontSize: 20, letterSpacing: '0.2em', color: l.who === 'WALLET' ? C.violet : C.ink3 }}>{l.who}</div>
              <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 76, letterSpacing: '-0.04em', whiteSpace: 'nowrap', ...gradText(l.grad), paddingRight: 8 }}>{l.t}</div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 70, marginLeft: 200, fontSize: 34, color: C.ink2, opacity: useInLocal(f, 250) }}>
        Plenty of market data. Very little self-knowledge.
      </div>
    </AbsoluteFill>
  );
};
// a plain (non-hook) eased 0→1 so it can be used in a loop
const useInLocal = (f: number, d: number) => interpolate(f, [d, d + 22], [0, 1], { ...clamp, easing: ease });

// ── 3 · Landing ─────────────────────────────────────────────────────────────
export const Landing: React.FC = () => {
  const f = useCurrentFrame();
  const p = useIn(4, 20);
  const pan = interpolate(f, [120, 330], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <Pop at={6} kind="light" />
      <Pop at={40} kind="bubble" volume={0.35} />
      <div style={{ marginTop: 70, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Pill delay={40}><span style={{ width: 10, height: 10, borderRadius: 5, background: C.up, boxShadow: `0 0 12px ${C.up}` }} />LIVE · COINGECKO + SOLANA</Pill>
      </div>
      <div style={{ marginTop: 34, transform: `translateY(${(1 - p) * 300}px) scale(${0.9 + p * 0.1})`, opacity: p }}>
        <BrowserFrame {...shot('landing-full')} width={1440} height={800} pan={pan} />
      </div>
    </AbsoluteFill>
  );
};

// ── 4 · Onboarding ──────────────────────────────────────────────────────────
export const Onboarding: React.FC = () => {
  const f = useCurrentFrame();
  const steps = [
    { name: 'onb-1', label: '1 · How you take part', at: 0 },
    { name: 'onb-2', label: '2 · What you care about', at: 170 },
    { name: 'onb-3', label: '3 · What you watch', at: 340 },
  ];
  return (
    <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', padding: '0 110px', gap: 70 }}>
      {steps.map((s) => <Pop key={s.at} at={s.at + 10} kind="bubble" volume={0.4} />)}
      <Pop at={430} kind="dry" volume={0.4} />
      <div style={{ width: 560, flexShrink: 0 }}>
        <Caption step="Onboarding · 2 minutes" title="Tell it who" accent="you are." body="Participation types, interests and a watchlist searched live on CoinGecko. Each interest maps to a real CoinGecko category." />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 40 }}>
          {steps.map((s) => {
            const on = f >= s.at;
            return (
              <div key={s.name} style={{ fontFamily: fonts.mono, fontSize: 22, letterSpacing: '0.08em', color: on ? C.ink : C.ink3, display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ width: 12, height: 12, borderRadius: 6, background: on ? C.holo : 'rgba(255,255,255,0.12)' }} />
                {s.label}
              </div>
            );
          })}
          <div style={{ marginTop: 18 }}><Pill delay={430} holo>WALLET OPTIONAL · GUESTS WELCOME</Pill></div>
        </div>
      </div>
      <div style={{ position: 'relative', width: 1140, height: 712 }}>
        {steps.map((s, i) => {
          const local = f - s.at;
          const next = steps[i + 1];
          const inP = interpolate(local, [0, 20], [0, 1], { ...clamp, easing: ease });
          const outP = next ? interpolate(f - next.at, [0, 20], [0, 1], { ...clamp, easing: ease }) : 0;
          if (local < 0) return null;
          return (
            <div key={s.name} style={{ position: 'absolute', inset: 0, opacity: inP * (1 - outP), transform: `translateX(${(1 - inP) * 120 - outP * 120}px)` }}>
              <BrowserFrame {...shot(s.name)} width={1140} height={712} url="market-mirror-seven.vercel.app/onboarding" />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── 5 · Sign-in ─────────────────────────────────────────────────────────────
export const SignIn: React.FC = () => {
  const f = useCurrentFrame();
  const msg = data.signMessage.replace(/\nNonce: .*/, '\nNonce: ••••••••••••••').replace(/\nIssued At: .*/, '');
  const chars = Math.floor(interpolate(f, [30, 190], [0, msg.length], clamp));
  const card = useIn(8, 20);
  return (
    <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', padding: '0 120px', gap: 90 }}>
      <Pop at={10} kind="light" />
      <Pop at={200} kind="bubble" />
      <Pop at={225} kind="bubble" />
      <Pop at={250} kind="bubble" />
      <div style={{ width: 640 }}>
        <Caption step="Solana sign-in" title="Prove it’s you." accent="Sign nothing risky." body="Phantom, Solflare or Backpack sign a readable message. The server verifies the ed25519 signature and starts an httpOnly session." />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 40 }}>
          <Pill delay={200} holo>A MESSAGE, NOT A TRANSACTION</Pill>
          <Pill delay={225}>NO FEES · NO FUND ACCESS</Pill>
          <Pill delay={250}>GUEST PROFILE MERGES IN</Pill>
        </div>
      </div>
      <div
        style={{
          flex: 1, borderRadius: 26, padding: '40px 46px', background: 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.015))',
          border: `1px solid ${C.line2}`, boxShadow: '0 50px 120px -40px rgba(0,0,0,.9), 0 0 80px -30px rgba(158,139,255,.5)',
          opacity: card, transform: `translateY(${(1 - card) * 60}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 }}>
          <Kicker>Signature request</Kicker>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: C.holo, boxShadow: '0 0 30px rgba(158,139,255,0.6)' }} />
        </div>
        <pre style={{ fontFamily: fonts.mono, fontSize: 23, lineHeight: 1.6, color: C.ink, whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0, minHeight: 390 }}>
          {msg.slice(0, chars)}
          <span style={{ opacity: f % 30 < 15 ? 1 : 0, color: C.violet }}>▍</span>
        </pre>
        <div style={{ display: 'flex', gap: 14, marginTop: 20, opacity: interpolate(f, [190, 205], [0, 1], clamp) }}>
          <div style={{ flex: 1, height: 58, borderRadius: 999, border: `1px solid ${C.line2}`, display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: 22, color: C.ink2 }}>Cancel</div>
          <div style={{ flex: 1, height: 58, borderRadius: 999, background: C.chromeH, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 22, color: '#0b0b0f' }}>Sign message</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 6 · Crypto DNA ──────────────────────────────────────────────────────────
type DnaRow = { label: string; said: number; saidText: string; wallet: number; walletText: string };
const dnaRows: DnaRow[] = data.dna.rows.map((r) => {
  const said = r.cells[0].includes('picked') ? 1 : r.cells[0].includes('watched') ? 0.5 : 0;
  const m = r.cells[2].match(/(\d+) transactions, (\d+)%/);
  return {
    label: r.cells[1].replace(/(PICKED|\d+ WATCHED).*$/, '').trim(),
    said,
    saidText: r.cells[0].replace('You said: ', '').toUpperCase(),
    wallet: m ? Number(m[2]) / 100 : 0,
    walletText: m ? `${m[1]} TXS · ${m[2]}%` : '',
  };
});

export const Dna: React.FC = () => {
  const f = useCurrentFrame();
  const chartIn = useIn(10, 20);
  const nameIn = useIn(250, 16);
  const toShot = interpolate(f, [620, 660], [0, 1], { ...clamp, easing: ease });
  const gapChars = Math.floor(interpolate(f, [380, 520], [0, (data.dna.gap ?? '').length], clamp));
  return (
    <AbsoluteFill>
      <Pop at={12} kind="light" />
      {dnaRows.map((_, i) => <Pop key={`l${i}`} at={70 + i * 12} kind="dry" volume={0.28} />)}
      {dnaRows.map((_, i) => <Pop key={`r${i}`} at={160 + i * 12} kind="bubble" volume={0.28} />)}
      <Pop at={250} kind="long" volume={0.5} />
      <Pop at={630} kind="light" />

      {/* the animated mirror, drawn from the live preview's numbers */}
      <AbsoluteFill style={{ opacity: 1 - toShot, transform: `scale(${1 - toShot * 0.06})`, padding: '70px 120px', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <Kicker>Crypto DNA · what you say vs what a wallet does</Kicker>
            <div
              style={{
                fontFamily: fonts.display, fontWeight: 800, fontSize: 112, letterSpacing: '-0.05em', marginTop: 20, ...gradText(C.holo),
                opacity: nameIn, transform: `translateY(${(1 - nameIn) * 30}px)`, paddingBottom: 6,
              }}
            >
              {data.dna.archetype}
            </div>
          </div>
          <Pill delay={250}>A LABEL FROM DATA · NOT A PERSONALITY</Pill>
        </div>

        <div style={{ marginTop: 46, opacity: chartIn, display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', fontFamily: fonts.mono, fontSize: 21, letterSpacing: '0.2em', color: C.ink3 }}>
            <div style={{ width: 680, textAlign: 'right' }}>YOU SAID ◂</div>
            <div style={{ width: 320 }} />
            <div style={{ width: 680, color: C.violet }}>▸ THIS WALLET · 90 DAYS · HELIUS</div>
          </div>
          {dnaRows.map((r, i) => {
            const l = interpolate(f, [70 + i * 12, 100 + i * 12], [0, 1], { ...clamp, easing: ease });
            const rr = interpolate(f, [160 + i * 12, 200 + i * 12], [0, 1], { ...clamp, easing: ease });
            return (
              <div key={r.label} style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ width: 680, height: 26, borderRadius: 13, background: 'rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'flex-end' }}>
                  <div style={{ width: `${Math.max(2, r.said * 100) * l}%`, height: 26, borderRadius: 13, background: C.chromeH }} />
                </div>
                <div style={{ width: 320, textAlign: 'center' }}>
                  <div style={{ fontSize: 30, fontWeight: 600 }}>{r.label}</div>
                  <div style={{ fontFamily: fonts.mono, fontSize: 15, color: C.ink3, letterSpacing: '0.1em', marginTop: 2 }}>{r.saidText} · {r.walletText}</div>
                </div>
                <div style={{ width: 680, height: 26, borderRadius: 13, background: 'rgba(255,255,255,0.05)' }}>
                  <div style={{ width: `${Math.max(2, r.wallet * 100) * rr}%`, height: 26, borderRadius: 13, background: C.holo, boxShadow: rr > 0.5 ? '0 0 24px rgba(158,139,255,0.45)' : 'none' }} />
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 44, padding: '24px 30px', borderRadius: 18, border: `1px dashed ${C.line2}`, background: 'rgba(255,255,255,0.03)',
            fontSize: 30, lineHeight: 1.45, color: C.ink, opacity: interpolate(f, [370, 385], [0, 1], clamp), minHeight: 110,
          }}
        >
          {(data.dna.gap ?? '').slice(0, gapChars)}
        </div>
      </AbsoluteFill>

      {/* then the real screen */}
      <AbsoluteFill style={{ opacity: toShot, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 70 }}>
        <div style={{ width: 520, transform: `translateX(${(1 - toShot) * -60}px)` }}>
          <Caption step="The real screen" title="Mirror" accent="any wallet." body="Your declared side against any public Solana wallet, read live and never stored. Sign in to mirror your own." delay={640} width={520} />
        </div>
        <div style={{ transform: `translateY(${(1 - toShot) * 60}px)` }}>
          <BrowserFrame {...shot('preview-full')} width={1120} height={860} pan={interpolate(f, [700, 880], [0, 0.55], { ...clamp, easing: ease })} url="market-mirror-seven.vercel.app/preview/gtag…WNdd" />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── 7 · Radar ───────────────────────────────────────────────────────────────
export const Radar: React.FC = () => {
  const f = useCurrentFrame();
  const terms = [
    { k: 'R', w: '0.4', d: 'market-cap-weighted 7d return', at: 40 },
    { k: 'V', w: '0.3', d: '24h volume vs our own snapshot', at: 75 },
    { k: 'B', w: '0.3', d: 'share of top 50 coins up 7d', at: 110 },
  ];
  const toShot = interpolate(f, [230, 270], [0, 1], { ...clamp, easing: ease });
  const pan = interpolate(f, [300, 560], [0, 0.42], { ...clamp, easing: ease });
  const hover = interpolate(f, [580, 610], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <Pop at={12} kind="light" />
      {terms.map((t) => <Pop key={t.k} at={t.at} kind="bubble" volume={0.4} />)}
      <Pop at={240} kind="light" />
      <Pop at={330} kind="dry" volume={0.4} />
      <Pop at={420} kind="dry" volume={0.4} />
      <Pop at={590} kind="bubble" volume={0.4} />

      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - toShot }}>
        <Kicker>Market Radar · category momentum, 7 days</Kicker>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 26, marginTop: 40, fontFamily: fonts.display, fontWeight: 800, fontSize: 150, letterSpacing: '-0.04em' }}>
          <span style={gradText(C.chrome)}>M =</span>
          {terms.map((t, i) => {
            const p = useInLocal(f, t.at);
            return (
              <span key={t.k} style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, display: 'inline-block' }}>
                <span style={{ ...gradText(C.chrome), fontSize: 90 }}>{i ? '+ ' : ''}{t.w}</span>
                <span style={gradText(C.holo)}>{t.k}</span>
              </span>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 60, marginTop: 50 }}>
          {terms.map((t) => (
            <div key={t.k} style={{ width: 420, opacity: useInLocal(f, t.at + 10), textAlign: 'center' }}>
              <div style={{ fontFamily: fonts.mono, fontSize: 26, color: C.violet }}>{t.k}</div>
              <div style={{ fontSize: 26, color: C.ink2, marginTop: 8 }}>{t.d}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 60, fontSize: 26, color: C.ink3, opacity: useInLocal(f, 150) }}>Normalised across categories · every component shown on hover</div>
      </AbsoluteFill>

      <AbsoluteFill style={{ opacity: toShot, flexDirection: 'row', alignItems: 'center', padding: '0 110px', gap: 70 }}>
        <div style={{ width: 560 }}>
          <Caption step="Market Radar" title="For you, and" accent="outside your bubble." body="Ranked momentum for the categories you follow, plus the strongest ones you don’t. Trending coins and new Solana pools from CoinGecko onchain." delay={250} width={560} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 34 }}>
            <Pill delay={330}>FOR YOU · {data.radar.momentum[0][1].toUpperCase()} #{data.radar.momentum[0][0].replace('#', '')} OF 10</Pill>
            <Pill delay={420} holo>OUTSIDE YOUR BUBBLE · {data.radar.momentum[4][1].toUpperCase()}</Pill>
          </div>
        </div>
        <div style={{ position: 'relative', width: 1140, height: 800 }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - hover }}>
            <BrowserFrame {...shot('radar-full')} width={1140} height={800} pan={pan} url="market-mirror-seven.vercel.app/radar" />
          </div>
          <div style={{ position: 'absolute', inset: 0, opacity: hover }}>
            <BrowserFrame {...shot('radar-hover')} width={1140} height={800} pan={0.0} url="market-mirror-seven.vercel.app/radar" />
          </div>
          {hover > 0.5 && <Spot x={60} y={470} w={560} h={230} delay={600} label="EVERY ROW SAYS WHY IT'S SHOWN" side="bottom" />}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── 8 · Conviction Ledger ───────────────────────────────────────────────────
export const Ledger: React.FC = () => {
  const f = useCurrentFrame();
  const stamp = useIn(150, 10);
  const toShot = interpolate(f, [330, 370], [0, 1], { ...clamp, easing: ease });
  const count = Math.round(interpolate(f, [470, 520], [0, 2], clamp));
  return (
    <AbsoluteFill>
      <Pop at={12} kind="light" />
      <Pop at={150} kind="long" volume={0.55} />
      <Pop at={215} kind="dry" volume={0.4} />
      <Pop at={265} kind="dry" volume={0.4} />
      <Pop at={340} kind="light" />
      <Pop at={470} kind="bubble" volume={0.4} />
      <Pop at={520} kind="bubble" volume={0.5} />

      <AbsoluteFill style={{ opacity: 1 - toShot, flexDirection: 'row', alignItems: 'center', padding: '0 110px', gap: 70 }}>
        <div style={{ width: 600 }}>
          <Caption step="Conviction Ledger" title="Make a call." accent="Live with it." body="Up, down, or beat a benchmark, by X%, within 7, 14 or 30 days. The server locks both prices from CoinGecko the moment you commit." delay={10} width={600} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 34, alignItems: 'flex-start' }}>
            <Pill delay={215}>A POSTGRES TRIGGER REFUSES ANY EDIT</Pill>
            <Pill delay={265}>SCORED AT THE DEADLINE · /market_chart/range</Pill>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <BrowserFrame {...shot('ledger-form')} width={1100} height={740} url="market-mirror-seven.vercel.app/ledger" />
          <div
            style={{
              position: 'absolute', right: 60, bottom: 70, transform: `rotate(-8deg) scale(${2 - stamp})`, opacity: stamp,
              padding: '18px 30px', borderRadius: 16, border: `4px solid ${C.up}`, color: C.up, fontFamily: fonts.mono, fontWeight: 500, fontSize: 34,
              letterSpacing: '0.12em', background: 'rgba(5,5,7,0.85)', boxShadow: '0 0 60px rgba(92,242,176,0.35)',
            }}
          >
            PRICE LOCKED · /simple/price
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ opacity: toShot, flexDirection: 'row', alignItems: 'center', padding: '0 110px', gap: 70 }}>
        <div style={{ width: 560 }}>
          <Kicker>Your record</Kicker>
          <div style={{ display: 'flex', alignItems: 'flex-end', marginTop: 16 }}>
            <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 260, letterSpacing: '-0.06em', lineHeight: 0.9, ...gradText(C.chrome) }}>{count}</div>
            <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 140, color: C.ink3, paddingBottom: 14 }}>/3</div>
          </div>
          <div style={{ fontSize: 36, color: C.ink2, marginTop: 18 }}>calls beat their benchmark</div>
          <div style={{ fontSize: 22, color: C.ink3, marginTop: 30, lineHeight: 1.5, fontFamily: fonts.mono }}>
            DEMO PROFILE · CALLS BACKDATED, PRICED AND SCORED WITH REAL COINGECKO HISTORY
          </div>
        </div>
        <BrowserFrame {...shot('ledger-full')} width={1100} height={800} pan={interpolate(f, [380, 640], [0, 0.6], { ...clamp, easing: ease })} url="market-mirror-seven.vercel.app/ledger" />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── 9 · Mirror Moments ──────────────────────────────────────────────────────
export const Moments: React.FC = () => {
  const f = useCurrentFrame();
  const cards = [
    { n: 'card-dna', at: 40, x: -560, r: -7 },
    { n: 'card-call', at: 75, x: 0, r: 0 },
    { n: 'card-move', at: 110, x: 560, r: 7 },
  ];
  const spread = interpolate(f, [230, 280], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <Pop at={10} kind="light" />
      {cards.map((c) => <Pop key={c.n} at={c.at} kind="bubble" volume={0.5} />)}
      <Pop at={300} kind="long" volume={0.45} />
      <div style={{ marginTop: 80, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
        <Kicker>Mirror Moments · 1200 × 675 PNG</Kicker>
        <Headline text="Share the" accent="reflection." size={104} delay={6} reflect={false} />
      </div>
      <div style={{ position: 'relative', width: '100%', height: 560, marginTop: 50 }}>
        {cards.map((c, i) => {
          const p = useInLocal(f, c.at);
          const x = c.x * (0.62 + spread * 0.4);
          const lift = i === 1 ? spread * -30 : 0;
          return (
            <div
              key={c.n}
              style={{
                position: 'absolute', left: '50%', top: 40, width: 660, marginLeft: -330 + x,
                transform: `translateY(${(1 - p) * 260 + lift}px) rotate(${c.r * (1 - spread * 0.6)}deg) scale(${i === 1 ? 1 + spread * 0.08 : 1})`,
                opacity: p, zIndex: i === 1 ? 2 : 1, borderRadius: 18, overflow: 'hidden', border: `1px solid ${C.line2}`,
                boxShadow: '0 50px 120px -30px rgba(0,0,0,0.9), 0 0 80px -30px rgba(158,139,255,0.5)',
              }}
            >
              <Img src={staticFile(`shots/${c.n}.png`)} style={{ width: 660, display: 'block' }} />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 10 }}>
        <Pill delay={300}>DOWNLOAD PNG</Pill>
        <Pill delay={315} holo>FROZEN SHARE LINK · RICH PREVIEW ON X + TELEGRAM</Pill>
        <Pill delay={330}>NO WALLET ADDRESS ON THE CARD</Pill>
      </div>
    </AbsoluteFill>
  );
};

// ── 10 · Depth: CoinGecko + Solana ──────────────────────────────────────────
const ENDPOINTS = [
  '/global', '/search/trending', '/coins/categories', '/coins/markets?ids=', '/coins/markets?category=', '/search',
  '/coins/{id}', '/coins/{id}/market_chart/range', '/simple/price', '/coins/list +platform', '/onchain/…/trending_pools', '/onchain/…/tokens/{addr}/info',
];
const SOLANA = ['Wallet Adapter · Wallet Standard', 'ed25519 message signing', 'Helius parsed history', 'Mint → CoinGecko id → category'];

export const Depth: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ padding: '80px 120px', flexDirection: 'row', gap: 70 }}>
      {ENDPOINTS.map((_, i) => (i % 2 === 0 ? <Pop key={i} at={30 + i * 9} kind="dry" volume={0.22} /> : null))}
      {SOLANA.map((_, i) => <Pop key={`s${i}`} at={190 + i * 14} kind="bubble" volume={0.3} />)}
      <Pop at={300} kind="long" volume={0.45} />
      <div style={{ flex: 1 }}>
        <Kicker>Built deep, not decorative</Kicker>
        <Headline text="12 CoinGecko" accent="endpoints." size={92} delay={4} reflect={false} style={{ marginTop: 18 }} />
        <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.25fr 1.25fr', gap: 14, marginTop: 40 }}>
          {ENDPOINTS.map((e, i) => {
            const p = useInLocal(f, 30 + i * 9);
            return (
              <div
                key={e}
                style={{
                  height: 74, borderRadius: 16, border: `1px solid ${C.line2}`, background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', padding: '0 20px',
                  fontFamily: fonts.mono, fontSize: 18, whiteSpace: 'nowrap', color: C.ink, opacity: p, transform: `scale(${0.85 + p * 0.15})`,
                }}
              >
                <span style={gradText(C.chrome)}>{e}</span>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 34, fontSize: 28, color: C.ink2, lineHeight: 1.5, opacity: useInLocal(f, 150) }}>
          Every call is cached, typed and <b style={{ color: C.ink }}>snapshotted into our own history</b>. If CoinGecko is down, the app shows the last snapshot, clearly marked.
        </div>
      </div>
      <div style={{ width: 600, display: 'flex', flexDirection: 'column' }}>
        <Kicker style={{ marginTop: 6 }}>Solana</Kicker>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 26 }}>
          {SOLANA.map((s, i) => {
            const p = useInLocal(f, 190 + i * 14);
            return (
              <div key={s} style={{ height: 72, borderRadius: 16, background: C.holo, color: '#0b0b0f', display: 'flex', alignItems: 'center', padding: '0 24px', fontSize: 25, fontWeight: 600, opacity: p, transform: `translateX(${(1 - p) * 60}px)` }}>
                {s}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 18, marginTop: 30, opacity: useInLocal(f, 280) }}>
          {['mobile-radar', 'mobile-ledger'].map((m) => (
            <div key={m} style={{ width: 170, height: 368, borderRadius: 24, overflow: 'hidden', border: `2px solid ${C.line2}` }}>
              <Img src={staticFile(`shots/${m}.png`)} style={{ width: 170 }} />
            </div>
          ))}
          <div style={{ alignSelf: 'center', fontFamily: fonts.mono, fontSize: 18, color: C.ink3, letterSpacing: '0.1em', lineHeight: 1.6 }}>
            RESPONSIVE<br />TO 375 PX
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 11 · Outro ──────────────────────────────────────────────────────────────
export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [4, 40], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 30 }}>
      <Pop at={6} kind="long" volume={0.45} />
      <Pop at={70} kind="bubble" volume={0.45} />
      <Logo size={130} draw={draw} />
      <Headline text="See the market." accent="Understand yourself." size={110} delay={20} />
      <div style={{ marginTop: 40, opacity: useInLocal(f, 70) }}>
        <Pill holo delay={70} style={{ height: 64, fontSize: 26 }}>market-mirror-seven.vercel.app</Pill>
      </div>
      <Kicker style={{ marginTop: 10, opacity: useInLocal(f, 95) }}>Built for Long Tail · CoinGecko API × Superteam · Consumer Apps</Kicker>
    </AbsoluteFill>
  );
};
