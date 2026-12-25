import type { Page } from '@playwright/test';
import { expect, prepare, start, step, test } from './play.ts';

/** Nothing may stick out sideways, and what can be pressed must be big enough for a finger. */
async function fits(page: Page) {
  const r = await page.evaluate(() => {
    const w = document.documentElement.clientWidth, small: string[] = [], out: string[] = [];
    for (const b of document.querySelectorAll<HTMLElement>('button, a[href], input, select')) {
      if (b.closest('[data-place], [aria-hidden=true]') || !b.offsetParent) continue; const q = b.getBoundingClientRect(); if (!q.width) continue;
      const name = `${b.textContent?.trim().slice(0, 30) || b.getAttribute('aria-label')} ${Math.round(q.width)}x${Math.round(q.height)}`;
      if (q.height < 31.5 || q.width < 31.5) small.push(name);
      if ((q.right > w + 1 || q.left < -1) && !b.closest('[tabindex="0"]')) out.push(name);
    }
    return { wide: document.documentElement.scrollWidth > w, small, out };
  });
  expect(r).toEqual({ wide: false, small: [], out: [] });
}
const TABS = ['here', 'life', 'work', 'study', 'home', 'business', 'money', 'people', 'travel', 'bag', 'quests'];
async function open(page: Page, id: string) {
  const tab = page.locator(`[data-tab=${id}]`);
  if (await tab.count()) { if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.click(); }
  else { await page.locator('[data-tab=more]').click(); await page.locator('[role=dialog] button.card').nth(TABS.indexOf(id)).click(); }
  await expect(page.locator(`[data-panel=${id}]`)).toBeVisible();
}

for (const lang of ['en', 'th']) test(`every screen fits, in ${lang} @layout`, async ({ page }, info) => {
  await prepare(page);
  await page.goto('/'); await fits(page);
  if (lang === 'th') { await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('lj-settings')!); s.state.lang = 'th'; localStorage.setItem('lj-settings', JSON.stringify(s)); }); await page.reload(); await expect(page.locator('html')).toHaveAttribute('lang', 'th'); }
  const shot = (n: string) => page.screenshot({ path: `.shots/${info.project.name}-${lang}-${n}.png` });
  await shot('menu');
  await page.locator('[data-new]').click(); await fits(page); await shot('character');
  await page.locator('[data-next]').click(); await fits(page); await shot('rules');
  await page.locator('[data-start]').click(); await expect(page.locator('main[data-phase]')).toBeVisible();
  const acts = { left: 0 };
  while ((await page.locator('[data-main=end]:not(:disabled)').count()) === 0) await step(page, acts);
  await fits(page); await shot('board');
  for (const id of TABS) { await open(page, id); await page.waitForTimeout(250); await fits(page); await shot(id); }
});

test('playing by touch @touch', async ({ page }) => {
  await start(page, { bots: 1 });
  await page.locator('[data-main=roll]').tap({ force: true });
  await expect(page.locator('main[data-busy]')).toHaveCount(0);
  await page.locator('[data-tab=here]').tap();
  const sheet = page.locator('[data-panel=here]'); await expect(sheet).toBeVisible();
  await sheet.locator('[data-act]:not(:disabled)').first().tap();
  await page.locator('[data-tab=here]').tap(); await expect(sheet).toHaveCount(0);
});

test('changing the language needs no reload @layout', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { (window as unknown as { same: boolean }).same = true; });
  await page.locator('[data-lang]').click();
  await expect(page.locator('[data-new]')).toHaveText('เริ่มชีวิตใหม่');
  await expect(page.locator('html')).toHaveAttribute('lang', 'th');
  expect(await page.evaluate(() => (window as unknown as { same: boolean }).same)).toBe(true);
  await page.reload(); await expect(page.locator('[data-new]')).toHaveText('เริ่มชีวิตใหม่');
});
