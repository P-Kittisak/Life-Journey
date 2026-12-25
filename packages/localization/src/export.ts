import { mkdirSync, writeFileSync } from 'node:fs';
import { resources } from './index.ts';

/** Writes the texts as JSON files, grouped for translators: `npm run export -w @lj/localization`. */
const FILE: Record<string, string> = { events: 'events', worldEvents: 'events', crises: 'events', quests: 'quests', achievements: 'quests', teamGoals: 'quests', worlds: 'worlds', ui: 'common', set: 'common', menu: 'common', online: 'common', auth: 'common' };
for (const lang of ['th', 'en'] as const) {
  const files: Record<string, Record<string, string>> = { common: {}, game: {}, quests: {}, events: {}, worlds: {} };
  for (const [k, v] of Object.entries(resources[lang])) files[FILE[k.split('.')[0]!] ?? 'game']![k] = v;
  const dir = new URL(`../locales/${lang}/`, import.meta.url); mkdirSync(dir, { recursive: true });
  for (const f in files) writeFileSync(new URL(`${f}.json`, dir), `${JSON.stringify(files[f], null, 1)}\n`);
}
