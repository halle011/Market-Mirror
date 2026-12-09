# Market Mirror — project brief for Claude Code

Read this whole file before writing code. It is the source of truth for scope, stack, data rules and design.
The original long-form spec is in `docs/spec-original.md` (background only; where it disagrees with this file, this file wins).

## The product in one line
CoinGecko knows the market. Market Mirror knows your relationship with it.
A personal crypto intelligence app: it puts what you **say** you care about next to what your **wallet actually does**,
filters live CoinGecko data through that, and keeps a tamper-proof record of your market calls.

Tagline on the site: **See the market. Understand yourself.**

## Context
- Entry for **Long Tail** (Solana hackathon, CoinGecko API × Superteam). Track: **Consumer Apps**.
- **Deadline: 15 December 2026, 23:59 UTC.** Today the build starts on 8 December. Scope is ruthless because of this.
- Judged on: usefulness, depth of CoinGecko data usage, execution, Solana integration, demo quality.
- This is a **separate submission** from another project on the same machine (`Documents\Survive`). Never copy code,
  styles, names or assets from that folder. Different repo, different Supabase and Vercel projects.

## Who you are working with
- The person running this session is **not a developer** and works on **Windows** (PowerShell).
- Run commands yourself wherever you can. When they must do something by hand (accounts, keys, browser clicks),
  give exact numbered steps, one action per step.
- Never print, log or commit secrets. Keys live only in `.env.local` (git-ignored). `.env.example` has the slot names.
- Prefer free tiers. No paid AI APIs. The product must be fully useful with zero AI.

## Scope
### P0 — must work for submission (build in this order)
1. **Landing page** — exactly the look in `design/landing.html`.
2. **Onboarding** — pick participation types (Trader, Long-term holder, DeFi explorer, NFT collector, Builder,
   Researcher, Beginner, Just curious) and interests (DeFi, Layer 1, Layer 2, AI, Memecoins, RWA, DePIN, Gaming,
   Stablecoins, NFTs), then add watchlist assets (search via CoinGecko). **Wallet is optional**: a guest can do
   everything except wallet-based insights.
3. **Solana wallet sign-in** — Wallet Adapter, sign a message (no transaction) to prove ownership; server verifies
   the ed25519 signature and sets an httpOnly session cookie. Guests get an anonymous profile id cookie; signing in
   later merges the guest profile into the wallet profile.
4. **Crypto DNA** — the mirror chart in `design/mirror.html`: per category, declared interest (left, chrome) vs
   observed wallet activity (right, holo), plus an archetype name and a plain-English "gap" sentence.
5. **My Mirror dashboard** — `design/mirror.html`: DNA, "Moving in your world" insights, watchlist vs category
   benchmark, Conviction Ledger summary.
6. **Market Radar** — trending coins, category momentum (ranked by the momentum score below), trending Solana pools,
   with a "for you" section and a "outside your bubble" section (relevant categories the user does NOT follow).
7. **Conviction Ledger** — create a call, track it, resolve it against a benchmark, accuracy record.
8. **One Mirror Card export** — a shareable PNG (1200×675) for X/Telegram, e.g. "My Crypto DNA" or "My best call".

### P1 — only if P0 is done and solid
Wallet activity timeline, Mirror Timeline (monthly identity changes), Daily Mirror briefing, "What if?" comparisons.

### Out of scope
Chatbots, NFT minting, multi-chain wallets, social features, notifications.

## Stack
| Layer | Choice |
| --- | --- |
| App | Next.js 14 App Router + TypeScript |
| Styling | Plain CSS ported from `design/mm.css` (global tokens) + CSS Modules per component. No Tailwind. |
| Fonts | `next/font/google`: Inter Tight (display), Inter (body), Instrument Serif italic (accent), JetBrains Mono |
| Database | Supabase Postgres, accessed **server-side only** with the service-role key |
| Wallet | `@solana/wallet-adapter-react` (+ wallets, react-ui), `tweetnacl` + `bs58` to verify signatures |
| Session | signed JWT in an httpOnly cookie (`jose`), secret from `SESSION_SECRET` |
| Market data | CoinGecko **Pro** API (Analyst plan): base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key` |
| Wallet history | Helius Enhanced Transactions API: `GET https://api.helius.xyz/v0/addresses/{address}/transactions?api-key=…` |
| Charts | Hand-written SVG in the design language (no chart library needed for P0) |
| Share card | `next/og` `ImageResponse` |
| Hosting | Vercel (free tier) |

## CoinGecko usage (this must be deep, not decorative)
Wrap every call in `lib/coingecko.ts` with: typed responses, the API key from env, Next fetch caching
(`next: { revalidate }`), and a write of important observations to `market_snapshots` so the app builds its own history.

| Endpoint | Used for | Revalidate |
| --- | --- | --- |
| `/global` | market-wide context on landing and Radar | 5 min |
| `/search/trending` | Radar trending coins | 5 min |
| `/coins/categories` | category momentum, DNA category benchmarks | 10 min |
| `/coins/markets?ids=…` and `?category=…` | watchlist prices, category constituents (breadth) | 2 min |
| `/search?query=` | onboarding asset search | 1 h |
| `/coins/{id}/market_chart` | sparklines, 7d/30d returns | 30 min |
| `/coins/{id}/market_chart/range` | resolving ledger calls at an exact deadline | permanent once past |
| `/simple/price` | locking entry prices when a call is created | none (live) |
| `/coins/list?include_platform=true` | map Solana mint addresses → CoinGecko ids (cache 24 h, store in DB) | 24 h |
| `/onchain/networks/solana/trending_pools` | Radar: emerging Solana pools | 5 min |
| `/onchain/networks/solana/tokens/{address}/info` | token context for wallet tokens without a CoinGecko id | 24 h |

