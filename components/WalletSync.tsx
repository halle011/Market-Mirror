'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Runs the wallet sync when the page opens. First time: shows progress and refreshes when done.
 * Afterwards: runs quietly and refreshes only if new transactions arrived.
 */
export function WalletSync({ first }: { first: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<'running' | 'done' | 'error'>('running');
  const [error, setError] = useState('');
  const started = useRef(false);

  const run = useCallback(async () => {
    setState('running');
    try {
      const res = await fetch('/api/wallet/sync', { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? 'Sync failed.');
      setState('done');
      if (first || (body.state?.added ?? 0) > 0) router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setState('error');
    }
  }, [first, router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  if (state === 'error') {
    return (
      <div role="alert" style={{ marginTop: 18, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', color: 'var(--ink2)', fontSize: 14 }}>
        <span>{error}</span>
        <button type="button" className="btn btn-ghost" style={{ height: 38, padding: '0 16px', fontSize: 14 }} onClick={run}>Try again</button>
      </div>
    );
  }
  if (!first) return null;
  return (
    <p className="src" style={{ marginTop: 18 }} aria-live="polite">
      {state === 'running' ? 'READING YOUR LAST 90 DAYS OF SOLANA ACTIVITY · HELIUS → COINGECKO CATEGORIES…' : 'DONE · LOADING YOUR MIRROR…'}
    </p>
  );
}
