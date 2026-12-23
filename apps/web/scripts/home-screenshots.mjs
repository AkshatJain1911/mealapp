// Screenshots of every Today state at 390x844 (and 360x640 with --small), set up through the dev panel.
// Usage: node scripts/home-screenshots.mjs [outDir] [baseUrl] [--small]   (dev server on :3001)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const small = process.argv.includes('--small');
const out = args[0] ?? 'screenshots/home';
const base = args[1] ?? 'http://localhost:3001';
mkdirSync(out, { recursive: true });
const viewport = small ? { width: 360, height: 640 } : { width: 390, height: 844 };

const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([p, d]) => {
    localStorage.clear();
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', d);
    localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 2, minutes: 19 * 60 }));
  }, [PROFILE, DRAFT]);

  // Setup first: the plan, the groceries, "I'll order later". Then the app opens on home.
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.getByRole('button', { name: 'I’ll order later' }).click();
  await page.getByRole('link', { name: /^Your week/ }).waitFor();

  const home = async () => {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /^Your week/ }).waitFor();
    await page.waitForTimeout(400);
  };
  const dev = async (...labels) => {
    await page.getByRole('button', { name: 'Dev: try different moments' }).click();
    for (const l of labels) await page.getByRole('button', { name: l, exact: false }).first().click();
    if (await page.getByRole('dialog', { name: 'Dev: try different moments' }).isVisible()) await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  };
  const shot = async (name) => {
    await page.evaluate(() => document.querySelectorAll('.wp-scroll').forEach((e) => { if (!e.closest('[role=dialog]')) e.scrollTop = 0; }));
    await page.waitForTimeout(450);
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log('shot', name);
  };

  await home();
  await dev('Fresh plan, nothing done today', 'Groceries bought');
  // Lunch was cooked without cooking mode, so Today asks once; answer it as the design's day has.
  await page.getByRole('button', { name: 'We ate it' }).click();
  await shot('01-day');

  await page.getByRole('button', { name: 'Not feeling this?' }).click();
  await shot('02-mood');

  // "Something new" pick: the first row in that group.
  const fresh = page.locator('section', { hasText: 'Something new' }).getByRole('button').first();
  if (await fresh.count()) {
    await fresh.click();
    await shot('03-picked-new');
  } else {
    await page.keyboard.press('Escape');
  }

  await dev('Fresh plan, nothing done today', 'Plan made, not ordered yet');
  await page.getByRole('button', { name: 'We ate it' }).click();
  await page.waitForTimeout(800); // quotes
  await shot('04-not-ordered');

  await dev('Lunch time', 'Just back from Instamart');
  await shot('05-asked');

  await dev('Evening', 'Groceries bought');
  if (await page.getByRole('button', { name: 'We ate it' }).count()) await page.getByRole('button', { name: 'We ate it' }).click();
  await page.getByRole('button', { name: 'Start cooking' }).click();
  await page.getByRole('dialog').last().waitFor();
  const next = page.getByRole('button', { name: 'Next' });
  if (await next.isVisible().catch(() => false)) await next.click(); // past the ingredients, to the first step
  await shot('06-cooking');
  await page.getByRole('button', { name: 'Stop cooking' }).click();

  await dev('After dinner');
  await shot('07-after-dinner');

  await dev('Fresh plan, nothing done today', 'Sunday, time for next week', 'Morning');
  await shot('08-sunday');
  await page.getByRole('button', { name: 'Look at next week' }).click();
  await page.getByRole('heading', { name: 'Next week', exact: true }).waitFor();
  await shot('08b-next-week');
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('button', { name: 'Dev: try different moments' }).waitFor();

  await dev('Wed', 'Evening', 'Back after a break, no plan');
  await shot('09-noplan');

  await dev('Fresh plan, nothing done today', 'Evening');
  await page.getByRole('button', { name: /^Recipe$/ }).click();
  await shot('10-recipe');
  await page.keyboard.press('Escape');

  await dev('Something was out of stock');
  await shot('11-missing');

  await dev('Fresh plan, nothing done today', 'Groceries bought', 'Skipped lunch');
  await shot('12-missed');

  await dev('Fresh plan, nothing done today', 'Groceries bought', 'Evening');
  await page.getByRole('button', { name: 'We ate it' }).click();
  await page.getByRole('button', { name: 'Not feeling this?' }).click();
  await page.getByRole('button', { name: 'Eating out or ordering in' }).click();
  await shot('13-out');
} finally {
  await browser.close();
}
if (errors.length) {
  console.log('PAGE ERRORS:\n' + errors.join('\n'));
  process.exitCode = 1;
}
