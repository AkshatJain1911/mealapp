// End-to-end check that the grocery list follows the plan, using the installed Chrome.
// Opens /plan, goes to /groceries, goes Back, swaps the lunch sabzi for the first alternative, and
// checks that /groceries changed and that the plan kept the swap, also after a fresh load.
// Usage: node scripts/groceries-swap-check.mjs [baseUrl]   (dev server on :3001 by default)
import { chromium } from 'playwright-core';
import { plannedState } from './seed.mjs';

const base = process.argv[2] ?? 'http://localhost:3001';
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
};

/** Every grocery row's text: name then pack, e.g. "Methi3 bunches". */
async function rows(page) {
  const boxes = page.getByRole('checkbox');
  await boxes.first().waitFor();
  return boxes.evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
}
const savedWeek = (page) => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('mealapp.v2')).week.plan.week));

const browser = await chromium.launch({ channel: 'chrome' });
try {
  // Monday 8:00 (dev clock), so today's lunch is still to come whatever the real time.
  const storageState = await plannedState(browser, base, JSON.stringify({ weekday: 0, minutes: 480 }));
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, storageState });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail(`page error: ${e.message}`));
  const groceries = async () => {
    await page.getByRole('link', { name: /See groceries/ }).click();
    await page.waitForURL('**/groceries**');
    return rows(page);
  };
  await page.goto(`${base}/plan`);
  const before = await groceries();
  const weekBefore = await savedWeek(page);
  console.log(`before: ${before.length} rows`);

  await page.getByRole('button', { name: 'Back to your week' }).click();
  await page.waitForURL('**/plan**');
  await page.locator('button[aria-expanded="false"][aria-label^="Lunch:"]').click(); // meals start closed
  await page.locator('[data-focus-key$=":sabzi"]').first().click();
  await page.getByRole('dialog').getByRole('button', { name: /₹|Same/ }).first().click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });

  const after = await groceries();
  const weekAfter = await savedWeek(page);
  if (weekAfter === weekBefore) fail('the swap did not change the plan');
  const changed = after.filter((r) => !before.includes(r)).concat(before.filter((r) => !after.includes(r)).map((r) => `gone: ${r}`));
  if (!changed.length) fail('the grocery list did not change after the swap');
  console.log(`changed:\n  ${changed.join('\n  ')}`);

  await page.getByRole('button', { name: 'Back to your week' }).click();
  await page.waitForURL('**/plan**');
  if ((await savedWeek(page)) !== weekAfter) fail('the plan lost the swap');

  await page.goto(`${base}/groceries`);
  if (JSON.stringify(await rows(page)) !== JSON.stringify(after)) fail('a fresh /groceries load shows a different list');

  await ctx.close();
  console.log(process.exitCode ? 'swap check FAILED' : 'swap check passed');
} finally {
  await browser.close();
}
