import { content, texts } from '@lj/content';
import { expect, it } from 'vitest';
import { CATS, type Content, type Fx, type Goal } from '../src/index.ts';
import { engine } from './helpers.ts';

it('gives every text in both languages, with Thai in the Thai one', () => {
  expect(Object.keys(texts.th).sort()).toEqual(Object.keys(texts.en).sort());
  for (const [k, v] of Object.entries(texts.th)) expect(v.trim(), k).not.toBe('');
  for (const [k, v] of Object.entries(texts.en)) expect(/[฀-๎]/.test(v.replaceAll('฿', '')), `${k}: ${v}`).toBe(false);
  expect(Object.values(texts.th).filter((v) => !/[ก-๛]/.test(v)), 'Thai texts without Thai letters').toEqual([]);
});
it('has no duplicate ids', () => {
  for (const [k, list] of Object.entries(content)) if (Array.isArray(list)) { const ids = list.map((x: { id: string }) => x.id); expect(new Set(ids).size, k).toBe(ids.length); }
});
it('only points at things that exist', () => {
  const x = engine.x, places = new Set(content.worlds.flatMap((w) => w.locations.map((l) => l.id)));
  for (const p of content.postings) { expect(x.by.ladders.has(p.ladder), p.id).toBe(true); expect(places.has(p.loc), p.id).toBe(true); }
  for (const p of content.properties) expect(places.has(p.loc), p.id).toBe(true);
  for (const n of content.npcs) expect(x.worldOf.get(n.loc), n.id).toBe(n.world);
  for (const w of content.worlds) { expect(w.locations.some((l) => l.id === w.gate && l.has.includes('gate')), w.id).toBe(true); if (w.unlock?.course) expect(x.by.courses.has(w.unlock.course)).toBe(true); }
  const fx = (f: Fx, at: string) => { if (f.item) expect(x.by.items.has(f.item), at).toBe(true); if (f.skill && !['job', 'best'].includes(f.skill[0])) expect(CATS as readonly string[], at).toContain(f.skill[0]); if (f.market) expect(content.assets.some((a) => a.tags.includes(f.market![0])), at).toBe(true); };
  for (const e of content.events) for (const c of e.choices) for (const o of c.outcomes) fx(o.fx, e.id);
  for (const q of content.quests) { fx(q.reward, q.id); if (q.next) expect(x.by.quests.has(q.next), q.id).toBe(true); }
  for (const c of content.cards) fx(c.fx, c.id);
});
it('offers every event at least one choice that is always possible', () => {
  for (const e of content.events) expect(e.choices.some((c) => !c.cost && !c.need), e.id).toBe(true);
});
it('covers what the brief asks for', () => {
  const locs = Object.fromEntries(content.worlds.map((w) => [w.id, w.locations.length]));
  expect(locs).toEqual({ thailand: 8, japan: 6, global: 7, mystery: 8, space: 7 });
  expect(new Set(content.ladders.map((l) => l.cat))).toEqual(new Set(CATS));
  expect(content.roles).toHaveLength(6); expect(content.backgrounds).toHaveLength(8);
  expect(new Set(content.quests.map((q) => q.kind))).toEqual(new Set(['main', 'round', 'season', 'career', 'explore', 'personal', 'multi', 'hidden']));
  expect(new Set(content.events.map((e) => e.cat))).toEqual(new Set(['personal', 'career', 'finance', 'social', 'travel', 'disaster', 'world', 'space', 'mystery']));
});
it('connects every place on every board, and every goal can be counted', () => {
  for (const w of content.worlds) {
    const board = engine.board(w.id), seen = new Set([w.gate]), queue = [w.gate];
    for (const id of queue) for (const l of board.nodes.get(id)!.links) if (!seen.has(l.to)) { seen.add(l.to); queue.push(l.to); }
    expect(seen.size, w.id).toBe(board.nodes.size);
  }
  const goals: Goal[] = [...content.quests, ...content.achievements].map((q) => q.goal);
  const counted = ['hired', 'work', 'explore', 'social', 'secret', 'supply', 'mine', 'promo', 'bizProfit', 'event', 'ability', 'study', 'invest', 'investProfit', 'rest', 'steps', 'exercise', 'buy', 'manage', 'care', 'visit', 'date', 'newPlace', 'earn', 'freelance', 'friends', 'give', 'challenge', 'cardsPlayed', 'broke', 'tile:calm', 'gift', 'debtFree', 'challengeWon', 'explore:space'];
  for (const g of goals) if ('count' in g) expect(counted).toContain(g.count);
});
it('keeps the board tiles apart, so that they can be touched', () => {
  for (const w of (content as Content).worlds) {
    const n = [...engine.board(w.id).nodes.values()];
    for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) expect(Math.hypot(n[i]!.x - n[j]!.x, n[i]!.z - n[j]!.z), `${n[i]!.id} / ${n[j]!.id}`).toBeGreaterThan(1.15);
  }
});
