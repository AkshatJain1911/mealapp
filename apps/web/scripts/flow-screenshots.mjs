// The eight states of design/flow-screens.png, in its order (row 1: setting up; row 2: after setup).
// Usage: node scripts/flow-screenshots.mjs [outDir] [baseUrl] [--small]   (dev server on :3001)
// --small shoots at 360×640 instead of 390×844. Compare with: node scripts/compare-flow.mjs <outDir>
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const small = process.argv.includes('--small');
const out = args[0] ?? 'screenshots/flow';
const base = args[1] ?? 'http://localhost:3001';
mkdirSync(out, { recursive: true });

const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });
const clock = (weekday, minutes) => JSON.stringify({ weekday, minutes });

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: small ? { width: 360, height: 640 } : { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  const setClock = (c) => page.evaluate((v) => localStorage.setItem('mealapp.dev.clock', v), c);
  const shot = async (name) => {
    await page.evaluate(() => document.querySelectorAll('.wp-scroll, .gr-scroll').forEach((e) => { e.scrollTop = 0; }));
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log('shot', name);
  };
  const home = async () => {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /Your week/ }).waitFor();
    // At 7 pm on a fresh day Today asks about lunch; answer it as the design's day has.
    const ate = page.getByRole('button', { name: 'We ate it' });
    if (await ate.isVisible().catch(() => false)) await ate.click();
    await page.waitForTimeout(500);
  };

  await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([p, d, c]) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', d);
    localStorage.setItem('mealapp.dev.clock', c);
  }, [PROFILE, DRAFT, clock(0, 8 * 60)]);
  // Monday morning, so the whole week is planned, as in the design. The last answer starts the setup.
  await page.goto(`${base}/onboarding?step=slots`, { waitUntil: 'domcontentloaded' });
  await page.locator('form button[type=submit]').click();
  await page.getByRole('link', { name: /See groceries/ }).waitFor();
  await shot('1-setup-day');
  await page.getByRole('button', { name: 'Week', exact: true }).click();
  await shot('2-setup-week');
  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.getByRole('button', { name: 'I’ll order later' }).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /^Order on /.test(b.textContent ?? '') && !b.disabled));
  await shot('3-setup-groceries');
  await page.getByRole('button', { name: 'I’ll order later' }).click();
  await page.getByRole('link', { name: /Your week/ }).waitFor();

  // Wednesday evening, as the design's home.
  await setClock(clock(2, 19 * 60));
  await home();
  await shot('4-home-not-ordered');

  await page.getByRole('link', { name: /Groceries/ }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /^Order on /.test(b.textContent ?? '') && !b.disabled));
  await shot('7-groceries-from-home');
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('link', { name: /Your week/ }).waitFor();

  await page.getByRole('link', { name: /Your week/ }).click();
  await page.getByRole('button', { name: 'Monday', exact: true }).click();
  await shot('6-week-from-home');
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('link', { name: /Your week/ }).waitFor();

  await page.getByRole('button', { name: 'I have everything' }).click();
  // A fresh load: the design has no toast here.
  await home();
  await shot('5-home');

  await setClock(clock(6, 9 * 60));
  await home();
  await shot('8-sunday');
  await ctx.close();
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
