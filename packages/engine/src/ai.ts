import { check, jobCheck, workPay } from './actions.ts';
import type { Ctx } from './ctx.ts';
import { choiceOpen, negotiateChance, odds, PROMOTION } from './events.ts';
import { options } from './rounds.ts';
import { score, scoreCap } from './score.ts';
import type { Action, ActionType, Fx, Personality, Player, Score, ScorePart } from './types.ts';

/** What each kind of person cares about. 1 is ordinary interest. */
interface Taste { money: number; career: number; study: number; social: number; biz: number; invest: number; explore: number; home: number }
export const TASTES: Record<Personality, Taste> = {
  investor: { money: 1.2, career: 1.4, study: 1.2, social: 1.2, biz: 0.9, invest: 1.8, explore: 1.1, home: 1.3 },
  career: { money: 1.1, career: 2, study: 1.5, social: 1, biz: 0.7, invest: 1, explore: 0.7, home: 1.2 },
  family: { money: 1.1, career: 1.2, study: 1.4, social: 1.8, biz: 0.9, invest: 0.8, explore: 0.8, home: 1.6 },
  explorer: { money: 1, career: 1.1, study: 1, social: 1.1, biz: 0.7, invest: 0.8, explore: 2.1, home: 1 },
  builder: { money: 1.1, career: 0.6, study: 0.7, social: 0.8, biz: 2, invest: 0.7, explore: 0.6, home: 1 },
  balanced: { money: 1, career: 1.1, study: 1.1, social: 1.1, biz: 1, invest: 1, explore: 1.1, home: 1.1 },
};
const NOISE = { easy: 3.2, normal: 1, hard: 0.15 };
/** How much a level looks at its own score sheet: a part that is nearly full is no longer worth the time. */
const SHEET = { easy: 0, normal: 0.55, hard: 1 };
/** How often a level gives up on the rest of its actions. */
const IDLE = { easy: 0.3, normal: 0.02, hard: 0 };
const PART: Partial<Record<ActionType, ScorePart>> = {
  work: 'career', apply: 'career', study: 'education', enroll: 'education', meet: 'social', date: 'social', propose: 'social', child: 'social', gift: 'social', hangout: 'social',
  buyHome: 'property', upgradeHome: 'property', furnish: 'property', openBiz: 'business', growBiz: 'business', explore: 'exploration', travel: 'exploration', adopt: 'collection',
};
/** Above 1 for a part of life that is still empty, below 1 for one that is nearly full. */
function appetite(p: Player, a: Action, sheet: Score): number {
  const part = PART[a.type];
  return part ? 1 + SHEET[p.level] * (0.75 - 1.35 * (sheet.parts[part] / scoreCap(part))) : 1;
}
const ANYWHERE: Action[] = [{ type: 'work' }, { type: 'freelance' }, { type: 'rest' }, { type: 'exercise' }, { type: 'wash' }, { type: 'study' }, { type: 'child' }, { type: 'ability' }];

