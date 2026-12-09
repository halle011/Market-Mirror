MARKET MIRROR
PRODUCT SPECIFICATION · LONG TAIL HACKATHON 2026
CoinGecko knows the market. Market Mirror knows your relationship with it.
I think we've got our direction.

And now that you've chosen everyone in crypto as the audience and a combination of wallet activity and personal interests as the identity model, I want to make one important adjustment:

Market Mirror should not feel like a portfolio tracker with a Wrapped feature attached.

It should feel like a personal intelligence platform that happens to understand crypto better than anything else in a user's daily routine.

The product needs three layers:
1. Identity: Understand who you are in crypto.
2. Intelligence: Understand what's happening in the market and how it relates to you.
3. Memory: Remember what you followed, believed, predicted and discovered, then show how those things evolved.
The third layer is what can give us long-term retention.

Here's the product I'd take into the hackathon.

1. Product vision and positioning








dribbble.com


MARKET MIRROR
Your crypto identity. Your market intelligence. Your history.
One-line description

Market Mirror is a personalized crypto intelligence platform that combines on-chain activity, personal interests and live market data to help people understand their crypto identity, discover emerging opportunities and measure their market decisions over time.

The problem we're solving
Crypto information is fragmented.
- Portfolio platforms tell you what you own.
- Market platforms tell you what is happening.
- Social platforms tell you what people are discussing.
- Wallet explorers tell you what happened on-chain.
But there's no unified consumer experience that connects these things to an individual's evolving relationship with the crypto market.

Market Mirror connects them.
Our product promise
When someone opens Market Mirror, they should be able to answer five questions:
1. Who am I in crypto?
2. What parts of the market do I understand or gravitate towards?
3. What's changing in the market that matters to me?
4. How accurate have my convictions been?
5. What have I missed, discovered or learned over time?
That's the product.
2. The product architecture: three interconnected engines
USER IDENTITY

Solana wallet · Interests · Watchlist · Predictions


Identity Engine

Activity, preferences, history


Market Engine

Prices, narratives, liquidity




Mirror Intelligence Engine

Connects personal behaviour to market developments


Your DNA


Discovery


Your history




Engine A: Identity Engine
This engine collects two types of information.

Observed identity

Information derived from wallet activity:
- Assets held.
- Token swaps and transactions.
- Ecosystems used.
- Historical trading behaviour.
- Realised and unrealised PnL where available.
- DeFi participation, where identifiable.
Declared identity

Information users voluntarily provide:
- Favourite cryptocurrencies.
- Favourite ecosystems.
- Narratives they follow.
- Assets on their watchlist.
- Personal market predictions.
- Areas they want to learn about.
The combination matters.

Someone might hold mostly ETH but follow Solana, AI and DePIN. Their portfolio alone wouldn't tell the full story.

Market Mirror should understand both.
Engine B: Market Intelligence Engine
This is the CoinGecko-heavy component.

It continuously gathers:
- Global market conditions.
- Coin prices and market capitalisation.
- Category performance.
- Trending assets.
- Historical performance.
- DEX liquidity and trading activity.
- Emerging pools and tokens.
- Tokenized assets, where relevant.
The engine transforms raw data into structured market events.

For example:

AI category market cap rises 12% over 7 days

A watched asset experiences a 35% increase in trading volume

A new Solana pool crosses a defined liquidity threshold

These events become relevant to users according to their identity.
Engine C: Mirror Intelligence Engine
This is the differentiator.

It connects what a person does and cares about with what's happening in the wider market.

Examples:
- You follow DeFi. Three DeFi categories are gaining momentum.
- You bought an asset. It has underperformed its category benchmark.
- You predicted an ETH rally. Your recorded prediction was correct.
- You frequently explore new Solana tokens. Here are new pools matching your discovery preferences.
The system should explain why it generated each insight, with the underlying data and observation period visible.

No invented AI insights. No unsupported claims about someone's personality.

3. Core features and product specification
I'd structure the application around six main sections.










01. MY MIRROR
Core feature
The user's personal crypto dashboard.
- Crypto identity profile.
- Assets and ecosystems.
- Market interests.
- Portfolio snapshot.
- Personal activity timeline.
- Daily changes.













02. MARKET RADAR

A personalized view of the wider market.
- Trending coins.
- Trending categories.
- Narrative performance.
- Emerging Solana pools.
- Unusual market activity.
- Assets gaining momentum.













