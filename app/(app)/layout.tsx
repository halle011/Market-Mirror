import { AppNav } from '@/components/AppNav';
import { WalletProviders } from '@/components/WalletProviders';
import { readSession } from '@/lib/session';
import s from './shell.module.css';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  return (
    <WalletProviders>
      <AppNav wallet={session?.wallet ?? null} />
      <main className={s.wrap}>{children}</main>
    </WalletProviders>
  );
}
