'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import s from './PreviewForm.module.css';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Paste any public Solana address to mirror it. Read-only: nothing is signed or saved. */
export function PreviewForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [going, setGoing] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = value.trim();
    if (!BASE58.test(addr)) {
      setError('That doesn’t look like a Solana address.');
      return;
    }
    setError('');
    setGoing(true);
    router.push(`/preview/${addr}`);
  };

  return (
    <form onSubmit={submit} className={compact ? s.compact : s.form} noValidate>
      <label htmlFor="preview-address" className="kicker">Mirror any public wallet</label>
      <div className={s.row}>
        <input
          id="preview-address"
          className={s.input}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(''); setGoing(false); }}
          placeholder="Paste a Solana address"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby="preview-help"
        />
        <button type="submit" className="btn btn-ghost" disabled={going}>{going ? 'Reading…' : 'Mirror it →'}</button>
      </div>
      <p id="preview-help" className={error ? s.error : 'src'} role={error ? 'alert' : undefined}>
        {error || 'READ-ONLY · PUBLIC ON-CHAIN DATA · NOTHING IS SIGNED OR SAVED'}
      </p>
    </form>
  );
}
