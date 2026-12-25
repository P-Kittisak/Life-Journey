import type { Content } from '@lj/engine';
import { ladders, postings } from './careers.ts';
import { events } from './events.ts';
import { cards, items, npcs, pets, relics } from './goods.ts';
import { compile } from './lib.ts';
import { assets, businesses, courses, furniture, properties } from './living.ts';
import { achievements, backgrounds, crises, roles, teamGoals, worldEvents } from './people.ts';
import { quests } from './quests.ts';
import { worlds } from './worlds.ts';

const source: Content = { version: '1.0.0', worlds, ladders, postings, courses, properties, furniture, businesses, assets, items, relics, pets, npcs, cards, events, worldEvents, quests, roles, backgrounds, achievements, teamGoals, crises };
const built = compile(source);

/** The game's data. Every text in it is a translation key. */
export const content: Content = built.data;
/** The texts behind those keys. */
export const texts: Record<'th' | 'en', Record<string, string>> = { th: built.th, en: built.en };
