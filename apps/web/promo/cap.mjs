// Films the real game frame by frame: the page's clock only moves when told to.
import { chromium } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
const [out, shape = 'wide', only = '', fps = '60'] = process.argv.slice(2), FPS = Number(fps), wide = shape === 'wide', size = wide ? { width: 1440, height: 810 } : { width: 432, height: 768 }, dpr = wide ? 4 / 3 : 2.5;
const clock = (seed) => {
  let vt = 1000, id = 1, timers = [], frames = []; const born = new WeakMap(), base = 1.8e12;
  let n = seed; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647; crypto.getRandomValues = (l) => { for (let i = 0; i < l.length; i++) l[i] = (seed * 77 + i) >>> 0; return l; };
  const real = { st: window.setTimeout.bind(window) }; window.__real = real; window.__free = true;
  const rp = performance.now.bind(performance), rraf = requestAnimationFrame.bind(window), rst = setTimeout.bind(window), rct = clearTimeout.bind(window), rsi = setInterval.bind(window), rci = clearInterval.bind(window), rcaf = cancelAnimationFrame.bind(window);
  performance.now = () => vt; Date.now = () => base + Math.round(vt);
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: vt + Math.max(0, ms), f: () => f(...a) }); return id; }; window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
  window.setInterval = (f, ms, ...a) => { const me = ++id; const again = () => { timers.push({ id: me, at: vt + ms, f: () => { again(); f(...a); } }); }; again(); return me; };
  window.requestAnimationFrame = (f) => { frames.push({ id: ++id, f }); return id; }; window.cancelAnimationFrame = (i) => { frames = frames.filter((x) => x.id !== i); };
  const flush = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => rst(ok, 0); c.port2.postMessage(0); });
  window.__now = () => vt; window.__sounds = [];
  window.__step = async (ms) => {
    const end = vt + ms; for (;;) { const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0]; if (!next) break; timers = timers.filter((t) => t !== next); vt = Math.max(vt, next.at); next.f(); await flush(); }
    vt = end; const l = frames; frames = []; for (const x of l) x.f(vt); await flush();
    for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, vt - ms); a.pause(); } const e = a.effect.getComputedTiming(), at = vt - born.get(a); if (at >= e.endTime) a.finish(); else a.currentTime = at; } await flush();
  };
};
const CLIPS = {
  // making a person: a new face on every beat, then roles
  person: { seed: 11, len: 3.1, async run({ p, at }) { await p.goto(U + '#/new'); at(0, null); for (const t of [0.5, 1, 1.5, 2, 2.25, 2.5, 2.75, 3]) at(t, () => p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('สุ่มหน้าตา')).click())); } },
  turn: { seed: 5, len: 6.1, game: true, async run({ at, click, p }) { at(0.5, () => click('[data-main=roll]')); at(3.5, () => p.evaluate(() => { const e = [...document.querySelectorAll('[data-dest]')].find((x) => x.textContent.includes('เชียงใหม่')); e?.click(); return !!e; })); at(4.25, () => click('[data-main=go]')); } },
  event: { seed: 5, len: 3.1, game: true, async run({ at, click, settle }) { await toEvent(click, settle); at(1.25, () => click('[data-choice]')); at(2.5, () => click('[role=dialog] [data-first]')); } },
  work: { seed: 5, len: 2.1, game: true, async run({ at, click, settle }) { await toEvent(click, settle); await click('[data-choice]'); await settle(30); await click('[role=dialog] [data-first]'); await settle(20); if (!wide) { await click('[data-things]'); await settle(20); } at(0.25, () => click('[data-panel=here] [data-act=freelance]')); at(1.25, () => click('[data-panel=here] [data-act=freelance]')); } },
};
const toEvent = async (click, settle) => { await click('[data-main=roll]'); await settle(70); await click('[data-dest][data-kind=event]'); await settle(10); await click('[data-main=go]'); await settle(40); };
const U = 'http://localhost:5411/';
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
await Promise.all(Object.entries(CLIPS).filter(([n]) => !only || only.split(',').includes(n)).map(async ([name, c]) => {
  const dir = `${out}/${shape}-${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const p = await (await b.newContext({ viewport: size, deviceScaleFactor: dpr, serviceWorkers: 'block' })).newPage(); p.on('pageerror', (e) => console.log(name, 'ERR', e.message));
  await p.addInitScript(clock, c.seed); await p.addInitScript(() => localStorage.setItem('lj-settings', JSON.stringify({ state: { lang: 'th', music: 0, sfx: 0.8, muted: false, quality: 'ultra', speed: 1, largeText: false, calm: false, name: 'ฟ้า', seenHelp: true }, version: 0 })));
  const step = (ms) => p.evaluate((ms) => window.__step(ms), ms), settle = async (n) => { for (let i = 0; i < n; i++) await step(50); }, cues = [], at = (t, f) => cues.push({ t, f });
  if (c.game) { await p.goto(U + '#/new'); await settle(20); for (const s of ['[data-next]', '[data-start]']) { await p.evaluate((s) => document.querySelector(s).click(), s); await settle(20); } await p.waitForTimeout(1500); await settle(60); }
  const click = (s, i = 0) => p.evaluate(([s, i]) => { const e = [...document.querySelectorAll(s)].filter((x) => !x.disabled)[i]; e?.click(); return !!e; }, [s, i]);
  await c.run({ p, at, click, settle }); if (!c.game) await settle(30); await p.waitForTimeout(800); await settle(10);
  await p.evaluate(async () => { const { audio } = await import('/src/audio/audio.ts'); audio.play = (k, n = 0) => { window.__sounds.push([window.__now(), k, n]); }; window.__sounds.length = 0; });
  const t0 = await p.evaluate(() => window.__now()); let k = 0;
  for (let i = 0; i < c.len * FPS; i++) { while (cues[k] && cues[k].t <= i / FPS + 1e-6) { const r = await cues[k].f?.(); if (r === false) console.log(name, 'nothing to press at', cues[k].t); k++; } await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); await step(1000 / FPS); }
  const s = (await p.evaluate(() => window.__sounds)).map(([t, k, n]) => [+((t - t0) / 1000).toFixed(3), k, n]); writeFileSync(`${dir}.json`, JSON.stringify(s)); console.log(name, 'sounds', JSON.stringify(s)); await p.close();
}));
await b.close();
