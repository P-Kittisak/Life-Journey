// Puts pictures side by side: node tools/sheet.mjs out.png columns width a.png b.png …
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [out, cols, w, ...files] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage({ viewport: { width: cols * (+w + 8), height: 100 } });
await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;background:#222}img{width:100%;display:block}</style>${files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);
await p.screenshot({ path: out, fullPage: true }); await b.close();
