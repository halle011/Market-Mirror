# Market Mirror

**See the market. Understand yourself.**

CoinGecko knows the market. Market Mirror knows your relationship with it. It puts what you **say** you care about next to what your **Solana wallet actually does**. It filters live CoinGecko data through that, and it keeps a tamper-proof record of your market calls.

- **Live app:** https://market-mirror-seven.vercel.app
- **Demo video:** 3 minutes, link in the submission (source in [`video/`](video), built with Remotion from live screenshots)
- Built for **Long Tail** (Solana hackathon, CoinGecko API × Superteam) · Consumer Apps track

![Market Mirror](https://market-mirror-seven.vercel.app/opengraph-image)

---

## What it does

| Surface | What you get |
| --- | --- |
| **Onboarding** | Pick how you take part in crypto (trader, holder, builder…), your interests (DeFi, AI, Memecoins, RWA, DePIN…), and a watchlist searched live on CoinGecko. A wallet is optional. |
| **Solana sign-in** | Sign a message with Phantom, Solflare or Backpack to prove the wallet is yours. You never sign a transaction and pay nothing. A guest profile merges into the wallet profile when you sign in. |
| **Crypto DNA** | A mirrored chart: what you said (left, chrome) against what your wallet did over 90 days (right, holo). It shows an archetype label with the data behind it, and one sentence about your biggest gap. |
| **Wallet preview** | Put your declared interests next to *any* public Solana wallet, read live and never stored. |
| **My Mirror** | Your DNA, your watchlist with 24h and 7d moves, and your Conviction Ledger record. |
| **Market Radar** | Category momentum ranked by a transparent score, trending coins, trending Solana pools, "for you" and "outside your bubble". |
| **Conviction Ledger** | Make a call (up / down / beats a benchmark, by X%, within 7, 14 or 30 days). The server locks both prices from CoinGecko. It can't be edited, and it's scored automatically at the deadline. |
| **Mirror Moments** | Shareable 1200×675 PNG cards: My Crypto DNA, My best call, Biggest watchlist move. Download one, or create a frozen public link with a rich preview on X and Telegram. |

Every data surface prints its source and window, e.g. `COINGECKO /coins/categories · 4 MIN AGO`. Everything the wallet did is labelled **WALLET**, and everything you declared is labelled **YOU SAID**.

## How CoinGecko is used

All calls go through [`lib/coingecko.ts`](lib/coingecko.ts) (Pro API, `x-cg-pro-api-key`). Each call has typed responses and per-endpoint caching. Each also writes important observations to a `market_snapshots` table, so the app builds its **own history**. If CoinGecko fails, the app serves the last snapshot and labels it as stale.

| Endpoint | Used for | Cache |
| --- | --- | --- |
| `/global` | Market context on the landing page and Radar | 5 min |
| `/search/trending` | Radar trending coins | 5 min |
| `/coins/categories` | Category momentum and DNA category benchmarks (snapshotted hourly to build 7-day volume history) | 10 min |
| `/coins/markets?ids=…` | Watchlist prices, 24h/7d/30d returns, live call tracking | 2 min |
| `/coins/markets?category=…` | Category breadth: share of the top 50 coins up over 7 days | 2 min |
| `/search` | Onboarding and Ledger asset search | 1 h |
| `/coins/{id}` | A coin's categories (maps wallet tokens to sectors) | 24 h |
| `/coins/{id}/market_chart/range` | Scoring a Ledger call at its exact deadline (closest data point) | permanent once past |
| `/simple/price` | Locking entry prices when a call is created | live, never cached |
| `/coins/list?include_platform=true` | Solana mint address → CoinGecko id (stored in DB) | 24 h |
| `/onchain/networks/solana/trending_pools` | Radar: emerging Solana pools | 5 min |
| `/onchain/networks/solana/tokens/{address}/info` | Context for wallet tokens without a CoinGecko id | 24 h |

A daily Vercel cron (`/api/cron/snapshot`) also refreshes the core datasets, so the history keeps growing on quiet days.

### The maths (deterministic and explainable)

- **Crypto DNA:** for each category, `declared` = 1 if picked, plus 0.5 per watchlist coin in it, capped at 1. `observed` = the share of the wallet's last-90-day transactions (by count) that touched the category. The archetype comes from the top combined category, and the gap sentence describes the largest |declared − observed|.
- **Category momentum:** `M = 0.4·R + 0.3·V + 0.3·B`, normalised 0–1 across categories.
  - `R` is the market-cap-weighted 7-day return of the category's top 50 coins.
  - `V` is 24h volume compared with our own snapshot from 7 days ago.
  - `B` is the share of the top 50 that is up over 7 days.
  - Every component shows on hover.
- **Conviction Ledger:**
  - A call is a hit if the asset moved by the target, or beat the benchmark by the target in points.
  - It beats its benchmark if it did better than simply holding BTC, SOL or ETH. A "down" call beats it if the asset did worse than the benchmark.
  - Accuracy = calls that beat their benchmark ÷ resolved calls.
  - A Postgres trigger refuses any edit to a call's terms, and any second resolution.

## How Solana is used

- **Identity:**
  - Wallet Adapter (Wallet Standard auto-detect) signs a human-readable sign-in message with a domain, nonce and expiry.
  - The server checks the ed25519 signature with `tweetnacl` and sets an httpOnly JWT session.
  - No transaction is ever requested.
- **Behaviour:**
  - The Helius Enhanced Transactions API reads the wallet's last 90 days.
  - Only transactions the wallet itself signed and paid for count, so airdropped spam and dust are ignored.
  - Token mints map to CoinGecko coins, and then to CoinGecko categories.
- **Onchain market data:** trending Solana pools and token info come from CoinGecko's onchain (GeckoTerminal) endpoints.

## Honest limits

- Solana wallets only. The DNA window is the last 90 days, and for very active wallets the app shows the exact dates it read.
- Activity is counted by transaction, not by USD size.
- Tokens that CoinGecko hasn't tagged with a category are left out, not guessed.
- Ledger calls resolve on the first page view after the deadline. The result is the same whenever that happens.

## Stack

Next.js 14 (App Router, TypeScript) · plain CSS + CSS Modules · Supabase Postgres (server-only, RLS on, service role) · `@solana/wallet-adapter` · `tweetnacl` + `bs58` · `jose` · CoinGecko Pro API · Helius · `next/og` for share cards · Vercel.

## Run it locally

1. Install Node 20+.
2. Clone the repo.
3. Run `npm install --legacy-peer-deps`.
4. Copy `.env.example` to `.env.local` and fill in the keys: Supabase URL and service-role key, CoinGecko Pro key, Helius key, a 64-character `SESSION_SECRET`, and `CRON_SECRET`.
5. Run the SQL files in `supabase/migrations/` in your Supabase SQL editor, in order.
6. Run `npm run dev` and open http://localhost:3000.

To check the build, run `npm run build`.

## Project layout

```
app/            pages (landing, onboarding, (app)/mirror|radar|ledger|moments|preview, m/[id]) and API routes
components/     UI components (DnaMirror, MomentumList, WalletSignIn, MirrorCardArt …)
lib/            coingecko, helius, mapping, dna, momentum, ledger, cards, session, supabase
supabase/       SQL migrations (tables, RLS, call-locking trigger, profile merge)
design/         approved design files
```

## License

MIT
