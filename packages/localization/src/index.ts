import { texts } from '@lj/content';
import { rules } from './rules.ts';
import { ui } from './ui.ts';

const own = { ...rules, ...ui };
const pick = (i: 0 | 1) => Object.fromEntries(Object.entries(own).map(([k, v]) => [k, v[i]]));
/** Every text of the game by language. Game data comes from the content package, the rest is written here. */
export const resources: Record<'th' | 'en', Record<string, string>> = { th: { ...texts.th, ...pick(0) }, en: { ...texts.en, ...pick(1) } };
