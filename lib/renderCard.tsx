import 'server-only';
import { ImageResponse } from 'next/og';
import { CARD_H, CARD_W, MirrorCardArt } from '@/components/MirrorCardArt';
import { cardFonts } from './ogFonts';
import type { CardData } from './cards';

export function siteHost(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').host;
  } catch {
    return 'market mirror';
  }
}

export async function renderCard(data: CardData, headers: Record<string, string> = {}) {
  return new ImageResponse(<MirrorCardArt data={data} site={siteHost()} />, {
    width: CARD_W,
    height: CARD_H,
    fonts: await cardFonts(),
    headers,
  });
}
