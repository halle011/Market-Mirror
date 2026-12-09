import { NextResponse } from 'next/server';
import { readSession } from '@/lib/session';
import { hasSupabase } from '@/lib/supabase';
import { buildCard, isCardKind, isUnavailable } from '@/lib/cards';
import { renderCard } from '@/lib/renderCard';

export const dynamic = 'force-dynamic';
// edge: next/og's Node build can't load its bundled font from a folder path with spaces (Windows dev)
export const runtime = 'edge';

/** Your own card, rendered live from your profile. Private: it only ever shows the signed-in (or guest) profile. */
export async function GET(req: Request, { params }: { params: { kind: string } }) {
  if (!isCardKind(params.kind)) return NextResponse.json({ error: 'Unknown card.' }, { status: 404 });
  const session = await readSession();
  if (!session || !hasSupabase()) return NextResponse.json({ error: 'Build your Mirror first.' }, { status: 401 });
  try {
    const data = await buildCard(session.pid, session.wallet, params.kind);
    if (isUnavailable(data)) return NextResponse.json({ error: data.reason }, { status: 409 });
    const download = new URL(req.url).searchParams.has('download');
    return renderCard(data, {
      'Cache-Control': 'private, no-store',
      ...(download ? { 'Content-Disposition': `attachment; filename="market-mirror-${params.kind}.png"` } : {}),
    });
  } catch (e) {
    console.error('[card/me]', params.kind, e);
    return NextResponse.json({ error: 'The card couldn’t be drawn just now.' }, { status: 500 });
  }
}
