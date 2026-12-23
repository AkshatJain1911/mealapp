// Today, Week and Groceries share one plan. In a real browser:
//  1. a swap on Today shows on /plan and /groceries;
//  2. a swap on /plan shows on Today;
//  3. "Open … to pay" on /groceries makes Today ask whether the order went through; "Yes" turns the
//     list into "Already have it";
//  4. (with --recipe) a saved recipe with an extra ingredient shows on /groceries;
//  5. a reload keeps all of it.
// Usage: node scripts/cross-page-check.mjs [baseUrl] [--recipe]   (dev server on :3001)
import { chromium } from 'playwright-core';

const base = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:3001';
const withRecipe = process.argv.includes('--recipe');
const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures++;
};

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  // There is no tab bar: home has a "Your week" and a "Groceries" card, and each page a back arrow to home.
  const onHome = () => new URL(page.url()).pathname === '/';
  const homeDoor = (name) => page.getByRole('link', { name: new RegExp(`^${name}`) });
  const go = async (where) => {
    if (!onHome()) {
      await page.getByRole('button', { name: 'Back to home' }).click();
      await page.waitForURL(`${base}/`);
    }
    if (where === 'Today') return homeDoor('Your week').waitFor();
    await homeDoor(where === 'Week' ? 'Your week' : 'Groceries').click();
    await page.waitForURL(where === 'Week' ? '**/plan**' : '**/groceries**');
  };
  const rows = async () => {
    await page.getByRole('checkbox').first().waitFor();
    return page.getByRole('checkbox').evaluateAll((els) => els.map((e) => ({ text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), on: e.getAttribute('aria-checked') === 'true' })));
  };
  /** Tap a dish on /plan to swap it. Meals start closed: open the one that has it first. */
  const tapDish = async (name) => {
    const opened = await page.evaluate((n) => {
      const b = [...document.querySelectorAll('button[aria-expanded="false"]')].find((x) => (x.getAttribute('aria-label') ?? '').toLowerCase().includes(n.toLowerCase()));
      b?.click();
      return !!b;
    }, name);
    if (opened) await page.waitForTimeout(400);
    await page.locator('button:not([aria-expanded])').filter({ hasText: name }).first().click();
  };
  const cardName = async () => (await page.getByRole('heading', { level: 2 }).first().textContent())?.trim();

  await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([p, d]) => {
    localStorage.clear();
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', d);
    localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 2, minutes: 19 * 60 })); // Wednesday 19:00
  }, [PROFILE, DRAFT]);

  // A first-time user lands on /plan after onboarding; it plans the week from now (Wednesday dinner on).
  // Setup: the plan, then the groceries, then "I'll order later" opens home.
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { level: 1 }).waitFor();

  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.waitForURL('**/groceries**');
  const g0 = (await rows(page)).map((r) => r.text);

  // ─── 1. Swap on Today ───
  await page.getByRole('button', { name: 'I’ll order later' }).click();
  await page.waitForURL(`${base}/`);
  await go('Today');
  if (await page.getByRole('button', { name: 'We ate it' }).count()) await page.getByRole('button', { name: 'We ate it' }).click();
  await page.getByRole('button', { name: 'Not feeling this?' }).click();
  const newRow = page.locator('section', { hasText: 'Something new' }).getByRole('button').first();
  const picked = (await newRow.innerText()).split('\n')[0].trim();
  await newRow.click();
  await page.waitForTimeout(300);
  check((await cardName()) === picked, `Today shows ${picked} for dinner`);

  await go('Week');
  await page.getByRole('heading', { level: 1 }).waitFor();
  check(await page.getByRole('button').filter({ hasText: picked }).first().isVisible(), `/plan shows ${picked} on Wednesday`);

  await go('Groceries');
  const g1 = await rows(page);
  const before = g1.map((r) => r.text);
  const changed = before.filter((r) => !g0.includes(r)).concat(g0.filter((r) => !before.includes(r)));
  check(changed.length > 0, `/groceries changed after the swap on Today (${changed.join('; ')})`);

  // ─── 2. Swap on /plan ───
  await go('Week');
  await tapDish(picked);
  const sheet = page.getByRole('dialog');
  await sheet.waitFor();
  const option = sheet.getByRole('button').filter({ hasText: /min/ }).first();
  const other = (await option.innerText()).split('\n')[0].trim();
  await option.click();
  await page.waitForTimeout(300);
  check(await page.getByRole('button').filter({ hasText: other }).first().isVisible(), `/plan now has ${other}`);
  await go('Today');
  await page.waitForTimeout(300);
  check((await cardName()) === other, `Today shows ${other} after the swap on /plan`);

  // ─── 3. Order status ───
  await go('Groceries');
  await rows(page);
  const orderBtn = page.getByRole('button', { name: /^Order on / });
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /^Order on /.test(b.textContent ?? '') && !b.disabled), null, { timeout: 15000 });
  await orderBtn.click();
  const pay = page.getByRole('button', { name: /^Open .* to pay$/ });
  await pay.waitFor({ timeout: 20000 });
  await pay.click();
  // Paying returns home by itself.
  await page.waitForURL(`${base}/`);
  await page.getByText('Did your order go through?').waitFor();
  check(await page.getByText('Did your order go through?').isVisible(), 'Today asks whether the order went through');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await homeDoor('Your week').waitFor();
  check(await page.getByText('Did your order go through?').isVisible(), '…and still asks after a reload (never assumed)');
  await page.getByRole('button', { name: 'Yes, it did' }).click();
  await go('Groceries');
  const g2 = await rows(page);
  const have = g2.filter((r) => /Already have it/.test(r.text));
  // A saved recipe can need more of something than was bought: that row goes back to "buy".
  let haveBeforeReload = have.length;
  check(have.length > 0 && g2.filter((r) => r.on).length === 0, `after "Yes", nothing is asked for again (${have.length} "Already have it")`);

  // ─── 4. My recipe with an extra ingredient ───
  if (withRecipe) {
    await go('Today');
    await page.getByRole('button', { name: /^Recipe$/ }).click();
    await page.getByRole('button', { name: 'Type or paste' }).click();
    await page.getByRole('textbox').fill('For 3\n1 cup rice\n100 g mushrooms\n1 tsp jeera\nSalt to taste\n\n1. Fry the jeera and mushrooms.\n2. Add the rice and water. Cook for 3 whistles.');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Use this from now on' }).click();
    await page.waitForTimeout(300);
    check(await page.getByRole('button', { name: 'My recipe' }).isVisible(), 'the meal card says My recipe');
    check(await page.getByText(/Mushrooms/).first().isVisible(), 'after the order, Today says the recipe needs mushrooms');
    await go('Groceries');
    const g3 = await rows(page);
    haveBeforeReload = g3.filter((r) => /Already have it/.test(r.text)).length;
    const mush = g3.find((r) => /^Mushroom/i.test(r.text));
    check(!!mush && mush.on, `/groceries asks for mushrooms (${mush?.text ?? 'missing'})`);
    // The same recipe from the dish's swap sheet on /plan
    await go('Week');
    await tapDish(other);
    await page.getByRole('button', { name: 'My recipe' }).click();
    check(await page.getByRole('switch', { name: /Use my recipe/ }).isVisible(), '/plan opens the saved recipe from the swap sheet');
    await page.getByRole('button', { name: 'Close' }).last().click();
    await page.getByRole('button', { name: 'Close' }).last().click();
  }

  // ─── 5. Reload keeps everything ───
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await homeDoor('Your week').waitFor();
  await page.waitForTimeout(300);
  check((await cardName()) === other, 'Today still shows the swapped dinner after a reload');
  check(!(await page.getByText('Did your order go through?').count()), 'the order answer is kept');
  if (withRecipe) check(await page.getByRole('button', { name: 'My recipe' }).isVisible(), 'the saved recipe is kept after a reload');
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { level: 1 }).waitFor();
  check(await page.getByRole('button').filter({ hasText: other }).first().isVisible(), '/plan still shows the swap after a reload');
  await page.goto(`${base}/groceries`, { waitUntil: 'domcontentloaded' });
  const g4 = await rows(page);
  const haveAfter = g4.filter((r) => /Already have it/.test(r.text)).length;
  check(haveAfter === haveBeforeReload, `/groceries still shows bought items after a reload (${haveAfter} of ${haveBeforeReload})`);
  console.log(`(list before order: ${before.length} rows)`);
} finally {
  await browser.close();
}
check(errors.length === 0, `no page errors ${errors.join(' | ')}`);
console.log(failures ? `${failures} FAILED` : 'all ok');
process.exitCode = failures ? 1 : 0;
