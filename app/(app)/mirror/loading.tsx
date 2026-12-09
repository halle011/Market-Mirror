import { DnaSkeleton } from '@/components/DnaMirror';
import s from './mirror.module.css';

export default function Loading() {
  return (
    <div aria-busy="true">
      <header className={s.head}>
        <div className="kicker">Your Mirror</div>
        <h1 className="display chrome reflect">Your Mirror.</h1>
      </header>
      <div className={s.grid}>
        <DnaSkeleton />
        <section className={`glass ${s.card}`}>
          <div className="skeleton" style={{ width: 120, height: 14 }} />
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 40 }} />)}
        </section>
      </div>
    </div>
  );
}
