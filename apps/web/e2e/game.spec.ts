import { cash, expect, playUntil, prepare, round, start, step, test } from './play.ts';

test('a whole game from the menu to the results', async ({ page }) => {
  await start(page, { rounds: 10, bots: 2 });
  await playUntil(page, (w) => w === 'results');
  await expect(page.locator('[data-results]')).toBeVisible();
  await expect(page.locator('[data-results] ol').first().locator('> li')).toHaveCount(3);
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.locator('[data-new]')).toBeVisible();
  await expect(page.locator('[data-continue]')).toHaveCount(0); // a finished game is not offered again
});

test('everyone plans at once', async ({ page }) => {
  await start(page, { rounds: 10, bots: 3, simultaneous: true });
  await expect(page.locator('main[data-phase=planning]')).toBeVisible();
  await page.locator('[data-panel=here] [data-act]:not(:disabled)').first().click();
  await expect(page.getByText('Your plan')).toBeVisible();
  await playUntil(page, async (w) => w === 'results' || (await round(page)) >= 4);
});

test('two people share one screen', async ({ page }) => {
  await start(page, { bots: 0, add: true });
  await expect(page.getByRole('heading', { name: /Mali/ })).toBeVisible();
  let seen = '';
  await playUntil(page, async () => { const h = await page.locator('main h2').allTextContents(); seen += h.join(); return seen.includes('Kaew') && (await round(page)) >= 3; });
});

test('a game goes on after the page is closed', async ({ page }) => {
  await start(page, { bots: 1 });
  await playUntil(page, async () => (await round(page)) >= 3);
  const [n, m] = [await round(page), await cash(page)];
  await page.reload(); // straight back into the game
  await expect(page.locator('main[data-phase]')).toHaveAttribute('data-round', String(n)); expect(await cash(page)).toBe(m);
  await page.goto('/');
  await page.reload();
  await page.locator('[data-continue]').click();
  await expect(page.locator('main[data-phase]')).toHaveAttribute('data-round', String(n));
  expect(await cash(page)).toBe(m);
});

test('buying a thing costs money and puts it in the bag', async ({ page }) => {
  await start(page, { bots: 0 });
  await page.locator('[data-main=roll]:not(:disabled)').click({ force: true }); await expect(page.locator('[data-main=end]:not(:disabled)')).toBeVisible(); // and stay in Bangkok, which has a shop
  const before = await cash(page);
  await page.locator('[data-panel=here]').getByRole('tab', { name: 'Shop' }).click();
  await page.locator('[data-panel=here] [data-act=buy]:not(:disabled)').first().click();
  await expect.poll(() => cash(page)).toBeLessThan(before);
  await page.locator('[data-tab=bag]').click();
  await expect(page.locator('[data-panel=bag]')).not.toContainText('Your bag is empty');
});

test('a finished quest can be claimed once', async ({ page }) => {
  // the same luck every time: with bad luck nobody gives this person a job, and then there is nothing to claim
  await page.addInitScript(() => { let n = 7; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647; crypto.getRandomValues = (<T,>(l: T) => { (l as Int32Array).fill(4); return l; }) as typeof crypto.getRandomValues; });
  await start(page, { bots: 0 });
  await page.locator('[data-tab=work]').click();
  // the first story quest asks for a job
  for (let i = 0; i < 6 && !(await page.locator('[data-act=work]').count()); i++) { const b = page.locator('[data-panel=work] [data-act=apply]:not(:disabled)').first(); if (await b.count()) await b.click().catch(() => undefined); await page.waitForTimeout(400); await step(page, { left: 0 }); }
  await playUntil(page, async () => (await page.locator('[data-choice], main[data-busy]').count()) === 0 && ((await page.locator('[data-act=work]').count()) > 0 || (await page.locator('[data-panel=work] [data-act=quit]').count()) > 0 || (await round(page)) > 2), 20_000);
  // an event card may come up first: it is answered, and what came of it is read
  await expect(async () => { if (await page.locator('[role=dialog]').count()) await step(page, { left: 0 }); await page.locator('[data-tab=quests]').click({ timeout: 500 }); await expect(page.locator('[data-panel=quests]')).toBeVisible({ timeout: 500 }); await expect(page.locator('[role=dialog], main[data-busy]')).toHaveCount(0, { timeout: 500 }); }).toPass({ timeout: 20_000 });
  const before = await cash(page), claim = page.locator('[data-act=claim]:not(:disabled)'), n = await claim.count();
  expect(n).toBeGreaterThan(0);
  await claim.first().click();
  await expect(claim).toHaveCount(n - 1);
  expect(await cash(page)).toBeGreaterThan(before);
});

test('moving by picking a place on the map', async ({ page }) => {
  await start(page, { bots: 0 });
  await page.locator('[data-main=roll]').click({ force: true });
  await expect(page.locator('main[data-busy]')).toHaveCount(0);
  const place = page.locator('[data-place].bg-guava'); await expect(place.first()).toBeAttached();
  await page.locator('[data-tab=travel]').click();
  const name = await place.first().getAttribute('data-place');
  await place.first().dispatchEvent('click');
  await page.locator(`[data-go=${name}]`).dispatchEvent('click');
  await expect(page.locator('[data-go]')).toHaveCount(0);
  await expect(page.locator('main[data-busy]')).toHaveCount(0);
});

test('keyboard: space rolls, numbers open panels', async ({ page }) => {
  await start(page, { bots: 0 });
  await expect(page.locator('[data-main=roll]:not(:disabled)')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('[data-main=roll]')).toHaveCount(0);
  const to = page.locator('[data-dest]').first(); await to.focus(); await page.keyboard.press('Enter'); await expect(to).toHaveAttribute('aria-pressed', 'true'); await page.keyboard.press('Enter');
  await expect(page.locator('[data-dest]')).toHaveCount(0);
  await page.keyboard.press('7');
  await expect(page.locator('[data-panel=money]')).toBeVisible();
});

for (const o of [{ speed: 1, calm: false }, { speed: 2, calm: false }, { speed: 4, calm: false }, { speed: 4, calm: true }]) test(`the dice stop and show what was rolled, speed ${o.speed}${o.calm ? ', calm' : ''}`, async ({ page }) => {
  await prepare(page, o); await start(page, { bots: 1 }); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lj-settings')!).state)).toMatchObject(o); await expect(page.locator('[data-main=roll]:not(:disabled)')).toBeVisible();
  await page.evaluate(() => {
    const seen = ((window as unknown as { seen: object }).seen = { ms: 0, faces: '', rolled: '' }), look = (last: number) => requestAnimationFrame((now) => {
      const box = document.querySelector<HTMLElement>('[data-dice]'), dice = [...document.querySelectorAll('.die')];
      if (box && dice.every((d) => [d, d.parentElement!].every((e) => e.getAnimations().every((a) => a.playState === 'finished')))) {
        seen.ms += now - last; seen.rolled = box.dataset.dice!; box.style.pointerEvents = 'auto'; // so that the page can say which side is in front
        seen.faces = dice.map((d) => { const r = d.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.die-face')?.childElementCount; }).join();
      }
      look(now);
    });
    look(performance.now());
  });
  await page.locator('[data-main=roll]').click({ force: true }); await expect(page.locator('[data-dest]').first()).toBeVisible();
  const seen = await page.evaluate(() => (window as unknown as { seen: { ms: number; faces: string; rolled: string } }).seen);
  expect(seen.faces).toBe(seen.rolled); expect(seen.ms).toBeGreaterThan(600);
  await expect(page.locator('[data-rolled]').first()).toHaveAttribute('data-rolled', seen.rolled); // and it stays readable afterwards
});
