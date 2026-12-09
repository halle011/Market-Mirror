import Link from 'next/link';
import { LogoMark } from '@/components/Logo';

export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, padding: '40px var(--page-x)', textAlign: 'center' }}>
      <LogoMark />
      <div className="kicker">404 · Nothing here</div>
      <h1 className="display chrome reflect" style={{ fontSize: 'clamp(48px, 8vw, 96px)' }}>
        No <span className="serif holo">reflection.</span>
      </h1>
      <p style={{ color: 'var(--ink2)', maxWidth: 440, lineHeight: 1.55, marginTop: 20 }}>This page doesn’t exist, or the link has expired.</p>
      <Link href="/" className="btn btn-chrome">Back to Market Mirror</Link>
    </main>
  );
}
