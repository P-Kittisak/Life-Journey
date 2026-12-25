import { isOpen, pathTo, reachable } from './board.ts';
import { clamp, type Ctx, RES_ASSET, slide } from './ctx.ts';
import { choiceOpen, negotiateChance, PROMOTION, resolve, trigger } from './events.ts';
import { claim, refreshQuests } from './quests.ts';
import { FREE_HOP, options, roll } from './rounds.ts';
import type { Action, ActionType, Cat, Check, Facility, Params, Player, PostingDef } from './types.ts';

type Of<T extends ActionType> = Extract<Action, { type: T }>;
interface Rule<T extends ActionType> { check(c: Ctx, p: Player, a: Of<T>): Partial<Check>; run(c: Ctx, p: Player, a: Of<T>, k: Check): void }
type Rules = { [T in Exclude<ActionType, 'plan' | 'timeout' | 'away' | 'end'>]: Rule<T> };

const no = (why: string, params?: Params): Partial<Check> => ({ ok: false, why: `why.${why}`, ...(params && { params }) });
const need = (c: Ctx, p: Player, f: Facility) => (c.at(p, f) ? null : no('place', { facility: `facility.${f}` }));
const did = (c: Ctx, p: Player, action: ActionType, text: string | null = null, params?: Params) => c.log.push({ t: 'did', p: p.id, action, text, ...(params && { params }) });
const whole = (n: number) => Number.isSafeInteger(n) && n > 0;

/** How likely an application is to work out, or why it cannot be made. */
export function jobCheck(c: Ctx, p: Player, po: PostingDef, level: number): { ok: boolean; why?: string; params?: Params; chance: number } {
  const ladder = c.x.by.ladders.get(po.ladder)!, l = ladder.levels[level];
  if (!l) return { ok: false, why: 'why.unknown', chance: 0 };
  if (po.course && !p.courses.includes(po.course)) return { ok: false, why: 'why.course', params: { course: c.x.by.courses.get(po.course)!.name }, chance: 0 };
  if (p.edu < l.edu) return { ok: false, why: 'why.edu', params: { edu: `edu.${l.edu}` }, chance: 0 };
  const gap = p.skills[ladder.cat] - l.skill;
  if (gap < -1) return { ok: false, why: 'why.skill', params: { skill: `cat.${ladder.cat}`, n: l.skill }, chance: 0 };
  const chance = level === 0 ? 0.8 + gap * 0.06 : 0.42 + gap * 0.16;
  return { ok: true, chance: clamp(chance + (p.social - 30) / 250 + (p.intelligence - 40) / 400 + Math.min(0.15, p.xp / 600) - (p.hygiene < 30 ? 0.2 : 0), 0.05, 0.97) };
}
const gigPay = (c: Ctx, p: Player) => { const cat = c.bestSkill(p); return c.wage(p.world, 1500 + 520 * p.skills[cat]) * 0.85 * (cat === 'arts' ? c.mods(p).artPay : 1) * slide(p, 'freelance'); };
/** Pay for one work action right now. */
export function workPay(c: Ctx, p: Player): number {
  const po = c.x.by.postings.get(p.job!.posting)!, l = c.x.by.ladders.get(po.ladder)!, m = c.mods(p);
  return c.wage(p.world, l.levels[p.job!.level]!.pay * po.pay) * m.pay * (l.cat === 'arts' ? m.artPay : 1) * slide(p, 'work') * (po.loc === p.node ? 1.15 : 1) * (1 + (c.cycleFactor() - 1) * 0.3);
}
const sessionCost = (c: Ctx, p: Player, id: string) => { const d = c.x.by.courses.get(id)!; return Math.round(c.price(p.world, d.cost) * c.mods(p).studyCost); };
export const DOWN = 0.3;
const homePrice = (c: Ctx, p: Player, base: number) => Math.round(base * (c.s.market.fx[p.world] ?? 1) * (c.s.market.homes[p.world] ?? 1) * c.mods(p).propPrice);
/** What a bank lends for a home: it looks at the salary and at what is already owned. */
export const mortgageLimit = (c: Ctx, p: Player) => c.salary(p) * 22 + c.creditLimit(p);
const itemCost = (c: Ctx, p: Player, id: string) => c.price(p.world, c.x.by.items.get(id)!.price);
const openPlace = (c: Ctx, p: Player, id: string) => { const n = c.board(p).nodes.get(id); return n?.kind === 'place' && isOpen(c.board(p), id, p.found); };
const other = (c: Ctx, p: Player, id: string) => { const o = c.s.players[id]; return o && o.id !== p.id ? o : undefined; };

