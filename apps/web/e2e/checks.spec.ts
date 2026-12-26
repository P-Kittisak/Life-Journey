import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { cash, expect, prepare, SOFT, start, step, test } from './play.ts';

/** Listens to what really leaves the page: the loudest sample in a short while. */
const hear = (page: Page) => page.addInitScript(() => {
  const real = AudioNode.prototype.connect as (...a: unknown[]) => AudioNode, w = window as unknown as { ears?: AnalyserNode };
  AudioNode.prototype.connect = function (this: AudioNode, ...a: unknown[]) {
    if (a[0] instanceof AudioDestinationNode) { w.ears = this.context.createAnalyser(); w.ears.fftSize = 32768; real.call(this, w.ears); }
    return real.call(this, ...a);
  } as never;
});
const loud = (page: Page) => page.evaluate(() => { const e = (window as unknown as { ears?: AnalyserNode }).ears; if (!e) return -1; const d = new Float32Array(e.fftSize); e.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); });

test('music plays after the first press, and falls silent when muted', async ({ page }) => {
  await hear(page); await prepare(page); await page.addInitScript(() => { if (sessionStorage.getItem('once')) return; sessionStorage.setItem('once', '1'); const s = JSON.parse(localStorage.getItem('lj-settings')!); Object.assign(s.state, { muted: false, music: 0.6, sfx: 0.8 }); localStorage.setItem('lj-settings', JSON.stringify(s)); });
  await page.goto('/'); expect(await loud(page)).toBe(-1);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect.poll(() => loud(page), { timeout: 15_000 }).toBeGreaterThan(0.01);
  const box = page.getByRole('dialog'); await expect(box).toBeVisible();
  await box.getByRole('button', { name: /mute/i }).click();
  await expect.poll(() => loud(page), { timeout: 15_000 }).toBeLessThan(0.001);
});

test('earning money sounds like coins', async ({ page }) => {
  await prepare(page, { muted: false, sfx: 0.8 });
  // the coins are the only high square waves in the game
  await page.addInitScript(() => { const w = window as unknown as { coins: number }, real = OscillatorNode.prototype.start; w.coins = 0; OscillatorNode.prototype.start = function (this: OscillatorNode, ...a) { if (this.type === 'square') w.coins++; return real.apply(this, a); }; });
  await start(page, { bots: 0 }); await page.locator('[data-main=roll]:not(:disabled)').click({ force: true }); await expect(page.locator('[data-main=end]:not(:disabled)')).toBeVisible();
  const before = await cash(page), coins = () => page.evaluate(() => (window as unknown as { coins: number }).coins); expect(await coins()).toBe(0);
  await page.locator('[data-panel=here] [data-act=freelance]').click(); await expect.poll(() => cash(page)).toBeGreaterThan(before); await expect.poll(coins).toBe(2); // one coin sound is two notes
});
test('settings are kept after a reload', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Settings' }).click();
  const box = page.getByRole('dialog'); await box.getByRole('switch', { name: /text/i }).click();
  await expect(page.locator('body')).toHaveAttribute('data-large', '');
  await page.keyboard.press('Escape'); await expect(box).toHaveCount(0);
  await page.reload(); await expect(page.locator('body')).toHaveAttribute('data-large', '');
});

test('a game controller moves the focus, presses and rolls', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = { connected: true, index: 0, id: 'test', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    Object.assign(window, { pad }); navigator.getGamepads = () => [pad] as never;
  });
  const press = async (i: number) => { for (const on of [true, false]) { await page.evaluate(([i, on]) => { (window as unknown as { pad: { buttons: { pressed: boolean }[] } }).pad.buttons[i as number]!.pressed = on as boolean; return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); }, [i, on]); } }; // held for two frames, however slow they are
  await start(page, { bots: 0 });
  await page.evaluate(() => dispatchEvent(new Event('gamepadconnected')));
  await expect(page.locator('[data-main=roll]:not(:disabled)')).toBeVisible();
  await press(2); await expect(page.locator('[data-dest]').first()).toBeVisible();
  await page.locator('[data-tab=life]').focus(); await press(15);
  await expect(page.locator('[data-tab=work]')).toBeFocused();
  await press(0); await expect(page.locator('[data-panel=work]')).toBeVisible();
});

/** No serious accessibility problem on any screen, in both languages. */
for (const lang of ['en', 'th']) test(`accessibility, in ${lang} @layout`, async ({ page }) => {
  await page.goto('/');
  if (lang === 'th') await page.locator('[data-lang]').click();
  const found: string[] = [];
  const look = async (where: string) => { await page.waitForTimeout(350); const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); for (const v of r.violations) for (const n of v.nodes) found.push(`${where}: ${v.id}: ${n.html.slice(0, 150)} ${v.id === 'color-contrast' ? n.any[0]?.message.slice(0, 140) : ''}`); };
  await look('menu');
  await page.getByRole('button', { name: lang === 'en' ? 'Settings' : 'ตั้งค่า' }).first().click(); await look('settings'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: lang === 'en' ? 'How to play' : 'วิธีเล่น' }).first().click(); await look('help'); await page.keyboard.press('Escape');
  await page.locator('[data-new]').click(); await look('character'); await page.locator('[data-next]').click(); await look('rules');
  await page.locator('[data-start]').click(); await expect(page.locator('main[data-phase]')).toBeVisible(); await look('board');
  const acts = { left: 0 }; let card = false;
  while ((await page.locator('[data-main=end]:not(:disabled)').count()) === 0) { if (!card && (await page.locator('[data-choice]').count())) { card = true; await look('event'); } await step(page, acts); }
  for (const id of ['here', 'life', 'work', 'study', 'home', 'business', 'money', 'people', 'travel', 'bag', 'quests']) {
    const tab = page.locator(`[data-tab=${id}]`);
    if (await tab.count()) { if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.click(); await expect(page.locator(`[data-panel=${id}]`)).toBeVisible(); await look(id); }
  }
  expect([...new Set(found)]).toEqual([]);
});

test('the finest pictures can be chosen, and draw every world', async ({ page }) => {
  test.skip(SOFT, 'needs a real graphics card'); test.setTimeout(150_000);
  await page.goto('/'); await page.getByRole('button', { name: 'Settings' }).click(); await page.getByRole('radio', { name: 'Ultra', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lj-settings')!).state.quality)).toBe('ultra');
  for (const world of ['thailand', 'japan', 'global', 'mystery', 'space']) {
    await start(page, { bots: 0, world }); await page.waitForTimeout(700);
    // the picture is finer than the screen, and not one flat colour
    const [wide, shown, png] = [await page.locator('canvas').first().evaluate((c: HTMLCanvasElement) => c.width), await page.locator('canvas').first().evaluate((c) => c.clientWidth), await page.locator('canvas').first().screenshot()];
    expect(wide).toBeGreaterThan(shown * 1.4); expect(png.length).toBeGreaterThan(300_000);
  }
});
