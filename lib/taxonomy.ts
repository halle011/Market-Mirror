/** Onboarding choices and how they map onto CoinGecko categories. Shared by server and client. */

export const PARTICIPATION_TYPES = [
  { id: 'trader', label: 'Trader' },
  { id: 'long_term_holder', label: 'Long-term holder' },
  { id: 'defi_explorer', label: 'DeFi explorer' },
  { id: 'nft_collector', label: 'NFT collector' },
  { id: 'builder', label: 'Builder' },
  { id: 'researcher', label: 'Researcher' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'just_curious', label: 'Just curious' },
] as const;

export type ParticipationType = (typeof PARTICIPATION_TYPES)[number]['id'];

/** categoryId is the CoinGecko category id (from /coins/categories). archetype is a data label, not a trait. */
export const INTERESTS = [
  { categoryId: 'decentralized-finance-defi', label: 'DeFi', archetype: 'The DeFi Explorer' },
  { categoryId: 'layer-1', label: 'Layer 1', archetype: 'The Chain Maximalist' },
  { categoryId: 'layer-2', label: 'Layer 2', archetype: 'The Scaling Scout' },
  { categoryId: 'artificial-intelligence', label: 'AI', archetype: 'The AI Scout' },
  { categoryId: 'meme-token', label: 'Memecoins', archetype: 'The Degen' },
  { categoryId: 'real-world-assets-rwa', label: 'RWA', archetype: 'The Real-World Allocator' },
  { categoryId: 'depin', label: 'DePIN', archetype: 'The DePIN Backer' },
  { categoryId: 'gaming', label: 'Gaming', archetype: 'The Game Theorist' },
  { categoryId: 'stablecoins', label: 'Stablecoins', archetype: 'The Stable Hand' },
  { categoryId: 'non-fungible-tokens-nft', label: 'NFTs', archetype: 'The Collector' },
] as const;

export type InterestCategoryId = (typeof INTERESTS)[number]['categoryId'];

export const TYPE_IDS = new Set<string>(PARTICIPATION_TYPES.map((t) => t.id));
export const INTEREST_IDS = new Set<string>(INTERESTS.map((i) => i.categoryId));

export function interestLabel(categoryId: string): string {
  return INTERESTS.find((i) => i.categoryId === categoryId)?.label ?? categoryId;
}

export const MAX_WATCHLIST = 15;
export const COIN_ID_RE = /^[a-z0-9-]{1,100}$/;
