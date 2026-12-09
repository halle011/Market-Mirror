import Link from 'next/link';
import s from './EmptyState.module.css';

/** One message, one clear action. */
export function EmptyState({
  kicker, title, accent, body, action, tone = 'empty',
}: {
  kicker: string;
  title: string;
  accent?: string;
  body: string;
  action?: { href: string; label: string };
  tone?: 'empty' | 'error';
}) {
  return (
    <section className={`${s.box} glass`} role={tone === 'error' ? 'alert' : undefined}>
      <div className="kicker">{kicker}</div>
      <h2 className={`display chrome ${s.title}`}>
        {title} {accent && <span className="serif holo">{accent}</span>}
      </h2>
      <p className={s.body}>{body}</p>
      {action && <Link className="btn btn-chrome" href={action.href}>{action.label}</Link>}
    </section>
  );
}