export const RULES: Rules = {
  roll: { check: (_c, p) => (p.dice ? no('rolled') : {}), run: (c, p) => roll(c, p) },
  move: {
    check(c, p, a) {
      if (!p.dice) return no('rollFirst');
      if (p.moved) return no('moved');
      const o = options(c, p).get(a.to);
      return o ? {} : no('tooFar');
    },
    run(c, p, a) {
      const seen = options(c, p), path = pathTo(seen, a.to), dist = path.length - 1;
      if (c.world(p).space && dist > FREE_HOP) c.res(p, 'fuel', -1);
      const via = c.board(p).nodes.get(path[0]!)!.links.find((l) => l.to === path[1])?.via ?? 'walk';
      p.node = a.to; p.moved = true;
      if (dist) { c.bump(p, 'steps', dist); c.log.push({ t: 'move', p: p.id, path, via }); land(c, p); }
    },
  },
  choose: {
    check(c, p, a) {
      const e = p.pending[0];
      if (!e) return no('nothing');
      if (e.kind === 'promotion') return a.choice in PROMOTION ? { ...(a.choice === 1 && { chance: negotiateChance(p) }) } : no('unknown');
      const ch = c.x.by.events.get(e.id)!.choices[a.choice];
      return !ch ? no('unknown') : choiceOpen(c, p, ch, e.scale) ? { cost: Math.round((ch.cost ?? 0) * e.scale) } : no('choice');
    },
    run: (c, p, a) => resolve(c, p, a.choice),
  },

  // ---- work
  work: {
    check(c, p) {
      if (!p.job) return no('noJob');
      const po = c.x.by.postings.get(p.job.posting)!;
      if (c.x.worldOf.get(po.loc) !== p.world) return no('jobElsewhere');
      if (p.energy < 8) return no('tired');
      return { ap: po.part ? 1 : 2 };
    },
    run(c, p) {
      const po = c.x.by.postings.get(p.job!.posting)!, ladder = c.x.by.ladders.get(po.ladder)!, l = ladder.levels[p.job!.level]!, m = c.mods(p), k = slide(p, 'work'), here = po.loc === p.node;
      const got = c.earnTaxed(p, workPay(c, p), 'salary');
      c.stat(p, 'energy', -(po.part ? 9 : 15) * m.workEnergy); c.stat(p, 'stress', l.stress * m.workStress); c.stat(p, 'hygiene', -4);
      p.xp += 3 + p.job!.level;
      p.job!.perf = clamp(p.job!.perf + (13 + p.skills[ladder.cat] * 1.5 + p.intelligence / 25 - (p.stress > 75 ? 6 : 0)) * m.perf * k * (here ? 1.25 : 1));
      c.skill(p, ladder.cat, 0.22 * m.skillGain * k * (po.part ? 0.6 : 1));
      c.bump(p, 'work'); c.bump(p, `work:${ladder.cat}`); did(c, p, 'work', 'did.work', { n: got });
      const next = ladder.levels[p.job!.level + 1];
      if (p.job!.perf >= 100 && next && p.edu >= next.edu && p.skills[ladder.cat] >= next.skill && !p.pending.some((e) => e.kind === 'promotion')) p.pending.push({ id: 'promotion', kind: 'promotion', scale: 1 });
      else if (p.job!.perf >= 100 && !next) { p.job!.perf = 30; c.earnTaxed(p, c.salary(p) * 0.8, 'bonus'); c.note(p, 'note.topBonus', 'good'); }
    },
  },
  freelance: {
    check: (_c, p) => (p.energy < 8 ? no('tired') : { ap: 2 }),
    run(c, p) {
      const cat = c.bestSkill(p), got = c.earnTaxed(p, gigPay(c, p), 'freelance');
      c.stat(p, 'energy', -11); c.stat(p, 'stress', 5); c.stat(p, 'hygiene', -3); p.xp += 2; c.skill(p, cat, 0.12 * c.mods(p).skillGain);
      c.bump(p, 'work'); c.bump(p, 'freelance'); did(c, p, 'freelance', 'did.freelance', { n: got });
    },
  },
  apply: {
    check(c, p, a) {
      const po = c.x.by.postings.get(a.posting);
      if (!po || po.loc !== p.node) return no('jobPlace');
      if (p.job?.posting === po.id && p.job.level >= a.level) return no('already');
      if ((p.repeats[`apply:${po.id}`] ?? 0) > 0) return no('triedNow');
      const j = jobCheck(c, p, po, a.level);
      return j.ok ? { ap: 1, chance: j.chance } : { ok: false, ...(j.why && { why: j.why }), ...(j.params && { params: j.params }) };
    },
    run(c, p, a, k) {
      const po = c.x.by.postings.get(a.posting)!, l = c.x.by.ladders.get(po.ladder)!.levels[a.level]!;
      p.repeats[`apply:${po.id}`] = 1; c.bump(p, 'apply');
      if (c.rand() >= k.chance!) { c.stat(p, 'happiness', -3); p.social = clamp(p.social + 0.5); did(c, p, 'apply', 'did.applyFailed', { at: po.employer }); c.note(p, 'note.notHired', 'bad', { at: po.employer }, true); return; }
      p.job = { posting: po.id, level: a.level, perf: 20, rounds: 0 }; p.jobs.push({ posting: po.id, level: a.level, round: c.s.round });
      c.stat(p, 'happiness', 7); c.bump(p, 'hired'); did(c, p, 'apply', 'did.hired', { title: l.title });
      c.note(p, 'note.hired', 'good', { title: l.title, at: po.employer }, true); c.milestone(p, 'life.hired', { title: l.title, at: po.employer });
    },
  },
  resign: { check: (_c, p) => (p.job ? {} : no('noJob')), run(c, p) { p.job = null; c.stat(p, 'stress', -12); did(c, p, 'resign', 'did.resign'); c.milestone(p, 'life.resigned'); } },

  // ---- study
  enroll: {
    check(c, p, a) {
      const d = c.x.by.courses.get(a.course);
      if (!d) return no('unknown');
      if (p.study) return no('studying');
      if (p.courses.includes(d.id)) return no('already');
      if (d.worlds && !d.worlds.includes(p.world)) return no('elsewhere');
      if (!d.anywhere) { const w = need(c, p, 'school'); if (w) return w; }
      if (p.edu < d.needEdu) return no('edu', { edu: `edu.${d.needEdu}` });
      if (d.edu !== undefined && p.edu >= d.edu) return no('already');
      if (d.needInt && p.intelligence < d.needInt) return no('intelligence', { n: d.needInt });
      if (d.kind === 'degree' && !a.major) return no('major');
      return { cost: sessionCost(c, p, d.id) };
    },
    run(c, p, a, k) { c.spend(p, k.cost, 'education'); p.study = { course: a.course, left: c.x.by.courses.get(a.course)!.sessions, ...(a.major && { major: a.major }) }; did(c, p, 'enroll', 'did.enroll', { course: c.x.by.courses.get(a.course)!.name }); },
  },
  study: {
    check(c, p) {
      if (!p.study) return no('notStudying');
      const d = c.x.by.courses.get(p.study.course)!;
      if (!d.anywhere && !c.at(p, 'school')) return no('place', { facility: 'facility.school' });
      if (p.energy < 8) return no('tired');
      return { ap: 2 };
    },
    run(c, p) {
      const d = c.x.by.courses.get(p.study!.course)!, m = c.mods(p);
      p.study!.left = Math.round((p.study!.left - m.study * (0.55 + 0.45 * slide(p, 'study'))) * 100) / 100;
      c.stat(p, 'energy', -10); c.stat(p, 'stress', 6); p.intelligence = clamp(p.intelligence + 1.2); c.bump(p, 'study'); did(c, p, 'study', 'did.study');
      if (p.study!.left > 0.05) return;
      const cat: Cat = d.cat ?? p.study!.major ?? c.bestSkill(p);
      if (d.edu !== undefined) p.edu = Math.max(p.edu, d.edu);
      c.skill(p, cat, d.skill); p.intelligence = clamp(p.intelligence + d.int); p.courses.push(d.id); p.study = null; c.stat(p, 'happiness', 9); p.xp += 5;
      c.bump(p, 'graduate'); c.note(p, 'note.graduated', 'good', { course: d.name }, true); c.milestone(p, 'life.graduated', { course: d.name });
    },
  },

  // ---- body and mind
  rest: {
    check: () => ({ ap: 1 }),
    run(c, p) { const k = slide(p, 'rest'); c.stat(p, 'energy', (26 + c.mods(p).restBonus + c.homeQuality(p) * 2) * k); c.stat(p, 'stress', -13 * k); c.stat(p, 'happiness', 2 * k); c.stat(p, 'hygiene', 4); if (c.world(p).space) c.res(p, 'cells', 1); c.bump(p, 'rest'); did(c, p, 'rest', 'did.rest'); },
  },
  exercise: {
    check: (_c, p) => (p.energy < 8 ? no('tired') : { ap: 1 }),
    run(c, p) { const k = slide(p, 'exercise') * (c.at(p, 'nature') ? 1.5 : 1); c.stat(p, 'health', 8 * k); c.stat(p, 'stress', -8 * k); c.stat(p, 'happiness', 2.5 * k); c.stat(p, 'energy', -7); c.stat(p, 'hygiene', -7); c.bump(p, 'exercise'); did(c, p, 'exercise', 'did.exercise'); },
  },
  wash: { check: (_c, p) => (p.hygiene >= 98 ? no('clean') : { ap: 1 }), run(c, p) { c.stat(p, 'hygiene', 65); c.stat(p, 'happiness', 3); c.stat(p, 'stress', -4); did(c, p, 'wash', 'did.wash'); } },
  heal: { check: (c, p) => need(c, p, 'clinic') ?? (p.health >= 95 ? no('healthy') : { ap: 1, cost: c.price(p.world, 2600) }), run(c, p, _a, k) { c.spend(p, k.cost, 'medical'); c.stat(p, 'health', 36); c.stat(p, 'stress', -10); did(c, p, 'heal', 'did.heal'); } },

  // ---- things
  buy: {
    check(c, p, a) {
      const it = c.x.by.items.get(a.item);
      if (!it) return no('unknown');
      const w = need(c, p, it.shop); if (w) return w;
      if (it.worlds && !it.worlds.includes(p.world)) return no('elsewhere');
      if (it.kind === 'vehicle' && p.vehicle === it.id) return no('already');
      if ((it.kind === 'luxury' || it.kind === 'gear') && p.items[it.id]) return no('already');
      if (it.shards && p.res.shards < it.shards) return no('shards', { n: it.shards });
      return { ap: p.repeats.shop ? 0 : 1, cost: itemCost(c, p, it.id) };
    },
    run(c, p, a, k) {
      const it = c.x.by.items.get(a.item)!;
      c.spend(p, k.cost, 'shopping'); p.repeats.shop = 1; if (it.shards) c.res(p, 'shards', -it.shards);
      if (it.kind === 'vehicle') { p.vehicle = it.id; c.milestone(p, 'life.vehicle', { item: it.name }); c.stat(p, 'happiness', 8); }
      else p.items[it.id] = (p.items[it.id] ?? 0) + 1;
      if (it.kind === 'luxury') c.stat(p, 'happiness', 6);
      c.bump(p, 'buy'); did(c, p, 'buy', 'did.buy', { item: it.name });
    },
  },
  use: {
    check(c, p, a) { const it = c.x.by.items.get(a.item); return !it?.fx || !p.items[a.item] ? no('noItem') : (p.repeats.use ?? 0) >= 3 ? no('enough') : {}; },
    run(c, p, a) { const it = c.x.by.items.get(a.item)!; if (--p.items[a.item]! <= 0) delete p.items[a.item]; c.apply(p, it.fx!); c.bump(p, 'use'); did(c, p, 'use', 'did.use', { item: it.name }); },
  },
  sellRelic: {
    check: (c, p, a) => (!p.relics.includes(a.relic) ? no('noItem') : c.at(p, 'bazaar') || c.at(p, 'market') || c.at(p, 'port') ? {} : no('place', { facility: 'facility.market' })),
    run(c, p, a) { p.relics = p.relics.filter((r) => r !== a.relic); c.earn(p, c.relicValue(a.relic), 'treasure', 'tx.soldRelic'); did(c, p, 'sellRelic', 'did.sold'); },
  },

  // ---- homes
  rentHome: {
    check(c, p, a) {
      const d = c.x.by.properties.get(a.prop), w = need(c, p, 'homes');
      if (!d || d.loc !== p.node || d.kind === 'commercial') return w ?? no('unknown');
      return w ?? (p.home?.id === d.id ? no('already') : { cost: c.price(p.world, d.rent) });
    },
    run(c, p, a, k) { c.spend(p, k.cost, 'rent'); if (p.home?.owned) { const o = p.props.find((h) => h.uid === p.home!.owned); if (o) o.mode = 'empty'; } p.home = { id: a.prop }; did(c, p, 'rentHome', 'did.moved'); c.milestone(p, 'life.rented', { home: c.x.by.properties.get(a.prop)!.name }); },
  },
  buyHome: {
    check(c, p, a) {
      const d = c.x.by.properties.get(a.prop), w = need(c, p, 'homes');
      if (!d || d.loc !== p.node) return w ?? no('unknown');
      if (p.props.length >= 6) return no('limit', { n: 6 });
      const full = homePrice(c, p, d.price), owed = Math.round(full * (1 - DOWN));
      if (a.mortgage && !w && owed + p.loan > mortgageLimit(c, p)) return no('mortgage', { n: Math.round(mortgageLimit(c, p)) });
      return w ?? { ap: 1, cost: a.mortgage ? full - owed : full };
    },
    run(c, p, a, k) {
      const d = c.x.by.properties.get(a.prop)!, uid = `h${++c.s.seq}`, live = d.kind !== 'commercial' && !p.home?.owned, full = homePrice(c, p, d.price);
      c.spend(p, k.cost, 'property'); if (a.mortgage) p.loan += full - k.cost; p.props.push({ uid, id: d.id, mode: live ? 'live' : 'let', quality: d.quality, furniture: [], paid: full });
      if (live) p.home = { id: d.id, owned: uid };
      c.stat(p, 'happiness', 10); c.bump(p, 'buyHome'); did(c, p, 'buyHome', 'did.boughtHome'); c.note(p, 'note.boughtHome', 'good', { home: d.name }, true); c.milestone(p, 'life.boughtHome', { home: d.name });
    },
  },
  sellHome: {
    check: (_c, p, a) => (p.props.some((o) => o.uid === a.uid) ? {} : no('unknown')),
    run(c, p, a) { const o = p.props.find((h) => h.uid === a.uid)!; p.props = p.props.filter((h) => h !== o); if (p.home?.owned === o.uid) p.home = null; c.earn(p, c.propValue(o) * 0.95, 'property', 'tx.soldHome'); did(c, p, 'sellHome', 'did.sold'); },
  },
  homeMode: {
    check(c, p, a) { const o = p.props.find((h) => h.uid === a.uid); return !o ? no('unknown') : a.mode === 'live' && c.x.by.properties.get(o.id)!.kind === 'commercial' ? no('commercial') : o.mode === a.mode ? no('already') : {}; },
    run(c, p, a) {
      const o = p.props.find((h) => h.uid === a.uid)!;
      if (a.mode === 'live') { for (const h of p.props) if (h.mode === 'live') h.mode = 'empty'; p.home = { id: o.id, owned: o.uid }; } else if (p.home?.owned === o.uid) p.home = null;
      o.mode = a.mode; did(c, p, 'homeMode', 'did.moved');
    },
  },
  upgradeHome: {
    check(c, p, a) { const o = p.props.find((h) => h.uid === a.uid), d = o && c.x.by.properties.get(o.id)!; return !o || !d ? no('unknown') : o.quality >= Math.min(6, d.quality + 2) ? no('max') : { ap: 1, cost: Math.round(d.price * 0.15) }; },
    run(c, p, a, k) { c.spend(p, k.cost, 'property', 'tx.upgrade'); p.props.find((h) => h.uid === a.uid)!.quality++; c.stat(p, 'happiness', 4); c.bump(p, 'upgrade'); did(c, p, 'upgradeHome', 'did.upgraded'); },
  },
  furnish: {
    check(c, p, a) {
      const o = p.props.find((h) => h.uid === a.uid), f = c.x.by.furniture.get(a.item);
      return !o || !f ? no('unknown') : o.furniture.includes(f.id) ? no('already') : o.furniture.length >= c.x.by.properties.get(o.id)!.slots ? no('slots') : { cost: c.price(c.x.worldOf.get(c.x.by.properties.get(o.id)!.loc)!, f.price) };
    },
    run(c, p, a, k) { c.spend(p, k.cost, 'shopping', 'tx.furniture'); p.props.find((h) => h.uid === a.uid)!.furniture.push(a.item); c.stat(p, 'happiness', 3); c.bump(p, 'furnish'); did(c, p, 'furnish', 'did.furnish', { item: c.x.by.furniture.get(a.item)!.name }); },
  },

  // ---- business
  openBiz: {
    check(c, p, a) {
      const d = c.x.by.businesses.get(a.biz);
      if (!d) return no('unknown');
      const w = need(c, p, 'market'); if (w) return w;
      if (d.worlds && !d.worlds.includes(p.world)) return no('elsewhere');
      if (p.biz.length >= 4) return no('limit', { n: 4 });
      if (p.biz.some((b) => b.id === d.id && b.loc === p.node)) return no('already');
      if (d.minerals && p.res.minerals < d.minerals) return no('minerals', { n: d.minerals });
      if (d.data && p.res.data < d.data) return no('data', { n: d.data });
      return { ap: 2, cost: Math.round(c.price(p.world, d.capital) * c.mods(p).bizCost) };
    },
    run(c, p, a, k) {
      const d = c.x.by.businesses.get(a.biz)!;
      c.spend(p, k.cost, 'business', 'tx.openBiz'); if (d.minerals) c.res(p, 'minerals', -d.minerals); if (d.data) c.res(p, 'data', -d.data);
      p.biz.push({ uid: `b${++c.s.seq}`, id: d.id, world: p.world, loc: p.node, level: 1, staff: d.staff, rep: 35 + p.social / 10, sat: 72, profit: 0, total: 0, managed: true });
      c.stat(p, 'stress', 8); c.stat(p, 'happiness', 8); c.bump(p, 'biz'); did(c, p, 'openBiz', 'did.openBiz', { biz: d.name }); c.note(p, 'note.openBiz', 'good', { biz: d.name }, true); c.milestone(p, 'life.openBiz', { biz: d.name });
    },
  },
  manage: {
    check(c, p, a) { const b = p.biz.find((o) => o.uid === a.uid); return !b ? no('unknown') : { ap: 1, cost: a.focus === 'promote' ? Math.round(c.price(b.world, c.x.by.businesses.get(b.id)!.capital) * 0.04) : 0 }; },
    run(c, p, a, k) { const b = p.biz.find((o) => o.uid === a.uid)!, d = c.x.by.businesses.get(b.id)!; c.spend(p, k.cost, 'business', 'tx.promote'); if (a.focus === 'service') b.sat = clamp(b.sat + 26); else b.rep = clamp(b.rep + 15 + p.social / 20); b.managed = true; c.stat(p, 'stress', 3); c.stat(p, 'energy', -5); c.skill(p, d.cat, 0.12); c.skill(p, 'business', 0.12); c.bump(p, 'manage'); did(c, p, 'manage', 'did.manage'); },
  },
  staff: {
    check(c, p, a) { const b = p.biz.find((o) => o.uid === a.uid); return !b ? no('unknown') : !Number.isInteger(a.n) || a.n < 1 || a.n > Math.ceil(c.x.by.businesses.get(b.id)!.staff * b.level * 1.1) ? no('staffRange') : {}; },
    run(c, p, a) { const b = p.biz.find((o) => o.uid === a.uid)!; if (a.n < b.staff) b.sat = clamp(b.sat - 4); b.staff = a.n; did(c, p, 'staff'); },
  },
  growBiz: {
    check(c, p, a) { const b = p.biz.find((o) => o.uid === a.uid); return !b ? no('unknown') : b.level >= 4 ? no('max') : b.rep < 40 + b.level * 5 ? no('reputation', { n: 40 + b.level * 5 }) : { ap: 1, cost: Math.round(c.price(b.world, c.x.by.businesses.get(b.id)!.capital) * 0.7 * c.mods(p).bizCost) }; },
    run(c, p, a, k) { const b = p.biz.find((o) => o.uid === a.uid)!, d = c.x.by.businesses.get(b.id)!; c.spend(p, k.cost, 'business', 'tx.growBiz'); b.level++; b.staff = d.staff * b.level; c.stat(p, 'stress', 5); c.bump(p, 'growBiz'); did(c, p, 'growBiz', 'did.growBiz', { biz: d.name }); },
  },
  sellBiz: {
    check: (_c, p, a) => (p.biz.some((o) => o.uid === a.uid) ? {} : no('unknown')),
    run(c, p, a) { const b = p.biz.find((o) => o.uid === a.uid)!; p.biz = p.biz.filter((o) => o !== b); c.earn(p, c.bizValue(b) * 0.9, 'business', 'tx.soldBiz'); did(c, p, 'sellBiz', 'did.sold'); },
  },

  // ---- money on paper
  trade: {
    check(c, p, a) {
      const d = c.x.by.assets.get(a.asset);
      if (!d || d.kind === 'resource' || !Number.isSafeInteger(a.qty) || a.qty === 0) return no('unknown');
      if (a.qty < 0) return (p.assets[a.asset]?.qty ?? 0) >= -a.qty ? {} : no('notEnough');
      return { cost: Math.ceil(c.s.market.price[a.asset]! * a.qty * 1.01) };
    },
    run(c, p, a, k) {
      const held = (p.assets[a.asset] ??= { qty: 0, cost: 0 }), price = c.s.market.price[a.asset]!;
      if (a.qty > 0) { c.spend(p, k.cost, 'invest', 'tx.buyAsset'); held.qty += a.qty; held.cost += k.cost; c.bump(p, 'invest'); }
      else {
        const part = -a.qty / held.qty, basis = held.cost * part, gross = price * -a.qty * 0.99, gain = gross - basis;
        c.earn(p, gross + (gain > 0 ? gain * (c.mods(p).invest - 1) : 0), 'invest', 'tx.sellAsset');
        if (gain > 0) c.bump(p, 'investProfit', Math.round(gain));
        held.qty += a.qty; held.cost -= basis; if (held.qty <= 0) delete p.assets[a.asset];
      }
      did(c, p, 'trade', a.qty > 0 ? 'did.bought' : 'did.sold');
    },
  },
  save: {
    check: (_c, p, a) => (!Number.isSafeInteger(a.amount) || !a.amount ? no('unknown') : a.amount > 0 ? { cost: a.amount } : p.savings < -a.amount ? no('notEnough') : {}),
    run(c, p, a) { p.savings += a.amount; if (a.amount > 0) c.spend(p, a.amount, 'savings', 'tx.deposit'); else c.credit(p, -a.amount, 'savings', 'tx.withdraw'); did(c, p, 'save'); },
  },
  borrow: { check: (c, p, a) => (!whole(a.amount) ? no('unknown') : a.amount > c.creditLeft(p) ? no('credit') : {}), run(c, p, a) { p.loan += a.amount; c.credit(p, a.amount, 'loan', 'tx.loan'); c.stat(p, 'stress', 3); c.bump(p, 'borrow'); did(c, p, 'borrow'); } },
  repay: { check: (_c, p, a) => (!whole(a.amount) || a.amount > p.loan ? no('unknown') : { cost: a.amount }), run(c, p, a) { p.loan -= a.amount; c.spend(p, a.amount, 'loan', 'tx.repay'); if (!p.loan) { c.stat(p, 'stress', -8); c.bump(p, 'debtFree'); } did(c, p, 'repay'); } },

  // ---- people
  meet: {
    check(c, p, a) { const n = c.x.by.npcs.get(a.npc); return !n ? no('unknown') : n.world !== p.world ? no('elsewhere') : { ap: 1 }; },
    run(c, p, a) {
      const n = c.x.by.npcs.get(a.npc)!, m = c.mods(p);
      c.affection(p, n.id, (9 + p.social / 12) * m.social * (p.hygiene < 30 ? 0.5 : 1) * slide(p, `meet:${n.id}`) * (n.loc === p.node ? 1.5 : 1));
      c.stat(p, 'happiness', 5); c.stat(p, 'stress', -5); c.stat(p, 'energy', -4); p.social = clamp(p.social + 0.9 * m.social); c.bump(p, 'social'); did(c, p, 'meet', 'did.meet', { who: n.name });
    },
  },
  gift: {
    check(c, p, a) { const n = c.x.by.npcs.get(a.npc), it = c.x.by.items.get(a.item); return !n || !it || !p.items[a.item] || it.kind === 'ring' ? no('noItem') : n.world !== p.world ? no('elsewhere') : p.bonds[a.npc]?.gifted === c.s.round ? no('giftedNow') : {}; },
    run(c, p, a) { const n = c.x.by.npcs.get(a.npc)!, it = c.x.by.items.get(a.item)!, liked = !!it.tag && n.likes.includes(it.tag); if (--p.items[a.item]! <= 0) delete p.items[a.item]; c.affection(p, n.id, (it.kind === 'gift' ? 10 : 5) * (liked ? 2 : 1)); p.bonds[n.id]!.gifted = c.s.round; c.bump(p, 'gift'); did(c, p, 'gift', liked ? 'did.giftLoved' : 'did.gift', { who: n.name }); },
  },
  date: {
    check(c, p, a) {
      const n = c.x.by.npcs.get(a.npc), love = c.partner(p);
      return !n ? no('unknown') : n.world !== p.world ? no('elsewhere') : love && love !== a.npc ? no('committed') : (p.bonds[a.npc]?.aff ?? 0) < 45 ? no('affection', { n: 45 }) : { ap: 2, cost: c.price(p.world, 1500) };
    },
    run(c, p, a, k) {
      const n = c.x.by.npcs.get(a.npc)!, b = p.bonds[a.npc]!;
      c.spend(p, k.cost, 'social'); c.affection(p, a.npc, 15 * c.mods(p).social); c.stat(p, 'happiness', 11); c.stat(p, 'stress', -8); c.bump(p, 'date');
      if (b.stage === 'friend') { b.stage = 'dating'; c.note(p, 'note.dating', 'good', { who: n.name }, true); c.milestone(p, 'life.dating', { who: n.name }); }
      did(c, p, 'date', 'did.date', { who: n.name });
    },
  },
  propose: {
    check(c, p, a) {
      const n = c.x.by.npcs.get(a.npc), b = p.bonds[a.npc], ring = Object.keys(p.items).find((i) => c.x.by.items.get(i)?.kind === 'ring');
      return !n || !b ? no('unknown') : b.stage === 'married' ? no('already') : b.stage !== 'dating' ? no('dateFirst') : n.world !== p.world ? no('elsewhere') : b.aff < 75 ? no('affection', { n: 75 }) : !ring ? no('ring') : { ap: 1, cost: c.price(p.world, 7000), chance: Math.min(0.97, b.aff / 100 + 0.05) };
    },
    run(c, p, a, k) {
      const n = c.x.by.npcs.get(a.npc)!, b = p.bonds[a.npc]!;
      if (c.rand() >= k.chance!) { c.stat(p, 'happiness', -8); b.aff = clamp(b.aff - 8); c.note(p, 'note.notYet', 'bad', { who: n.name }, true); did(c, p, 'propose'); return; }
      const ring = Object.keys(p.items).find((i) => c.x.by.items.get(i)?.kind === 'ring')!; if (--p.items[ring]! <= 0) delete p.items[ring];
      c.spend(p, k.cost, 'social', 'tx.wedding'); b.stage = 'married'; b.aff = 100; c.stat(p, 'happiness', 25); c.bump(p, 'wedding');
      did(c, p, 'propose', 'did.married', { who: n.name }); c.note(p, 'note.married', 'good', { who: n.name }, true); c.milestone(p, 'life.married', { who: n.name });
    },
  },
  child: {
    check(c, p) { const b = Object.values(p.bonds).find((o) => o.stage === 'married'); return !b ? no('marryFirst') : b.aff < 55 ? no('affection', { n: 55 }) : p.kids >= 3 ? no('limit', { n: 3 }) : { ap: 2, cost: c.price(p.world, 5000) }; },
    run(c, p, _a, k) { c.spend(p, k.cost, 'family'); p.kids++; c.stat(p, 'happiness', 16); c.stat(p, 'stress', 9); c.stat(p, 'energy', -14); c.bump(p, 'child'); did(c, p, 'child', 'did.child'); c.note(p, 'note.child', 'good', { n: p.kids }, true); c.milestone(p, 'life.child', { n: p.kids }); },
  },
  hangout: {
    check(c, p, a) { const o = other(c, p, a.player); return !o ? no('unknown') : o.world !== p.world ? no('elsewhere') : p.repeats[`hang:${o.id}`] ? no('triedNow') : { ap: 1 }; },
    run(c, p, a) { const o = other(c, p, a.player)!, near = o.node === p.node ? 1.6 : 1; p.repeats[`hang:${o.id}`] = 1; for (const q of [p, o]) { c.stat(q, 'happiness', 6 * near); c.stat(q, 'stress', -5); q.social = clamp(q.social + 1); c.bump(q, 'friends'); } did(c, p, 'hangout', 'did.hangout', { who: o.name }); },
  },
  give: {
    check: (c, p, a) => (!other(c, p, a.player) || !whole(a.amount) ? no('unknown') : { cost: a.amount }),
    run(c, p, a) { const o = other(c, p, a.player)!; c.spend(p, a.amount, 'gift', 'tx.gave'); c.credit(o, a.amount, 'gift', 'tx.received'); c.bump(p, 'give'); did(c, p, 'give', 'did.gave', { who: o.name }); },
  },
  adopt: {
    check(c, p, a) { const d = c.x.by.pets.get(a.pet); return !d ? no('unknown') : need(c, p, 'pets') ?? (d.worlds && !d.worlds.includes(p.world) ? no('elsewhere') : p.pets.length >= 2 ? no('limit', { n: 2 }) : p.pets.some((o) => o.id === d.id) ? no('already') : { ap: 1, cost: c.price(p.world, d.price) }); },
    run(c, p, a, k) { const d = c.x.by.pets.get(a.pet)!; c.spend(p, k.cost, 'pets', 'tx.adopt'); p.pets.push({ id: d.id, bond: 45 }); c.stat(p, 'happiness', 10); c.bump(p, 'adopt'); did(c, p, 'adopt', 'did.adopt', { pet: d.name }); c.milestone(p, 'life.adopted', { pet: d.name }); },
  },
  care: {
    check: (_c, p, a) => (p.pets[a.pet] ? { ap: 1 } : no('unknown')),
    run(c, p, a) { const pet = p.pets[a.pet]!; pet.bond = clamp(pet.bond + 28 * slide(p, `care:${a.pet}`)); c.stat(p, 'happiness', 6); c.stat(p, 'stress', -9); c.bump(p, 'care'); did(c, p, 'care', 'did.care', { pet: c.x.by.pets.get(pet.id)!.name }); },
  },

  // ---- out there
  explore: {
    check: (c, p) => need(c, p, 'explore') ?? (p.energy < 12 ? no('tired') : { ap: 2 }),
    run(c, p) {
      const m = c.mods(p), k = slide(p, 'explore'), sure = p.buffs.find((b) => b.sureFind);
      c.stat(p, 'energy', -13); c.stat(p, 'hygiene', -8); p.xp += 4; c.bump(p, 'explore'); c.bump(p, `explore:${p.world}`); did(c, p, 'explore', 'did.explore');
      if (p.world === 'mystery') c.res(p, 'shards', c.int(1, 3));
      if (c.world(p).space) c.res(p, 'data', 1);
      const r = c.rand(), relic = 0.27 * m.explore * k;
      if (sure || r < relic) { if (sure) p.buffs = p.buffs.filter((b) => b !== sure); c.giveRelic(p); return; }
      const r2 = c.rand();
      if (r2 < 0.2 * m.explore && c.findHidden(p)) return;
      if (r2 < 0.62) { const v = c.price(p.world, 2000 + c.rand() * 3600) * m.explore * k; c.earn(p, v, 'treasure'); c.stat(p, 'happiness', 4); c.note(p, 'note.treasure', 'good', { n: Math.round(v) }); }
      else if (r2 < 0.8) trigger(c, p, (e) => e.cat === 'mystery' || e.cat === 'travel' || e.cat === 'space');
      else if (r2 < 0.9) { c.stat(p, 'health', -8); c.stat(p, 'stress', 6); c.note(p, 'note.hurt', 'bad'); }
      else { c.stat(p, 'happiness', 6); c.stat(p, 'stress', -6); c.note(p, 'note.view', 'good'); }
    },
  },
  mine: { check: (c, p) => need(c, p, 'mine') ?? (p.res.cells < 1 ? no('cells') : p.energy < 12 ? no('tired') : { ap: 2 }), run(c, p) { const n = Math.max(1, Math.round((c.int(2, 4) + p.skills.engineering * 0.25) * slide(p, 'mine'))); c.res(p, 'cells', -1); c.res(p, 'minerals', n); c.stat(p, 'energy', -14); c.stat(p, 'stress', 5); c.skill(p, 'engineering', 0.15); c.bump(p, 'mine', n); did(c, p, 'mine', 'did.mine', { n }); } },
  research: { check: (c, p) => need(c, p, 'lab') ?? (p.energy < 12 ? no('tired') : { ap: 2 }), run(c, p) { const n = Math.max(1, Math.round((c.int(1, 3) + p.skills.science * 0.3 + p.intelligence / 40) * slide(p, 'research') * (0.5 + c.mods(p).study / 2))); c.res(p, 'data', n); c.stat(p, 'energy', -10); c.stat(p, 'stress', 5); c.skill(p, 'science', 0.25 * c.mods(p).skillGain); p.intelligence = clamp(p.intelligence + 1); c.bump(p, 'research', n); did(c, p, 'research', 'did.research', { n }); } },
  supply: {
    check: (c, p, a) => need(c, p, 'supply') ?? (a.res === 'oxygen' ? (p.res.oxygen >= 100 ? no('full') : { cost: c.price(p.world, Math.round((100 - p.res.oxygen) * 9)) }) : a.res === 'fuel' || a.res === 'cells' ? { cost: c.price(p.world, a.res === 'fuel' ? 450 : 350) } : no('unknown')),
    run(c, p, a, k) { c.spend(p, k.cost, 'supply'); c.res(p, a.res, a.res === 'oxygen' ? 100 : 1); c.bump(p, 'supply'); did(c, p, 'supply', 'did.supply', { res: `res.${a.res}` }); },
  },
  sellRes: {
    check: (c, p, a) => (!c.at(p, 'port') && !c.at(p, 'bazaar') ? no('place', { facility: 'facility.port' }) : !RES_ASSET[a.res] || !whole(a.n) || p.res[a.res] < a.n ? no('notEnough') : {}),
    run(c, p, a) { c.res(p, a.res, -a.n); c.earn(p, c.s.market.price[RES_ASSET[a.res]]! * a.n, 'trade'); c.bump(p, 'trade', a.n); did(c, p, 'sellRes', 'did.sold'); },
  },

  // ---- getting around
  express: {
    check(c, p, a) {
      if (a.to === p.node) return no('already');
      if (!openPlace(c, p, a.to)) return no('unknown');
      const dist = reachable(c.board(p), p.node, 99, p.found).get(a.to)?.dist ?? 9;
      return { ap: 1, cost: Math.round(c.price(p.world, 350 + 160 * dist) * c.mods(p).travelCost) };
    },
    run(c, p, a, k) {
      const from = p.node, path = pathTo(reachable(c.board(p), from, 99, p.found), a.to), via = c.board(p).nodes.get(path[path.length - 2]!)!.links.find((l) => l.to === a.to)!.via;
      c.spend(p, k.cost, 'transport'); p.node = a.to; c.bump(p, 'express'); arrive(c, p); c.log.push({ t: 'move', p: p.id, path, via: via === 'walk' ? 'bus' : via }); did(c, p, 'express');
    },
  },
  travel: {
    check(c, p, a) {
      const w = c.x.worlds.get(a.world);
      if (!w) return no('unknown');
      if (w.id === p.world) return no('already');
      const g = need(c, p, 'gate'); if (g) return g;
      if (!p.worlds.includes(w.id)) return no('locked', { how: w.unlockText });
      return { ap: w.ticketAp, cost: Math.round(Math.max(w.ticket, c.world(p).ticket * 0.5) * c.mods(p).travelCost) };
    },
    run(c, p, a, k) {
      const w = c.x.worlds.get(a.world)!, from = p.world, back = c.world(p).via;
      c.spend(p, k.cost, 'transport', 'tx.ticket'); p.world = w.id; p.node = w.gate; p.moved = true; c.stat(p, 'energy', -8); c.stat(p, 'happiness', 8); c.bump(p, 'travel');
      if (w.space) { p.res.oxygen = 100; c.res(p, 'fuel', 2); c.res(p, 'cells', 1); }
      c.log.push({ t: 'travel', p: p.id, world: w.id, from, via: w.space ? w.via : back === 'spacecraft' ? back : w.via }); did(c, p, 'travel', 'did.travel', { world: w.name });
      c.milestone(p, 'life.travel', { world: w.name }); arrive(c, p); refreshQuests(c, p);
    },
  },

  // ---- between players
  card: {
    check(c, p, a) {
      const d = c.x.by.cards.get(a.card);
      if (!d || !p.cards.includes(d.id)) return no('noItem');
      if ((p.repeats.card ?? 0) >= 2) return no('enough');
      if (d.target === 'rival') { const o = other(c, p, a.target ?? ''); if (!c.s.config.pvp) return no('peace'); if (!o) return no('target'); if (o.buffs.some((b) => b.shield)) return no('shielded'); }
      return {};
    },
    run(c, p, a) {
      const d = c.x.by.cards.get(a.card)!; p.cards.splice(p.cards.indexOf(d.id), 1); p.repeats.card = (p.repeats.card ?? 0) + 1; c.bump(p, 'cardsPlayed');
      c.log.push({ t: 'card', p: p.id, card: d.id, ...(a.target && { target: a.target }) });
      for (const o of d.target === 'self' ? [p] : d.target === 'all' ? c.players() : [other(c, p, a.target!)!]) c.apply(o, d.fx, d.target === 'self' ? undefined : Math.min(c.scale(o), c.scale(p) * 1.5));
    },
  },
  ability: {
    check: (c, p) => (c.s.round < p.abilityReady ? no('cooldown', { n: p.abilityReady - c.s.round }) : {}),
    run(c, p) {
      const a = c.x.by.roles.get(p.role)!.ability; p.abilityReady = c.s.round + a.cooldown; c.bump(p, 'ability');
      if (a.special === 'art') c.earnTaxed(p, c.wage(p.world, 2500 + p.skills.arts * 1500) * c.mods(p).artPay, 'art');
      if (a.special === 'pitch') for (const b of p.biz) { b.sat = clamp(b.sat + 25); b.rep = clamp(b.rep + 12); b.managed = true; }
      c.apply(p, a.fx); did(c, p, 'ability', a.name); c.note(p, 'note.ability', 'good', { ability: a.name }, true);
    },
  },
  challenge: {
    check(c, p, a) { const o = other(c, p, a.player); return !c.s.config.pvp ? no('peace') : !o ? no('unknown') : o.node !== p.node ? no('sameTile') : p.repeats.challenge ? no('triedNow') : o.buffs.some((b) => b.shield) ? no('shielded') : !['intelligence', 'social', 'health'].includes(a.on) ? no('unknown') : { ap: 1, chance: clamp(0.5 + (p[a.on] - o[a.on]) / 110, 0.1, 0.9) }; },
    run(c, p, a, k) {
      const o = other(c, p, a.player)!, win = c.rand() < k.chance!, [w, l] = win ? [p, o] : [o, p], stake = Math.round(Math.min(p.money, o.money) * 0.12);
      p.repeats.challenge = 1; c.bump(p, 'challenge'); c.bump(w, 'challengeWon');
      if (stake) { c.spend(l, stake, 'challenge', 'tx.lost'); c.credit(w, stake, 'challenge', 'tx.won'); }
      c.stat(w, 'happiness', 7); c.stat(l, 'happiness', -4); did(c, p, 'challenge'); c.note(w, 'note.challenge', 'info', { winner: w.name, loser: l.name, n: stake }, true);
    },
  },
  fund: {
    check: (c, _p, a) => (!c.s.team ? no('coop') : !whole(a.amount) ? no('unknown') : { cost: a.amount }),
    run(c, p, a) { const t = c.s.team!; c.spend(p, a.amount, 'fund'); c.bump(p, 'fund', a.amount); const x = t.crisis; if (x && x.got < x.need) { const part = Math.min(a.amount, x.need - x.got); x.got += part; t.fund += a.amount - part; } else t.fund += a.amount; did(c, p, 'fund', 'did.fund'); },
  },
  claim: { check: (_c, p, a) => (p.quests.some((q) => q.id === a.quest && q.done) ? {} : no('unknown')), run: (c, p, a) => claim(c, p, a.quest) },
};

