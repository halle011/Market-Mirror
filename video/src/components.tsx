import React from 'react';
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing, Sequence } from 'remotion';
import { C, fonts, gradText } from './theme';

/** Studio background: soft spotlight from above, faint dot grid, a reflective floor line. */
export const Stage: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: fonts.body, color: C.ink }}>
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(1400px 700px at 50% -160px, rgba(190,200,255,0.14), transparent 70%), radial-gradient(900px 600px at 88% 12%, rgba(158,139,255,0.08), transparent 70%), radial-gradient(800px 500px at 8% 40%, rgba(124,243,255,0.05), transparent 70%)',
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
        maskImage: 'linear-gradient(180deg, black, transparent 75%)',
        WebkitMaskImage: 'linear-gradient(180deg, black, transparent 75%)',
      }}
    />
    {children}
  </AbsoluteFill>
);

/** 0→1 spring that starts at `delay` frames. */
export const useIn = (delay = 0, damping = 18, durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.7 }, durationInFrames });
};

/** Fades a whole scene in and out at its edges. */
export const SceneFade: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 12, dur - 12, dur], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Kicker: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontFamily: fonts.mono, fontSize: 20, letterSpacing: '0.24em', textTransform: 'uppercase', color: C.ink3, ...style }}>{children}</div>
);

/** Big chrome headline with one holo serif accent and a static reflection beneath. */
export const Headline: React.FC<{ text: string; accent?: string; size?: number; delay?: number; style?: React.CSSProperties; reflect?: boolean }> = ({
  text, accent, size = 120, delay = 0, style, reflect = true,
}) => {
  const p = useIn(delay);
  return (
    <div
      style={{
        fontFamily: fonts.display, fontWeight: 800, fontSize: size, letterSpacing: '-0.045em', lineHeight: 0.98,
        opacity: p, transform: `translateY(${(1 - p) * 40}px)`,
        WebkitBoxReflect: reflect ? 'below 4px linear-gradient(transparent 58%, rgba(255,255,255,0.14))' : undefined,
        ...style,
      } as React.CSSProperties}
    >
      <span style={gradText(C.chrome)}>{text}</span>
      {accent && (
        <>
          {' '}
          <span style={{ fontFamily: fonts.serif, fontWeight: 400, fontStyle: 'italic', letterSpacing: '-0.01em', ...gradText(C.holo), paddingRight: 8 }}>{accent}</span>
        </>
      )}
    </div>
  );
};

