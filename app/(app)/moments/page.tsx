import type { Metadata } from 'next';
import { EmptyState } from '@/components/EmptyState';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { buildCard, isUnavailable, type CardData, type CardKind, type Unavailable } from '@/lib/cards';
import { MomentCard } from './MomentCard';
import s from './moments.module.css';

export const metadata: Metadata = { title: 'Moments — Market Mirror' };
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const META: Record<CardKind, { title: string; accent: string; why: string }> = {
  dna: { title: 'My Crypto', accent: 'DNA', why: 'What you said next to what your wallet did, with the archetype it adds up to.' },
  call: { title: 'My best', accent: 'call', why: 'Your strongest scored call from the Ledger, against its benchmark, with your record.' },
  move: { title: 'Biggest', accent: 'move', why: 'The largest 7-day move among the coins on your watchlist, from CoinGecko.' },
};

function altText(d: CardData): string {
  if (d.kind === 'dna') return `Mirror Card: my Crypto DNA${d.archetype ? `, ${d.archetype}` : ''}. ${d.line}`;
  if (d.kind === 'call') return `Mirror Card: ${d.sentence}. ${d.asset} ${d.assetReturn.toFixed(1)}% vs ${d.bench} ${d.benchReturn.toFixed(1)}%.`;
  return `Mirror Card: ${d.headline}`;
}

export default async function MomentsPage() {
  if (!hasSupabase()) {
    return <EmptyState tone="error" kicker="Not connected" title="Moments are" accent="offline." body="The database isn’t connected, so there’s nothing to share yet." />;
  }
  const session = await readSession();
  if (!session) {
    return <EmptyState kicker="Mirror Moments" title="Nothing to" accent="share yet." body="Build your Mirror first. Then your Crypto DNA, best call and biggest watchlist move become cards you can post." action={{ href: '/onboarding', label: 'Build my Mirror →' }} />;
  }

  const kinds: CardKind[] = ['dna', 'call', 'move'];
  const results = await Promise.allSettled(kinds.map((k) => buildCard(session.pid, session.wallet, k)));

  return (
    <>
      <header className={s.head}>
        <div className="kicker">Mirror Moments · 1200 × 675 PNG</div>
        <h1 className="display chrome reflect">Share the <span className="serif holo">reflection.</span></h1>
        <p className={s.lede}>Each card is made from your own data and says where it came from. Download it, or create a link that shows a frozen copy, ready for X or Telegram.</p>
      </header>
      <div className={s.list}>
        {kinds.map((k, i) => {
          const r = results[i];
          const failed: Unavailable = { reason: 'This card couldn’t be prepared just now. Refresh to try again.', action: { href: '/moments', label: 'Try again' } };
          const data = r.status === 'fulfilled' ? r.value : failed;
          if (r.status === 'rejected') console.error('[moments]', k, r.reason);
          return (
            <MomentCard key={k} kind={k} {...META[k]}
              alt={isUnavailable(data) ? '' : altText(data)}
              unavailable={isUnavailable(data) ? data : null} />
          );
        })}
      </div>
    </>
  );
}