03. WHAT IF?

Your personal crypto time machine.
- Historical asset comparisons.
- Hypothetical investment scenarios.
- Watchlist performance.
- Missed opportunities.
- Compare assets against their categories.
Clearly label hypothetical returns; never imply the user actually owned an asset.













04. CONVICTION LEDGER

A record of personal market theses.
- Save a prediction.
- Record entry price and date.
- Set a target and deadline.
- Track actual outcomes.
- Compare performance with a benchmark.
- Build a historical accuracy record.













05. MIRROR MOMENTS

Shareable insights.
- Your crypto DNA.
- Your biggest market move.
- Your most followed ecosystem.
- Your best recorded prediction.
- Your monthly crypto evolution.
Export beautiful images for X, Telegram and Instagram.













06. DAILY MIRROR

Your personalized daily intelligence briefing.
- Changes in your watchlist.
- Important narrative movements.
- Relevant new assets.
- Significant market events.
- Your prediction updates.
This is the retention engine.



4. The CoinGecko API integration
This needs to be one of the strongest parts of our submission.

I checked CoinGecko's current API offering and the official Long Tail listing. There's an especially useful development: registered Long Tail participants can claim complimentary Analyst access through December 31, with access to higher limits and additional endpoints. 

Superteam Earn+1

The API should power the actual business logic, not just populate cards.
The endpoints we should build around
API endpoint	Product application	Priority
/coins/markets	User watchlists and market snapshots	P0
/coins/{id}/market_chart	Historical asset performance	P0
/coins/categories	Narrative discovery and DNA	P0
/search/trending	Market discovery	P0
/global	Market-wide context	P0
/coins/{id}/history	Historical comparisons	P1
/onchain/networks/{network}/trending_pools	Emerging pool discovery	P0
/onchain/networks/{network}/pools/{address}/ohlcv/{timeframe}	On-chain historical charts	P1
/onchain/networks/{network}/tokens/{address}/pools	Liquidity and pool discovery	P1
/onchain/networks/{network}/tokens/{address}/info	Token information and security context	P1

The official CoinGecko API overview documents these market, discovery, historical and on-chain capabilities. 

Coingecko API+1

Official reference: CoinGecko API documentation.
The wallet integration needs special care
There is one important technical distinction.

CoinGecko's dedicated wallet API currently advertises balance, trade, transfer and PnL endpoints, but its listed supported wallet networks are major EVM chains. We shouldn't assume that those endpoints provide Solana wallet history. 

Coingecko

I'd implement wallet identity as follows:
Wallet	Data source
Solana	Solana RPC/indexer for wallet activity
EVM wallets	CoinGecko wallet API where plan and network support permit
Both	CoinGecko market data for asset pricing and valuation

This lets us satisfy the Solana requirement without misrepresenting the CoinGecko API.
How the data flows
Example: A user follows Solana DeFi
1. User connects wallet and selects DeFi


2. Wallet activity and preferences are collected


3. CoinGecko retrieves market and category data


4. Market events are compared with user interests


PERSONALIZED INSIGHT
Your DeFi watchlist is moving.

Three assets you follow have outperformed their category benchmark over the last seven days.


5. User journey: from stranger to daily user
This is the journey I want judges to experience when they test the product.
1. Landing page
   
   User sees a simple proposition:
   
   "You know the crypto market. But how well do you know your place in it?"
   
   CTA: Discover Your Mirror.
2. Choose your identity
   
   User can connect a wallet, select interests or do both.
   
   No forced wallet connection. A beginner should be able to use the product without owning cryptocurrency.
3. Build your profile
   
   Select assets, ecosystems and narratives.
   
   Market Mirror retrieves relevant CoinGecko data and creates an initial profile.
4. Meet your Mirror
   
   User receives their initial identity, market snapshot and personalized insights.
   
   Explain which insights come from wallet observations and which come from declared preferences.
5. Discover something new
   
   Market Radar introduces relevant market developments outside the user's existing watchlist.
   
   This is how we prevent the product from becoming an echo chamber.
6. Record a conviction
   
   User saves a market thesis and tracks it over time.
7. Return tomorrow
   
   Their dashboard changes as markets move, their interests evolve and their recorded predictions mature.

