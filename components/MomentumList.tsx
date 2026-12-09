import type { MomentumRow } from '@/lib/momentum';
import { fmtPct } from '@/lib/format';
import s from './MomentumList.module.css';

/** Ranked category momentum. Each row reveals its R / V / B components on hover or keyboard focus. */
export function MomentumList({ rows, total, why, followed }: {
  rows: MomentumRow[];
  total: number;
  why: (r: MomentumRow) => string;
  followed?: Set<string>;
}) {
  return (
    <ol className={s.list}>
      {rows.map((r) => {
        const mine = followed?.has(r.categoryId);
        return (
          <li key={r.categoryId} className={s.row} tabIndex={0} aria-describedby={`m-${r.categoryId}`}>
            <div className={s.main}>
              <span className={s.rank}>#{r.rank}</span>
              <span className={s.label}>
                {r.label}
                {mine && <span className={s.you} title="You follow this category" />}
              </span>
              <div className={s.track} aria-hidden="true"><div className={s.fill} style={{ width: `${Math.max(3, r.M * 100)}%` }} /></div>
              <span className={s.score}>{r.R == null ? '—' : Math.round(r.M * 100)}</span>
            </div>
            <div className={s.coins}>
              {r.top.map((c) => (
                <span key={c.id} className={s.coin}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt="" width={16} height={16} />
                  {c.symbol.toUpperCase()}
                  <span className={(c.price_change_percentage_7d_in_currency ?? 0) >= 0 ? 'up' : 'down'}>{fmtPct(c.price_change_percentage_7d_in_currency)}</span>
                </span>
              ))}
            </div>
            <div className={s.detail} id={`m-${r.categoryId}`}>
              <span><b>R</b> {fmtPct(r.R)} <i>mcap-weighted 7d return</i></span>
              <span><b>V</b> {r.V == null ? 'building history' : fmtPct(r.V)} <i>24h volume vs snapshot</i></span>
              <span><b>B</b> {r.B == null ? '—' : `${Math.round(r.B * 100)}% of ${r.counted}`} <i>top coins up 7d</i></span>
            </div>
            <div className={`src ${s.why}`}>{why(r)} · #{r.rank} OF {total}</div>
          </li>
        );
      })}
    </ol>
  );
}