/** Whether an action is possible, what it costs and how likely it is. Screens and AI ask the same question the rules do. */
export function check(c: Ctx, p: Player, a: Action): Check {
  const rule = RULES[a.type as keyof Rules] as Rule<ActionType> | undefined;
  if (!rule) return { ok: false, why: 'why.unknown', ap: 0, cost: 0 };
  const r = { ok: true, ap: 0, cost: 0, ...rule.check(c, p, a as never) };
  if (r.ok && r.ap > p.ap) return { ...r, ok: false, why: 'why.ap', params: { n: r.ap } };
  if (r.ok && r.cost > p.money) return { ...r, ok: false, why: 'why.money', params: { n: r.cost } };
  return r;
}
export function perform(c: Ctx, p: Player, a: Action): Check {
  const k = check(c, p, a);
  if (!k.ok) return k;
  p.ap -= k.ap;
  (RULES[a.type as keyof Rules] as Rule<ActionType>).run(c, p, a as never, k);
  if (a.type !== 'buy' && a.type !== 'meet' && a.type !== 'care') p.repeats[a.type] = (p.repeats[a.type] ?? 0) + 1;
  if (a.type === 'meet') p.repeats[`meet:${a.npc}`] = (p.repeats[`meet:${a.npc}`] ?? 0) + 1;
  if (a.type === 'care') p.repeats[`care:${a.pet}`] = (p.repeats[`care:${a.pet}`] ?? 0) + 1;
  return k;
}

