// Starts the whole game on this computer: web app, game server and its own database. No Docker needed.
// Usage: node tools/start.mjs [lan] [--no-open]      lan = phones and tablets on the same network can play too
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), lan = args.includes('lan');
const good = (v) => { const [a, b] = v.replace('v', '').split('.').map(Number); return a > 22 || (a === 22 && b >= 18); };
if (!good(process.version)) {
  // another Node may be installed next to the one in use
  const found = [process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'nvm'), process.env.APPDATA && join(process.env.APPDATA, 'nvm'), process.env.NVM_HOME, process.env.HOME && join(process.env.HOME, '.nvm/versions/node')]
    .filter((d) => d && existsSync(d)).flatMap((d) => readdirSync(d).filter((n) => /^v\d+\.\d+\.\d+$/.test(n) && good(n)).map((n) => [n, [join(d, n, 'node.exe'), join(d, n, 'bin/node')].find(existsSync)])).filter(([, f]) => f)
    .sort(([a], [b]) => b.localeCompare(a, undefined, { numeric: true }))[0]?.[1];
  if (!found) { console.error(`This game needs Node.js 22.18 or newer (this is ${process.version}). Get it from https://nodejs.org`); process.exit(1); }
  const { status } = spawnSync(found, [fileURLToPath(import.meta.url), ...args], { stdio: 'inherit' }); process.exit(status ?? 0);
}
const env = { ...process.env, NODE_OPTIONS: '--disable-warning=ExperimentalWarning', PATH: dirname(process.execPath) + delimiter + process.env.PATH };
const npm = (...a) => { const r = spawnSync(`npm ${a.join(' ')}`, { cwd: home, env, stdio: 'inherit', shell: true }); if (r.status) process.exit(r.status); };
if (!existsSync(join(home, 'node_modules/vite'))) { console.log('Installing (only the first time)...'); npm('ci', '--no-audit', '--no-fund'); }
if (!existsSync(join(home, 'apps/web/dist/index.html'))) npm('run', 'build');
if (!existsSync(join(home, 'apps/server/dist/main.js')) || !existsSync(join(home, 'node_modules/.prisma/client/index.js'))) npm('run', 'build:server');

const web = Number(process.env.WEB_PORT ?? 4111), api = process.env.PORT ?? '3400';
const near = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => `http://${n.address}:${web}`);
const local = `http://localhost:${web}`, origins = [local, ...(lan ? near : [])];
const kids = [
  spawn(process.execPath, ['tools/local.mjs'], { cwd: join(home, 'apps/server'), env: { ...env, PORT: api, WEB_ORIGINS: origins.join(',') }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }),
  spawn(process.execPath, [join(home, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(web), ...(lan ? ['--host'] : [])], { cwd: join(home, 'apps/web'), env: { ...env, API_URL: `http://localhost:${api}` }, stdio: ['ignore', 'ignore', 'inherit'] }),
];
let stopping = false;
const stop = (code = 0) => { if (stopping) return; stopping = true; const [server, app] = kids; app.kill(); if (server.exitCode !== null) process.exit(code); server.on('exit', () => process.exit(code)); if (server.connected) server.disconnect(); setTimeout(() => process.exit(code), 8000); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => stop());
for (const k of kids) k.on('exit', (code) => { if (!stopping) { console.error('Something stopped. Is the game already running in another window?'); stop(code || 1); } });

const up = async (url) => { for (let i = 0; i < 120 && !stopping; i++) { if (await fetch(url).then((r) => r.ok, () => false)) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
console.log('Starting LIFE JOURNEY...');
if (await up(`http://localhost:${api}/api/v1/health`) && await up(local)) {
  console.log(`\n  LIFE JOURNEY is ready:  ${local}`); if (lan) for (const n of near) console.log(`  On a phone, same Wi-Fi:  ${n}`);
  console.log('\n  Close this window (or press Ctrl+C) to stop.\n');
  if (!args.includes('--no-open')) spawn(process.platform === 'win32' ? `start "" "${local}"` : process.platform === 'darwin' ? `open "${local}"` : `xdg-open "${local}"`, { shell: true, stdio: 'ignore', detached: true }).unref();
} else if (!stopping) { console.error('The game did not start.'); stop(1); }
