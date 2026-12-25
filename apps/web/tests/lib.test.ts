import { beforeEach, expect, it, vi } from 'vitest';
import { money, setLang, short, tr } from '../src/lib/i18n.ts';
import { deleteSave, listSaves, loadSave, writeSave } from '../src/lib/saves.ts';
import { content } from '../src/lib/engine.ts';

/** Browser storage that holds only so much, like the real one. */
class Store { [k: string]: unknown; }
let room = 1e9;
beforeEach(() => {
  room = 1e9;
  const s = new Store(), hide = (n: string, value: unknown) => Object.defineProperty(s, n, { value, enumerable: false });
  hide('getItem', (k: string) => (s[k] as string | undefined) ?? null); hide('removeItem', (k: string) => { delete s[k]; });
  hide('setItem', (k: string, v: string) => { const used = Object.entries(s).reduce((n, [key, x]) => n + (key === k ? 0 : (x as string).length), 0); if (used + v.length > room) throw new Error('full'); s[k] = v; });
  vi.stubGlobal('localStorage', s); vi.stubGlobal('document', { documentElement: {} });
});
const state = (id: string, extra: object = {}) => ({ id, content: content.version, round: 2, order: ['b', 'a'], config: { rounds: 20, mode: 'versus' }, players: { a: { name: 'Mali', kind: 'human', world: 'japan' }, b: { name: 'Teo', kind: 'ai', world: 'thailand' } }, ...extra }) as never;

it('keeps a game and lists it with the world of the person', () => {
  expect(writeSave(state('g1'))).toBe(true);
  expect(listSaves()).toMatchObject([{ id: 'g1', world: 'japan', round: 2, names: ['Mali', 'Teo'] }]);
  expect(loadSave('g1')).toMatchObject({ id: 'g1' }); deleteSave('g1'); expect(listSaves()).toEqual([]);
});
it('keeps the newest six games', () => {
  vi.useFakeTimers(); for (let i = 0; i < 9; i++) { vi.setSystemTime(1000 + i); writeSave(state(`g${i}`)); } vi.useRealTimers();
  expect(listSaves().map((s) => s.id)).toEqual(['g8', 'g7', 'g6', 'g5', 'g4', 'g3']);
});
it('makes room by dropping the oldest game, and says when that does not help', () => {
  vi.useFakeTimers(); vi.setSystemTime(1); writeSave(state('old')); vi.setSystemTime(2); writeSave(state('mid')); vi.useRealTimers();
  room = 900; expect(writeSave(state('new'))).toBe(true); expect(loadSave('new')).not.toBeNull(); expect(loadSave('old')).toBeNull();
  room = 10; expect(writeSave(state('big'))).toBe(false);
});
it('does not open damaged saves or ones from other content', () => {
  localStorage.setItem('lj-save:x', '{broken'); writeSave(state('y', { content: 'older' }));
  expect(listSaves()).toEqual([]); expect(loadSave('y')).toBeNull();
});
it('writes money and counts the way people read them', () => {
  expect([money(-1234.6), short(99_999), short(123_456), short(1_234_567), short(-12_345_678)]).toEqual(['−฿1,235', '฿99,999', '฿123K', '฿1.23M', '−฿12.3M']);
  setLang('en'); expect(tr('play.steps', { n: 1 })).not.toMatch(/1 \w+s\b/); expect(tr('worlds.japan.name')).toBe('Japan');
  setLang('th'); expect(tr('worlds.japan.name')).toBe('ญี่ปุ่น');
});
