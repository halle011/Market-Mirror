'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { shareCardAction } from './actions';
import s from './moments.module.css';

type Props = {
  kind: string;
  title: string;
  accent: string;
  why: string;
  alt: string;
  unavailable: { reason: string; action: { href: string; label: string } } | null;
};

export function MomentCard({ kind, title, accent, why, alt, unavailable }: Props) {
  const [img, setImg] = useState<'loading' | 'ok' | 'error'>('loading');
  const imgRef = useRef<HTMLImageElement>(null);
  // the image can finish loading before hydration attaches onLoad/onError: check it once on mount
  useEffect(() => {
    const el = imgRef.current;
    if (el?.complete) setImg(el.naturalWidth > 0 ? 'ok' : 'error');
  }, []);
  const [share, setShare] = useState<{ url: string; text: string } | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const src = `/api/card/me/${kind}`;

  const makeLink = () => {
    setError('');
    start(async () => {
      const r = await shareCardAction(kind);
      if (!r.ok) return setError(r.error);
      setShare({ url: r.url, text: r.text });
    });
  };
  const copy = async () => {
    if (!share) return;
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy didn’t work here. Select the link and copy it by hand.');
    }
  };

  return (
    <section className={`glass ${s.card}`}>
      <div className={s.top}>
        <h2 className={`display chrome ${s.title}`}>{title} <span className="serif holo">{accent}</span></h2>
        <p className={s.why}>{why}</p>
      </div>

      {unavailable ? (
        <div className={s.locked}>
          <p>{unavailable.reason}</p>
          <Link href={unavailable.action.href} className="btn btn-ghost">{unavailable.action.label}</Link>
        </div>
      ) : (
        <>
          <div className={s.frame}>
            {img === 'loading' && <div className={`skeleton ${s.skel}`} aria-hidden="true" />}
            {img === 'error' && <p className={s.imgError} role="alert">The card couldn’t be drawn just now. Refresh to try again.</p>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={imgRef} src={src} alt={alt} width={1200} height={675} className={s.img} style={{ opacity: img === 'ok' ? 1 : 0 }}
              onLoad={() => setImg('ok')} onError={() => setImg('error')} />
          </div>

          <div className={s.actions}>
            <a href={`${src}?download=1`} download={`market-mirror-${kind}.png`} className="btn btn-chrome">Download PNG</a>
            {!share && (
              <button type="button" className="btn btn-ghost" onClick={makeLink} disabled={pending || img === 'error'}>
                {pending ? 'Creating link…' : 'Create share link'}
              </button>
            )}
          </div>

          {share && (
            <div className={s.share}>
              <div className={s.linkRow}>
                <input readOnly value={share.url} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className={s.small} onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
              </div>
              <div className={s.targets}>
                <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer"
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(share.text)}&url=${encodeURIComponent(share.url)}`}>Post on X</a>
                <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer"
                  href={`https://t.me/share/url?url=${encodeURIComponent(share.url)}&text=${encodeURIComponent(share.text)}`}>Telegram</a>
              </div>
              <p className={s.note}>Anyone with this link sees this card as it is now. It never changes and shows no wallet address.</p>
            </div>
          )}
          {error && <p className={s.err} role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
