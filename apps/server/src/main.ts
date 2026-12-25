import { existsSync } from 'node:fs';
import { readConfig } from './config.ts';
import { createServer } from './server.ts';

try {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const config = readConfig(process.env), app = await createServer(config);
  await app.listen(config.PORT);
} catch (e) { console.error(e instanceof Error ? e.message : e); process.exit(1); }
