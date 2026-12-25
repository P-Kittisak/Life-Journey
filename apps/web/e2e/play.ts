import { test as base, expect, type Page } from '@playwright/test';

/** A page that starts with fast, still settings, and fails the test on any browser error or missing text. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const bad = watch(page);
    await prepare(page);
    await use(page);
    expect(bad).toEqual([]);
  },
});
export { expect };
export function watch(page: Page) {
  const bad: string[] = [];
  page.on('pageerror', (e) => bad.push(`page: ${e.message}`));
  // without a server the calls to it fail: the app handles that, the browser still prints it
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|WebSocket connection|net::ERR/.test(m.text())) bad.push(m.text().slice(0, 300)); });
  return bad;
}
/** Without a graphics card (as on GitHub) the processor has to put the whole page together again for every frame of the board: some nine cores' work. Then the board moves on twice a second, and everything else as usual. */
export const SOFT = !process.env.E2E_CHANNEL;
export const prepare = (page: Page, more: object = {}) => page.addInitScript(({ more, soft }) => {
  if (soft) {
    const real = window.requestAnimationFrame.bind(window);
    // the board's loop is the one that reads `frameloop`; see loop() in @react-three/fiber
    window.requestAnimationFrame = (f) => (/frameloop/.test(String(f)) ? window.setTimeout(() => real(f), 500) : real(f));
    // the pictures behind the pages stand still for the same reason
    addEventListener('DOMContentLoaded', () => { document.head.append(Object.assign(document.createElement('style'), { textContent: '.drift { animation: none !important }' })); });
  }
  // each call counts once in a tab: a later one adds to the earlier, and a reload keeps what the game has saved since
  const key = `prepared ${JSON.stringify(more)}`; if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1');
  const old = (JSON.parse(localStorage.getItem('lj-settings') ?? 'null') as { state: object } | null)?.state ?? { lang: 'en', music: 0, sfx: 0, muted: true, quality: 'low', speed: 4, largeText: false, calm: true, name: 'Tester', seenHelp: true, seenFilm: true };
  localStorage.setItem('lj-settings', JSON.stringify({ state: { ...old, ...more }, version: 0 }));
}, { more, soft: SOFT });

/** Opens the new-game screens and starts. */
export async function start(page: Page, o: { rounds?: number; bots?: number; simultaneous?: boolean; add?: boolean; world?: string } = {}) {
  await page.goto('/');
  await page.locator('[data-new]').click();
  await page.locator('[data-field=name]').fill('Mali');
  if (o.add) { await page.locator('[data-add]').click(); await page.locator('[data-field=name]').fill('Kaew'); }
  await page.locator('[data-next]').click();
  const pick = (group: string, name: string) => page.getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: true }).click();
  await pick('Rounds', String(o.rounds ?? 10));
  if (o.bots !== undefined) await pick('How many', String(o.bots));
  if (o.simultaneous) await pick('Turns', 'All at once');
  if (o.world) await page.locator(`[data-world=${o.world}]`).click();
  await page.locator('[data-start]').click();
  await expect(page.locator('main[data-phase]')).toBeVisible();
}
export const cash = async (page: Page) => Number(await page.locator('[data-money]').first().getAttribute('data-money'));
export const round = async (page: Page) => Number(await page.locator('main[data-phase]').getAttribute('data-round'));

/** Does the next sensible thing on the screen, only by pressing what a person could press. False when nothing could be pressed. */
export async function step(page: Page, acts: { left: number; planned?: string }): Promise<string | false> {
  const what = await page.evaluate(({ left, planned }) => {
    const m = document.querySelector<HTMLElement>('main[data-phase]'), still = m?.dataset.phase === 'planning' && m.dataset.round === planned;
    const see = (s: string) => [...document.querySelectorAll<HTMLButtonElement>(s)].find((e) => !e.disabled && e.offsetParent !== null);
    if (document.querySelector('[data-results]')) return 'results';
    if (see('[data-choice]')) return '[data-choice]:not(:disabled)';
    if (see('[role=dialog] [data-first]')) return '[role=dialog] [data-first]';
    if (see('[data-main=ready]')) return '[data-main=ready]';
    if (document.querySelector('[data-busy]')) return '';
    if (see('[data-main=roll]')) return '[data-main=roll]';
    if (see('[data-go]')) return '[data-go]';
    if (!still && see('[data-dest]')) return see('[data-dest][data-kind=event]') ? '[data-dest][data-kind=event]' : '[data-dest]';
    if (left > 0 && see('[data-panel=here] [data-act]')) return '[data-panel=here] [data-act]:not(:disabled)';
    if (see('[data-main=end]')) return '[data-main=end]';
    if (see('[data-main=plan]')) return '[data-main=plan]';
    return '';
  }, { left: acts.left, planned: acts.planned });
  if (what === '[data-go]') acts.planned = String(await round(page)); // while planning, the choice can be changed for ever
  if (!what) { await page.waitForTimeout(60); return false; }
  if (what === 'results') return what;
  if (what.includes('data-act')) acts.left--;
  if (what.includes('main=')) acts.left = 2;
  // the screen may move on between looking and pressing, so a miss is simply tried again
  const it = page.locator(what).first(); await (what === '[data-go]' ? it.dispatchEvent('click', undefined, { timeout: 1500 }) : it.click({ timeout: 1500 })).catch(() => undefined);
  return what;
}
/** Plays until the condition holds. */
export async function playUntil(page: Page, done: (what: string | false) => Promise<boolean> | boolean, limit = 75_000, before?: () => Promise<void>) {
  const end = Date.now() + limit * (SOFT ? 2 : 1), acts: { left: number; planned?: string } = { left: 2 };
  while (Date.now() < end) { await before?.(); const what = await step(page, acts); if (await done(what)) return; }
  throw new Error(`Not finished in time, round ${await page.evaluate(() => document.querySelector('main')?.getAttribute('data-round') ?? document.body.innerText.slice(0, 200))}`);
}
