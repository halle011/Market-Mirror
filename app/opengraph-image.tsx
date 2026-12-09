import { ImageResponse } from 'next/og';
import { cardFonts } from '@/lib/ogFonts';

export const runtime = 'edge';
export const alt = 'Market Mirror — See the market. Understand yourself.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The site's own link preview (landing page), in the design language: chrome = the market, holo = you. */
export default async function OgImage() {
  const chrome = 'linear-gradient(180deg, #ffffff 0%, #e4e7eb 30%, #8d939c 52%, #eef0f3 68%, #a3a9b2 100%)';
  const holo = 'linear-gradient(100deg, #7cf3ff 0%, #9e8bff 42%, #ff8ad6 78%, #ffcf8a 100%)';
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: '#050507',
        backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(190,200,255,0.18), rgba(5,5,7,0) 60%)', fontFamily: 'Inter Tight', color: '#f4f5f7' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 40 40">
            <rect x="1" y="1" width="38" height="38" rx="11" fill="#0c0c11" stroke="rgba(255,255,255,.2)" />
            <path d="M9 20V7l11 9 11-9v13" fill="none" stroke="#e8eaee" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M9 20v13l11-9 11 9V20" fill="none" stroke="#9e8bff" strokeOpacity="0.55" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: '-0.02em' }}>Market Mirror</div>
        </div>
        <div style={{ display: 'flex', fontSize: 112, fontWeight: 800, letterSpacing: '-0.05em', marginTop: 40, backgroundImage: chrome, backgroundClip: 'text', color: 'transparent' }}>
          See the market.
        </div>
        <div style={{ display: 'flex', fontSize: 104, fontFamily: 'Instrument Serif', fontStyle: 'italic', marginTop: -6, backgroundImage: holo, backgroundClip: 'text', color: 'transparent', paddingBottom: 10 }}>
          Understand yourself.
        </div>
        <div style={{ display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 20, color: '#6f7580', letterSpacing: '0.18em', marginTop: 34 }}>
          LIVE COINGECKO DATA · SOLANA WALLET · CONVICTION LEDGER
        </div>
      </div>
    ),
    { ...size, fonts: await cardFonts() },
  );
}
