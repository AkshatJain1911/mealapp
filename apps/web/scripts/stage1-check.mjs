// Stage 1 check: v1 → v2 migration in a real browser (a migrated household has finished setup, so
// /plan is "Your week" with a back arrow to home), the week fitting without scrolling, and a swap on
// /plan reaching /groceries, across a reload. The v1 save is the design's week; the swap picks the real
// planner's first alternative that costs more, so it needs something new.
// Usage: node scripts/stage1-check.mjs [outDir] [baseUrl]   (dev server on :3001)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'screenshots/stage1';
const base = process.argv[3] ?? 'http://localhost:3001';
mkdirSync(out, { recursive: true });
const profile = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });

// A real v1 save (from v1's own code, see store.test.ts): the 28 Dec mock week after swapping Monday's
// sabzi to gajar matar, skipping Tuesday lunch and "never" on upma; plus grocery ticks for that week.
const W = (date, theme, meals) => ({ date, theme, meals });
const S = (slot, dish_id) => ({ shape: 'standalone', slot, dish_id });
const V1_PLAN = JSON.stringify({
  week: {
    week_of: '2026-12-28',
    days: [
      W('2026-12-28', 'dal', { breakfast: S('breakfast', 'gobhi-paratha'), lunch: { shape: 'thali', slot: 'lunch', base_id: 'plain-rice', dal_id: 'dal-tadka', sabzi_id: 'gajar-matar' }, snack: S('snack', 'chai-makhana'), dinner: { shape: 'plate', slot: 'dinner', base_id: 'phulka', dish_id: 'gajar-matar' } }),
      W('2026-12-29', 'protein', { breakfast: S('breakfast', 'moong-dal-chilla'), lunch: { shape: 'thali', slot: 'lunch', base_id: 'plain-rice', dal_id: 'masoor-dal', sabzi_id: 'soya-chunks-curry' }, snack: S('snack', 'peanut-chaat'), dinner: { shape: 'plate', slot: 'dinner', base_id: 'phulka', dish_id: 'soya-chunks-curry' } }),
      W('2026-12-30', 'one_pot', { breakfast: S('breakfast', 'kanda-poha'), lunch: { shape: 'plate', slot: 'lunch', base_id: 'phulka', dish_id: 'aloo-gobi' }, snack: S('snack', 'masala-chaas'), dinner: S('dinner', 'moong-dal-khichdi') }),
      W('2026-12-31', 'stuffed_paratha', { breakfast: S('breakfast', 'methi-paratha'), lunch: { shape: 'plate', slot: 'lunch', base_id: 'phulka', dish_id: 'paneer-bhurji' }, snack: S('snack', 'bhuna-chana'), dinner: S('dinner', 'sattu-paratha') }),
      W('2027-01-01', 'fun', { breakfast: S('breakfast', 'besan-chilla'), lunch: { shape: 'plate', slot: 'lunch', base_id: 'plain-rice', dish_id: 'kadhi-pakora' }, snack: S('snack', 'poha-chivda'), dinner: S('dinner', 'veg-hakka-noodles') }),
      W('2027-01-02', 'special', { breakfast: S('breakfast', 'poori-sabzi'), lunch: { shape: 'thali', slot: 'lunch', base_id: 'plain-rice', dal_id: 'rajma', sabzi_id: 'patta-gobhi' }, snack: S('snack', 'guava-orange'), dinner: { shape: 'plate', slot: 'dinner', base_id: 'phulka', dish_id: 'patta-gobhi' } }),
      W('2027-01-03', 'special', { breakfast: S('breakfast', 'aloo-paratha'), lunch: { shape: 'plate', slot: 'lunch', base_id: 'makki-roti', dish_id: 'sarson-ka-saag' }, snack: S('snack', 'sprouts-chaat'), dinner: { shape: 'leftovers', slot: 'dinner' } }),
    ],
  },
  picks: { '0:sabzi': true },
  skipped: { '1:lunch': true },
  never: { upma: true },
  spins: 0,
});
const V1_GROCERIES = JSON.stringify({ week_of: '2026-12-28', picks: { off: { potato: true }, qty: { onion: 2 }, basics: { oil: true }, local: false }, store: 'zepto' });

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures++;
};
/** Every grocery row's text: name then pack, e.g. "Methi3 bunches". */
const rows = async (page) => {
  const boxes = page.getByRole('checkbox');
  await boxes.first().waitFor();
  return boxes.evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
};
const storage = (page) => page.evaluate(() => ({ v2: localStorage.getItem('mealapp.v2'), p1: localStorage.getItem('mealapp.plan.v1'), g1: localStorage.getItem('mealapp.groceries.v1') }));

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([p, plan, gro]) => {
    localStorage.clear();
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] }));
    localStorage.setItem('mealapp.plan.v1', plan);
    localStorage.setItem('mealapp.groceries.v1', gro);
    // Monday 10:00, so /plan opens on Monday as in the design.
    localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 0, minutes: 600 }));
  }, [profile, V1_PLAN, V1_GROCERIES]);

  // ─── /plan migrates ───
  await page.goto(`${base}/plan`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForTimeout(400);
  const st = await storage(page);
  check(st.v2 !== null && st.p1 === null && st.g1 === null, 'v2 written, v1 keys removed after read-back');
  const v2 = JSON.parse(st.v2);
  check(v2.week.plan.week.days[0].meals.lunch.sabzi_id === 'gajar-matar', 'Monday’s swap kept');
  check(v2.week.plan.skipped['1:lunch'] === true, 'Tuesday’s skip kept');
  check(v2.never.upma === true, 'never list kept');
  check(v2.week.picks.off.potato === true && v2.week.picks.qty.onion === 2 && v2.week.store === 'zepto', 'grocery ticks, quantity and app kept');
  check(v2.week.week_of === v2.week.plan.week.week_of && v2.week.plan.week.week_of !== '2026-12-28', `moved onto this week (${v2.week.plan.week.week_of})`);
  check(await page.getByRole('button', { name: 'Gajar matar', exact: true }).isVisible(), 'Monday shows gajar matar');
  await page.screenshot({ path: join(out, 'plan-day.png') });

  // ─── Finished setup: Your week, no bar ───
  check(await page.getByRole('navigation', { name: 'Main' }).count() === 0, 'no bottom bar');
  check(await page.getByRole('heading', { name: 'Your week' }).isVisible(), 'a migrated plan counts as finished setup: "Your week"');
  check(await page.getByRole('button', { name: 'Back to home' }).isVisible(), 'back arrow to home');
  // v4: nothing is bought yet, so the total bar with "See groceries" stays (weekplan-reference-v4: setup = !bought).
  check(await page.getByRole('link', { name: /See groceries/ }).count() === 1, 'total bar until the order is bought (v4)');

  // ─── Week fits at 390×844 ───
  await page.getByRole('button', { name: 'Week', exact: true }).click();
  await page.waitForTimeout(500);
  const fits = await page.evaluate(() => {
    const sc = document.querySelector('.wp-scroll');
    return sc ? { sh: sc.scrollHeight, ch: sc.clientHeight } : null;
  });
  check(fits && fits.sh <= fits.ch + 1, `all seven days fit without scrolling (${fits?.sh} ≤ ${fits?.ch})`);
  await page.screenshot({ path: join(out, 'plan-week.png') });

  // ─── Swap on /plan, see it on /groceries, toast near the bottom ───
  await page.goto(`${base}/groceries`, { waitUntil: 'networkidle' });
  const listBefore = await rows(page);
  await page.goto(`${base}/plan`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.getByRole('button', { name: 'Day', exact: true }).click();
  await page.locator('button[aria-expanded="false"][aria-label^="Lunch"]').first().click(); // meals start closed
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Gajar matar', exact: true }).click();
  await page.waitForTimeout(500);
  // The first alternative that needs something not yet on the list costs more ("+₹…").
  const alt = page.getByRole('dialog').locator('button').filter({ has: page.locator('span.block.font-bold') }).filter({ hasText: /\+₹/ }).first();
  const altName = ((await alt.locator('span.block.font-bold').first().textContent()) ?? '').trim();
  await alt.click();
  await page.waitForTimeout(300);
  const toast = page.getByRole('status').filter({ hasText: 'Changed for lunch and dinner' });
  check(await toast.isVisible(), 'toast after swap');
  const toastBottom = await toast.locator('div').first().evaluate((el) => el.getBoundingClientRect().bottom);
  // Above the total bar (96 px) and the "Groceries updated" strip when it shows: 106 or 166 px from the bottom.
  check([106, 166].some((b) => Math.abs(toastBottom - (844 - b)) <= 1), `toast sits just above the total bar (${toastBottom})`);
  await page.screenshot({ path: join(out, 'plan-toast.png') });

  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('link', { name: /^Groceries/ }).click();
  await page.waitForURL('**/groceries**');
  const listAfter = await rows(page);
  check(JSON.stringify(listAfter) !== JSON.stringify(listBefore), `/groceries changed after the swap to ${altName}`);
  check(await page.getByRole('button', { name: 'Back to home' }).isVisible(), 'back arrow to home on /groceries');
  check(await page.getByRole('button', { name: 'I’ll order later' }).count() === 0, 'no "I’ll order later" after setup');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, 'groceries.png') });

  // Untick something on /groceries, reload, everything still there.
  const potatoRow = page.getByRole('checkbox', { name: /Potatoes/ });
  if (await potatoRow.count()) {
    const before = await potatoRow.getAttribute('aria-checked');
    check(before === 'false', 'potatoes still unticked from v1');
  }
  await page.reload({ waitUntil: 'networkidle' });
  check(JSON.stringify(await rows(page)) === JSON.stringify(listAfter), 'the same list after reload');
  await page.getByRole('button', { name: 'Back to home' }).click();
  await page.getByRole('link', { name: /^Your week/ }).click();
  await page.waitForURL('**/plan**');
  await page.getByRole('heading', { level: 1 }).waitFor();
  check(await page.getByText(altName).first().isVisible(), `/plan still shows ${altName} after reload`);

  // 360×640
  await page.setViewportSize({ width: 360, height: 640 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(out, 'plan-day-360.png') });
  await page.goto(`${base}/groceries`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, 'groceries-360.png') });

  check(errors.length === 0, `no page errors ${errors.join(' | ')}`);
  await ctx.close();
} finally {
  await browser.close();
}
console.log(failures ? `${failures} failed` : 'all ok');
process.exit(failures ? 1 : 0);
