import type { Metadata } from 'next';
import Link from 'next/link';
import { LogoMark } from '@/components/Logo';
import { WalletProviders } from '@/components/WalletProviders';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { loadProfileData } from '@/lib/profile';
import { getMarketsByIds, hasCoinGecko } from '@/lib/coingecko';
import { Onboarding, type PickedCoin } from './Onboarding';

export const metadata: Metadata = { title: 'Build your Mirror — Market Mirror' };
export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const session = await readSession();

  // returning visitors start from what they already told us
  let initial = { types: [] as string[], interests: [] as string[], watchlist: [] as PickedCoin[] };
  if (session && hasSupabase()) {
    try {
      const p = await loadProfileData(session.pid);
      let coins: PickedCoin[] = p.watchlist.map((w) => ({ id: w.coinId, name: w.coinId, symbol: '', thumb: '' }));
      if (coins.length && hasCoinGecko()) {
        const m = await getMarketsByIds(coins.map((c) => c.id)).catch(() => null);
        if (m) {
          coins = coins.map((c) => {
            const hit = m.data.find((x) => x.id === c.id);
            return hit ? { id: c.id, name: hit.name, symbol: hit.symbol.toUpperCase(), thumb: hit.image } : c;
          });
        }
      }
      initial = { types: p.types, interests: p.interests.map((i) => i.categoryId), watchlist: coins };
    } catch (e) {
      console.error('[onboarding] could not load profile', e);
    }
  }

  return (
    <WalletProviders>
      <nav className="nav">
        <Link href="/" className="brand" aria-label="Market Mirror home">
          <LogoMark />
          Market Mirror
        </Link>
        <div className="spacer" />
      </nav>
      <Onboarding initial={initial} wallet={session?.wallet ?? null} />
    </WalletProviders>
  );
}