/** Worth of an effect to this player, in points. Also used for event choices. */
function worth(c: Ctx, p: Player, fx: Fx, scale: number, t: Taste): number {
  const low = (v: number, floor: number) => (v < floor ? 1 + (floor - v) / 25 : 0.6);
  let v = (((fx.money ?? 0) * scale + ((fx.cashPct ?? 0) * p.money) / 100 + (fx.salary ?? 0) * Math.max(2500, c.salary(p))) / unit(c, p)) * t.money;
  v += ((fx.health ?? 0) * low(p.health, 60) + (fx.happiness ?? 0) * low(p.happiness, 65) + (fx.energy ?? 0) * low(p.energy, 50) * 0.7 - (fx.stress ?? 0) * (p.stress > 60 ? 1.3 : 0.6) + (fx.hygiene ?? 0) * 0.3) / 6;
  v += (fx.intelligence ?? 0) * 0.4 * t.study + (fx.social ?? 0) * 0.4 * t.social + (fx.xp ?? 0) * 0.1 + (fx.perf ?? 0) * 0.08 * t.career + (fx.ap ?? 0) * 2 + (fx.apNext ?? 0) * 1.8 + (fx.reach ?? 0) * 0.3;
  v += (fx.skill?.[1] ?? 0) * 3 * t.career + (fx.card ?? 0) * 1.5 + (fx.item ? 1.2 : 0) + (fx.relic ? 5 * t.explore : 0) + (fx.discover ? 3 * t.explore : 0);
  v += p.biz.length * ((fx.bizRep ?? 0) + (fx.bizSat ?? 0)) * 0.08 * t.biz + (fx.affection ?? 0) * 0.12 * t.social + (fx.bond ?? 0) * 0.04 * p.pets.length + (fx.buff ? 2.5 : 0) + (fx.study && p.study ? 3 * t.study : 0);
  return v - (fx.loseJob && p.job ? 9 * t.career : 0) + (fx.promote && p.job ? 7 * t.career : 0) + (fx.child && p.kids < 3 ? 3 * t.social : 0);
}
/** An amount of money that counts as one point: more for the rich. */
const unit = (c: Ctx, p: Player) => 1700 + Math.max(0, c.netWorth(p)) * 0.012;
const reserve = (c: Ctx, p: Player) => c.price(p.world, 9000) + p.kids * 3000;
/** 0 with enough in hand, 1 with nothing: then earning comes before everything else. */
const pinch = (c: Ctx, p: Player) => Math.min(1, Math.max(0, 1 - p.money / (reserve(c, p) * 0.8)));
/** What the player is saving up for, so that investing does not eat it: the next home or the next ticket. */
function aim(c: Ctx, p: Player, t: Taste): number {
  const homes = c.x.c.properties.filter((d) => c.x.worldOf.get(d.loc) === p.world && !p.props.some((o) => o.id === d.id)).map((d) => d.price);
  const next = c.x.c.worlds.filter((w) => p.worlds.includes(w.id) && w.id !== p.world && !p.visited.some((v) => c.x.worldOf.get(v) === w.id)).map((w) => w.ticket * 1.2);
  return Math.max(p.props.length < 1 + t.home * 1.5 && homes.length ? Math.min(...homes) * (c.salary(p) ? 0.36 : 1.1) : 0, next.length ? Math.max(...next) * (t.explore > 0.8 || t.career > 1.5 ? 1 : 0.5) : 0);
}

