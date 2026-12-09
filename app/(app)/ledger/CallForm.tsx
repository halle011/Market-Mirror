'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { SearchResult } from '@/app/api/search/route';
import { createCallAction } from './actions';
import s from './ledger.module.css';

export type CoinOption = { id: string; name: string; symbol: string; thumb: string };

const BENCH = [
  { id: 'auto', label: 'Auto', hint: 'SOL for Solana assets, BTC otherwise' },
  { id: 'bitcoin', label: 'BTC', hint: 'Bitcoin' },
  { id: 'solana', label: 'SOL', hint: 'Solana' },
  { id: 'ethereum', label: 'ETH', hint: 'Ethereum' },
];

export function CallForm({ suggestions }: { suggestions: CoinOption[] }) {
  const router = useRouter();
  const [coin, setCoin] = useState<CoinOption | null>(null);
  const [direction, setDirection] = useState<'up' | 'down' | 'outperform'>('up');
  const [target, setTarget] = useState('10');
  const [days, setDays] = useState(14);
  const [bench, setBench] = useState('auto');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [pending, start] = useTransition();

  const benchLabel = bench === 'auto' ? 'its benchmark' : BENCH.find((b) => b.id === bench)!.label;
  const sym = coin?.symbol ?? '…';
  const t = target || '…';
  const sentence =
    direction === 'up' ? `${sym} rises ${t}% or more in ${days} days`
      : direction === 'down' ? `${sym} falls ${t}% or more in ${days} days`
        : `${sym} beats ${benchLabel} by ${t} points or more in ${days} days`;

  const submit = () => {
    setError('');
    setDone('');
    if (!coin) return setError('Pick an asset first.');
    start(async () => {
      const r = await createCallAction({ coinId: coin.id, direction, targetPct: Number(target), deadlineDays: days, benchmarkId: bench });
      if (!r.ok) return setError(r.error);
      setDone(`Locked: ${sentence}.`);
      setCoin(null);
      router.refresh();
    });
  };

  return (
    <div className={s.form}>
      <div>
        <div className={s.label}>1 · ASSET</div>
        {coin ? (
          <div className={s.chosen}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {coin.thumb ? <img src={coin.thumb} alt="" width={24} height={24} /> : null}
            <strong>{coin.symbol}</strong><span>{coin.name}</span>
            <button type="button" className={s.linkBtn} onClick={() => setCoin(null)}>Change</button>
          </div>
        ) : (
          <CoinPicker suggestions={suggestions} onPick={setCoin} />
        )}
      </div>

      <div>
        <div className={s.label}>2 · YOUR CALL</div>
        <div className={s.seg} role="radiogroup" aria-label="Direction">
          {([['up', 'Goes up'], ['down', 'Goes down'], ['outperform', 'Beats benchmark']] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={direction === v} className={direction === v ? s.on : ''} onClick={() => setDirection(v)}>{l}</button>
          ))}
        </div>
      </div>

      <div className={s.twoCol}>
        <label className={s.field}>
          <span className={s.label}>3 · BY AT LEAST</span>
          <span className={s.inputWrap}>
            <input type="number" inputMode="decimal" min={1} max={direction === 'down' ? 95 : 500} step={0.5} value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Target percent" />
            <span className="mono">{direction === 'outperform' ? 'PTS' : '%'}</span>
          </span>
        </label>
        <div className={s.field}>
          <span className={s.label}>4 · WITHIN</span>
          <div className={s.seg} role="radiogroup" aria-label="Deadline">
            {[7, 14, 30].map((d) => (
              <button key={d} type="button" role="radio" aria-checked={days === d} className={days === d ? s.on : ''} onClick={() => setDays(d)}>{d}d</button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className={s.label}>5 · BENCHMARK</div>
        <div className={s.seg} role="radiogroup" aria-label="Benchmark">
          {BENCH.map((b) => (
            <button key={b.id} type="button" role="radio" title={b.hint} aria-checked={bench === b.id} className={bench === b.id ? s.on : ''} onClick={() => setBench(b.id)}>{b.label}</button>
          ))}
        </div>
        <p className={s.small}>Your call is scored against holding this instead. Auto = SOL for Solana assets, BTC for everything else.</p>
      </div>

      <div className={s.preview}>
        <div className={s.label}>YOUR CALL</div>
        <p className={s.sentence}>“{sentence}.”</p>
        <p className={s.small}>The price is locked from CoinGecko the moment you press the button. A locked call can never be edited or deleted.</p>
      </div>

      {error && <p className={s.error} role="alert">{error}</p>}
      {done && <p className={s.ok} role="status">{done}</p>}

      <button type="button" className="btn btn-chrome" onClick={submit} disabled={pending || !coin}>
        {pending ? 'Locking price…' : 'Lock my call'}
      </button>
    </div>
  );
}

function CoinPicker({ suggestions, onPick }: { suggestions: CoinOption[]; onPick: (c: CoinOption) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');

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

  return (
    <div className={s.picker}>
      {suggestions.length > 0 && (
        <div className={s.chips} aria-label="From your watchlist">
          {suggestions.map((c) => (
            <button key={c.id} type="button" className={s.chip} onClick={() => onPick(c)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.thumb ? <img src={c.thumb} alt="" width={18} height={18} /> : null}
              {c.symbol}
            </button>
          ))}
        </div>
      )}
      <input className={s.search} type="search" placeholder="Search any coin, e.g. Jupiter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search coins" autoComplete="off" />
      <div aria-live="polite">
        {status === 'loading' && <div className={`skeleton ${s.resultSkel}`} />}
        {status === 'error' && <p className={s.small}>{error}</p>}
        {status === 'idle' && q.trim().length >= 2 && results.length === 0 && <p className={s.small}>No coins match “{q.trim()}”.</p>}
        {status === 'idle' && results.slice(0, 5).map((c) => (
          <button key={c.id} type="button" className={s.result} onClick={() => onPick({ id: c.id, name: c.name, symbol: c.symbol, thumb: c.thumb })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.thumb} alt="" width={24} height={24} />
            <span>{c.name}</span>
            <span className="mono">{c.symbol}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
