// Opens the running game, plays the given steps and saves pictures: node tools/look.mjs <outDir> <WxH> <touch 0|1> step…
// steps: go:/path  click:selector  shot:name  wait:ms  text:selector=value  eval:js  key:Enter
import { chromium } from '@playwright/test';
const [out, size, touch, ...steps] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: process.env.CHANNEL ?? 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width, height }, hasTouch: touch === '1', isMobile: touch === '1', deviceScaleFactor: touch === '1' ? 2 : 1 }), p = await c.newPage();
p.setDefaultTimeout(5000);
const seen = new Set();
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !seen.has(m.text())) { seen.add(m.text()); console.log(`[${m.type()}] ${m.text().slice(0, 400)}`); } });
p.on('pageerror', (e) => console.log('[page]', e.stack?.slice(0, 600)));
const base = process.env.BASE ?? 'http://localhost:5411/';
await p.goto(base); await p.waitForTimeout(1200);
for (const s of steps) {
  const i = s.indexOf(':'), k = s.slice(0, i), v = s.slice(i + 1);
  try {
    if (k === 'go') await p.goto(`${base}#${v}`);
    if (k === 'click') await p.locator(v).first().click({ force: true });
    if (k === 'shot') { await p.screenshot({ path: `${out}/${v}.png` }); }
    if (k === 'el') { const j = v.lastIndexOf('='); await p.locator(v.slice(0, j)).first().screenshot({ path: `${out}/${v.slice(j + 1)}.png` }); }
    if (k === 'wait') await p.waitForTimeout(+v);
    if (k === 'key') await p.keyboard.press(v);
    if (k === 'text') { const j = v.lastIndexOf('='); await p.locator(v.slice(0, j)).fill(v.slice(j + 1)); }
    if (k === 'eval') console.log(JSON.stringify(await p.evaluate(v)));
  } catch (e) { console.log(`! ${s}: ${e.message.split('\n').slice(0, 6).join(' | ')}`); await p.screenshot({ path: `${out}/fail.png` }); break; }
}
await b.close();
