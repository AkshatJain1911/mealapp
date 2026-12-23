// "Want something specific?" end to end, with screenshots of each state.
// Usage: node scripts/want-check.mjs [outDir] [baseUrl] [--small]   (dev server on :3001)
// Monday 9:00 in a veg household: fish for just me at lunch, then groceries; fish for everyone at
// dinner (dinner only, the rest stays veg); no onion or garlic for everyone (needs your choice); off.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const small = process.argv.includes('--small');
const out = args[0] ?? 'screenshots/want';
const base = args[1] ?? 'http://localhost:3001';
mkdirSync(out, { recursive: true });
const viewport = small ? { width: 360, height: 640 } : { width: 390, height: 844 };

const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); console.log(ok ? 'ok  ' : 'FAIL', what); };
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
    localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 0, minutes: 9 * 60 }));
  }, [PROFILE, DRAFT]);
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.getByRole('button', { name: 'I’ll order later' }).click();
  await page.getByRole('link', { name: /^Your week/ }).waitFor();

  const shot = async (name) => {
    await page.waitForTimeout(450);
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log('shot', name);
  };
  const home = async () => {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /^Your week/ }).waitFor();
    await page.waitForTimeout(300);
  };
  const doc = () => page.evaluate(() => JSON.parse(localStorage.getItem('mealapp.v2') ?? 'null'));

  await home();
  const card = page.getByRole('link', { name: 'Want something specific?' });
  check(await card.isVisible(), 'purple card on home');
  await card.scrollIntoViewIfNeeded();
  await shot('01-home-card');

  // The pick page, a miss, then a typed match.
  await card.click();
  await page.getByRole('heading', { name: 'What do you want?' }).waitFor();
  await shot('02-want-pick');
  await page.getByLabel('Tell us what you want').fill('sushi');
  await page.getByRole('button', { name: 'Find' }).click();
  check(await page.getByText('We don’t have anything for “sushi” yet').isVisible(), 'miss message');
  await shot('03-want-miss');
  await page.getByLabel('Tell us what you want').fill('machli');
  await page.getByRole('button', { name: 'Find' }).click();
  await page.getByRole('heading', { name: 'Fish, coming up' }).waitFor();
  check(await page.getByText('Your plan is veg. This adds fish only to the meal you pick.').isVisible(), 'veg note');
  await shot('04-want-fish');

  // Just me, at lunch today.
  await page.getByRole('button', { name: 'Just me' }).click();
  await shot('05-want-fish-me');
  await page.getByRole('button', { name: /^Fish curry/ }).click();
  await page.getByRole('dialog', { name: /When do you want fish curry/ }).waitFor();
  await shot('06-want-when');
  await page.getByRole('button', { name: /^For lunch today/ }).click();
  await page.getByRole('link', { name: /^Your week/ }).waitFor();
  check(await page.getByText(/Fish curry for you\. Everyone else has/).isVisible(), 'toast after just me');
  check(await page.getByRole('button', { name: 'Undo' }).isVisible(), 'undo on the toast');
  await shot('07-home-after-me');
  check(await page.getByText(/Fish curry for you/).first().isVisible(), 'home shows the portion');
  let d = await doc();
  check(d.week.addons.length === 1 && d.week.addons[0].dish_id === 'fish-curry' && d.week.addons[0].key === '0:lunch', 'stored as an add-on');

  await page.goto(`${base}/groceries`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'New for your changes' }).waitFor({ timeout: 8000 });
  await page.getByRole('button', { name: /fish, curry cut/i, expanded: false }).first().click();
  check(await page.getByText(/fish curry for you/i).first().isVisible(), 'groceries name the portion');
  await shot('08-groceries-fish-me');

  await page.goto(`${base}/plan?day=0`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);
  check(await page.getByText(/Fish curry for you/).first().isVisible(), '/plan shows the portion');
  await shot('09-plan-fish-me');

  // Everyone, at a later dinner: only that dinner changes; the rest of the week stays veg.
  await page.goto(`${base}/want?food=fish`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Fish, coming up' }).waitFor();
  await page.getByRole('button', { name: /^Tawa fish fry/ }).click();
  await page.getByRole('button', { name: /^Wednesday dinner/ }).click();
  await page.getByRole('link', { name: /^Your week/ }).waitFor();
  d = await doc();
  const wedDinner = d.week.plan.week.days[2].meals.dinner;
  check(wedDinner.dish_id === 'tawa-fish-fry', 'Wednesday dinner is the fish');
  check(d.week.plan.week.days[2].meals.lunch.shape !== 'thali' || !['tawa-fish-fry'].includes(d.week.plan.week.days[2].meals.lunch.sabzi_id), 'lunch untouched');

  // A way of eating: no onion or garlic for everyone.
  await page.goto(`${base}/want?way=jain`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'No onion or garlic' }).waitFor();
  await shot('10-want-jain');
  check(await page.getByRole('heading', { name: 'Needs your choice' }).isVisible(), 'needs your choice listed');
  const boxes = page.getByRole('checkbox');
  const n = await boxes.count();
  check(n > 3, `jain rows (${n})`);
  await boxes.first().click();
  check(await boxes.first().getAttribute('aria-checked') === 'false', 'a row can be unticked');
  await page.getByRole('button', { name: /^Change \d+ meals?$/ }).click();
  await page.getByRole('link', { name: /^Your week/ }).waitFor();
  check(await page.getByText('No onion or garlic for everyone, this week').isVisible(), 'home shows the way');
  check(await page.getByRole('link', { name: /need(s)? your choice/ }).isVisible(), 'home links the choices');
  await page.getByText('No onion or garlic for everyone, this week').scrollIntoViewIfNeeded();
  await shot('11-home-jain-on');
  await page.getByRole('button', { name: 'Turn off' }).first().click();
  check(await page.getByText(/Turned off/).isVisible(), 'turned off toast');
  d = await doc();
  check(d.week.way === null, 'way cleared');
  check(d.week.plan.week.days[2].meals.dinner.dish_id === 'tawa-fish-fry', 'the fish pick survives turning off');

  // High protein, just me, from now on.
  await page.goto(`${base}/want?way=protein`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Just me' }).click();
  await page.getByRole('button', { name: 'From now on' }).click();
  await shot('12-want-protein-me');

  // Vrat: the day is asked.
  await page.goto(`${base}/want?way=vrat`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Vrat food' }).waitFor();
  check(await page.getByRole('button', { name: 'Which day do you fast?' }).isDisabled(), 'vrat waits for a day');
  await page.getByRole('button', { name: 'Thu', exact: true }).click();
  await shot('13-want-vrat');
} finally {
  await browser.close();
}
const real = errors.filter((e) => !/Download the React DevTools|favicon/.test(e));
if (real.length) console.log('page errors:\n' + real.join('\n'));
console.log(fails.length ? `${fails.length} failed` : 'all passed');
process.exit(fails.length || real.length ? 1 : 0);
