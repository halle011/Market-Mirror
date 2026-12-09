'use client';

import { useEffect } from 'react';
import s from '@/components/EmptyState.module.css';

/** Any unexpected failure inside the app: one message, one action. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className={`${s.box} glass`} role="alert">
      <div className="kicker">Something went wrong</div>
      <h2 className={`display chrome ${s.title}`}>
        This page didn’t <span className="serif holo">load.</span>
      </h2>
      <p className={s.body}>Usually a data source was slow to answer. Nothing you saved is lost.</p>
      <button type="button" className="btn btn-chrome" onClick={reset}>Try again</button>
    </section>
  );
}
