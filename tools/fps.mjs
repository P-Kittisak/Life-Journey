// Measures frames per second on the board: node tools/fps.mjs [WxH] [touch] [cpuSlowdown]
import { chromium } from '@playwright/test';
const [size = '1440x900', touch = '0', slow = '1'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: process.env.CHANNEL ?? 'msedge', args: ['--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] }), c = await b.newContext({ viewport: { width, height }, hasTouch: touch === '1', isMobile: touch === '1', deviceScaleFactor: touch === '1' ? 2.6 : 1 }), p = await c.newPage();
await p.addInitScript(() => localStorage.setItem('lj-settings', JSON.stringify({ state: { lang: 'en', quality: 'high', speed: 1, seenHelp: true }, version: 0 })));
if (slow !== '1') await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +slow });
await p.goto(process.env.BASE ?? 'http://localhost:4111/'); await p.locator('[data-new]').click(); await p.locator('[data-next]').click();
for (const world of ['thailand', 'mystery']) {
  await p.locator(`[data-world=${world}]`).click(); await p.locator('[data-start]').click(); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => new Promise((ok) => { const t = []; let last = performance.now(); const f = (n) => { t.push(n - last); last = n; if (t.length < 400 && n - t0 < 5000) requestAnimationFrame(f); else { t.sort((a, b) => a - b); ok({ fps: Math.round(1000 / (t.reduce((a, b) => a + b) / t.length)), slowest1percent: Math.round(1000 / t[Math.floor(t.length * 0.99)]) }); } }; const t0 = last; requestAnimationFrame(f); }));
  console.log(size, `cpu/${slow}`, world, JSON.stringify(r)); await p.evaluate(() => { location.hash = '#/new'; }); await p.locator('[data-next]').click();
}
await b.close();