function arrive(c: Ctx, p: Player) {
  if (c.board(p).nodes.get(p.node)!.kind !== 'place') return;
  c.bump(p, 'visit');
  if (!p.visited.includes(p.node)) { p.visited.push(p.node); c.stat(p, 'happiness', 3); p.xp += 2; c.bump(p, 'newPlace'); }
}
function land(c: Ctx, p: Player) {
  const kind = c.board(p).nodes.get(p.node)!.kind, chance = { low: 0.12, normal: 0.3, high: 0.55 }[c.s.config.events];
  if (kind === 'place') { arrive(c, p); if (c.rand() < chance) trigger(c, p, (e) => !e.risk); }
  else if (kind === 'event') trigger(c, p, (e) => !e.risk);
  else if (kind === 'risk') trigger(c, p, (e) => !!e.risk);
  else if (kind === 'card') c.drawCard(p);
  else if (kind === 'friend') c.meetSomeone(p, 11);
  else if (kind === 'quest') refreshQuests(c, p, 1);
  else if (kind === 'bonus') { const v = c.price(p.world, 500 + c.rand() * 1500); c.earn(p, v, 'bonus', 'tx.found'); }
  else { c.stat(p, 'energy', 7); c.stat(p, 'stress', -5); c.note(p, 'note.calm', 'good'); }
  c.bump(p, `tile:${kind}`);
}
