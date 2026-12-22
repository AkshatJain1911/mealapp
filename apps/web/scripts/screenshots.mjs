// Screenshots of the six week-plan states from design/weekplan-screens.png, using the installed Chrome.
// Usage: node scripts/screenshots.mjs [outDir] [baseUrl]   (dev server on :3001 by default)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'screenshots';
const base = process.argv[3] ?? 'http://localhost:3001';
const sizes = [{ width: 390, height: 844 }, { width: 360, height: 640 }];
const profile = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });

const states = {
  day: async () => {},
  week: async (p) => p.getByRole('button', { name: 'Week', exact: true }).click(),
  swap: async (p) => p.getByRole('button', { name: 'Aloo methi', exact: true }).click(),
  swapped: async (p) => {
    await p.getByRole('button', { name: 'Aloo methi', exact: true }).click();
    await p.waitForTimeout(500);
    await p.getByRole('button', { name: /^Gajar matar/ }).click();
  },
  soak: async (p) => p.getByRole('button', { name: 'Friday', exact: true }).click(),
  cook: async (p) => p.getByRole('button', { name: 'Send this day to your cook' }).click(),
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const size of sizes) {
    for (const [name, act] of Object.entries(states)) {
      const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      await ctx.addInitScript((p) => {
        if (!localStorage.getItem('mealapp.first-run.v1')) localStorage.setItem('mealapp.first-run.v1', p);
        // Monday 8:00 (dev clock), so /plan opens on Monday with the whole week planned, as in the design.
        if (!localStorage.getItem('mealapp.dev.clock')) localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 0, minutes: 480 }));
      }, profile);
      const page = await ctx.newPage();
      await page.goto(`${base}/plan`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1 }).waitFor();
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
