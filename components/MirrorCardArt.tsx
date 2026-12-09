/* The Mirror Card artwork, rendered to PNG by next/og (Satori): inline styles only, flex layout only.
   Same rule as the site: chrome/silver = the market, holo = me. */
import type { CallCard, CardData, DnaCard, MoveCard } from '@/lib/cards';

export const CARD_W = 1200;
export const CARD_H = 675;

const C = {
  bg: '#050507',
  ink: '#f4f5f7',
  ink2: '#b9bec7',
  ink3: '#6f7580',
  line: 'rgba(255,255,255,0.10)',
  up: '#5cf2b0',
  down: '#ff6b81',
  chrome: 'linear-gradient(180deg, #ffffff 0%, #e4e7eb 30%, #8d939c 52%, #eef0f3 68%, #a3a9b2 100%)',
  chromeH: 'linear-gradient(90deg, #8d939c, #ffffff 30%, #b9bec7 55%, #ffffff 80%, #8d939c)',
  holo: 'linear-gradient(100deg, #7cf3ff 0%, #9e8bff 42%, #ff8ad6 78%, #ffcf8a 100%)',
};
const display = { fontFamily: 'Inter Tight', fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 0.95 } as const;
const mono = { fontFamily: 'JetBrains Mono', fontWeight: 500 } as const;
const serif = { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontWeight: 400 } as const;
const gradText = (g: string) => ({ backgroundImage: g, backgroundClip: 'text', color: 'transparent' }) as const;
const pct = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`;

export function MirrorCardArt({ data, site }: { data: CardData; site: string }) {
  return (
    <div
      style={{
        width: CARD_W, height: CARD_H, display: 'flex', flexDirection: 'column', padding: '48px 60px 40px',
        backgroundColor: C.bg, color: C.ink, fontFamily: 'Inter Tight', fontWeight: 500,
        backgroundImage:
          'radial-gradient(circle at 50% 0%, rgba(190,200,255,0.16), rgba(5,5,7,0) 55%), radial-gradient(circle at 100% 25%, rgba(158,139,255,0.10), rgba(5,5,7,0) 45%)',
      }}
    >
      <Header kicker={data.kind === 'dna' ? 'MY CRYPTO DNA' : data.kind === 'call' ? data.title : 'MY WATCHLIST · 7 DAYS'} />
      <div style={{ display: 'flex', flex: 1, marginTop: 30 }}>
        {data.kind === 'dna' ? <Dna d={data} /> : data.kind === 'call' ? <Call d={data} /> : <Move d={data} />}
      </div>
      <Footer source={data.source} site={site} />
    </div>
  );
}

function Header({ kicker }: { kicker: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <svg width="44" height="44" viewBox="0 0 40 40">
          <rect x="1" y="1" width="38" height="38" rx="11" fill="#0c0c11" stroke="rgba(255,255,255,.2)" />
          <path d="M9 20V7l11 9 11-9v13" fill="none" stroke="#e8eaee" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M9 20v13l11-9 11 9V20" fill="none" stroke="#9e8bff" strokeOpacity="0.55" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
          <line x1="5" y1="20" x2="35" y2="20" stroke="#fff" strokeOpacity=".5" strokeWidth=".8" />
        </svg>
        <div style={{ display: 'flex', fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>Market Mirror</div>
      </div>
      <div style={{ display: 'flex', ...mono, fontSize: 15, letterSpacing: '0.2em', color: C.ink2, padding: '9px 16px', borderRadius: 999, border: `1px solid ${C.line}`, backgroundColor: 'rgba(255,255,255,0.04)' }}>
        {kicker}
      </div>
    </div>
  );
}

function Footer({ source, site }: { source: string; site: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 30, borderTop: `1px solid ${C.line}`, paddingTop: 18 }}>
      <div style={{ display: 'flex', ...mono, fontSize: 13, color: C.ink3, letterSpacing: '0.04em', maxWidth: 820, lineHeight: 1.5 }}>{source}</div>
      <div style={{ display: 'flex', ...mono, fontSize: 15, color: C.ink2 }}>{site}</div>
    </div>
  );
}

function Dna({ d }: { d: DnaCard }) {
  return (
    <div style={{ display: 'flex', width: '100%', gap: 48 }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: 480, justifyContent: 'center' }}>
        <div style={{ display: 'flex', ...mono, fontSize: 14, letterSpacing: '0.2em', color: C.ink3 }}>ARCHETYPE · A LABEL FROM MY DATA</div>
        <div style={{ display: 'flex', ...display, fontSize: d.archetype && d.archetype.length > 18 ? 68 : 80, marginTop: 18, ...gradText(C.holo), paddingBottom: 8 }}>
          {d.archetype ?? 'Still forming'}
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: C.ink2, marginTop: 22, lineHeight: 1.4 }}>{d.line}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 24 }}>
        <div style={{ display: 'flex', ...mono, fontSize: 15, letterSpacing: '0.18em', color: C.ink3 }}>
          <div style={{ display: 'flex', width: 220, justifyContent: 'flex-end' }}>I SAID ◂</div>
          <div style={{ display: 'flex', width: 132 }} />
          <div style={{ display: 'flex', width: 220 }}>{d.wallet ? '▸ MY WALLET' : '▸ NO WALLET YET'}</div>
        </div>
        {d.rows.map((r) => (
          <div key={r.label} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', width: 220, height: 24, justifyContent: 'flex-end', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12 }}>
              <div style={{ display: 'flex', width: `${Math.max(3, r.declared * 100)}%`, height: 24, borderRadius: 12, backgroundImage: C.chromeH }} />
            </div>
            <div style={{ display: 'flex', width: 132, justifyContent: 'center', fontSize: 21, color: C.ink, fontWeight: 500 }}>{r.label}</div>
            <div style={{ display: 'flex', width: 220, height: 24, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12 }}>
              {d.wallet && r.observed != null && r.observed > 0 ? (
                <div style={{ display: 'flex', width: `${Math.max(3, r.observed * 100)}%`, height: 24, borderRadius: 12, backgroundImage: C.holo }} />
              ) : (
                <div style={{ display: 'flex' }} />
              )}
            </div>
          </div>
        ))}
        {/* the glowing seam: what I said, reflected against what I did */}
        <div style={{ display: 'flex', height: 2, width: '100%', backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))' }} />
      </div>
    </div>
  );
}

function Call({ d }: { d: CallCard }) {
  const max = Math.max(Math.abs(d.assetReturn), Math.abs(d.benchReturn), 1);
  return (
    <div style={{ display: 'flex', width: '100%', gap: 56 }}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', ...mono, fontSize: 14, letterSpacing: '0.2em', color: C.ink3 }}>
          LOCKED {d.lockedOn} · SCORED {d.scoredOn}
        </div>
        <div style={{ display: 'flex', ...display, fontSize: 60, marginTop: 18, ...gradText(C.chrome), lineHeight: 1.02, paddingBottom: 6 }}>“{d.sentence}”</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 26 }}>
          <Badge ok={d.hit} text={d.hit ? 'TARGET HIT' : 'TARGET MISSED'} />
          <Badge ok={d.beat} text={d.beat ? `BEAT ${d.bench}` : `DIDN’T BEAT ${d.bench}`} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 32 }}>
          <Lane label={d.asset} v={d.assetReturn} max={max} holo />
          <Lane label={d.bench} v={d.benchReturn} max={max} />
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', width: 260, justifyContent: 'center', alignItems: 'flex-start', borderLeft: `1px solid ${C.line}`, paddingLeft: 44 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', ...display, fontSize: 120, ...gradText(C.chrome) }}>{d.record.beat}</div>
          <div style={{ display: 'flex', ...display, fontSize: 64, color: C.ink3, paddingBottom: 8 }}>/{d.record.resolved}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 22, color: C.ink2, marginTop: 10, lineHeight: 1.3 }}>
          of my calls beat their benchmark
        </div>
      </div>
    </div>
  );
}

function Badge({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div style={{ display: 'flex', ...mono, fontSize: 15, fontWeight: 500, padding: '7px 13px', borderRadius: 8, color: ok ? C.up : C.down, backgroundColor: ok ? 'rgba(92,242,176,0.12)' : 'rgba(255,107,129,0.12)' }}>
      {text}
    </div>
  );
}

function Lane({ label, v, max, holo = false }: { label: string; v: number; max: number; holo?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, ...mono, fontSize: 20 }}>
      <div style={{ display: 'flex', width: 90 }}>{label}</div>
      <div style={{ display: 'flex', flex: 1, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', width: `${Math.max(2, (Math.abs(v) / max) * 100)}%`, height: 14, borderRadius: 7, backgroundImage: holo ? C.holo : C.chromeH }} />
      </div>
      <div style={{ display: 'flex', width: 110, justifyContent: 'flex-end', color: v >= 0 ? C.up : C.down }}>{pct(v)}</div>
    </div>
  );
}

function Move({ d }: { d: MoveCard }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 28 }}>
        <div style={{ display: 'flex', ...display, fontSize: 190, ...gradText(C.chrome), paddingBottom: 8 }}>{pct(d.change7d)}</div>
        <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 34 }}>
          <div style={{ display: 'flex', ...display, fontSize: 52 }}>{d.symbol}</div>
          <div style={{ display: 'flex', fontSize: 22, color: C.ink3, marginTop: 4 }}>{d.name} · 7 days</div>
        </div>
      </div>
      <div style={{ display: 'flex', height: 2, width: '100%', marginTop: 6, backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)' }} />
      <div style={{ display: 'flex', ...serif, fontSize: 52, marginTop: 30, ...gradText(C.holo), paddingBottom: 6 }}>{d.headline}</div>
    </div>
  );
}
