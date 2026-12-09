import { loadFont as loadInterTight } from '@remotion/google-fonts/InterTight';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadSerif } from '@remotion/google-fonts/InstrumentSerif';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';

export const FPS = 30;
export const W = 1920;
export const H = 1080;

export const fonts = {
  display: loadInterTight('normal', { weights: ['600', '800'], subsets: ['latin'] }).fontFamily,
  body: loadInter('normal', { weights: ['400', '500', '600'], subsets: ['latin'] }).fontFamily,
  serif: loadSerif('italic', { weights: ['400'], subsets: ['latin'] }).fontFamily,
  mono: loadMono('normal', { weights: ['400', '500'], subsets: ['latin'] }).fontFamily,
};

/** Same rule as the product: chrome/silver = the market, holo = you. */
export const C = {
  bg: '#050507',
  ink: '#f4f5f7',
  ink2: '#b9bec7',
  ink3: '#6f7580',
  line: 'rgba(255,255,255,0.10)',
  line2: 'rgba(255,255,255,0.16)',
  up: '#5cf2b0',
  down: '#ff6b81',
  violet: '#9e8bff',
  chrome: 'linear-gradient(180deg, #ffffff 0%, #e4e7eb 30%, #8d939c 50%, #eef0f3 66%, #a3a9b2 100%)',
  chromeH: 'linear-gradient(90deg, #8d939c, #ffffff 30%, #b9bec7 55%, #ffffff 80%, #8d939c)',
  holo: 'linear-gradient(100deg, #7cf3ff 0%, #9e8bff 42%, #ff8ad6 78%, #ffcf8a 100%)',
};

export const gradText = (g: string): React.CSSProperties => ({
  backgroundImage: g,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});

export const sec = (s: number) => Math.round(s * FPS);
