// Creates (or reuses) a DEMO guest profile for the video: interests, watchlist and three Ledger calls that
// were "made" 9–16 days ago. Entry prices are the REAL CoinGecko prices at those moments (market_chart/range),
// so when the app scores them it does so on real data. Prints no secrets. Writes the profile id to demo-profile.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync('../.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const cg = async (path) => {
  const r = await fetch(`https://pro-api.coingecko.com/api/v3${path}`, { headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY } });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
};
const priceAt = async (id, ms) => {
  const d = await cg(`/coins/${id}/market_chart/range?vs_currency=usd&from=${Math.floor(ms / 1000 - 3 * 3600)}&to=${Math.floor(ms / 1000 + 3 * 3600)}`);
  let best = null;
  for (const p of d.prices) if (!best || Math.abs(p[0] - ms) < Math.abs(best[0] - ms)) best = p;
  return { ts: best[0], price: best[1] };
};

const file = 'demo-profile.json';
let pid = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).pid : null;
if (pid) {
  await db.from('profiles').delete().eq('id', pid); // cascade clears the old demo data
}
const { data: p, error } = await db.from('profiles').insert({}).select('id').single();
if (error) throw error;
pid = p.id;

await db.from('profile_types').insert(['trader', 'defi_explorer'].map((type) => ({ profile_id: pid, type })));
const interests = ['decentralized-finance-defi', 'artificial-intelligence', 'meme-token', 'layer-1'];
await db.from('interests').insert(interests.map((category_id) => ({ profile_id: pid, category_id, weight: 1 })));
const watch = ['solana', 'jupiter-exchange-solana', 'render-token', 'bonk', 'raydium', 'pyth-network'];
const now = Date.now();
await db.from('watchlist').insert(watch.map((coin_id, i) => ({ profile_id: pid, coin_id, added_at: new Date(now - (20 - i) * 864e5).toISOString() })));

const calls = [
  { coin_id: 'solana', direction: 'up', target_pct: 5, deadline_days: 7, benchmark_id: 'bitcoin', daysAgo: 16 },
  { coin_id: 'jupiter-exchange-solana', direction: 'outperform', target_pct: 3, deadline_days: 7, benchmark_id: 'solana', daysAgo: 12 },
  { coin_id: 'bonk', direction: 'down', target_pct: 8, deadline_days: 7, benchmark_id: 'solana', daysAgo: 10 },
];
for (const c of calls) {
  const entryMs = now - c.daysAgo * 864e5;
  const [a, b] = [await priceAt(c.coin_id, entryMs), await priceAt(c.benchmark_id, entryMs)];
  const { daysAgo, ...row } = c;
  const { error: e } = await db.from('calls').insert({
    ...row, profile_id: pid, entry_price: a.price, benchmark_entry_price: b.price,
    entry_ts: new Date(entryMs).toISOString(), deadline_at: new Date(entryMs + c.deadline_days * 864e5).toISOString(),
    created_at: new Date(entryMs).toISOString(),
  });
  if (e) throw e;
}
// the guard trigger requires the profile_types check values; verify what we wrote
const { count } = await db.from('calls').select('id', { count: 'exact', head: true }).eq('profile_id', pid);
writeFileSync(file, JSON.stringify({ pid }, null, 2));
console.log('demo profile ready, calls:', count);