function rate(c: Ctx, p: Player, a: Action, t: Taste): number {
  const x = c.x.by, left = c.s.config.rounds - c.s.round, spare = p.money - reserve(c, p), tired = p.energy < 28 ? 4 : 0, worn = p.stress > 78 ? 4 : 0, short = pinch(c, p);
  const lonely = Math.max(0, 60 - p.happiness) / 14, slideOf = (k: string) => [1, 0.6, 0.35, 0.2][Math.min(3, p.repeats[k] ?? 0)]!;
  switch (a.type) {
    case 'rest': return (Math.max(0, 66 - p.energy) / 8 + Math.max(0, p.stress - 38) / 10) * slideOf('rest') + 0.4;
    case 'exercise': return (Math.max(0, 82 - p.health) / 9 + Math.max(0, p.stress - 45) / 16) * slideOf('exercise') + 0.4;
    case 'wash': return Math.max(0, 58 - p.hygiene) / 7;
    case 'heal': return Math.max(0, 62 - p.health) / 5;
    case 'work': return (workPay(c, p) / unit(c, p)) * t.money + 2.2 * t.career * slideOf('work') + 7 * short - tired - worn;
    case 'freelance': return p.job && c.x.worldOf.get(x.postings.get(p.job.posting)!.loc) === p.world ? 0.8 : 3 * t.money * slideOf('freelance') + 5 * short - tired - worn;
    case 'apply': {
      const po = x.postings.get(a.posting)!, l = x.ladders.get(po.ladder)!, chance = jobCheck(c, p, po, a.level).chance;
      const pay = l.levels[a.level]!.pay * po.pay * c.world(p).wage, now = p.job && c.x.worldOf.get(x.postings.get(p.job.posting)!.loc) === p.world ? c.salary(p) : 0;
      const fit = po.part ? 0.35 : 1 + p.skills[l.cat] * 0.12 + l.levels.length * 0.04;
      if (!now) return (6 + pay / 2500 + 6 * short) * chance * fit;
      return pay > now * 1.25 && !po.part ? (3 + pay / now) * chance * t.career : -1;
    }
    case 'enroll': {
      const d = x.courses.get(a.course)!, k = check(c, p, a);
      if (left < d.sessions / 2 + 1) return -1;
      const cat = d.cat ?? a.major, mine = c.jobCat(p) ?? c.bestSkill(p);
      return (d.edu !== undefined ? 5.5 : d.kind === 'space' ? 2 + t.explore * 2.2 : 2.6) * t.study + (cat === mine ? 2 : 0) - (k.cost / unit(c, p)) * 0.4 - (spare < k.cost * 0.6 ? 5 : 0);
    }
    case 'study': return 3.4 + 2.4 * t.study - tired - worn;
    case 'rentHome': { const d = x.properties.get(a.prop)!; return (c.homeQuality(p) ? 0 : 5) + (d.quality - (c.homeQuality(p) || 1)) * 1.1 - d.rent / 1600 - (p.home?.owned ? 9 : 0); }
    case 'buyHome': { const k = check(c, p, a); const d = x.properties.get(a.prop)!; return p.money - k.cost < reserve(c, p) * 0.6 || left < 2 || (a.mortgage && p.props.length > 1 + t.home) ? -1 : (4 + 3 / (1 + p.props.length)) * t.home + (c.homeQuality(p) ? 0 : 1.5) + d.price / 200_000 - (a.mortgage ? 0.8 : 0); }
    case 'upgradeHome': return spare < check(c, p, a).cost * 1.6 ? -1 : 2.1 * t.home;
    case 'furnish': return spare < check(c, p, a).cost * 2.5 ? -1 : 2.2 * t.home;
    case 'openBiz': { const d = x.businesses.get(a.biz)!, k = check(c, p, a); return p.money - k.cost < reserve(c, p) * 0.6 || left < 4 ? -1 : (5 - p.biz.length * 0.9) * t.biz + p.skills[d.cat] * 0.3 - d.risk * 0.5; }
    case 'manage': { const b = p.biz.find((o) => o.uid === a.uid)!; return a.focus === 'service' ? (Math.max(0, 74 - b.sat) / 9) * Math.sqrt(t.biz) + 0.5 : spare > 0 ? (Math.max(0, 72 - b.rep) / 13) * t.biz : -1; }
    case 'growBiz': return spare < check(c, p, a).cost || left < 3 ? -1 : 4 * t.biz;
    case 'trade': {
      const d = x.assets.get(a.asset)!, value = c.s.market.price[a.asset]! * Math.abs(a.qty), sees = p.buffs.some((b) => b.forecast), next = c.s.market.next[a.asset]!;
      if ((p.repeats.trade ?? 0) >= 3) return -1;
      if (a.qty < 0) return p.money < reserve(c, p) * 0.35 ? 4 : sees && next < -0.06 ? 3.5 : -1;
      return spare < value ? -1 : (1 + (sees ? next * 25 : d.drift * 18) - (c.s.market.cycle === 'slump' ? 0.6 : 0)) * t.invest;
    }
    case 'repay': return spare > 0 ? 2.5 : -1;
    case 'meet': { const b = p.bonds[a.npc]; return (2 + (b?.aff ?? 0) / 45 + (b && b.stage !== 'friend' ? 1.2 : 0) - ((b?.aff ?? 0) >= 97 ? 2.5 : 0)) * t.social * slideOf(`meet:${a.npc}`) + lonely; }
    case 'gift': return x.npcs.get(a.npc)!.likes.includes(x.items.get(a.item)!.tag ?? '') ? 3 : 1;
    case 'date': { const b = p.bonds[a.npc]!; return (b.aff >= 98 && b.stage === 'married' ? 1 : 4.6) * t.social + lonely - 5 * short; }
    case 'propose': return 12;
    case 'child': return spare < 6000 ? -1 : (5.5 - p.kids * 1.4) * t.social;
    case 'hangout': return 1.9 * t.social + lonely;
    case 'adopt': return spare < 4000 ? -1 : 2.6 * t.social - p.pets.length;
    case 'care': return Math.max(0, 62 - p.pets[a.pet]!.bond) / 11 + lonely * 0.7;
    case 'explore': return (4.2 * t.explore + 0.6) * slideOf('explore') - tired - 2 * short;
    case 'mine': return 4 * Math.max(t.explore, t.biz) * slideOf('mine') - tired;
    case 'research': return 3.7 * Math.max(t.study, t.explore * 0.8) * slideOf('research') - tired;
    case 'supply': return a.res === 'oxygen' ? (p.res.oxygen < 60 ? 14 : p.res.oxygen < 85 ? 2 : -1) : a.res === 'fuel' ? (p.res.fuel < 2 ? 2 : -1) : p.res.cells < 1 ? 1.5 : -1;
    case 'sellRes': return 3.5;
    case 'buy': {
      const it = x.items.get(a.item)!, love = c.partner(p), k = check(c, p, a);
      if (it.kind === 'ring') return love && p.bonds[love]!.stage === 'dating' && !p.items[it.id] && (left < 6 || p.bonds[love]!.aff > 60) ? 8 - k.cost / unit(c, p) / 3 : -1;
      if (spare < k.cost * (it.kind === 'vehicle' ? 1.2 : 2)) return -1;
      if (it.kind === 'vehicle') return (it.mods?.reach ?? 0) > (p.vehicle ? x.items.get(p.vehicle)?.mods?.reach ?? 0 : 0) ? 3.2 + t.explore * 0.6 : -1;
      if (it.kind === 'gear') return 2.8;
      if (it.kind === 'luxury') return spare > k.cost * 4 ? 1 + (it.score ?? 0) * 0.35 : -1;
      if (it.kind === 'gift') return love || Object.keys(p.bonds).length ? (p.items[it.id] ? -1 : 1.3 * t.social) : -1;
      return p.items[it.id] || Object.keys(p.items).length > 6 ? -1 : worth(c, p, it.fx ?? {}, 1, t) - k.cost / unit(c, p) - 0.6;
    }
    case 'use': return worth(c, p, x.items.get(a.item)!.fx ?? {}, 1, t) - 1.2;
    case 'card': { const d = x.cards.get(a.card)!; const v = worth(c, p, d.fx, c.scale(p), t); return d.target === 'rival' ? 2.2 : v - 0.8; }
    case 'ability': return worth(c, p, x.roles.get(p.role)!.ability.fx, c.scale(p), t) + (x.roles.get(p.role)!.ability.special === 'pitch' ? p.biz.length * 3 - 1 : 2.5);
    case 'challenge': return (check(c, p, a).chance ?? 0) > 0.58 ? 2.4 : -1;
    case 'fund': return c.s.team?.crisis && spare > a.amount * 0.5 ? 6 : spare > a.amount * 3 ? 1.5 : -1;
    case 'express': case 'travel': return 0; // rated by where they lead, see below
    default: return -1;
  }
}

