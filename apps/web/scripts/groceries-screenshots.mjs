// Screenshots of the nine grocery states in design/groceries-screens.png, on the design's fixed list
// (/groceries?list=reference), using the installed Chrome. Also shoots the states the design doesn't
// draw (loading, one app failing, all failing, an item running out, 1 and 2 apps) and the real list.
// Usage: node scripts/groceries-screenshots.mjs [outDir] [baseUrl] [width] [height]   (dev server on :3001)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'screenshots';
const base = process.argv[3] ?? 'http://localhost:3001';
const size = { width: Number(process.argv[4] ?? 390), height: Number(process.argv[5] ?? 844) };
const profile = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });

const row = (p, name) => p.getByRole('checkbox', { name: new RegExp(`^${name}\\b`) });
const untick = async (p, ...names) => {
  for (const n of names) await row(p, n).click();
};
/** Scroll the list so this group's heading sits just under the stuck app cards. */
const scrollTo = async (p, heading, offset = 190) => {
  await p.evaluate(([h, off]) => {
    const el = [...document.querySelectorAll('h2')].find((x) => x.textContent === h);
    const sc = el.closest('.gr-scroll');
    sc.scrollTop += el.getBoundingClientRect().top - off;
  }, [heading, offset]);
};

const REF = '/groceries?list=reference';
const states = {
  list: { url: REF, act: async () => {} },
  item: { url: REF, act: async (p) => { await untick(p, 'Onions'); await p.getByRole('button', { name: 'Compare prices for potatoes' }).click(); } },
  flip: { url: REF, act: async (p) => { await untick(p, 'Sarson', 'Atta', 'Rice', 'Moong dal', 'Toor dal'); await p.evaluate(() => { document.querySelector('.gr-scroll').scrollTop = 0; }); } },
  local: { url: REF, act: async (p) => p.getByRole('button', { name: 'Buy from sabziwala' }).click() },
  share: { url: REF, act: async (p) => { await p.getByRole('button', { name: 'Buy from sabziwala' }).click(); await p.getByRole('button', { name: 'Send list' }).click(); } },
  filling: {
    url: REF,
    clock: true,
    act: async (p) => {
      const now = await p.evaluate(() => Date.now());
      await p.clock.pauseAt(now + 50);
      await p.getByRole('button', { name: 'Order on Instamart' }).click();
      // One item every 90 ms: 17 in, as in the design. The sheet's 340 ms slide is long done.
      await p.clock.runFor(17 * 90 + 20);
    },
    // Real time for CSS and WAAPI transitions to finish; the paused clock adds no more items.
    settle: 600,
  },
  ready: { url: REF, act: async (p) => { await p.getByRole('button', { name: 'Order on Instamart' }).click(); await p.getByText('Your Instamart cart is ready').waitFor(); } },
  scrolled: { url: REF, act: async (p) => { await untick(p, 'Atta', 'Rice'); await scrollTo(p, 'Dal, rice, atta', 190); } },
  basics: {
    url: REF,
    act: async (p) => {
      await untick(p, 'Atta', 'Rice');
      await p.getByRole('button', { name: 'Cooking oil' }).click();
      await p.evaluate(() => { const sc = document.querySelector('.gr-scroll'); sc.scrollTop = sc.scrollHeight; });
    },
  },
  // Not in the design.
  'x-loading': { url: `${REF}&sim=slow`, act: async () => {}, settle: 300 },
  'x-fail-one': { url: `${REF}&sim=fail-blinkit`, act: async () => {} },
  'x-fail-all': { url: `${REF}&sim=fail-all`, act: async () => {} },
  'x-runout': { url: `${REF}&sim=runout`, act: async (p) => { await p.getByRole('button', { name: 'Order on Instamart' }).click(); await p.getByText('Your Instamart cart is ready').waitFor(); } },
  'x-two-apps': { url: `${REF}&stores=swiggy,blinkit`, act: async () => {} },
  'x-one-app': { url: `${REF}&stores=swiggy`, act: async () => {} },
  'x-empty': {
    url: REF,
    act: async (p) => {
      await p.getByRole('button', { name: 'Buy from sabziwala' }).click();
      const ticked = p.getByRole('checkbox', { checked: true });
      while (await ticked.count()) await ticked.first().click();
      await p.evaluate(() => { document.querySelector('.gr-scroll').scrollTop = 0; });
    },
  },
  'x-real-list': { url: '/groceries', act: async () => {} },
};

const only = process.env.STATES?.split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [name, s] of Object.entries(states)) {
    if (only && !only.includes(name)) continue;
    const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await ctx.addInitScript((pr) => {
      if (!localStorage.getItem('mealapp.first-run.v1')) localStorage.setItem('mealapp.first-run.v1', pr);
        // Monday 8:00 (dev clock), so /plan opens on Monday with the whole week planned, as in the design.
        if (!localStorage.getItem('mealapp.dev.clock')) localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 0, minutes: 480 }));
    }, profile);
    const page = await ctx.newPage();
    if (s.clock) await page.clock.install();
    await page.goto(`${base}${s.url}`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { level: 1 }).waitFor();
    // Every app has answered (or failed): the first-load choice is made before anything is tapped.
    if (!s.url.includes('sim=slow') && !s.clock) await page.waitForFunction(() => !document.body.innerText.includes('Checking'));
    else if (s.clock) await page.waitForTimeout(1500);
    await s.act(page);
    await page.waitForTimeout(s.settle ?? 700);
    const file = join(out, `${size.width}x${size.height}-${name}.png`);
    await page.screenshot({ path: file });
    console.log(file);
    await ctx.close();
  }
} finally {
  await browser.close();
}
