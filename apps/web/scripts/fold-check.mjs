// At 390x844, tonight's dinner card and both its buttons (Start cooking, Not feeling this?) must be
// visible on home without scrolling, in each state that can be on screen at dinner time (19:00).
// Also checks home, /want and /plan at 360x640 for anything wider than the screen.
// Usage: node scripts/fold-check.mjs [baseUrl]   (dev server on :3001)
import { chromium } from 'playwright-core';

const base = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:3001';
const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); console.log(ok ? 'ok  ' : 'FAIL', what); };

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(([p, d]) => {
      localStorage.clear();
      localStorage.setItem('mealapp.first-run.v1', p);
      localStorage.setItem('mealapp.onboarding.v1', d);
      localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 2, minutes: 19 * 60 }));
    }, [PROFILE, DRAFT]);
    await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /See groceries/ }).click();
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await page.getByRole('link', { name: /^Your week/ }).waitFor();
    const home = async () => {
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      await page.getByRole('link', { name: /^Your week/ }).waitFor();
      await page.waitForTimeout(400);
      if (await page.getByRole('button', { name: 'We ate it' }).isVisible().catch(() => false)) {
        await page.getByRole('button', { name: 'We ate it' }).click();
        await page.waitForTimeout(300);
      }
    };
    const dev = async (label) => {
      await page.getByRole('button', { name: 'Dev: try different moments' }).click();
      await page.getByRole('button', { name: label }).first().click();
      if (await page.getByRole('dialog', { name: 'Dev: try different moments' }).isVisible()) await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    };
    const wide = async (where) => {
      const over = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        return [...document.querySelectorAll('body *')].filter((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.right <= w + 1) return false;
          // Inside a horizontal scroller (the chips) is fine.
          for (let p = el.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible' && p.scrollWidth > p.clientWidth) return false;
          return true;
        }).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`).slice(0, 3);
      });
      check(over.length === 0, `${viewport.width}x${viewport.height} ${where}: nothing wider than the screen${over.length ? ` (${over.join(', ')})` : ''}`);
    };

    for (const s of ['Plan made, not ordered yet', 'Just back from Instamart', 'Groceries bought', 'Something was out of stock']) {
      await home();
      await dev('Fresh plan, nothing done today');
      await dev(s);
      await home();
      if (viewport.height === 844) {
        const boxes = await Promise.all(['Start cooking', 'Not feeling this?'].map((n) => page.getByRole('button', { name: n }).boundingBox()));
        const card = await page.getByText('Dinner tonight').boundingBox();
        const ok = card && boxes.every((b) => b && b.y >= 0 && b.y + b.height <= 844);
        check(!!ok, `390x844 "${s}": dinner and both buttons on screen (${boxes.map((b) => (b ? Math.round(b.y + b.height) : 'none')).join(', ')} ≤ 844)`);
      }
      await wide(`home, ${s}`);
    }
    for (const path of ['/want', '/want?food=fish', '/want?way=jain', '/want?way=vrat', '/plan', '/groceries']) {
      await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(900);
      await wide(path);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(fails.length ? `${fails.length} failed` : 'all passed');
process.exit(fails.length ? 1 : 0);
