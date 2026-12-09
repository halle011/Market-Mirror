// Captures real screenshots (and the data behind them) from the LIVE app for the demo video.
// Signed-in pages use the demo profile (demo-profile.json) via a short-lived session cookie. Prints no secrets.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';

const SITE = 'https://market-mirror-seven.vercel.app';
const HOST = new URL(SITE).host;
const PREVIEW_WALLET = 'gtagyESa99t49VmUqnnfsuowYnigSNKuYXdXWyXWNdd';
const OUT = 'public/shots';
mkdirSync(OUT, { recursive: true });

const env = Object.fromEntries(
  readFileSync('../.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const { pid } = JSON.parse(readFileSync('demo-profile.json', 'utf8'));
const token = await new SignJWT({ wallet: null }).setProtectedHeader({ alg: 'HS256' }).setSubject(pid).setIssuedAt().setExpirationTime('30m')
  .sign(new TextEncoder().encode(env.SESSION_SECRET));

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
});
const data = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(ctx, path, { width = 1600, height = 1000, dpr = 1.2, mobile = false } = {}) {
  const page = await ctx.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(SITE + path, { waitUntil: 'networkidle2', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await sleep(1500);
  return page;
}
const shot = async (page, name, opts = {}) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, ...opts });
  console.log('shot', name);
};
const clickText = async (page, text, sel = 'button') => {
  const ok = await page.evaluate((t, s) => {
    const el = [...document.querySelectorAll(s)].find((b) => b.textContent.trim() === t);
    if (el) el.click();
    return Boolean(el);
  }, text, sel);
  if (!ok) console.warn('not found:', text);
  await sleep(250);
};

// ── guest: landing + onboarding ─────────────────────────────────────────────
const guest = await browser.createBrowserContext();
{
  const p = await open(guest, '/');
  await shot(p, 'landing');
  await shot(p, 'landing-full', { fullPage: true });
  await p.close();

  const o = await open(guest, '/onboarding');
  await shot(o, 'onb-1-empty');
  for (const t of ['Trader', 'DeFi explorer']) await clickText(o, t);
  await shot(o, 'onb-1');
  await clickText(o, 'Continue →');
  await sleep(500);
  for (const t of ['DeFi', 'AI', 'Memecoins', 'Layer 1']) await clickText(o, t);
  await shot(o, 'onb-2');
  await clickText(o, 'Continue →');
  await sleep(500);
  await o.type('input[type="search"]', 'jupiter', { delay: 60 });
  await sleep(2500);
  await shot(o, 'onb-3');
  await o.close();
}
await guest.close();

// ── demo profile ───────────────────────────────────────────────────────────
const demo = await browser.createBrowserContext();
await demo.setCookie({ name: 'mm_session', value: token, domain: HOST, path: '/', httpOnly: true, secure: true, sameSite: 'Lax' });
{
  // the real sign-in message the wallet signs (nonce endpoint), for the sign-in scene
  const n = await (await fetch(`${SITE}/api/auth/nonce`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: PREVIEW_WALLET }) })).json();
  data.signMessage = n.message;

  const m = await open(demo, '/mirror');
  await shot(m, 'mirror');
  await shot(m, 'mirror-full', { fullPage: true });
  await m.close();

  const pv = await open(demo, `/preview/${PREVIEW_WALLET}`);
  await pv.waitForSelector('[aria-labelledby="dna-title"]', { timeout: 120000 });
  await sleep(1500);
  await shot(pv, 'preview');
  await shot(pv, 'preview-full', { fullPage: true });
  const dna = await pv.$('[aria-labelledby="dna-title"]');
  if (dna) await dna.screenshot({ path: `${OUT}/dna-card.png` });
  data.dna = await pv.evaluate(() => {
    const card = document.querySelector('[aria-labelledby="dna-title"]');
    const rows = [...card.querySelectorAll('[role="row"]')].slice(1).map((r) => {
      const cells = [...r.querySelectorAll('[role="cell"]')].map((c) => c.getAttribute('aria-label') || c.textContent.trim());
      return { cells, text: r.textContent.trim() };
    });
    return {
      archetype: card.querySelector('.display')?.textContent.trim() ?? null,
      why: card.querySelector('p')?.textContent.trim() ?? null,
      rows,
      gap: [...card.querySelectorAll('div')].find((d) => d.className.includes('why'))?.childNodes[0]?.textContent.trim() ?? null,
      source: card.querySelector('.src')?.textContent.trim() ?? null,
    };
  });
  await pv.close();

  const r = await open(demo, '/radar');
  await shot(r, 'radar');
  await shot(r, 'radar-full', { fullPage: true });
  const firstRow = await r.$('ol li');
  if (firstRow) {
    await firstRow.hover();
    await sleep(600);
    await shot(r, 'radar-hover');
  }
  data.radar = await r.evaluate(() => ({
    momentum: [...document.querySelectorAll('ol li')].slice(0, 10).map((li) => li.innerText.split('\n').filter(Boolean)),
    text: document.querySelector('main').innerText.slice(0, 4000),
  }));
  await r.close();

  const l = await open(demo, '/ledger'); // first view after the deadlines scores the demo calls
  await l.reload({ waitUntil: 'networkidle2' });
  await l.evaluate(() => document.fonts.ready);
  await sleep(1200);
  await shot(l, 'ledger');
  await shot(l, 'ledger-full', { fullPage: true });
  data.ledger = await l.evaluate(() => document.querySelector('main').innerText.slice(0, 4000));
  // fill the form (not submitted) to show the call sentence
  await clickText(l, 'SOL');
  await clickText(l, 'Beats benchmark');
  await clickText(l, '30d');
  await clickText(l, 'BTC');
  await sleep(500);
  const form = await l.$('section:has(> div.kicker + div)');
  await shot(l, 'ledger-form');
  await l.close();

  const mo = await open(demo, '/moments');
  await sleep(4000);
  await shot(mo, 'moments');
  await shot(mo, 'moments-full', { fullPage: true });
  for (const k of ['dna', 'call', 'move']) {
    const b64 = await mo.evaluate(async (kind) => {
      const r = await fetch(`/api/card/me/${kind}`);
      if (!r.ok) return null;
      const buf = new Uint8Array(await r.arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
      return btoa(s);
    }, k);
    if (b64) { writeFileSync(`${OUT}/card-${k}.png`, Buffer.from(b64, 'base64')); console.log('card', k); } else console.warn('no card', k);
  }
  await mo.close();

  // mobile
  for (const path of ['/radar', '/ledger']) {
    const mp = await open(demo, path, { width: 390, height: 844, dpr: 3, mobile: true });
    await shot(mp, `mobile-${path.slice(1)}`);
    await mp.close();
  }
}
await demo.close();
await browser.close();
writeFileSync('public/shots/data.json', JSON.stringify(data, null, 2));
console.log('done');
