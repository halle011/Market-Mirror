import { NextResponse } from 'next/server';
import { hasSupabase } from '@/lib/supabase';
import { loadSavedCard } from '@/lib/cards';
import { renderCard } from '@/lib/renderCard';

export const runtime = 'edge';

/** A shared card: public, frozen at the moment it was shared, so it can be cached forever. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!hasSupabase()) return NextResponse.json({ error: 'Not available.' }, { status: 503 });
  const id = params.id.replace(/\.png$/, '');
  const saved = await loadSavedCard(id);
  if (!saved) return NextResponse.json({ error: 'Card not found.' }, { status: 404 });
  try {
    return await renderCard(saved.data, { 'Cache-Control': 'public, max-age=31536000, immutable' });
  } catch (e) {
    console.error('[card/s]', id, e);
    return NextResponse.json({ error: 'The card couldn’t be drawn just now.' }, { status: 500 });
  }
}
