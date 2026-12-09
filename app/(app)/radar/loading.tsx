import s from './radar.module.css';

export default function Loading() {
  return (
    <div aria-busy="true">
      <header className={s.head}>
        <div>
          <div className="kicker">Market Radar</div>
          <h1 className="display chrome reflect">What’s moving <span className="serif holo">now.</span></h1>
        </div>
      </header>
      <section className={`glass ${s.global}`}>
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ width: 120, height: 44 }} />)}
      </section>
      <div className={s.grid}>
        {[0, 1].map((c) => (
          <section key={c} className={`glass ${s.card}`}>
            <div className="skeleton" style={{ width: 200, height: 14 }} />
            {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton" style={{ height: 40 }} />)}
          </section>
        ))}
      </div>
    </div>
  );
}