The onboarding experience
I would make onboarding exceptionally simple.
MARKET MIRROR · ONBOARDING
Let's discover your crypto identity.
Choose what best describes your relationship with crypto.

How do you participate?

Select all that apply.
TraderLong-term holderDeFi explorerNFT collectorBuilderResearcherCrypto beginnerJust curious

Which parts of crypto interest you?
DeFiLayer 1Layer 2AIMemecoinsRWADePINGamingStablecoinsNFTs

Your initial profile

2 participation types · 3 interests

Preview profile 
Illustrative interactive onboarding prototype.

6. The architecture and technology stack
I would deliberately keep this architecture simple enough to build within the remaining hackathon window.
System architecture
Next.js frontend

Dashboard · Radar · Conviction Ledger · Mirror Cards


Next.js server / API layer

Authentication · Validation · Business logic · API security


Supabase

Profiles · Snapshots · Predictions · Watchlists


Solana

Wallet identity · Signature verification · Optional program




Data and intelligence layer
CoinGecko API

Prices · Categories · DEX · History


Solana RPC

Wallet transactions · Activity





Technology choices
Layer	Choice	Reason
Frontend	Next.js + TypeScript	Fast development and good routing
Styling	Tailwind CSS	Consistent visual system
Database	Supabase PostgreSQL	Profiles, history and snapshots
Authentication	Supabase Auth	Email and social authentication
Wallet	Solana Wallet Adapter / Wallet Standard	Solana identity
Blockchain	Solana	Hackathon requirement
Market data	CoinGecko Analyst API	Core data infrastructure
Wallet history	Solana RPC/indexer	Solana transaction observations
Charts	Lightweight Charts	Historical visualization
Hosting	Vercel	Deployment
Image generation	HTML/CSS share-card rendering	Reusable, consistent exports

Database structure
We need to build the data model properly from day one.
Table	What it stores
users	User profile and preferences
wallets	Linked wallet addresses and networks
user_interests	Categories, assets and ecosystems
watchlists	Assets followed by users
market_snapshots	Time-stamped CoinGecko observations
wallet_snapshots	Historical wallet observations
predictions	User's saved market theses
prediction_results	Resolved prediction outcomes
market_events	Important market movements
mirror_profiles	Computed identity attributes
mirror_cards	Generated shareable insights

A particularly important decision: store historical snapshots rather than relying on the live API to reconstruct everything later.

That gives us our own longitudinal dataset.
Privacy and security
- Wallet connections should initially be read-only.
- Signing a message should only prove wallet ownership, not authorize transactions.
- Never request seed phrases or private keys.
- API keys must stay server-side.
- Users should be able to disconnect wallets and delete their account data.
- Clearly distinguish real wallet activity from self-reported interests.
- Don't expose wallet-to-profile associations publicly without consent.

7. How we calculate the intelligence
This is where we can make the product feel intelligent without making it unnecessarily dependent on expensive AI models.

I'd build a deterministic scoring system first.
A. Crypto DNA
The profile is based on a combination of declared interests and observed activity.

For example:
Signal	Weight
Declared interests	30%
Wallet activity	35%
Watchlist behaviour	20%
Recorded predictions	15%

These are initial product-design weights, not scientifically validated measurements.

If a user has no wallet activity, the remaining available signals are normalized. If they have no recorded predictions, that dimension is simply excluded.

The user should never receive a false precision score just because they completed onboarding.
B. Market momentum
For each category:
- Market capitalization change.
- Trading volume change.
- Number of assets gaining value.
- Relative performance against the wider market.
An illustrative category momentum formula:
\[
M = 0.4R + 0.3V + 0.3B
\]

Where:
- \(R\) = normalized category return.
- \(V\) = normalized volume change.
- \(B\) = breadth of assets with positive returns.
We can initially use seven-day and 30-day windows.
C. Conviction accuracy
Every recorded prediction should have:
- Timestamp.
- Asset.
- Entry price.
- Target.
- Deadline.
- Benchmark.
- Actual outcome.
For example, a user predicts that SOL will outperform ETH over 30 days.

We record both assets at the same timestamp, then compare their returns after 30 days.

This is much more meaningful than counting how many bullish predictions happened to be correct.
D. Missed opportunities
This requires careful wording.

We should distinguish:
- Observed: An asset was on the user's watchlist.
- Hypothetical: An asset was not held but subsequently performed well.
- Unknown: We have no evidence the user was aware of the asset.
We can say:

