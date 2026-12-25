import { devices, type Page, test } from '@playwright/test';
import { playUntil, prepare, round, start } from './play.ts';

// Pictures for the documentation: SHOTS=1 npx playwright test e2e/shots.spec.ts --project desktop
test.skip(!process.env.SHOTS, 'only when asked for');
const shot = (p: Page, name: string) => p.screenshot({ path: `../../docs/screenshots/${name}.png` });
const look = { quality: 'high', name: 'Mali' };
const phone = { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };

test('desktop, English', async ({ page }) => {
  await prepare(page, look); await page.goto('/'); await page.waitForTimeout(1500); await shot(page, 'menu');
  await start(page, { rounds: 10, bots: 3 }); let event = false;
  await playUntil(page, async (w) => w === 'results' || (event && (await round(page)) >= 4), 50_000, async () => { if (!event && (await page.locator('[data-choice]').count())) { event = true; await page.waitForTimeout(400); await shot(page, 'event'); } });
  await page.waitForTimeout(1200); await shot(page, 'board-thailand');
  await playUntil(page, (w) => w === 'results'); await page.waitForTimeout(800); await shot(page, 'results');
});
for (const world of ['japan', 'global', 'mystery', 'space']) test(`desktop, ${world}`, async ({ page }) => { await prepare(page, look); await start(page, { bots: 3, world }); await page.waitForTimeout(1500); await page.keyboard.press('m'); await page.waitForTimeout(1500); await shot(page, `board-${world}`); });
test('phone, Thai', async ({ browser, baseURL }) => {
  const { defaultBrowserType: _b, ...o } = phone, page = await (await browser.newContext({ ...o, baseURL: baseURL! })).newPage(); await prepare(page, { ...look, lang: 'th', name: 'มะลิ' });
  await page.goto('/'); await page.waitForTimeout(1500); await shot(page, 'phone-menu'); await page.locator('[data-new]').click(); await page.locator('[data-next]').click(); await page.locator('[data-start]').click(); let event = false;
  await playUntil(page, async (w) => w === 'results' || (event && (await round(page)) >= 3), 50_000, async () => { if (!event && (await page.locator('[data-choice]').count())) { event = true; await page.waitForTimeout(400); await shot(page, 'phone-event'); } });
  await page.waitForTimeout(1200); await shot(page, 'phone-board'); await page.locator('[data-tab=people]').click(); await page.waitForTimeout(500); await shot(page, 'phone-people');
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(800); await shot(page, 'phone-sideways');
});
test('room', async ({ browser, baseURL }) => {
  test.skip(process.env.E2E_ONLINE === '0'); const people = await Promise.all(['Mali', 'Kaew'].map(async (name) => { const p = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, baseURL: baseURL! })).newPage(); await prepare(p, { ...look, name }); await p.goto('/#/online'); await p.locator('[data-guest]').click(); return p; })), [a, b] = people as [Page, Page];
  await a.locator('[data-create]').click(); const code = (await a.locator('[data-code]').getAttribute('data-code'))!; await b.locator('[data-field=code]').fill(code); await b.locator('[data-join]').click(); await b.locator('[data-ready]').click(); await a.waitForTimeout(600); await shot(a, 'room');
});