/** A browser window holding a real screenshot. `pan` scrolls a tall full-page shot from 0 to 1. */
export const BrowserFrame: React.FC<{
  src: string; imgW: number; imgH: number; width: number; height: number; pan?: number; url?: string; style?: React.CSSProperties;
}> = ({ src, imgW, imgH, width, height, pan = 0, url = 'market-mirror-seven.vercel.app', style }) => {
  const bar = 46;
  const viewH = height - bar;
  const scale = width / imgW;
  const shownH = imgH * scale;
  const y = -Math.max(0, shownH - viewH) * pan;
  return (
    <div
      style={{
        width, height, borderRadius: 22, overflow: 'hidden', background: '#0a0a0e',
        border: `1px solid ${C.line2}`,
        boxShadow: '0 60px 140px -40px rgba(0,0,0,0.9), 0 0 0 1px rgba(255,255,255,0.03), 0 30px 120px -60px rgba(158,139,255,0.45)',
        ...style,
      }}
    >
      <div style={{ height: bar, display: 'flex', alignItems: 'center', gap: 9, padding: '0 18px', borderBottom: `1px solid ${C.line}`, background: 'rgba(255,255,255,0.03)' }}>
        {['#ff6b81', '#ffcf8a', '#5cf2b0'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.55 }} />)}
        <div style={{ marginLeft: 18, flex: 1, display: 'flex', justifyContent: 'center' }}>
          <div style={{ fontFamily: fonts.mono, fontSize: 15, color: C.ink2, padding: '6px 18px', borderRadius: 999, background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.line}` }}>
            🔒 {url}
          </div>
        </div>
        <div style={{ width: 66 }} />
      </div>
      <div style={{ height: viewH, overflow: 'hidden', position: 'relative' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', left: 0, top: y, width, height: shownH }} />
      </div>
    </div>
  );
};

/** A highlight ring that pops onto a region of the frame (coordinates in frame pixels). */
export const Spot: React.FC<{ x: number; y: number; w: number; h: number; delay: number; label?: string; side?: 'top' | 'bottom' }> = ({ x, y, w, h, delay, label, side = 'top' }) => {
  const p = useIn(delay, 14);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: p, transform: `scale(${0.92 + p * 0.08})` }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 18, border: '2px solid rgba(158,139,255,0.9)', boxShadow: '0 0 0 6px rgba(158,139,255,0.12), 0 0 60px rgba(158,139,255,0.35)' }} />
      {label && (
        <div
          style={{
            position: 'absolute', left: 0, [side === 'top' ? 'bottom' : 'top']: h + 14, whiteSpace: 'nowrap',
            fontFamily: fonts.mono, fontSize: 18, letterSpacing: '0.12em', color: '#0b0b0f', background: C.holo, padding: '8px 14px', borderRadius: 10,
          } as React.CSSProperties}
        >
          {label}
        </div>
      )}
    </div>
  );
};

/** Caption block used on the left of most scenes. */
export const Caption: React.FC<{ step?: string; title: string; accent?: string; body?: string; delay?: number; width?: number }> = ({
  step, title, accent, body, delay = 0, width = 620,
}) => {
  const a = useIn(delay);
  const b = useIn(delay + 8);
  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', gap: 22 }}>
      {step && <Kicker style={{ opacity: a }}>{step}</Kicker>}
      <Headline text={title} accent={accent} size={84} delay={delay + 3} reflect={false} />
      {body && <div style={{ fontSize: 30, lineHeight: 1.45, color: C.ink2, opacity: b, transform: `translateY(${(1 - b) * 16}px)` }}>{body}</div>}
    </div>
  );
};

export const Pill: React.FC<{ children: React.ReactNode; delay?: number; holo?: boolean; style?: React.CSSProperties }> = ({ children, delay = 0, holo, style }) => {
  const p = useIn(delay, 12);
  return (
    <div
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 10, height: 52, padding: '0 22px', borderRadius: 999,
        fontFamily: fonts.mono, fontSize: 20, letterSpacing: '0.06em',
        color: holo ? '#0b0b0f' : C.ink, background: holo ? C.holo : 'rgba(255,255,255,0.05)', border: holo ? 'none' : `1px solid ${C.line2}`,
        opacity: p, transform: `scale(${0.6 + p * 0.4})`, ...style,
      }}
    >
      {children}
    </div>
  );
};

/** The M over its own reflection: chrome on top (the market), holo below (you). Draws itself in. */
export const Logo: React.FC<{ size?: number; draw?: number }> = ({ size = 120, draw = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <defs>
      <linearGradient id="lg-ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#9aa0a9" /><stop offset="1" stopColor="#eef0f3" /></linearGradient>
      <linearGradient id="lg-hl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7cf3ff" /><stop offset=".5" stopColor="#9e8bff" /><stop offset="1" stopColor="#ff8ad6" /></linearGradient>
      <linearGradient id="lg-fd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id="lg-fm"><rect x="0" y="20" width="40" height="20" fill="url(#lg-fd)" /></mask>
    </defs>
    <rect x="1" y="1" width="38" height="38" rx="11" fill="#0c0c11" stroke="rgba(255,255,255,.18)" />
    <path d="M9 20V7l11 9 11-9v13" fill="none" stroke="url(#lg-ch)" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="60" strokeDashoffset={60 * (1 - draw)} />
    <path d="M9 20v13l11-9 11 9V20" fill="none" stroke="url(#lg-hl)" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" mask="url(#lg-fm)" strokeDasharray="60" strokeDashoffset={60 * (1 - draw)} />
    <line x1="5" y1="20" x2="35" y2="20" stroke="#fff" strokeOpacity={0.5 * draw} strokeWidth=".8" />
  </svg>
);

/** A soft pop at a given frame. Only the downloaded Mixkit pops are used. */
export type PopKind = 'bubble' | 'dry' | 'long' | 'light' | 'soap' | 'click';
const POP_FILE: Record<PopKind, string> = {
  bubble: 'audio/pop-bubble.mp3', dry: 'audio/pop-dry.mp3', long: 'audio/pop-long.mp3',
  light: 'audio/pop-light-whoosh.mp3', soap: 'audio/pop-soap.mp3', click: 'audio/pop-click.mp3',
};
export const Pop: React.FC<{ at: number; kind?: PopKind; volume?: number }> = ({ at, kind = 'bubble', volume = 0.45 }) => (
  <Sequence from={Math.max(0, at)} durationInFrames={45} layout="none">
    <Audio src={staticFile(POP_FILE[kind])} volume={volume} />
  </Sequence>
);

export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
