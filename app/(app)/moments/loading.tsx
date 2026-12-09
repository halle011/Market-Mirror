import s from './moments.module.css';

export default function Loading() {
  return (
    <div aria-busy="true">
      <header className={s.head}>
        <div className="kicker">Mirror Moments</div>
        <h1 className="display chrome reflect">Share the <span className="serif holo">reflection.</span></h1>
      </header>
      <div className={s.list}>
        {[0, 1, 2].map((i) => (
          <section key={i} className={`glass ${s.card}`}>
            <div className={s.top}>
              <div className="skeleton" style={{ width: 200, height: 40 }} />
              <div className="skeleton" style={{ height: 40 }} />
            </div>
            <div className={`skeleton ${s.frame}`} />
          </section>
        ))}
      </div>
    </div>
  );
}