/** Everything the player could sensibly do where they stand. */
function ideas(c: Ctx, p: Player, t: Taste, here: boolean): Action[] {
  const x = c.x.c, list: Action[] = here ? [] : [...ANYWHERE];
  const loc = c.board(p).nodes.get(p.node)?.loc;
  if (loc) {
    const has = (f: string) => loc.has.includes(f as never);
    if (has('jobs')) for (const po of x.postings) if (po.loc === loc.id) { const n = c.x.by.ladders.get(po.ladder)!.levels.length; for (let l = 0; l < n; l++) list.push({ type: 'apply', posting: po.id, level: l }); }
    if (has('school')) for (const d of x.courses) list.push({ type: 'enroll', course: d.id, ...(d.kind === 'degree' && { major: c.jobCat(p) ?? c.bestSkill(p) }) });
    if (has('homes')) for (const d of x.properties) if (d.loc === loc.id) list.push({ type: 'rentHome', prop: d.id }, { type: 'buyHome', prop: d.id }, { type: 'buyHome', prop: d.id, mortgage: true });
    if (has('market')) for (const d of x.businesses) list.push({ type: 'openBiz', biz: d.id });
    if (has('shop') || has('bazaar')) for (const i of x.items) list.push({ type: 'buy', item: i.id });
    if (has('pets')) for (const d of x.pets) list.push({ type: 'adopt', pet: d.id });
    if (has('clinic')) list.push({ type: 'heal' });
    if (has('explore')) list.push({ type: 'explore' });
    if (has('mine')) list.push({ type: 'mine' });
    if (has('lab')) list.push({ type: 'research' });
    if (has('supply')) list.push({ type: 'supply', res: 'oxygen' }, { type: 'supply', res: 'fuel' }, { type: 'supply', res: 'cells' });
    if (has('port') || has('bazaar')) for (const res of ['data', 'minerals', 'shards'] as const) { const keep = res === 'data' ? 0 : 4; if (p.res[res] > keep) list.push({ type: 'sellRes', res, n: p.res[res] - keep }); }
  }
  if (here) return list;
  for (const d of x.courses) if (d.anywhere && !loc?.has.includes('school')) list.push({ type: 'enroll', course: d.id });
  for (const n of x.npcs) if (n.world === p.world) {
    list.push({ type: 'meet', npc: n.id }, { type: 'date', npc: n.id }, { type: 'propose', npc: n.id });
    if ((p.bonds[n.id]?.aff ?? 0) > 12) for (const i in p.items) list.push({ type: 'gift', npc: n.id, item: i });
  }
  p.pets.forEach((_o, i) => list.push({ type: 'care', pet: i }));
  for (const b of p.biz) list.push({ type: 'manage', uid: b.uid, focus: 'service' }, { type: 'manage', uid: b.uid, focus: 'promote' }, { type: 'growBiz', uid: b.uid });
  for (const o of p.props) { list.push({ type: 'upgradeHome', uid: o.uid }); for (const f of x.furniture) list.push({ type: 'furnish', uid: o.uid, item: f.id }); }
  for (const i in p.items) list.push({ type: 'use', item: i });
  const rivals = c.players().filter((o) => o !== p), lead = rivals.reduce<Player | null>((a, o) => (!a || c.netWorth(o) > c.netWorth(a) ? o : a), null);
  for (const k of new Set(p.cards)) list.push({ type: 'card', card: k, ...(lead && c.x.by.cards.get(k)?.target === 'rival' && { target: lead.id }) });
  for (const o of rivals) { list.push({ type: 'hangout', player: o.id }); for (const on of ['intelligence', 'social', 'health'] as const) list.push({ type: 'challenge', player: o.id, on }); }
  const budget = Math.floor((p.money - reserve(c, p) - aim(c, p, t)) * Math.min(0.55, 0.22 * t.invest));
  for (const a of x.assets) if (a.kind !== 'resource') {
    const qty = Math.floor(budget / (c.s.market.price[a.id]! * 1.01)); if (qty > 0) list.push({ type: 'trade', asset: a.id, qty });
    const held = p.assets[a.id]?.qty; if (held) list.push({ type: 'trade', asset: a.id, qty: -held });
  }
  if (p.loan) list.push({ type: 'repay', amount: Math.min(p.loan, Math.max(1, p.money - reserve(c, p))) });
  if (c.s.team) list.push({ type: 'fund', amount: Math.max(500, Math.round(p.money * 0.1)) });
  return list;
}

