import type { Ctx } from './ctx.ts';
import type { Choice, Cond, EventDef, Player } from './types.ts';

export function matches(c: Ctx, p: Player, w: Cond): boolean {
  const stage = Object.values(p.bonds).map((b) => b.stage);
  return (!w.world || w.world.includes(p.world)) && (!w.notWorld || !w.notWorld.includes(p.world))
    && (w.job === undefined || w.job === !!p.job) && (!w.cat || (!!p.job && w.cat.includes(c.jobCat(p)!)))
    && (w.married === undefined || w.married === stage.includes('married')) && (w.dating === undefined || w.dating === stage.includes('dating'))
    && (w.kids === undefined || w.kids === p.kids > 0) && (w.biz === undefined || w.biz === p.biz.length > 0) && (w.pet === undefined || w.pet === p.pets.length > 0)
    && (w.owns === undefined || w.owns === p.props.length > 0) && (w.minRound === undefined || c.s.round >= w.minRound)
    && (w.minMoney === undefined || p.money >= w.minMoney) && (w.maxMoney === undefined || p.money <= w.maxMoney)
    && (!w.minStat || p[w.minStat[0]] >= w.minStat[1]) && (!w.maxStat || p[w.maxStat[0]] <= w.maxStat[1])
    && (w.invested === undefined || w.invested === Object.keys(p.assets).length > 0) && (w.studying === undefined || w.studying === !!p.study)
    && (w.indebted === undefined || w.indebted === p.loan > 0) && (w.minEdu === undefined || p.edu >= w.minEdu)
    && (w.vehicle === undefined || w.vehicle === !!p.vehicle) && (w.space === undefined || w.space === !!c.world(p).space);
}

/** Draws an event that fits this player's life right now. Recent ones are left out. */
export function trigger(c: Ctx, p: Player, filter: (e: EventDef) => boolean = () => true) {
  const open = c.x.c.events.filter((e) => filter(e) && !p.seenEvents.includes(e.id) && (!e.when || matches(c, p, e.when)));
  // events about this world or this life come up more often than general ones
  const e = c.weighted(open, (o) => o.weight * (o.when?.world ? 2.2 : o.when ? 1.3 : 1));
  if (!e) return;
  p.seenEvents.push(e.id);
  if (p.seenEvents.length > 28) p.seenEvents = p.seenEvents.slice(-28);
  p.pending.push({ id: e.id, kind: 'event', scale: Math.round(c.scale(p) * 100) / 100 });
  c.log.push({ t: 'event', p: p.id, event: e.id });
}

export const choiceCost = (choice: Choice, scale: number) => Math.round((choice.cost ?? 0) * scale);
export function choiceOpen(c: Ctx, p: Player, choice: Choice, scale: number): boolean { return p.money >= choiceCost(choice, scale) && (!choice.need || matches(c, p, choice.need)); }
export function skilled(p: Player, choice: Choice): boolean {
  if (!choice.skill) return false;
  const [k, v] = choice.skill;
  return (k === 'intelligence' || k === 'social' ? p[k] : p.skills[k]) >= v;
}
/** Outcome odds as shown to the player: the first outcome is the good one, and skill or luck makes it likelier. */
export function odds(c: Ctx, p: Player, choice: Choice): number[] {
  const boost = (skilled(p, choice) ? 2 : 1) * c.mods(p).eventLuck;
  const w = choice.outcomes.map((o, i) => o.p * (i === 0 && choice.outcomes.length > 1 ? boost : 1));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / sum);
}

export const PROMOTION = ['accept', 'negotiate', 'decline'] as const;

export function resolve(c: Ctx, p: Player, choice: number) {
  const ev = p.pending.shift()!;
  if (ev.kind === 'promotion') {
    const take = PROMOTION[choice];
    let text = `promotion.${take}.done`;
    if (take === 'accept') c.promote(p);
    else if (take === 'decline') { c.stat(p, 'stress', -15); c.stat(p, 'happiness', 6); if (p.job) p.job.perf = 55; }
    else if (c.rand() < negotiateChance(p)) { c.promote(p); c.earnTaxed(p, c.salary(p) * 1.5, 'bonus'); }
    else { text = 'promotion.negotiate.failed'; if (p.job) p.job.perf = 65; c.stat(p, 'stress', 8); }
    c.log.push({ t: 'outcome', p: p.id, event: 'promotion', text });
    return;
  }
  const e = c.x.by.events.get(ev.id)!, ch = e.choices[choice]!;
  if (ch.cost) c.spend(p, choiceCost(ch, ev.scale), 'event');
  const chances = odds(c, p, ch);
  let r = c.rand(), i = 0;
  while (i < chances.length - 1 && r >= chances[i]!) r -= chances[i++]!;
  const out = ch.outcomes[i]!;
  c.apply(p, out.fx, ev.scale, e.id);
  c.bump(p, 'event');
  c.log.push({ t: 'outcome', p: p.id, event: e.id, text: out.text });
}
export const negotiateChance = (p: Player) => Math.min(0.9, 0.3 + p.social / 160 + p.intelligence / 400);
