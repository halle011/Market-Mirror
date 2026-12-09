'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoMark } from './Logo';
import { WalletSignIn } from './WalletSignIn';
import s from './AppNav.module.css';

const TABS = [
  { href: '/mirror', label: 'My Mirror' },
  { href: '/radar', label: 'Radar' },
  { href: '/ledger', label: 'Ledger' },
  { href: '/moments', label: 'Moments' },
];

export function AppNav({ wallet }: { wallet: string | null }) {
  const path = usePathname();
  const tabs = TABS.map((t) => {
    const on = path === t.href || path.startsWith(t.href + '/');
    return (
      <Link key={t.href} href={t.href} className={`tab${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined}>
        {t.label}
      </Link>
    );
  });

  return (
    <>
      <nav className="nav">
        <Link href="/" className="brand" aria-label="Market Mirror home">
          <LogoMark />
          <span className={s.brandText}>Market Mirror</span>
        </Link>
        <div className={`tabs ${s.topTabs}`}>{tabs}</div>
        <div className="spacer" />
        <WalletSignIn wallet={wallet} />
      </nav>
      <nav className={`tabs ${s.bottomBar}`} aria-label="Sections">{tabs}</nav>
    </>
  );
}