/** How good a place is right now: the best things that can only be done there. */
function placeValue(c: Ctx, p: Player, node: string, t: Taste): number {
  const was = p.node, ap = p.ap; p.node = node; p.ap = Math.max(ap, 2);
  const best = ideas(c, p, t, true).filter((a) => check(c, p, a).ok).map((a) => rate(c, p, a, t)).sort((a, b) => b - a);
  let v = Math.max(0, best[0] ?? 0) + Math.max(0, best[1] ?? 0) * 0.4;
  if (p.study && !c.x.by.courses.get(p.study.course)!.anywhere && c.at(p, 'school')) v += 5 + 2 * t.study;
  if (p.job && c.x.by.postings.get(p.job.posting)!.loc === node) v += 1.6 * t.career;
  if (!p.visited.includes(node) && c.board(p).nodes.get(node)!.kind === 'place') v += 1.6 * t.explore;
  if (c.at(p, 'gate')) v += Math.max(0, ...c.x.c.worlds.map((w) => trip(c, p, w.id, t))) * 0.7;
  p.node = was; p.ap = ap;
  return v;
}
/** Whether moving to another world makes sense at this point in life. */
function trip(c: Ctx, p: Player, world: string, t: Taste): number {
  const w = c.x.worlds.get(world)!, left = c.s.config.rounds - c.s.round;
  if (world === p.world || !p.worlds.includes(world) || left < 2) return 0;
  const cost = Math.max(w.ticket, c.world(p).ticket * 0.5) * c.mods(p).travelCost, seen = p.visited.some((v) => c.x.worldOf.get(v) === world), here = p.visited.filter((v) => c.x.worldOf.get(v) === p.world).length;
  if (p.money < cost + reserve(c, p) * 0.8) return 0;
  const settled = p.job ? 2.5 * t.career : 0, better = (w.wage - c.world(p).wage) * Math.min(left, 8) * 0.75 * t.money;
  return (seen ? -4 : 3 + 7 * t.explore) + better + here * 0.5 - settled - p.kids * 0.8 - p.biz.length * 0.5;
}

