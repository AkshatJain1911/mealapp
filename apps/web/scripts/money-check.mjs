// Stages 1 and 2 end to end, in the installed Chrome at 390x844:
//  buy the week → swap on /plan → the black bar → order the new items → "Did your order go through?"
//  "Not yet" (items back to buy, the main order stays bought) → order again → "Yes" → nothing left;
//  then cook Monday's dinner and see "this week" and "total saved" both rise.
// Usage: node scripts/money-check.mjs [outDir] [baseUrl]   (dev server on :3001)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const out = args[0] ?? 'screenshots/money';
const base = args[1] ?? 'http://localhost:3001';
mkdirSync(out, { recursive: true });
const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });

const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: join(out, `${name}.png`) }); console.log('shot', name); };
  const clock = (weekday, minutes) => page.evaluate(([w, m]) => localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: w, minutes: m })), [weekday, minutes]);
  const doc = () => page.evaluate(() => JSON.parse(localStorage.getItem('mealapp.v2') ?? 'null'));
  const home = async () => {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /^Your week/ }).waitFor();
    await page.waitForTimeout(300);
  };
  const money = async () => {
    const label = await page.getByRole('button', { name: /^Money saved:/ }).getAttribute('aria-label');
    const [, week, total] = label.match(/₹([\d,]+) this week, ₹([\d,]+) in total/) ?? [];
    return { week: Number((week ?? '0').replace(/,/g, '')), total: Number((total ?? '0').replace(/,/g, '')) };
  };
  const pay = async () => {
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /^Order (on |\d+ items? on )/.test(b.textContent ?? '') && !b.disabled), null, { timeout: 20000 });
    await page.getByRole('button', { name: /^Order (on |\d+ items? on )/ }).click();
    const open = page.getByRole('button', { name: /^Open .* to pay$/ });
    await open.waitFor({ timeout: 20000 });
    await open.click();
  };

  await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([p, d]) => { localStorage.clear(); localStorage.setItem('mealapp.first-run.v1', p); localStorage.setItem('mealapp.onboarding.v1', d); }, [PROFILE, DRAFT]);
  await clock(0, 10 * 60);

  // ─── Buy the whole week during setup ───
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.waitForURL('**/groceries**');
  await pay();
  await page.waitForURL(`${base}/`);
  await page.getByText('Did your order go through?').waitFor();
  const before = await money();
  check(before.week === 0, `no app saving counted while the order waits (₹${before.week})`);
  await page.getByRole('button', { name: 'Yes, it did' }).click();
  await page.waitForTimeout(400);
  const bought = await money();
  check(bought.week > 0 && bought.total === bought.week, `app saving counted once confirmed (₹${bought.week})`);
  await shot('01-home-bought');

  // ─── Swap on /plan: the black bar ───
  await page.getByRole('link', { name: /^Your week/ }).click();
  await page.waitForURL('**/plan**');
  check(!(await page.getByText(/new items? to buy/).first().isVisible().catch(() => false)), 'no bar before any change');
  // Today's (Monday's) lunch: open the card, tap the sabzi (the dal when there is none), pick a dish
  // that needs something new ("Buy ₹…").
  await page.locator('button[aria-expanded="false"][aria-label^="Lunch"]').first().click();
  await page.waitForTimeout(400);
  await page.locator('[data-focus-key="0:sabzi"], [data-focus-key="0:dal"]').first().click();
  const sheet = page.getByRole('dialog');
  await sheet.waitFor();
  await shot('02-swap-sheet');
  await sheet.getByRole('button').filter({ hasText: /Buy ₹/ }).first().click();
  await page.waitForTimeout(500);
  const bar = page.getByRole('button', { name: /^Order ₹/ });
  check(await bar.waitFor({ timeout: 5000 }).then(() => true, () => false), 'the black bar shows after the swap');
  check(await page.getByText(/new items? to buy/).first().isVisible(), 'the bar names new items');
  await shot('03-plan-bar');
  await bar.click();
  await page.getByRole('dialog', { name: 'For your new meals' }).waitFor();
  await shot('04-buy-sheet');
  await pay();
  await page.waitForTimeout(600);
  await shot('05-plan-after-order');

  // ─── "Not yet": the items go back to buy; the main order stays bought ───
  await home();
  await page.getByText('Did your order go through?').waitFor();
  await shot('06-home-asked-extra');
  await page.getByRole('button', { name: 'Not yet' }).click();
  await page.waitForTimeout(400);
  let d = await doc();
  check(d.week.order.status === 'bought', 'main order still bought after "Not yet"');
  check(await page.getByText(/new items? to buy/).first().isVisible(), 'home shows new items to buy again');
  await page.goto(`${base}/groceries`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'New for your changes' }).waitFor({ timeout: 10000 });
  check(await page.getByRole('heading', { name: 'New for your changes' }).isVisible(), '/groceries lists them under New for your changes');
  await shot('07-groceries-new');

  // ─── Order again from /plan, and say yes ───
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /^Order ₹/ }).click();
  await page.getByRole('dialog', { name: 'For your new meals' }).waitFor();
  await pay();
  await home();
  await page.getByText('Did your order go through?').waitFor();
  await page.getByRole('button', { name: 'Yes, it did' }).click();
  await page.waitForTimeout(400);
  check(!(await page.getByText(/new items? to buy/).first().isVisible().catch(() => false)), 'nothing new to buy on home');
  await page.goto(`${base}/groceries`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('checkbox').first().waitFor();
  check(!(await page.getByRole('heading', { name: 'New for your changes' }).isVisible().catch(() => false)), '/groceries has nothing new');
  await shot('08-groceries-all-bought');
  const afterExtra = await (async () => { await home(); return money(); })();
  check(afterExtra.week === bought.week, `the later order adds no app saving (₹${afterExtra.week})`);

  // ─── Cook dinner: both totals rise ───
  await clock(0, 19 * 60);
  await home();
  await shot('09-home-dinner');
  const pre = await money();
  await page.getByRole('button', { name: 'Start cooking' }).click();
  const next = page.getByRole('button', { name: 'Next' });
  for (let i = 0; i < 12 && await next.isVisible().catch(() => false); i++) await next.click();
  await page.getByRole('button', { name: 'Done, let’s eat' }).click();
  await page.waitForTimeout(900);
  const post = await money();
  check(post.week > pre.week && post.total > pre.total, `cooking dinner raises this week (₹${pre.week} → ₹${post.week}) and total (₹${pre.total} → ₹${post.total})`);
  await shot('10-home-cooked');
  await page.getByRole('button', { name: /^Money saved:/ }).click();
  await page.getByRole('dialog', { name: 'Money saved' }).waitFor();
  await shot('11-savings-sheet');
} finally {
  await browser.close();
}
const real = errors.filter((e) => !/Download the React DevTools|favicon/.test(e));
if (real.length) console.log('page errors:\n' + real.join('\n'));
console.log(fails.length ? `${fails.length} failed` : 'all passed');
process.exit(fails.length || real.length ? 1 : 0);
