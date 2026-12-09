import s from './ledger.module.css';

export default function Loading() {
  return (
    <div aria-busy="true">
      <header className={s.head}>
        <div className="kicker">Conviction Ledger</div>
        <h1 className="display chrome reflect">Your calls, <span className="serif holo">on record.</span></h1>
      </header>
      <div className={s.grid}>
        <div className={s.col}>
          <section className={`glass ${s.card}`}>
            <div className="skeleton" style={{ width: 140, height: 14 }} />
            <div className="skeleton" style={{ width: 220, height: 96 }} />
          </section>
          <section className={`glass ${s.card}`}>
            {[0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
          </section>
        </div>
        <section className={`glass ${s.card}`}>
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 52 }} />)}
        </section>
      </div>
    </div>
  );
}
