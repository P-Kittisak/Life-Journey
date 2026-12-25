import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const S = process.env.PROMO_WORK, [shape, only] = process.argv.slice(2), wide = shape === 'wide', FPS = 60, dir = `${S}/film-${shape}`; mkdirSync(dir, { recursive: true });
let parts = [[0, 4], [4, 8], [8, 12], [12, 16], [16, 20], [20, 26], [26, 34], [34, 38], [38, 42], [42, 44], [44, 47], [47, 50], [50, 54], [54, 57], [57, 60]]; if (only) { const l = only.split(',').map((x) => x.split('-').map(Number)); parts = l; }
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] }), t0 = Date.now(); let n = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let part; (part = parts.shift());) {
    const p = await b.newPage({ viewport: wide ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 } }); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
    await p.route('**/cap/**', (r) => r.fulfill({ body: readFileSync(`${S}/cap/${new URL(r.request().url()).pathname.slice(5)}`), contentType: 'image/jpeg' }));
    await p.goto('http://localhost:5411/promo/index.html'); await p.waitForFunction(() => window.seek); const [a, z] = part, seek = (t) => p.evaluate((t) => window.seek(t), t);
    for (let k = 60; k > 0; k -= 2) await seek(Math.max(0, a - k / FPS)); await p.waitForTimeout(500);
    for (let i = Math.round(a * FPS); i < Math.round(z * FPS); i++) { await seek(i / FPS); writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, await p.screenshot({ type: 'jpeg', quality: 95 })); n++; }
    await p.close();
  }
}));
await b.close(); console.log(shape, n, 'frames in', Math.round((Date.now() - t0) / 1000), 's');
