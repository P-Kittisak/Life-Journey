import type { Level, Look, PlayerSetup } from '@lj/engine';
import { randomInt } from 'node:crypto';
import { content } from '../content/engine.ts';

const NAMES = ['Priya', 'Somchai', 'Hana', 'Diego', 'Amara', 'Oskar', 'Lin', 'Teo', 'Suda', 'Yuki'];
const any = <T,>(list: readonly T[]) => list[randomInt(list.length)]!;
const look = (): Look => ({ body: any(['a', 'b', 'c'] as const), skin: randomInt(7), hair: randomInt(6), hairColor: randomInt(5), eyes: randomInt(4), outfit: randomInt(6), outfitColor: randomInt(8), extra: randomInt(4) });
/** Computer players to fill the seats, none with a name that is taken. */
export function bots(n: number, level: Level, used: string[]): PlayerSetup[] {
  return Array.from({ length: n }, (_, i) => { const name = any(NAMES.filter((x) => !used.includes(x))); used.push(name); return { id: `ai${i + 1}`, name, kind: 'ai' as const, level, look: look(), role: any(content.roles).id, background: any(content.backgrounds).id }; });
}
export function shuffle<T>(list: T[]): T[] { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = randomInt(i + 1); [l[i], l[j]] = [l[j]!, l[i]!]; } return l; }
