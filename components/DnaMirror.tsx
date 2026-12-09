import Link from 'next/link';
import type { Dna, DnaRow } from '@/lib/dna';
import s from './DnaMirror.module.css';

/** The Crypto DNA mirror: what you say (left, chrome) reflected against what a wallet does (right, holo). */
export function DnaMirror({ dna, syncing, kicker = 'Your Crypto DNA', windowLabel = '90-DAY WINDOW' }: {
  dna: Dna; syncing?: React.ReactNode; kicker?: string; windowLabel?: string;
}) {
  const preview = dna.mode === 'preview';
  return (
    <section className={`glass ${s.card}`} aria-labelledby="dna-title">
      <div className={s.row}>
        <div className="kicker" id="dna-title">{kicker}</div>
        <span className="pill">{windowLabel}</span>
      </div>

      {dna.archetype ? (
        <>
          <div className={`display holo ${s.name}`}>{dna.archetype.name}</div>
          <p className={s.archWhy}>{dna.archetype.why}</p>
        </>
      ) : (
        <p className={s.archWhy}>
          {preview ? 'No label yet: this wallet has no activity in the categories Market Mirror tracks during this window.' : 'Pick some interests and your archetype appears here.'}
        </p>
      )}

      <div className={s.chart} role="table" aria-label="What you say compared with what the wallet does">
        <div className={s.head} role="row">
          <span role="columnheader" className={s.headL}>{dna.labels.left}</span>
          <span role="columnheader"><span className="sr-only">Category</span></span>
          <span role="columnheader">{dna.labels.right}</span>
        </div>
        {dna.rows.map((r) => <Row key={r.categoryId} r={r} wallet={dna.wallet} declared={dna.hasDeclared} />)}
        {dna.rows.length === 0 && <p className={s.archWhy}>Nothing to show in this window.</p>}
        {!dna.wallet && (
          <div className={`${s.overlay} ${s.overlayR}`}><span>Connect a wallet to see what you actually do.</span></div>
        )}
        {preview && !dna.hasDeclared && dna.rows.length > 0 && (
          <div className={`${s.overlay} ${s.overlayL}`}>
            <span><Link href="/onboarding">Build your Mirror</Link> to put what you care about here.</span>
          </div>
        )}
      </div>

      {syncing}

      {dna.wallet && dna.gap && (
        <div className={s.why}>
          {dna.gap}
          {dna.untouchedCount > 0 && (
            <> {dna.untouchedCount} of {dna.txCount} transactions touched none of the ten categories tracked here.</>
          )}
          <div className={`src ${s.src}`}>{dna.source}</div>
        </div>
      )}
      {!dna.wallet && (
        <div className={s.why}>
          This side only shows what you said. Signing in with a wallet adds the other half of the mirror.
          <div className={`src ${s.src}`}>{dna.source}</div>
        </div>
      )}
      {dna.hasDeclared && <Link href="/onboarding" className={`src ${s.edit}`}>EDIT WHAT YOU SAID →</Link>}
    </section>
  );
}

function Row({ r, wallet, declared }: { r: DnaRow; wallet: boolean; declared: boolean }) {
  const saidText = r.picked ? 'PICKED' : r.watchCount ? `${r.watchCount} WATCHED` : '—';
  const didText = r.observed == null ? '' : `${Math.round(r.observed * 100)}%`;
  const nums = [declared ? saidText : null, wallet ? didText : null].filter(Boolean).join(' · ');
  return (
    <div className={s.dnaRow} role="row">
      <div className={`${s.track} ${declared ? '' : s.trackOff}`} role="cell" aria-label={declared ? `You said: ${saidText.toLowerCase()}` : 'Nothing declared'}>
        {declared && r.declared > 0 && <div className={s.fillL} style={{ width: `${Math.max(4, r.declared * 100)}%` }} />}
      </div>
      <div className={s.lbl} role="cell">
        {r.label}
        {nums && <span className={s.nums}>{nums}</span>}
      </div>
      <div className={`${s.track} ${wallet ? '' : s.trackOff}`} role="cell"
        aria-label={wallet ? `Wallet: ${r.observedCount} transactions, ${didText}` : 'No wallet connected'}>
        {wallet && r.observed != null && r.observed > 0 && (
          <div className={s.fillR} style={{ width: `${Math.max(4, r.observed * 100)}%` }} />
        )}
      </div>
    </div>
  );
}

export function DnaSkeleton({ children, kicker = 'Your Crypto DNA' }: { children?: React.ReactNode; kicker?: string }) {
  return (
    <section className={`glass ${s.card}`} aria-busy="true">
      <div className={s.row}><div className="kicker">{kicker}</div><span className="pill">90-DAY WINDOW</span></div>
      <div className={`skeleton ${s.skName}`} />
      <div className={s.chart}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={s.dnaRow}>
            <div className={`skeleton ${s.skBar}`} /><div className={`skeleton ${s.skLbl}`} /><div className={`skeleton ${s.skBar}`} />
          </div>
        ))}
      </div>
      {children}
    </section>
  );
}
