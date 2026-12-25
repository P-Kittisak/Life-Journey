// Draws the app icons from apps/web/public/icon.svg: node tools/icons.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = new URL('../apps/web/public/', import.meta.url), svg = readFileSync(new URL('icon.svg', dir), 'utf8');
const b = await chromium.launch(), p = await b.newPage();
for (const [name, size, pad] of [['icon-180', 180, 0], ['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-maskable', 512, 0.1]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>body{margin:0;background:${pad || size === 180 ? '#0f3b52' : 'transparent'}}svg{display:block;width:${size * (1 - pad * 2)}px;margin:${size * pad}px}</style>${svg}`);
  await p.screenshot({ path: fileURLToPath(new URL(`${name}.png`, dir)), omitBackground: true });
}
await b.close();
