import type { Browser, Page } from '@playwright/test';
import { test as base } from '@playwright/test';
import { expect, playUntil, prepare, round, watch } from './play.ts';

// These need the server: `npm run dev:server` (or E2E_ONLINE=0 to leave them out).
const test = base; test.skip(process.env.E2E_ONLINE === '0', 'no server');
async function guest(browser: Browser, name: string): Promise<Page & { bad: string[] }> {
  const page = (await (await browser.newContext()).newPage()) as Page & { bad: string[] }; page.bad = watch(page); await prepare(page, { name });
  await page.goto('/#/online'); await page.locator('[data-guest]').click(); await expect(page.locator('[data-create]')).toBeVisible(); return page;
}

test('two people meet in a room, play, lose the line and come back', async ({ browser }) => {
  const [a, b] = await Promise.all([guest(browser, 'Mali'), guest(browser, 'Kaew')]);
  await a.locator('[data-create]').click(); await expect(a.locator('[data-code]')).toBeVisible();
  const code = (await a.locator('[data-code]').getAttribute('data-code'))!; expect(code).toMatch(/^[A-Z0-9]{6}$/);
  await b.locator('[data-field=code]').fill(code.toLowerCase()); await b.locator('[data-join]').click(); await expect(b.locator('[data-ready]')).toBeVisible();
  await expect(a.getByText('Kaew')).toBeVisible(); await b.locator('[data-ready]').click();
  await expect(a.locator('[data-start]')).toBeEnabled(); await a.locator('[data-start]').click();
  await Promise.all([a, b].map((p) => expect(p.locator('main[data-phase]')).toBeVisible()));
  const three = (p: Page) => playUntil(p, async () => (await p.locator('main[data-phase]').count()) > 0 && (await round(p)) >= 3);
  await Promise.all([three(a), three(b)]);
  // the page is reloaded in the middle of the game: the game is there again
  await b.reload(); await expect(b.locator('main[data-phase]')).toBeVisible({ timeout: 15_000 }); expect(await round(b)).toBeGreaterThanOrEqual(3);
  const on = (p: Page) => playUntil(p, async () => (await p.locator('main[data-phase]').count()) > 0 && (await round(p)) >= 4);
  await Promise.all([on(a), on(b)]);
  expect(a.bad).toEqual([]); expect(b.bad).toEqual([]);
});
test('an account keeps the player signed in, on the ranks page and after a reload', async ({ page }) => {
  const bad = watch(page); await prepare(page); await page.goto('/#/account'); const email = `t${Date.now()}@example.com`;
  await page.getByRole('radio', { name: 'Create account' }).click();
  await page.locator('input[type=email]').fill(email); await page.locator('input[type=password]').fill('correct horse'); await page.locator('form button[type=submit]').click();
  await expect(page.getByText(email)).toBeVisible(); await page.reload(); await expect(page.getByText(email)).toBeVisible();
  await page.goto('/#/ranks'); await expect(page.locator('h1')).toBeVisible();
  await page.goto('/#/account'); await page.locator('[data-logout]').click(); await expect(page.locator('input[type=email]')).toBeVisible();
  await page.getByRole('radio', { name: 'Sign in' }).click(); await page.locator('input[type=email]').fill(email); await page.locator('input[type=password]').fill('wrong one'); await page.locator('form button[type=submit]').click(); await expect(page.getByText('Wrong email or password')).toBeVisible();
  expect(bad).toEqual([]);
});
test('quick match brings strangers together', async ({ browser }) => {
  const people = await Promise.all([guest(browser, 'Ann'), guest(browser, 'Ben')]);
  for (const p of people) await p.locator('[data-find]').click();
  await Promise.all(people.map((p) => expect(p.locator('main[data-phase]')).toBeVisible({ timeout: 40_000 })));
  await Promise.all(people.map((p) => playUntil(p, async () => (await p.locator('main[data-phase]').count()) > 0 && (await round(p)) >= 2)));
  for (const p of people) expect(p.bad).toEqual([]);
});
// Against the Docker setup with two servers: E2E_URL=http://localhost:8080/ E2E_STOP=life-journey-server-1 (see docs/DEPLOYMENT.md)
test('a game goes on when one of two servers stops', async ({ browser }) => {
  const name = process.env.E2E_STOP; test.skip(!name, 'needs E2E_STOP'); const { execFileSync } = await import('node:child_process');
  const [a, b] = await Promise.all([guest(browser, 'Mali'), guest(browser, 'Kaew')]);
  await a.locator('[data-create]').click(); const code = (await a.locator('[data-code]').getAttribute('data-code'))!;
  await b.locator('[data-field=code]').fill(code); await b.locator('[data-join]').click(); await b.locator('[data-ready]').click(); await a.locator('[data-start]').click();
  const to = (n: number) => Promise.all([a, b].map((p) => playUntil(p, async () => (await p.locator('main[data-phase]').count()) > 0 && (await round(p)) >= n)));
  await to(2); const t = Date.now(); execFileSync('docker', ['stop', '-t', '15', name!]); console.log(`stopped in ${Date.now() - t} ms`);
  try { await to(4); } finally { execFileSync('docker', ['start', name!]); }
});
