import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, prepare, test } from './play.ts';

// Some builds of Chromium cannot play H.264, unlike the browsers that people use: there the tests of the film itself are left out.
const plays = (page: Page) => page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"') !== '');
const first = (page: Page, more = {}) => prepare(page, { seenFilm: false, calm: false, muted: false, ...more });
const film = (page: Page) => page.locator('[data-film]');
const now = (page: Page) => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime);

test('the film opens on the first visit, can be skipped, and comes back only when asked for', async ({ page }) => {
  await first(page); await page.goto('/'); test.skip(!(await plays(page)), 'no H.264 here');
  await expect(film(page)).toHaveAttribute('data-film', 'play'); await expect.poll(() => now(page)).toBeGreaterThan(0.3);
  expect((await new AxeBuilder({ page }).include('[data-film]').analyze()).violations.map((v) => v.id)).toEqual([]);
  await expect(page.locator('[data-film-skip]')).toBeFocused(); await page.locator('[data-film-skip]').click(); await expect(film(page)).toHaveCount(0);
  await expect(page.locator('[data-new]')).toBeVisible(); await expect(page.locator('canvas')).toBeVisible();
  await page.reload(); await expect(page.locator('[data-new]')).toBeVisible(); await page.waitForTimeout(500); await expect(film(page)).toHaveCount(0);
  // asked for after a tap: with sound from the start, and Escape leaves
  await page.locator('[data-film-open]').click(); await expect(film(page)).toHaveAttribute('data-film', 'play');
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => [v.muted, v.volume > 0])).toEqual([false, true]);
  await page.locator('[data-film-sound]').click(); expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
  await page.keyboard.press('Escape'); await expect(film(page)).toHaveCount(0); await expect(page.locator('[data-film-open]')).toBeFocused();
  // at the end it makes way for the menu
  await page.locator('[data-film-open]').click(); await expect(film(page)).toHaveAttribute('data-film', 'play'); await page.locator('video').evaluate((v: HTMLVideoElement) => { v.currentTime = 59.3; }); await expect(film(page)).toHaveCount(0, { timeout: 8000 });
});
test('an upright screen gets the upright film @touch', async ({ page }) => {
  await first(page); await page.goto('/'); test.skip(!(await plays(page)), 'no H.264 here');
  await expect(film(page)).toHaveAttribute('data-film', 'play'); expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.videoHeight > v.videoWidth)).toBe(innerUpright(page));
});
const innerUpright = (page: Page) => { const v = page.viewportSize()!; return v.height > v.width; };
test('a film that cannot be loaded never stands in the way', async ({ page }) => {
  await page.route('**/*.mp4', (r) => r.abort()); await first(page); await page.goto('/');
  await expect(page.locator('[data-new]')).toBeVisible(); await expect(film(page)).toHaveCount(0);
  await page.locator('[data-film-open]').click(); await expect(film(page).getByRole('alert')).toBeVisible(); await page.locator('[data-film-skip]').click(); await expect(film(page)).toHaveCount(0);
});
test('people who asked for less movement, and those with an invitation, are left in peace', async ({ page }) => {
  await first(page, { calm: true }); await page.goto('/'); await expect(page.locator('[data-new]')).toBeVisible(); await expect(film(page)).toHaveCount(0);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('lj-settings')!); s.state.calm = false; localStorage.setItem('lj-settings', JSON.stringify(s)); });
  await page.goto('/#/room/ABCDEF'); await page.reload(); await expect(page.locator('main')).toBeVisible(); await page.waitForTimeout(300); await expect(film(page)).toHaveCount(0);
});
