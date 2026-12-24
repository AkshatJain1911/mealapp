// How the app flows: setup (onboarding → /plan → /groceries → home), closing halfway, "I'll order
// later", the phone's back button at every step, an existing saved plan, a swap in Your week showing
// on home, groceries after everything is bought, Sunday's next week, and a new week.
// Every scenario starts from fresh storage in its own browser context, at 390×844, in the installed Chrome.
// Usage: node scripts/flow-check.mjs [baseUrl] [--only=name]   (dev server on :3001)
import { chromium } from 'playwright-core';

const base = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:3001';
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);

const PROFILE = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const DRAFT = JSON.stringify({ goals: ['budget'], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 180000, diet: 'veg', slots: ['breakfast', 'lunch', 'snack', 'dinner'] });
/** Wednesday 7 pm, as in the design: dinner is next. */
const WED_EVENING = JSON.stringify({ weekday: 2, minutes: 19 * 60 });

let failures = 0;
const results = [];
const check = (ok, msg) => {
  if (!ok) failures++;
  results.push(`${ok ? '  ok  ' : '  FAIL'} ${msg}`);
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${msg}`);
};

const browser = await chromium.launch({ channel: 'chrome' });

/** Instamart as if the user had signed in: a price for everything, and a cart that takes it all. Nothing reaches Swiggy. */
async function fakeInstamart(ctx) {
  await ctx.route('**/api/swiggy/quote', (r) => {
    const items = r.request().postDataJSON().items;
    const all = (v) => Object.fromEntries(items.map((i) => [i.id, v(i)]));
    return r.fulfill({ json: { quote: { store: 'swiggy', checked_at: new Date().toISOString(), delivery_mins: 12, prices: all(() => 4500), unavailable: [],
      lines: all((i) => ({ spin_id: `spin-${i.id}`, sku_id: `sku-${i.id}`, name: i.name, pack: '500 g', count: 1 })),
      fees: { handling_paise: 0, delivery_paise: 0, free_delivery_from_paise: 0 } } } });
  });
  await ctx.route('**/api/swiggy/cart', (r) => r.fulfill({ json: { added: r.request().postDataJSON().items.map((i) => i.id), out_of_stock: [], reduced: [], kept: 0, to_pay: '₹900' } }));
  await ctx.route('https://www.swiggy.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'Instamart' }));
}

/** A fresh context with the intro and household questions answered; `doc` seeds the shared store. */
async function fresh({ clock = WED_EVENING, doc = null, extra = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  await ctx.addInitScript(([p, d, c, docJson, more]) => {
    if (location.protocol === 'about:') return;
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    if (localStorage.getItem('mealapp.first-run.v1')) return;
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', d);
    localStorage.setItem('mealapp.dev.clock', c);
    if (docJson) localStorage.setItem('mealapp.v2', docJson);
    for (const [k, v] of Object.entries(more)) localStorage.setItem(k, v);
  }, [PROFILE, DRAFT, clock, doc, extra]);
  await fakeInstamart(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return { ctx, page, errors };
}

const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mealapp.v2') ?? 'null'));
const path = (page) => {
  const u = new URL(page.url());
  return u.protocol === 'about:' ? 'about:blank' : `${u.pathname}${u.search}`;
};
const settle = (page, ms = 700) => page.waitForTimeout(ms);
const visible = (loc) => loc.first().isVisible().catch(() => false);

const onPlanSetup = async (page) => {
  await page.getByRole('link', { name: 'Looks good' }).waitFor();
  check(path(page).startsWith('/plan?setup=1'), `plan step: URL is ${path(page)}`);
  check(await visible(page.getByRole('heading', { name: 'Your week is done' })), 'plan step: the first look at the week');
  check((await page.locator('[data-cell]').count()) === 7, 'plan step: seven plates, Monday to Sunday');
  check(!(await visible(page.getByRole('button', { name: 'Back to home' }))), 'plan step: no back arrow');
  check(!(await visible(page.getByText(/₹/))), 'plan step: no prices');
};
const onGroceriesSetup = async (page) => {
  await page.getByRole('button', { name: 'I’ll order later' }).waitFor();
  check(path(page).startsWith('/groceries?setup=1'), `groceries step: URL is ${path(page)}`);
  check(await visible(page.getByRole('button', { name: 'Back to your week' })), 'groceries step: back arrow to the plan');
};
const onHome = async (page, what = 'home') => {
  await page.getByRole('link', { name: /Your week/ }).waitFor({ timeout: 8000 });
  check(path(page) === '/', `${what}: URL is ${path(page)}`);
  check(!(await visible(page.getByRole('navigation', { name: 'Main' }))), `${what}: no bottom bar`);
};
const toGroceriesStep = async (page) => {
  await page.getByRole('link', { name: 'Looks good' }).click();
  await onGroceriesSetup(page);
};
/** Order on the selected app, wait for the cart, "Open … to pay". */
const orderAndPay = async (page) => {
  const order = page.getByRole('button', { name: /^Order on / });
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /^Order on /.test(b.textContent ?? '') && !b.disabled));
  await order.click();
  const pay = page.getByRole('link', { name: /^Open .* to pay$/ });
  await pay.waitFor({ timeout: 15000 });
  const [tab] = await Promise.all([page.context().waitForEvent('page'), pay.click()]);
  check(tab.url().startsWith('https://www.swiggy.com/instamart'), `paying opens Instamart (${tab.url()})`);
  await tab.close();
};
/** The phone's back button. Returns where it ended up once any skipping is over. */
const phoneBack = async (page) => {
  await page.goBack({ waitUntil: 'commit' }).catch(() => {});
  await settle(page, 1500);
  return path(page);
};

/** Finish onboarding the way a first-time user does: the last question starts the week's setup. */
const finishOnboarding = async (page) => {
  await page.goto(`${base}/onboarding?step=slots`, { waitUntil: 'domcontentloaded' });
  await page.locator('form button[type=submit]').click();
};
/** Through every question with the answers kept, as ✎ shows them, until the page leaves onboarding. */
const answerAll = async (page) => {
  for (let i = 0; i < 8 && path(page).startsWith('/onboarding'); i++) {
    await page.locator('form button[type=submit]').click();
    await settle(page, 400);
  }
};

const scenarios = {
  async setup() {
    const { ctx, page, errors } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    check((await store(page)).week.setup === 'plan', 'plan step saved');
    await toGroceriesStep(page);
    check((await store(page)).week.setup === 'groceries', 'groceries step saved');
    await orderAndPay(page);
    await onHome(page, 'after paying');
    check(await visible(page.getByText('Did your order go through?')), 'home asks "Did your order go through?"');
    check(await visible(page.getByText(/Your Instamart cart is filled/)), 'home says the cart is filled');
    check((await store(page)).week.setup === 'done', 'setup saved as done');
    check((await store(page)).week.order.status === 'sent', 'the order is saved as sent, not bought');
    const after = await phoneBack(page);
    check(after === 'about:blank' || after === '/', `Back from home leaves the app, never into setup (ended at ${after})`);
    check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  },

  async backInSetup() {
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    // Back from the plan step (no arrow): not into the answered questions.
    const fromPlan = await phoneBack(page);
    check(fromPlan === 'about:blank' || fromPlan.startsWith('/plan?setup=1'), `Back from the plan step doesn't reopen onboarding (ended at ${fromPlan})`);

    const b = await fresh();
    await finishOnboarding(b.page);
    await onPlanSetup(b.page);
    await toGroceriesStep(b.page);
    await b.page.getByRole('button', { name: 'Back to your week' }).click();
    await onPlanSetup(b.page);
    check((await store(b.page)).week.setup === 'plan', 'back arrow: step back to the plan');
    await toGroceriesStep(b.page);
    const back = await phoneBack(b.page);
    check(back.startsWith('/plan?setup=1'), `phone back from groceries goes to the plan (${back})`);
    await onPlanSetup(b.page);
    // The arrow did a real history back too, so Back again leaves rather than returning to groceries.
    const again = await phoneBack(b.page);
    check(again === 'about:blank', `Back from the plan after that leaves the app (${again})`);
    await ctx.close();
    await b.ctx.close();
  },

  async closingHalfway() {
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    // A change on the plan step, then close.
    const before = JSON.stringify((await store(page)).week.plan);
    // The arrow keys trade a plate with the next day's, as a drag does.
    await page.locator('[data-cell="4"]').focus();
    await page.keyboard.press('ArrowRight');
    await settle(page);
    check(JSON.stringify((await store(page)).week.plan) !== before, 'trading two days is saved');
    const swapped = JSON.stringify((await store(page)).week.plan);
    await page.close();

    let p2 = await ctx.newPage();
    await p2.goto(base, { waitUntil: 'domcontentloaded' });
    await onPlanSetup(p2);
    check(JSON.stringify((await store(p2)).week.plan) === swapped, 'reopened on the plan step, with the change kept');

    await toGroceriesStep(p2);
    // Untick potatoes, then close on the groceries step.
    await p2.getByRole('button', { name: 'All items' }).click();
    await p2.getByRole('checkbox', { name: /Potatoes/ }).first().click();
    await settle(p2, 300);
    await p2.close();

    p2 = await ctx.newPage();
    await p2.goto(base, { waitUntil: 'domcontentloaded' });
    await onGroceriesSetup(p2);
    check((await store(p2)).week.picks.off.potato === true, 'reopened on the groceries step, untick kept');
    await p2.getByRole('button', { name: 'All items' }).click();
    check(!(await p2.getByRole('checkbox', { name: /Potatoes/ }).first().isChecked()), 'potatoes still unticked on screen');
    await p2.getByRole('button', { name: 'Back to your week' }).click();
    await onPlanSetup(p2);
    await toGroceriesStep(p2);
    const back = await phoneBack(p2);
    check(back.startsWith('/plan?setup=1'), `after reopening, phone back from groceries goes to the plan (${back})`);
    await ctx.close();
  },

  async orderLater() {
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    await toGroceriesStep(page);
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(page, 'after "I’ll order later"');
    check(await visible(page.getByText(/items to get for this week/)), 'home shows "N items to get for this week"');
    const door = await page.getByRole('link', { name: /Groceries/ }).textContent();
    check(/\d+ items to get/.test(door ?? ''), `Groceries card says what's left: "${door}"`);
    check((await store(page)).week.setup === 'done' && (await store(page)).week.order.status === 'none', 'setup done, nothing ordered');
    const after = await phoneBack(page);
    check(after === 'about:blank' || after === '/', `Back from home leaves the app (ended at ${after})`);
    await ctx.close();
  },

  async existingPlan() {
    // A v2 document saved before setup steps existed, with a plan.
    // Made by visiting the plan once, then removing the step, as an old save had none.
    const seed = await fresh();
    await seed.page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
    await seed.page.getByRole('link', { name: 'Looks good' }).waitFor();
    const doc = await store(seed.page);
    delete doc.week.setup;
    await seed.ctx.close();

    const { ctx, page, errors } = await fresh({ doc: JSON.stringify(doc) });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await onHome(page, 'existing saved plan');
    // The old save has no step until the next change writes one; the step read from it is "done".
    check((await store(page)).week.setup === undefined, 'the old save is read as it is');
    await page.getByRole('button', { name: 'I have everything' }).click();
    await settle(page);
    check((await store(page)).week.setup === 'done', 'and counted as finished with setup (written on the next change)');
    check(errors.length === 0, 'no page errors');
    await ctx.close();
  },

  async yourWeek() {
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    await toGroceriesStep(page);
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(page);
    const door = page.getByRole('link', { name: /Your week/ });
    const before = (await door.textContent()) ?? '';
    check(/Tomorrow: /.test(before), `Your week card: "${before}"`);

    await door.click();
    await page.getByRole('button', { name: 'Back to home' }).waitFor();
    check(path(page).startsWith('/plan') && !path(page).includes('setup'), `Your week URL ${path(page)}`);
    check(await visible(page.getByRole('heading', { name: 'Your week' })), 'title "Your week"');
    // v4: until the order is bought, Your week keeps the total and "See groceries" (weekplan-reference-v4: setup = !bought).
    check(await visible(page.getByRole('link', { name: /See groceries/ })), 'total and See groceries until the order is bought (v4)');
    // Swap tomorrow's (Thursday's) lunch.
    await page.getByRole('button', { name: 'Thursday', exact: true }).click();
    await settle(page, 400);
    // Lunch opens on a tap; its dal and sabzi are swapped from the open card.
    await page.locator('button[aria-expanded="false"][aria-label^="Lunch"]').first().click();
    await settle(page, 400);
    const lunchBtn = page.locator('[data-focus-key="3:sabzi"], [data-focus-key="3:dal"]').first();
    const oldName = ((await lunchBtn.textContent()) ?? '').trim();
    await lunchBtn.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const alt = dialog.locator('button').filter({ has: page.locator('span.block') }).first();
    const altName = ((await alt.locator('span.block.font-bold').first().textContent()) ?? '').trim();
    await alt.click();
    await settle(page);
    // Saved immediately: in the store before leaving the page.
    const saved = JSON.stringify((await store(page)).week.plan.picks);
    check(saved.includes('3:') && altName !== '', `the swap is saved at once (${oldName} → ${altName})`);
    await page.getByRole('button', { name: 'Back to home' }).click();
    await onHome(page, 'back arrow from Your week');
    const after = (await page.getByRole('link', { name: /Your week/ }).textContent()) ?? '';
    check(after !== before && after.toLowerCase().includes(altName.toLowerCase()), `home shows the swap: "${before}" → "${after}"`);

    // The phone's back button matches the arrow.
    await page.getByRole('link', { name: /Your week/ }).click();
    await page.getByRole('button', { name: 'Back to home' }).waitFor();
    const back = await phoneBack(page);
    check(back === '/', `phone back from Your week goes home (${back})`);
    await onHome(page);
    await ctx.close();
  },

  async groceriesBought() {
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    await toGroceriesStep(page);
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(page);
    // From home before buying: back arrow, no "later", the order button.
    await page.getByRole('link', { name: /Groceries/ }).click();
    await page.getByRole('button', { name: 'Back to home' }).waitFor();
    check(!(await visible(page.getByRole('button', { name: 'I’ll order later' }))), 'from home: no "I’ll order later"');
    check(await visible(page.getByRole('button', { name: /^Order on / })), 'from home, nothing bought: the order button');
    const back = await phoneBack(page);
    check(back === '/', `phone back from Groceries goes home (${back})`);
    await onHome(page);

    await page.getByRole('button', { name: 'I have everything' }).click();
    await settle(page);
    const door = (await page.getByRole('link', { name: /Groceries/ }).textContent()) ?? '';
    check(door.includes('All bought'), `Groceries card: "${door}"`);
    await page.getByRole('link', { name: /Groceries/ }).click();
    await page.getByRole('button', { name: 'Back to home' }).waitFor();
    check(await visible(page.getByRole('heading', { name: 'You have everything' })), 'says everything is bought');
    check(!(await visible(page.getByRole('button', { name: /^Order on / }))), 'no order button');
    // Ticking one again brings ordering back, for just that item.
    await page.getByRole('checkbox').first().click();
    await settle(page, 600);
    check(await visible(page.getByRole('button', { name: /^Order on / })), 'ticking an item again brings the order button back');
    await page.getByRole('checkbox').first().click();
    await settle(page, 300);
    await page.getByRole('button', { name: 'Back to home' }).click();
    await onHome(page, 'back arrow from Groceries');

    // Something ran out: one item to get; groceries orders only that.
    await page.getByRole('button', { name: 'Dev: try different moments' }).click();
    await page.getByRole('button', { name: 'Something was out of stock' }).click();
    if (await visible(page.getByRole('dialog', { name: 'Dev: try different moments' }))) await page.keyboard.press('Escape');
    await settle(page);
    const one = (await page.getByRole('link', { name: /Groceries/ }).textContent()) ?? '';
    check(one.includes('1 item to get'), `one item missing: "${one}"`);
    await page.getByRole('link', { name: /Groceries/ }).click();
    await page.getByRole('button', { name: /^Order on / }).waitFor();
    const ticked = await page.getByRole('checkbox', { checked: true }).count();
    check(ticked === 1, `only the missing item is ticked to order (${ticked})`);
    await ctx.close();
  },

  async sunday() {
    // Set up in the middle of the week; then the last day comes.
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    await toGroceriesStep(page);
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(page);
    await page.getByRole('button', { name: 'Dev: try different moments' }).click();
    await page.getByRole('button', { name: 'Last day, time for next week' }).click();
    if (await visible(page.getByRole('dialog', { name: 'Dev: try different moments' }))) await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Look at next week' }).waitFor();
    await page.getByRole('button', { name: 'Look at next week' }).click();
    await page.getByRole('heading', { name: 'Next week', exact: true }).waitFor();
    check(path(page) === '/next-week', `next week URL ${path(page)}`);
    await page.getByRole('button', { name: 'Back to home' }).click();
    await page.getByRole('button', { name: 'Look at next week' }).waitFor();
    check(path(page) === '/', 'back arrow returns home');
    await page.getByRole('button', { name: 'Look at next week' }).click();
    await page.getByRole('heading', { name: 'Next week', exact: true }).waitFor();
    const back = await phoneBack(page);
    check(back === '/', `phone back from next week goes home (${back})`);
    await ctx.close();
  },

  async newWeek() {
    // Last week's finished setup: a new week starts the plan step again, without onboarding.
    const seed = await fresh();
    await seed.page.goto(`${base}/plan`, { waitUntil: 'domcontentloaded' });
    await seed.page.getByRole('link', { name: 'Looks good' }).waitFor();
    const doc = await store(seed.page);
    await seed.ctx.close();
    const lastMonday = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); };
    const last = lastMonday(doc.week.week_of);
    doc.week.week_of = last;
    doc.week.setup = 'done';
    doc.week.plan.week.week_of = last;
    doc.week.plan.week.days.forEach((d) => { const x = new Date(`${d.date}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 7); d.date = x.toISOString().slice(0, 10); });

    const { ctx, page } = await fresh({ doc: JSON.stringify(doc) });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await onPlanSetup(page);
    check((await store(page)).week.setup === 'plan', 'new week: setup started again at the plan');

    // No plan (back after a break): home offers it, and that starts the same path.
    const b = await fresh();
    await finishOnboarding(b.page);
    await onPlanSetup(b.page);
    await toGroceriesStep(b.page);
    await b.page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(b.page);
    await b.page.getByRole('button', { name: 'Dev: try different moments' }).click();
    await b.page.getByRole('button', { name: 'Back after a break, no plan' }).click();
    if (await visible(b.page.getByRole('dialog', { name: 'Dev: try different moments' }))) await b.page.keyboard.press('Escape');
    await b.page.getByRole('link', { name: 'See the plan' }).or(b.page.getByRole('button', { name: 'See the plan' })).first().click();
    await onPlanSetup(b.page);
    await toGroceriesStep(b.page);
    await b.page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(b.page, 'no plan → setup → home');
    await ctx.close();
    await b.ctx.close();
  },

  async editAnswers() {
    // ✎ on Your week's subtitle: the questions again with the answers filled in, then back to the plan
    // (after the last answer, or with the phone's back button).
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    await toGroceriesStep(page);
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(page);
    await page.getByRole('link', { name: /Your week/ }).click();
    const onYourWeek = () => page.getByRole('button', { name: 'Back to home' }).waitFor();
    await onYourWeek();
    const pencil = page.getByRole('link', { name: /people/ });
    await pencil.click();
    await page.locator('form button[type=submit]').waitFor();
    check(path(page).startsWith('/onboarding?') && path(page).includes('from=plan'), `✎ opens the answers (${path(page)})`);
    const before = JSON.stringify((await store(page)).week.plan);
    await answerAll(page);
    await onYourWeek();
    check(JSON.stringify((await store(page)).week.plan) === before, 'the same answers keep the same week');
    await pencil.click();
    await page.locator('form button[type=submit]').waitFor();
    const back = await phoneBack(page);
    check(back.startsWith('/plan'), `phone back from the answers returns to the plan (${back})`);
    await ctx.close();
  },

  async backAfterReload() {
    // Back onto a setup entry that belongs to an earlier page load: skipped all the same.
    const { ctx, page } = await fresh();
    await finishOnboarding(page);
    await onPlanSetup(page);
    await toGroceriesStep(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'I’ll order later' }).click();
    await onHome(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await onHome(page, 'home after a reload');
    const after = await phoneBack(page);
    check(after === 'about:blank', `Back from home skips the setup entries from before the reload (ended at ${after})`);
    await ctx.close();
  },
};

try {
  for (const [name, run] of Object.entries(scenarios)) {
    if (only && only !== name) continue;
    console.log(`\n${name}`);
    try {
      await run();
    } catch (e) {
      if (process.env.SHOT) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${process.env.SHOT}/${name}.png` }).catch(() => {});
      check(false, `${name} threw: ${String(e).split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
}
console.log(failures ? `\nflow check FAILED (${failures})` : '\nflow check passed');
process.exitCode = failures ? 1 : 0;
