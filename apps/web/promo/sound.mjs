import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const S = process.env.PROMO_WORK, F = process.env.FFMPEG, takes = Object.fromEntries(['person', 'turn', 'event', 'work'].map((n) => [n, JSON.parse(readFileSync(`${S}/cap/wide-${n}.json`))]));
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('http://localhost:5411/promo/index.html'); await p.waitForFunction(() => window.score);
const { peak, pcm } = await p.evaluate((t) => window.score(t), takes); await b.close(); writeFileSync(`${S}/raw.pcm`, Buffer.from(pcm, 'base64')); console.log('peak before levelling', peak.toFixed(2));
const run = (...a) => execFileSync(F, ['-hide_banner', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
run('-f', 's16le', '-ar', '48000', '-ac', '2', '-i', `${S}/raw.pcm`, '-af', 'highpass=f=28,loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', `${S}/mix.wav`);
run('-i', `${S}/mix.wav`, '-filter_complex', '[0:a]asplit[a][b];[a]aformat=channel_layouts=mono,showwavespic=s=1800x260:colors=#0f7698[w];[b]showspectrumpic=s=1800x420:legend=0:mode=combined:scale=log:fscale=log[s];[s]scale=1800:420[s2];[w][s2]vstack', '-frames:v', '1', `${S}/sound.png`);
