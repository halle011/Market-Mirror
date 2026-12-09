import 'server-only';

/**
 * Fonts for the share-card renderer (next/og needs raw TTF/OTF data, not the CSS fonts the site uses).
 * Fetched from Google Fonts (same families as the site) and cached by Next's fetch cache.
 * If anything fails the card still renders with the built-in fallback font.
 */

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500 | 600 | 700 | 800; style: 'normal' | 'italic' };

async function google(family: string, axis: string): Promise<ArrayBuffer> {
  const css = await (
    await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:${axis}`, { next: { revalidate: 2592000 } })
  ).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error(`no TTF for ${family}`);
  const res = await fetch(url, { next: { revalidate: 2592000 } });
  if (!res.ok) throw new Error(`font ${family} ${res.status}`);
  return res.arrayBuffer();
}

let cached: Promise<Font[]> | null = null;

export function cardFonts(): Promise<Font[]> {
  cached ??= Promise.allSettled([
    google('Inter Tight', 'wght@800').then((data) => ({ name: 'Inter Tight', data, weight: 800 as const, style: 'normal' as const })),
    google('Inter Tight', 'wght@500').then((data) => ({ name: 'Inter Tight', data, weight: 500 as const, style: 'normal' as const })),
    google('Instrument Serif', 'ital@1').then((data) => ({ name: 'Instrument Serif', data, weight: 400 as const, style: 'italic' as const })),
    google('JetBrains Mono', 'wght@500').then((data) => ({ name: 'JetBrains Mono', data, weight: 500 as const, style: 'normal' as const })),
  ]).then((rs) => {
    const ok = rs.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    if (ok.length < rs.length) {
      console.error('[cards] some fonts failed to load', rs.filter((r) => r.status === 'rejected').map((r) => String((r as PromiseRejectedResult).reason)));
      cached = null; // try again next time
    }
    return ok;
  });
  return cached;
}
