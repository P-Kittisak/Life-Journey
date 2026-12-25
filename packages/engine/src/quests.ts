import { type Ctx, roleLevel } from './ctx.ts';
import { matches } from './events.ts';
import type { Goal, Player, QuestDef, QuestKind, UnlockRule } from './types.ts';

/** Where the player stands on a goal, as a number to compare with goal.n. */
export function measure(c: Ctx, p: Player, g: Goal): number {
  if ('count' in g) return p.count[g.arg ? `${g.count}:${g.arg}` : g.count] ?? 0;
  switch (g.reach) {
    case 'money': return p.money;
    case 'netWorth': return c.netWorth(p);
    case 'jobLevel': return p.job ? p.job.level + 1 : 0;
    case 'relics': return p.relics.length;
    case 'props': return p.props.length;
    case 'biz': return p.biz.length;
    case 'married': return c.married(p) ? 1 : 0;
    case 'affection': return Math.max(0, ...Object.values(p.bonds).map((b) => b.aff));
    case 'pets': return p.pets.length;
    case 'visited': return p.visited.length;
    case 'worlds': return new Set(p.visited.map((v) => c.x.worldOf.get(v))).size;
    case 'skill': return Math.max(...Object.values(p.skills));
    case 'homeQuality': return c.homeQuality(p);
    case 'cards': return p.cards.length;
    default: return p[g.reach];
  }
}
export function progress(c: Ctx, p: Player, q: QuestDef, base: number): number { return Math.max(0, Math.min(q.goal.n, measure(c, p, q.goal) - ('count' in q.goal ? base : 0))); }

function give(c: Ctx, p: Player, q: QuestDef) {
  if (p.quests.some((a) => a.id === q.id)) return;
  p.quests.push({ id: q.id, base: 'count' in q.goal ? measure(c, p, q.goal) : 0, round: c.s.round, done: false });
}
const SLOTS: [QuestKind, number][] = [['main', 1], ['personal', 1], ['career', 1], ['explore', 1], ['season', 1], ['round', 1], ['multi', 1]];

/** Old short quests leave, free slots are filled. */
export function refreshQuests(c: Ctx, p: Player, extraRound = 0) {
  const def = (id: string) => c.x.by.quests.get(id)!;
  p.quests = p.quests.filter((a) => a.done || !((def(a.id).kind === 'round' && c.s.round > a.round) || (def(a.id).kind === 'season' && c.s.round >= a.round + 5) || (def(a.id).world && def(a.id).world !== p.world && def(a.id).kind === 'explore')));
  for (const [kind, n] of SLOTS) {
    if (kind === 'multi' && c.s.order.length < 2) continue;
    let room = n + (kind === 'round' ? extraRound : 0) - p.quests.filter((a) => def(a.id).kind === kind && !a.done).length;
    while (room-- > 0) {
      const open = c.x.c.quests.filter((q) => q.kind === kind && !p.quests.some((a) => a.id === q.id) && !(p.doneQuests.includes(q.id) && kind !== 'round')
        && (!q.world || (q.world === p.world)) && (!q.role || q.role === p.role) && (!q.step || q.step === 1 || p.doneQuests.includes(previous(c, q)))
        && (!q.when || matches(c, p, q.when)) && !(q.id.startsWith('pvp') && !c.s.config.pvp) && (!('reach' in q.goal) || measure(c, p, q.goal) < q.goal.n));
      const q = kind === 'main' || kind === 'personal' ? open.sort((a, b) => (a.step ?? 0) - (b.step ?? 0))[0] : c.pick(open);
      if (!q) break;
      give(c, p, q);
    }
  }
}
const previous = (c: Ctx, q: QuestDef) => c.x.c.quests.find((o) => o.next === q.id)?.id ?? '';

/** Marks finished quests and achievements. Runs after every action. */
export function checkGoals(c: Ctx, p: Player) {
  for (const a of p.quests) {
    if (a.done) continue;
    const q = c.x.by.quests.get(a.id)!;
    if (progress(c, p, q, a.base) >= q.goal.n) { a.done = true; c.log.push({ t: 'quest', p: p.id, quest: q.id }); }
  }
  for (const q of c.x.c.quests) if (q.kind === 'hidden' && !p.doneQuests.includes(q.id) && !p.quests.some((a) => a.id === q.id) && measure(c, p, q.goal) >= q.goal.n) {
    p.quests.push({ id: q.id, base: 0, round: c.s.round, done: true }); c.log.push({ t: 'quest', p: p.id, quest: q.id });
  }
  for (const a of c.x.c.achievements) if (!p.achievements.includes(a.id) && measure(c, p, a.goal) >= a.goal.n) { p.achievements.push(a.id); c.log.push({ t: 'achievement', p: p.id, id: a.id }); }
  for (const w of c.x.c.worlds) if (!p.worlds.includes(w.id) && w.unlock && unlocked(c, p, w.unlock)) { p.worlds.push(w.id); c.note(p, 'note.unlocked', 'good', { world: w.name }, true); c.milestone(p, 'life.unlocked', { world: w.name }); }
}
export function unlocked(c: Ctx, p: Player, r: UnlockRule): boolean {
  const all = (r.money === undefined || p.money >= r.money) && (r.edu === undefined || p.edu >= r.edu) && (r.netWorth === undefined || c.netWorth(p) >= r.netWorth)
    && (r.visited === undefined || p.visited.length >= r.visited) && (r.relics === undefined || p.relics.length >= r.relics) && (r.course === undefined || p.courses.includes(r.course));
  return all || (r.or !== undefined && unlocked(c, p, r.or));
}

export function claim(c: Ctx, p: Player, id: string) {
  const q = c.x.by.quests.get(id)!;
  p.quests = p.quests.filter((a) => a.id !== id);
  if (!p.doneQuests.includes(id)) p.doneQuests.push(id);
  c.bump(p, 'quest'); c.bump(p, `quest:${q.kind}`);
  const before = roleLevel(p);
  p.roleXp += q.roleXp ?? 1;
  c.apply(p, q.reward);
  if (q.kind === 'main' || q.kind === 'personal') c.milestone(p, 'life.quest', { quest: q.title });
  if (roleLevel(p) > before) c.note(p, 'note.roleLevel', 'good', { n: roleLevel(p) }, true);
  const next = q.next && c.x.by.quests.get(q.next);
  if (next && (!next.world || next.world === p.world)) give(c, p, next);
}