/** The next single step for a computer player. Reads only what that player may know, apart from the leader's wealth, which the ranking shows to all. */
export function decide(c: Ctx, p: Player): Action {
  const t = TASTES[p.personality], noise = () => (c.rand() - 0.5) * 2 * NOISE[p.level];
  if (p.pending.length) {
    const e = p.pending[0]!;
    if (e.kind === 'promotion') return { type: 'choose', choice: p.stress > 88 && t.career < 1 ? PROMOTION.indexOf('decline') : negotiateChance(p) > 0.62 ? 1 : 0 };
    const list = c.x.by.events.get(e.id)!.choices.map((ch, i) => {
      if (!choiceOpen(c, p, ch, e.scale)) return { i, v: -Infinity };
      const o = odds(c, p, ch);
      return { i, v: ch.outcomes.reduce((a, out, n) => a + o[n]! * worth(c, p, out.fx, e.scale, t), 0) - (((ch.cost ?? 0) * e.scale) / unit(c, p)) * t.money + noise() };
    });
    return { type: 'choose', choice: list.sort((a, b) => b.v - a.v)[0]!.i };
  }
  const done = p.quests.find((q) => q.done);
  if (done) return { type: 'claim', quest: done.id };
  if (!p.dice) return { type: 'roll' };
  if (!p.moved) {
    let best = { to: p.node, v: -Infinity };
    for (const id of options(c, p).keys()) {
      const kind = c.board(p).nodes.get(id)!.kind;
      const v = (kind === 'place' ? placeValue(c, p, id, t) : { bonus: 1.6, card: 1.5, event: 1.2, quest: 1.3, friend: 1.3 * t.social, calm: 0.9, risk: -1 }[kind]) + noise();
      if (v > best.v) best = { to: id, v };
    }
    return { type: 'move', to: best.to };
  }
  if (p.ap <= 4 && c.rand() < IDLE[p.level]) return { type: 'end' };
  const sheet = score(c, p);
  let best: { a: Action; v: number } = { a: { type: 'end' }, v: 0.35 };
  const consider = (a: Action, v: number, ap: number) => { const score = v / Math.max(0.6, ap) ** 0.75 + (v > 0 ? noise() * 0.5 : 0); if (v > 0 && score > best.v) best = { a, v: score }; };
  for (const a of ideas(c, p, t, false)) { const k = check(c, p, a); if (k.ok) { const v = rate(c, p, a, t); consider(a, v > 0 ? v * appetite(p, a, sheet) : v, k.ap); } }
  if (c.at(p, 'gate')) for (const w of c.x.c.worlds) { const a: Action = { type: 'travel', world: w.id }, k = check(c, p, a); if (k.ok) consider(a, trip(c, p, w.id, t) * appetite(p, a, sheet), k.ap); }
  if (p.ap >= 3 && !p.repeats.express) {
    const near = placeValue(c, p, p.node, t);
    for (const l of c.world(p).locations) { const a: Action = { type: 'express', to: l.id }, k = check(c, p, a); if (k.ok) consider(a, (placeValue(c, p, l.id, t) - near) * 0.55 - 1.2 - k.cost / unit(c, p), k.ap); }
  }
  return best.a;
}
