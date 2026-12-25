// Makes the pictures behind the pages outside the board (src/scenes) from the game's own worlds.
// Run it again after a world has changed: npm run dev -w @lj/web, and then node apps/web/art/shoot.mjs
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const WIDE = [1920, 1080], TALL = [900, 1600];
const shots = {
  // on wide screens the pages cover the middle, so the sights stand at the sides
  thailand: ['at=15.5,5,16&to=1.5,1.2,-1&fov=56', 'at=15.5,7,17&to=4,2,2&fov=62'],
  japan: ['at=-13,4.6,16&to=1,2,1&fov=56', 'at=2,6,17&to=1.5,3.2,0&fov=58'],
  global: ['at=-13,4.5,6&to=0,1.8,-3&fov=58', 'at=11,6,22&to=6,3,5&fov=60'],
  mystery: ['at=13,5,18&to=0,1.8,-1&fov=60', 'at=11,5,17&to=6,3,3&fov=62'],
  space: ['at=16,4,15&to=1,0.3,0&fov=58', 'at=16,5,17&to=9,1.5,3&fov=62'],
};
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', args: ['--ignore-gpu-blocklist'] });
await Promise.all(Object.entries(shots).flatMap(([world, views]) => [WIDE, TALL].map(async ([width, height], i) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${process.env.ART_URL ?? 'http://localhost:5411'}/art/index.html?w=${world}&${views[i]}`);
  await page.waitForSelector('body[data-ready]', { timeout: 60_000 });
  const png = (await page.screenshot()).toString('base64');
  const webp = await page.evaluate(async (src) => { const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/webp', 0.84).split(',')[1]; }, png);
  writeFileSync(new URL(`../src/scenes/${world}-${i ? 'tall' : 'wide'}.webp`, import.meta.url), Buffer.from(webp, 'base64'));
  await page.close();
})));
await browser.close();
