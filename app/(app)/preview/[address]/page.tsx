import type { Metadata } from 'next';
import bs58 from 'bs58';
import { DnaMirror } from '@/components/DnaMirror';
import { EmptyState } from '@/components/EmptyState';
import { PreviewForm } from '@/components/PreviewForm';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { hasHelius } from '@/lib/helius';
import { loadProfileData, type ProfileData } from '@/lib/profile';
import { computePreviewDna } from '@/lib/dna';
import s from './preview.module.css';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export function generateMetadata({ params }: { params: { address: string } }): Metadata {
  return { title: `Wallet ${params.address.slice(0, 4)}…${params.address.slice(-4)} — Market Mirror preview` };
}

function isAddress(a: string) {
  try {
    return bs58.decode(a).length === 32;
  } catch {
    return false;
  }
}

export default async function PreviewPage({ params }: { params: { address: string } }) {
  const address = decodeURIComponent(params.address);
  if (!isAddress(address)) {
    return (
      <div className={s.stack}>
        <EmptyState tone="error" kicker="Wallet preview" title="That's not a Solana" accent="address." body="Check the address and try again." />
        <section className={`glass ${s.side}`}><PreviewForm /></section>
      </div>
    );
  }
  if (!hasSupabase() || !hasHelius()) {
    return <EmptyState tone="error" kicker="Wallet preview" title="Previews are" accent="offline." body="Wallet data isn't connected right now." />;
  }

  // the viewer's own declared side, if they have a Mirror
  const session = await readSession();
  let viewer: ProfileData | null = null;
  if (session) {
    viewer = await loadProfileData(session.pid).catch(() => null);
    if (viewer && !viewer.interests.length) viewer = null;
  }

  let dna: Awaited<ReturnType<typeof computePreviewDna>> | null = null;
  try {
    dna = await computePreviewDna(address, viewer);
  } catch (e) {
    console.error('[preview]', e);
  }

  const short = `${address.slice(0, 4)}…${address.slice(-4)}`;
  const own = session?.wallet === address;

  return (
    <>
      <header className={s.head}>
        <div className="kicker">Wallet preview · read-only</div>
        <h1 className="display chrome reflect">A wallet, <span className="serif holo">mirrored.</span></h1>
        <div className={s.meta}>
          <span className="pill"><span className="dot" />{short}</span>
          <a className="src" href={`https://solscan.io/account/${address}`} target="_blank" rel="noopener noreferrer">VIEW ON SOLSCAN ↗</a>
        </div>
        <p className={s.note}>
          Public on-chain data, read live through Helius and mapped to CoinGecko categories. Nothing is signed and nothing is saved to any profile.
          {own && ' This is your own wallet: your My Mirror page shows the same data.'}
        </p>
      </header>

      <div className={s.grid}>
        {dna ? (
          <DnaMirror
            dna={dna}
            kicker={viewer ? 'You vs this wallet' : 'This wallet’s Crypto DNA'}
            windowLabel={dna.partial ? `LATEST ${dna.txCount} TXS` : '90-DAY WINDOW'}
          />
        ) : (
          <section className={`glass ${s.side}`} role="alert">
            <div className="kicker">This wallet’s Crypto DNA</div>
            <p className={s.note}>We couldn’t read this wallet’s history right now. Wait a minute and refresh the page to try again.</p>
          </section>
        )}
        <aside className={`glass ${s.side}`}>
          <PreviewForm />
          {dna?.partial && (
            <p className={s.note}>This wallet is very active, so the preview reads its latest {dna.txCount} signed transactions (the date range in the source line) rather than the full 90 days.</p>
          )}
          {!viewer && (
            <p className={s.note}>Want the left side of the mirror filled in? <a href="/onboarding">Build your own Mirror</a> (no wallet needed) and come back to compare.</p>
          )}
        </aside>
      </div>
    </>
  );
}
