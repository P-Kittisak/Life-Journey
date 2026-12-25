// Writes .env with fresh random secrets, unless there is one already.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const from = new URL('../.env.example', import.meta.url), to = new URL('../.env', import.meta.url);
if (existsSync(to)) { console.log('.env is already there; nothing changed.'); process.exit(); }
const secret = (n) => randomBytes(n).toString('base64url');
writeFileSync(to, readFileSync(from, 'utf8').replace(/^JWT_SECRET=$/m, `JWT_SECRET=${secret(48)}`).replace(/^POSTGRES_PASSWORD=$/m, `POSTGRES_PASSWORD=${secret(24)}`).replace(/^GRAFANA_PASSWORD=$/m, `GRAFANA_PASSWORD=${secret(12)}`), { mode: 0o600 });
console.log('Wrote .env with new secrets.');
