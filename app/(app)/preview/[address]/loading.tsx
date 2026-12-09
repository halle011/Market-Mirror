import { DnaSkeleton } from '@/components/DnaMirror';
import s from './preview.module.css';

export default function Loading() {
  return (
    <>
      <header className={s.head}>
        <div className="kicker">Wallet preview · read-only</div>
        <h1 className="display chrome reflect">A wallet, <span className="serif holo">mirrored.</span></h1>
        <p className={s.note}>Reading the last 90 days of Solana activity and mapping each token to its CoinGecko categories…</p>
      </header>
      <div className={s.grid}>
        <DnaSkeleton kicker="This wallet’s Crypto DNA" />
        <aside className={`glass ${s.side}`}><div className="skeleton" style={{ height: 48, borderRadius: 999 }} /></aside>
      </div>
    </>
  );
}