Show a small source line on every data surface, e.g. `COINGECKO /coins/categories · DEC 1–8`.

## Data model (Supabase, create via SQL migration in `supabase/migrations/`)
`profiles` (id uuid, wallet text unique null, created_at) · `profile_types` · `interests` (profile_id, category_id, weight)
· `watchlist` (profile_id, coin_id, added_at) · `wallet_activity` (profile_id, signature, ts, type, mints[], coin_ids[],
usd_value) · `market_snapshots` (kind, key, ts, data jsonb) · `calls` (see below) · `mirror_cards` (id, profile_id, kind,
data jsonb, created_at). Enable RLS on every table and only access from server code with the service-role key.

## How the intelligence is calculated (deterministic, explainable)
**Category mapping.** A user's interests map to CoinGecko category ids. Wallet tokens map mint → coin id → its
CoinGecko categories (`/coins/{id}` categories, cached).

**Crypto DNA.** For each category: `declared` = 1 if selected in onboarding (+0.5 per watchlist asset in it, capped at 1);
`observed` = share of the last 90 days' wallet transactions (by count) touching that category. Show both bars
side by side. Archetype = top combined category mapped to a name (DeFi → "The DeFi Explorer", Memecoins →
"The Degen", L1 → "The Chain Maximalist", AI → "The AI Scout", etc.). Gap sentence = the largest |declared − observed|.
No wallet → hide the observed side and say "Connect a wallet to see what you actually do." Never show false precision.

**Category momentum** (Radar), per category over 7 days: `M = 0.4·R + 0.3·V + 0.3·B` where R = market-cap change,
V = volume change, B = share of the category's top 50 coins with a positive 7d return; each normalised 0–1 across
categories. Show the components on hover.

**Watchlist vs category.** 7d return of the asset minus 7d market-cap change of its main category.

**Conviction Ledger.** A call = asset, direction (up / down / outperform X), target %, deadline (7, 14 or 30 days),
benchmark (default: SOL for Solana assets, BTC otherwise; or the user's chosen asset). At creation the server locks
both entry prices from `/simple/price` with a timestamp; the user can never edit a call after creating it.
Resolution: once the deadline passes, read both prices at the deadline from `market_chart/range` (closest point),
compute returns, mark **hit / miss** and **beat benchmark yes/no**. This is deterministic whenever it runs, so it can
resolve on page view. Accuracy = calls that beat their benchmark / resolved calls.

## Wording rules (non-negotiable)
- Every insight says **why** it was shown and from which data and window.
- Say "You watched SOL before its 40% move", never "You missed a 40% profit".
- Hypothetical numbers are labelled "Hypothetical".
- Never claim personality traits. The archetype is a label from data, explained underneath.
- Clearly separate what came from the wallet ("WALLET") from what the user declared ("YOU SAID").

## Design rules
Open `design/landing.html` and `design/mirror.html` in a browser and match them closely; `design/*.png` are the
approved screenshots. Tokens and components are in `design/mm.css`.
- **Silver/chrome = the market. Holo gradient = you.** Never mix these meanings.
- Mirror motifs: headline reflections (`-webkit-box-reflect`), the split chart flipped across a glowing seam,
  left/right mirrored bars, the M-over-its-reflection logo (SVG in the design files).
- Huge chrome display type, Instrument Serif italic for one accent word per heading, mono for data and labels.
- Four nav tabs only: My Mirror · Radar · Ledger · Moments. Mobile: tabs become a bottom bar.
- Every data surface has loading skeletons (shimmering chrome), empty states with one clear action, and error states.
- Responsive down to 375 px. Respect `prefers-reduced-motion`.
- Motion: subtle. Numbers count up once; reflections and the seam glow are static.

## Build plan
| Date | Goal |
| --- | --- |
| Dec 8 | Scaffold, git, env, Supabase migration, design system + fonts, landing page |
| Dec 9 | Onboarding, guest profiles, wallet sign-in, interests + watchlist |
| Dec 10 | `lib/coingecko.ts` with caching + snapshots; Radar; watchlist vs category |
| Dec 11 | Helius wallet activity, mint→coin mapping, Crypto DNA, My Mirror dashboard |
| Dec 12 | Conviction Ledger (create, lock, resolve, accuracy) |
| Dec 13 | Mirror Card export, Moments page, polish pass on every empty/loading/error state |
| Dec 14 | Mobile pass, deploy to Vercel, test with a real wallet and a guest, README |
| Dec 15 | Demo video, final checks, submit well before 23:59 UTC |

## Definition of done for each feature
Works with a real wallet and as a guest, survives a CoinGecko error (shows the last snapshot), looks like the design
files, and `npm run build` passes with no type errors.

## Submission checklist
Live Vercel URL · public GitHub repo · README (what it is, how CoinGecko is used — endpoint table, how Solana is used,
honest limits, run instructions) · 3-minute demo video.