"You watched this asset before its 40% move."

We cannot say:

"You missed a 40% profit."

Unless we know the user actually had an opportunity and chose not to act, that claim is unjustified.

8. What makes this genuinely different?
I want us to introduce one feature that goes beyond the typical crypto dashboard.
The Mirror Timeline
Signature feature
Imagine a timeline showing how someone's crypto identity changes over six months.








cryptorank.io


Example:
Month	Recorded development
January	Started following DeFi
February	First recorded SOL prediction
March	Added AI tokens to watchlist
April	Started exploring new Solana pools
May	DeFi interest reached its highest recorded level
June	First completed prediction benchmark

The timeline combines:
- User activity.
- Wallet observations.
- Historical market snapshots.
- Saved predictions.
- Changing interests.
Now the user has something that cannot be recreated simply by visiting CoinGecko today.

Their personal history is becoming a product asset.

And this is how Market Mirror can grow beyond a dashboard.

It becomes a personal archive of someone's crypto journey.
9. Solana integration: make it meaningful
The hackathon requires Solana usage. Simply displaying a Solana logo or a wallet connect button without using the resulting identity would be weak.

I'd implement three things:

1. Solana wallet identity

Allow users to connect Phantom or another compatible wallet.

Use wallet signatures to verify ownership and associate observed activity with their profile.

2. Solana ecosystem intelligence

Use CoinGecko's GeckoTerminal-powered endpoints to discover Solana pools, token activity, liquidity and historical market performance.

3. On-chain Mirror Passport — future expansion

Eventually, users can mint an optional, non-transferable or user-controlled credential representing a snapshot of their crypto identity.

For the hackathon, I would not make this mandatory. The actual product is the intelligence platform, not another NFT minting application.

The wallet connection and meaningful Solana data integration are enough to establish the chain component, subject to the hackathon's implementation requirements.

10. Hackathon strategy: what we build first
Here's where I want to be ruthless about scope.

The Long Tail listing identifies four principal tracks, including Consumer Apps and Analytics, Data & Media. It specifically evaluates usefulness, CoinGecko data usage, execution, Solana integration and demo quality. 

Superteam Earn+1

Recommended track
Consumer Apps
Why? Market Mirror is ultimately a product for everyday crypto users, including people who don't trade professionally.

The interface should make complicated market data understandable to anyone.

Our competitive advantage
- Personalization instead of generic market dashboards.
- Historical memory instead of isolated market snapshots.
- CoinGecko data driving meaningful user experiences.
- A shareable identity layer that creates distribution.
- Solana integration without forcing users into unnecessary transactions.

The build priorities
P0 — Must work for submission
Essential
1. Landing page and onboarding.
2. Solana wallet connection and signature verification.
3. Interest selection and watchlist.
4. CoinGecko live market data integration.
5. Crypto DNA profile generation.
6. Market Radar with category and trending data.
7. Conviction Ledger with historical outcome tracking.
8. At least one working Mirror Card export.

P1 — Differentiators
If time allows
- Wallet-based activity analysis.
- On-chain Solana pool discovery.
- Mirror Timeline.
- Personalized daily briefing.
- Advanced market comparisons.
  
  P2 — Post-hackathon roadmap
- Multi-chain wallet identity.
- Automated weekly and monthly reports.
- Social sharing and friend comparisons.
- Optional on-chain Mirror Passport.
- Advanced market intelligence and alerts.

11. Development schedule
Today is December 8, and the Long Tail submission deadline is December 15 at 23:59 UTC. That's seven calendar days of development remaining, including today. 

Superteam Earn+1

I'd organize the build like this:
1. December 8 — Foundation
   
   Finalize the product architecture, secure CoinGecko Analyst access, create the repository, configure Supabase and build the design system.
2. December 9 — Identity
   
   Build onboarding, authentication, wallet connection and user preferences.
3. December 10 — CoinGecko integration
   
   Connect markets, trending, categories, historical data and global statistics. Build the shared caching layer.
4. December 11 — Market Mirror
   
   Build Crypto DNA, watchlists and the main personalized dashboard.
5. December 12 — Intelligence
   
   Build Market Radar, market comparisons and the Conviction Ledger.
6. December 13 — Shareability
   
   Build Mirror Cards, historical snapshots and the Mirror Timeline.
