// Screenshots of the six week-plan states from design/weekplan-screens.png, using the installed Chrome.
// Usage: node scripts/screenshots.mjs [outDir] [baseUrl]   (dev server on :3001 by default)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { plannedState } from './seed.mjs';

const out = process.argv[2] ?? 'screenshots';
const base = process.argv[3] ?? 'http://localhost:3001';
const sizes = [{ width: 390, height: 844 }, { width: 360, height: 640 }];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// Monday 8:00 (dev clock), so /plan opens on Monday with the whole week planned, as in the design.
const MONDAY = JSON.stringify({ weekday: 0, minutes: 480 });

/** Open Monday's lunch card, then tap its sabzi (the dal when there is none). */
const openLunchSwap = async (p) => {
  await p.locator('button[aria-expanded="false"][aria-label^="Lunch"]').first().click();
  await p.waitForTimeout(400);
  await p.locator('[data-focus-key="0:sabzi"], [data-focus-key="0:dal"]').first().click();
};
/** The first day of the week with something to soak the evening before. */
const soakDay = async (p) => {
  for (const day of WEEKDAYS) {
    await p.getByRole('button', { name: day, exact: true }).click();
    await p.waitForTimeout(250);
    if (await p.getByText(/^Soak .* tonight$/).first().isVisible().catch(() => false)) return;
  }
};

const states = {
  day: async () => {},
  week: async (p) => p.getByRole('button', { name: 'Week', exact: true }).click(),
  swap: openLunchSwap,
  swapped: async (p) => {
    await openLunchSwap(p);
    await p.waitForTimeout(500);
    await p.getByRole('dialog').locator('button').filter({ has: p.locator('span.block.font-bold') }).first().click();
  },
  soak: soakDay,
  cook: async (p) => p.getByRole('button', { name: 'Send this day to your cook' }).click(),
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  // Plan the week once (behind the 6.5 s loader) and reuse it for every shot.
  const planned = await plannedState(browser, base, MONDAY);
  for (const size of sizes) {
    for (const [name, act] of Object.entries(states)) {
      const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: true, isMobile: true, storageState: planned });
      const page = await ctx.newPage();
      await page.goto(`${base}/plan`, { waitUntil: 'networkidle' });
      await page.getByRole('link', { name: /See groceries/ }).waitFor({ timeout: 60000 });
      await act(page);
      await page.waitForTimeout(700);
      const file = join(out, `${size.width}x${size.height}-${name}.png`);
      await page.screenshot({ path: file });
      console.log(file);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
