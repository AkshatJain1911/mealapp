// Screenshots of the recipe sheet's states at 390x844 (and 360x640 with --small).
// Usage: node scripts/recipe-screenshots.mjs [outDir] [baseUrl] [--small]   (dev server on :3001)
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const small = process.argv.includes('--small');
const out = args[0] ?? 'screenshots/recipe';
const base = args[1] ?? 'http://localhost:3001';
mkdirSync(out, { recursive: true });
const viewport = small ? { width: 360, height: 640 } : { width: 390, height: 844 };
// Any picture will do: with no API key the route returns the sample.
const PHOTO = resolve(import.meta.dirname, '../../../design/home-screens.png');

const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });
const TYPED = [
  '*Maa ki khichdi*', 'Serves 6', '', '• 2 katori chawal', '• 1 katori moong dal', '• 2 tbsp ghee', '• 1 tsp jeera',
  '• Namak swaad anusaar', '• thoda sa pyaar', '', '1. Chawal aur dal dho lo.', '2. Cooker mein ghee garam karo, jeera daalo.',
  '3. 12 cups paani daal ke 5 seeti lagao.',
].join('\n');

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
try {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text()); });

  await page.goto(`${base}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([p, d]) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', d);
    localStorage.setItem('mealapp.dev.clock', JSON.stringify({ weekday: 2, minutes: 19 * 60 }));
  }, [PROFILE, DRAFT]);
  // A first-time user lands on /plan, which makes the week; then setup is done ("I'll order later").
  await page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: /See groceries/ }).click();
  await page.getByRole('button', { name: 'I’ll order later' }).click();
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: /^Your week/ }).waitFor();
  await page.waitForTimeout(400);
  if (await page.getByRole('button', { name: 'We ate it' }).count()) await page.getByRole('button', { name: 'We ate it' }).click();

  const shot = async (name) => {
    await page.waitForTimeout(450);
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log('shot', name);
  };
  const sheet = () => page.getByRole('dialog').last();
  const openRecipe = async () => {
    await page.getByRole('button', { name: /^(My )?[Rr]ecipe$/ }).first().click();
    await sheet().waitFor();
  };

  await openRecipe();
  await shot('r01-none');

  await page.getByRole('button', { name: 'Type or paste' }).click();
  await page.getByRole('textbox').fill(TYPED);
  await shot('r02-typing');

  // Closing by mistake keeps what was typed
  await page.getByRole('button', { name: 'Close' }).last().click();
  await openRecipe();
  await page.getByRole('button', { name: 'Type or paste' }).click();
  check((await page.getByRole('textbox').inputValue()) === TYPED, 'typed text survives closing the sheet');

  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('heading', { name: 'Did we get it right?' }).waitFor();
  check(await page.getByText('Please check “thoda sa pyaar”.').isVisible(), 'the unsure line is called out');
  check(await page.locator('mark', { hasText: 'thoda sa pyaar' }).count() === 1, 'and highlighted in the ingredients');
  check(await page.getByRole('button', { name: '6', pressed: true }).isVisible(), 'serves 6 read from the text');
  await shot('r03-review-text');

  // Back out and try the photo instead: the camera, then the gallery
  await page.getByRole('button', { name: 'Close' }).last().click();
  await openRecipe();
  await page.getByRole('button', { name: 'Take a photo' }).click();
  await page.getByRole('heading', { name: 'Fit the recipe in the frame' }).waitFor();
  await shot('r04-camera');

  // The camera picker cancelled (or blocked)
  await page.locator('input[type=file][capture]').dispatchEvent('cancel');
  await sheet().getByRole('alert').waitFor();
  check(await page.getByRole('button', { name: 'Type it instead' }).isVisible(), 'camera refused offers Type it instead');
  await shot('r05-camera-refused');
  await page.getByRole('button', { name: 'Try again' }).click();

  // Offline
  await ctx.setOffline(true);
  await page.locator('input[type=file]:not([capture])').setInputFiles(PHOTO);
  await sheet().getByRole('alert').waitFor();
  check(await page.getByText('You’re offline').isVisible(), 'offline is said plainly');
  await shot('r06-offline');
  await ctx.setOffline(false);
  await page.getByRole('button', { name: 'Try again' }).click();

  // The sample (no API key)
  await page.locator('input[type=file]:not([capture])').setInputFiles(PHOTO);
  await page.getByRole('heading', { name: 'Reading your recipe' }).waitFor();
  await page.screenshot({ path: join(out, 'r07-reading.png') });
  console.log('shot r07-reading');
  await page.getByRole('heading', { name: 'Did we get it right?' }).waitFor({ timeout: 20000 });
  check(await page.getByText('Sample result.').isVisible(), 'the sample is marked as a sample');
  check(await page.getByText(/^Please check “.+”\.$/).first().isVisible(), 'its unsure line is called out');
  await shot('r08-review-sample');

  // Edit before saving: written for 6, and a step with an amount, which is never changed, only noted
  await page.getByRole('button', { name: '6', exact: true }).click();
  const stepsBox = page.getByRole('textbox', { name: 'Steps, one per line' });
  await stepsBox.fill(`${await stepsBox.inputValue()}\nServe with 1 cup curd.`);
  await page.getByRole('button', { name: 'Use this from now on' }).click();
  await page.waitForTimeout(400);
  check(await page.getByText(/will always use your recipe/).isVisible(), 'saving says so, with Undo');
  await openRecipe();
  check(await page.getByRole('switch', { name: /Use my recipe/, checked: true }).isVisible(), 'the switch is on');
  check(await page.getByText('Amounts in this step are for 6 people.').isVisible(), 'a step with an amount gets a note');
  await shot('r09-mine');

  await page.getByRole('switch', { name: /Use my recipe/ }).click();
  check(await page.getByText('Off, so you’ll get the app’s recipe').isVisible(), 'switching off keeps it saved');
  await shot('r10-off');
  await page.getByRole('switch', { name: /Use my recipe/ }).click();
  await page.getByRole('button', { name: 'Close' }).last().click();

  // Cooking mode starts with the adjusted ingredients
  await page.getByRole('button', { name: 'Start cooking' }).click();
  check(await page.getByText('Get these ready').isVisible(), 'cooking mode starts with the ingredient list');
  await shot('r11-cooking');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // The cook's message
  await page.getByRole('button', { name: /Send to/ }).first().click();
  await page.waitForTimeout(300);
  check(await page.getByText(/हमारी रेसिपी/).first().isVisible(), 'the cook gets the recipe');
  await shot('r12-cook');
  await page.getByRole('button', { name: 'Close' }).last().click();

  // /plan: the swap sheet's recipe button
  await page.getByRole('link', { name: /^Your week/ }).click();
  await page.waitForURL('**/plan**');
  await page.getByRole('heading', { level: 1 }).waitFor();
  // Today's meals start closed: open them, then tap each dish until its swap sheet says "My recipe".
  await page.evaluate(() => document.querySelectorAll('button[aria-expanded="false"]').forEach((b) => b.click()));
  await page.waitForTimeout(500);
  const dishes = page.locator('button[data-focus-key^="2:"]');
  for (let i = 0; i < await dishes.count(); i++) {
    await dishes.nth(i).click();
    await page.getByRole('dialog').waitFor();
    await page.waitForTimeout(300);
    if (await page.getByRole('button', { name: 'My recipe' }).isVisible().catch(() => false)) break;
    await page.getByRole('button', { name: 'Close' }).last().click();
    await page.waitForTimeout(300);
  }
  check(await page.getByRole('button', { name: 'My recipe' }).isVisible(), '/plan: the dish’s swap sheet offers My recipe');
  await shot('r13-plan-swap');
} finally {
  await browser.close();
}
check(errors.length === 0, `no page errors ${errors.join(' | ')}`);
console.log(failures ? `${failures} FAILED` : 'all ok');
process.exitCode = failures ? 1 : 0;
