// A finished setup and a saved plan for the browser scripts: /groceries needs both. Planning shows its
// loader for 6.5 s, so it runs once and the storage is reused.
const profile = JSON.stringify({ language: 'en', name: 'Akshat', completed: true });
const draft = JSON.stringify({
  goals: [], members: ['large', 'medium', 'medium'], budget_per_person_weekly_paise: 175000, diet: 'veg',
  slots: ['breakfast', 'lunch', 'snack', 'dinner'],
});

/** Playwright storage state after /plan has made this household's week. `clock`: the dev clock, if any. */
export async function plannedState(browser, base, clock = null) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(([p, d, c]) => {
    localStorage.setItem('mealapp.first-run.v1', p);
    localStorage.setItem('mealapp.onboarding.v1', d);
    if (c) localStorage.setItem('mealapp.dev.clock', c);
  }, [profile, draft, clock]);
  const page = await ctx.newPage();
  await page.goto(`${base}/plan`);
  await page.getByRole('link', { name: /See groceries/ }).waitFor({ timeout: 60000 });
  const state = await ctx.storageState();
  await ctx.close();
  return state;
}
