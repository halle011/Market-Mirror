'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { INTERESTS, MAX_WATCHLIST, PARTICIPATION_TYPES } from '@/lib/taxonomy';
import { WalletSignIn, shortAddress } from '@/components/WalletSignIn';
import type { SearchResult } from '@/app/api/search/route';
import { saveOnboarding } from './actions';
import s from './onboarding.module.css';

export type PickedCoin = { id: string; name: string; symbol: string; thumb: string };

const STEPS = [
  { kicker: 'Step 1 of 4 · You said', title: 'How do you take', accent: 'part?' },
  { kicker: 'Step 2 of 4 · You said', title: 'What do you', accent: 'care about?' },
  { kicker: 'Step 3 of 4 · You said', title: 'What are you', accent: 'watching?' },
  { kicker: 'Step 4 of 4 · Your wallet', title: 'Now show us your', accent: 'wallet.' },
];

export function Onboarding({
  initial, wallet,
}: {
  initial: { types: string[]; interests: string[]; watchlist: PickedCoin[] };
  wallet: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [types, setTypes] = useState<string[]>(initial.types);
  const [interests, setInterests] = useState<string[]>(initial.interests);
  const [watchlist, setWatchlist] = useState<PickedCoin[]>(initial.watchlist);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const next = () => {
    setSaveError(null);
    if (step < 2) return setStep(step + 1);
    if (step === 2) {
      startSaving(async () => {
        const r = await saveOnboarding({ types, interests, watchlist: watchlist.map((c) => c.id) });
        if (r.ok) setStep(3);
        else setSaveError(r.error);
      });
    }
  };

  const canContinue = step === 1 ? interests.length > 0 : true;
  const meta = STEPS[step];

  return (
    <main className={s.wrap}>
      <div className={s.progress} aria-hidden="true">
        {STEPS.map((_, i) => <span key={i} className={i <= step ? s.segOn : s.seg} />)}
      </div>

      <div className="kicker">{meta.kicker}</div>
      <h1 ref={headingRef} tabIndex={-1} className={`display chrome ${s.title}`}>
        {meta.title} <span className="serif holo">{meta.accent}</span>
      </h1>

      {step === 0 && (
        <>
          <p className={s.sub}>Pick any that fit. This is what you <b>say</b> about yourself; later your Mirror puts it next to what your wallet <b>does</b>.</p>
          <div className={s.chips} role="group" aria-label="How you take part">
            {PARTICIPATION_TYPES.map((t) => (
              <button key={t.id} type="button" className={s.chip} aria-pressed={types.includes(t.id)} onClick={() => toggle(types, setTypes, t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <p className={s.sub}>Pick at least one. Each maps to a CoinGecko category, so your Radar and benchmarks follow what you chose.</p>
          <div className={s.chips} role="group" aria-label="Interests">
            {INTERESTS.map((i) => (
              <button key={i.categoryId} type="button" className={s.chip} aria-pressed={interests.includes(i.categoryId)}
                onClick={() => toggle(interests, setInterests, i.categoryId)}>
                {i.label}
              </button>
            ))}
          </div>
        </>
      )}

      {step === 2 && <WatchlistStep watchlist={watchlist} setWatchlist={setWatchlist} />}

      {step === 3 && (
        <div className={s.walletGrid}>
          <section className={`glass ${s.option}`}>
            <div className="kicker">Recommended</div>
            <h2 className={s.optTitle}>Connect a Solana wallet</h2>
            <p className={s.optBody}>
              Your Mirror compares what you said with what your wallet actually did over the last 90 days.
              You sign a short message to prove it’s yours. It is <b>not a transaction</b>: no fees, no access to your funds.
            </p>
            {wallet ? (
              <div className={s.signedIn}>
                <span className="pill"><span className="dot" />SIGNED IN · {shortAddress(wallet)}</span>
                <button type="button" className={`btn ${s.holoBtn}`} onClick={() => router.push('/mirror')}>Open my Mirror →</button>
              </div>
            ) : (
              <WalletSignIn wallet={null} variant="cta" onSignedIn={() => router.push('/mirror')} />
            )}
          </section>
          <section className={`glass ${s.option}`}>
            <div className="kicker">No wallet needed</div>
            <h2 className={s.optTitle}>Continue as a guest</h2>
            <p className={s.optBody}>
              Radar, watchlist and the Conviction Ledger all work without a wallet. You can connect one later and keep everything you’ve set up.
            </p>
            <button type="button" className="btn btn-ghost" onClick={() => router.push('/mirror')}>Continue as guest</button>
          </section>
        </div>
      )}

      {saveError && <p className={s.error} role="alert">{saveError}</p>}

      {step < 3 && (
        <div className={s.actions}>
          {step > 0 ? <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>← Back</button> : <span />}
          <button type="button" className="btn btn-chrome" onClick={next} disabled={!canContinue || saving}>
            {saving ? 'Saving…' : step === 2 ? (watchlist.length ? 'Save and continue →' : 'Skip and continue →') : 'Continue →'}
          </button>
        </div>
      )}
      {step === 3 && (
        <div className={s.actions}>
          <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
          <span />
        </div>
      )}
    </main>
  );
}

function WatchlistStep({ watchlist, setWatchlist }: { watchlist: PickedCoin[]; setWatchlist: (w: PickedCoin[]) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');
  const [source, setSource] = useState('');

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    const ctrl = new AbortController();
    setStatus('loading');
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? 'Search failed.');
        setResults(body.results);
        setSource(body.source ?? '');
        setStatus('idle');
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setError((e as Error).message);
        setStatus('error');
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const full = watchlist.length >= MAX_WATCHLIST;
  const add = (c: SearchResult) => {
    if (full || watchlist.some((w) => w.id === c.id)) return;
    setWatchlist([...watchlist, { id: c.id, name: c.name, symbol: c.symbol, thumb: c.thumb }]);
  };

  return (
    <>
      <p className={s.sub}>Optional. Search any coin on CoinGecko and add up to {MAX_WATCHLIST}. Your Mirror tracks each one against its category.</p>

      {watchlist.length > 0 && (
        <ul className={s.picked} aria-label="Your watchlist">
          {watchlist.map((c) => (
            <li key={c.id} className={s.pickedChip}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.thumb ? <img src={c.thumb} alt="" width={20} height={20} /> : null}
              <span>{c.symbol || c.name}</span>
              <button type="button" aria-label={`Remove ${c.name}`} onClick={() => setWatchlist(watchlist.filter((w) => w.id !== c.id))}>×</button>
            </li>
          ))}
        </ul>
      )}

      <div className={`glass ${s.searchBox}`}>
        <input
          className={s.search}
          type="search"
          placeholder={full ? `Watchlist full (${MAX_WATCHLIST})` : 'Search coins, e.g. Jupiter, SOL, Render'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={full}
          aria-label="Search coins"
          autoComplete="off"
        />
        <div className={s.results} aria-live="polite">
          {status === 'loading' && [0, 1, 2].map((i) => <div key={i} className={`skeleton ${s.resultSkel}`} />)}
          {status === 'error' && (
            <p className={s.searchMsg}>{error} You can skip this step and add coins later.</p>
          )}
          {status === 'idle' && q.trim().length >= 2 && results.length === 0 && (
            <p className={s.searchMsg}>No coins match “{q.trim()}”.</p>
          )}
          {status === 'idle' && results.map((c) => {
            const added = watchlist.some((w) => w.id === c.id);
            return (
              <button key={c.id} type="button" className={s.result} onClick={() => add(c)} disabled={added || full}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.thumb} alt="" width={28} height={28} />
                <span className={s.rName}>{c.name}</span>
                <span className="mono">{c.symbol}</span>
                <span className={s.rRank}>{c.rank ? `#${c.rank}` : ''}</span>
                <span className={s.rAdd}>{added ? 'Added' : '+ Add'}</span>
              </button>
            );
          })}
          {status === 'idle' && results.length > 0 && source && <div className="src">{source}</div>}
        </div>
      </div>
    </>
  );
}
