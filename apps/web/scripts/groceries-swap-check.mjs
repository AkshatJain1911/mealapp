// End-to-end check that the grocery list follows the plan, using the installed Chrome.
// Opens /plan (setup), goes to /groceries, goes back with the arrow, swaps Monday's aloo methi for gajar matar, and checks
// that /groceries changed (methi gone, more carrots) and that the plan kept the swap.
// Usage: node scripts/groceries-swap-check.mjs [baseUrl]   (dev server on :3001 by default)
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://localhost:3001';
const profile = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });

const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
};

/** Every grocery row's text: name then pack, e.g. "Methi3 bunches". */
async function rows(page) {
  await page.getByRole('heading', { level: 1 }).waitFor();
  const boxes = page.getByRole('checkbox');
  await boxes.first().waitFor();
  return boxes.evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript((p) => {
    if (!localStorage.getItem('mealapp.first-run.v1')) localStorage.setItem('mealapp.first-run.v1', p);
        // Monday 8:00 (dev clock), so /plan opens on Monday with the whole week planned, as in the design.
        if (!localStorage.getItem('mealapp.dev.clock')) localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 0, minutes: 480 }));
  }, profile);
  const page = await ctx.newPage();
  await page.goto(`${base}/plan`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).waitFor();

  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.waitForURL('**/groceries**');
  const before = await rows(page);
  console.log(`before: ${before.length} rows`);
  const methi = before.find((r) => /^Methi\d/.test(r));
  const carrotsBefore = before.find((r) => /^Carrots\d/.test(r));
  if (!methi) fail('the default week should need methi (aloo methi on Monday)');

  // During setup the groceries' back arrow returns to the plan.
  await page.getByRole('button', { name: 'Back to your week' }).click();
  await page.waitForURL('**/plan**');
  await page.getByRole('button', { name: 'Aloo methi', exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Gajar matar/ }).click();
  await page.getByRole('button', { name: 'Gajar matar', exact: true }).waitFor();

  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.waitForURL('**/groceries**');
  const after = await rows(page);
  console.log(`after: ${after.length} rows`);
  const carrotsAfter = after.find((r) => /^Carrots\d/.test(r));
  if (after.some((r) => /^Methi\d/.test(r))) fail('methi is still on the list after the swap');
  if (!carrotsAfter) fail('carrots are missing after the swap');
  else if (carrotsAfter === carrotsBefore) fail(`carrots did not change: ${carrotsAfter}`);
  const changed = after.filter((r) => !before.includes(r)).concat(before.filter((r) => !after.includes(r)).map((r) => `gone: ${r}`));
  console.log(`changed:\n  ${changed.join('\n  ')}`);

  // Back to the plan, with the swap still there.
  await page.getByRole('button', { name: 'Back to your week' }).click();
  await page.waitForURL('**/plan**');
  if (!(await page.getByRole('button', { name: 'Gajar matar', exact: true }).isVisible())) fail('the plan lost the swap');

  // A fresh load of /groceries reads the saved plan too.
  await page.goto(`${base}/groceries`, { waitUntil: 'networkidle' });
  const reloaded = await rows(page);
  if (reloaded.some((r) => /^Methi\d/.test(r))) fail('a fresh /groceries load still has methi');

  await ctx.close();
  console.log(process.exitCode ? 'swap check FAILED' : 'swap check passed');
} finally {
  await browser.close();
}