7. December 14 — Polish and testing
   
   Test wallet connections, data accuracy, loading states, mobile responsiveness and deployment.
8. December 15 — Submission
   
   Record the demo, complete README, verify links, submit before the deadline.

Important: The Long Tail listing says complimentary Analyst access needs to be claimed by December 12 at 23:59 UTC. Do that immediately rather than waiting until the API becomes essential. 

Superteam Earn Listing


12. The three-minute judging demo
This could make or break the submission.

Don't spend three minutes explaining API endpoints. Show the judges what the product does.

I'd structure the demo as follows.
Demo storyboard
180 seconds

0:00–0:25 — The problem

25 sec

"Crypto has endless market dashboards, but none of them truly understand your relationship with the market."

0:25–0:55 — Identity

30 sec

Connect a wallet, choose interests and generate a Crypto DNA profile.

0:55–1:25 — CoinGecko

30 sec

Show live CoinGecko market data, trending categories and Solana pools. Explain how the data powers personalized intelligence.

1:25–1:55 — Conviction Ledger

30 sec

Create a prediction, compare it against historical market data and show how outcomes are tracked.

1:55–2:25 — Mirror Moments

30 sec

Generate a shareable personal crypto identity card.

2:25–3:00 — The vision

35 sec

Explain how the platform evolves into a personal crypto intelligence companion that becomes more valuable as it accumulates market and user history.

13. What we should measure
Don't just measure how many API calls we make.

Measure whether the product creates value.
Metric	What it tells us
Profile completion	Can users understand onboarding?
Wallet connection rate	Is wallet identity useful?
Watchlist creation	Are users expressing genuine interests?
Daily Mirror engagement	Does personalization drive retention?
Predictions recorded	Are users building a history?
Mirror Cards shared	Is there organic distribution?
Returning users	Does the product have staying power?

Our strongest product metric should be weekly active users who receive at least one meaningful personalized insight.

That measures whether Market Mirror is actually doing its job.

14. What could kill this idea?
I want to address these before we start coding.
Risk	Our solution
Looks like another portfolio tracker	Make personal identity and market memory the core
Too many features	Prioritize five working experiences
CoinGecko integration looks superficial	Make market data drive every intelligence feature
Wallet support becomes complicated	Start with Solana, then add EVM support
AI generates nonsense	Use deterministic calculations and explainable insights
No reason to return	Daily Mirror, market events and Conviction Ledger
No differentiation	Own the personal crypto history and identity layer

There's also an important limitation: historical CoinGecko data cannot magically tell us what a user's wallet or interests looked like before we started recording them. We need to distinguish imported historical wallet activity from snapshots collected prospectively.

15. The final product decision
Here's how I'd lock the project.








dribbble.com


MARKET MIRROR
See the market. Understand yourself.
Category: Personalized crypto intelligence.

Primary audience: Everyone in crypto.

Core data provider: CoinGecko API.

Blockchain: Solana.

Identity model: Wallet activity + self-declared interests.

Core differentiator: A continuously evolving record of an individual's relationship with the crypto market.

Primary retention mechanism: Daily Mirror + Conviction Ledger + Mirror Timeline.

Hackathon track: Consumer Apps.

The long-term vision

Market Mirror becomes the place people visit to understand not just what is happening in crypto, but how they fit into it, what they have learned and where their attention should go next.

My last recommendation before we build
There is one feature I would protect above everything else: the Mirror Timeline.

Crypto identity is normally fragmented across years of wallet transactions, watchlists, screenshots, predictions and memories.

Market Mirror can bring those things together into one evolving history.

That's harder to copy than a dashboard. It's also a much better reason for someone to stay.

And I'd avoid turning the product into an AI chatbot. AI can explain insights later, but the underlying value must come from reliable data, good calculations and accumulated history.
Immediate next steps
1. Register and claim your CoinGecko Analyst access: Long Tail hackathon.
2. Review the CoinGecko API documentation.
3. Create a fresh GitHub repository for Market Mirror.
4. Build the data layer before polishing the UI.
One thing I want us to preserve: Your ₦0/free-tier development constraint. We should use the complimentary hackathon API access, Supabase free tier, Vercel free tier and open-source libraries wherever possible. Don't introduce paid AI APIs or infrastructure just to make the demo look intelligent.

The product should be useful even if every AI feature is switched off.

That's the version I'd put my effort behind.