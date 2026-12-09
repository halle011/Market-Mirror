import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LogoMark } from '@/components/Logo';
import { hasSupabase } from '@/lib/supabase';
import { loadSavedCard, shareText } from '@/lib/cards';
import s from './shared.module.css';

export const dynamic = 'force-dynamic';

/** A shared Mirror Card: public, frozen, with X/Telegram link previews (Open Graph + Twitter card). */
async function load(id: string) {
  if (!hasSupabase()) return null;
  return loadSavedCard(id);
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const saved = await load(params.id);
  if (!saved) return { title: 'Market Mirror' };
  const title = saved.data.kind === 'dna' ? 'My Crypto DNA — Market Mirror' : saved.data.kind === 'call' ? 'My call — Market Mirror' : 'My watchlist — Market Mirror';
  const description = shareText(saved.data);
  const image = { url: `/api/card/s/${params.id}`, width: 1200, height: 675, alt: description };
  return {
    title,
    description,
    openGraph: { title, description, images: [image], type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default async function SharedCard({ params }: { params: { id: string } }) {
  const saved = await load(params.id);
  if (!saved) notFound();
  const when = new Date(saved.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <main className={s.wrap}>
      <Link href="/" className="brand"><LogoMark /> Market Mirror</Link>
      <div className={s.frame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/card/s/${params.id}`} alt={shareText(saved.data)} width={1200} height={675} />
      </div>
      <p className="src">A MIRROR CARD · FROZEN ON {when.toUpperCase()} · MADE FROM THE SHARER’S OWN DATA</p>
      <h1 className={`display chrome ${s.title}`}>See the market. <span className="serif holo">Understand yourself.</span></h1>
      <p className={s.body}>Market Mirror puts what you say you care about next to what your wallet actually does, using live CoinGecko data. A wallet is optional.</p>
      <Link href="/onboarding" className="btn btn-chrome">Build your own Mirror →</Link>
    </main>
  );
}
