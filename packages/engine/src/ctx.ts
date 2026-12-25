import { hasFacility, type Index } from './board.ts';
import { nextRandom } from './rng.ts';
import type { Buff, BuffDef, Cat, Facility, Fx, GameState, LogEntry, Mods, ModSet, OwnedBiz, OwnedProp, Params, Player, Res, Tx, Vital, WorldDef } from './types.ts';
import { CATS } from './types.ts';

const ADDED = new Set<keyof Mods>(['reach', 'ap', 'restBonus', 'stressDrift', 'happyDrift']);
export const BASE_MODS: Mods = {
  pay: 1, perf: 1, workStress: 1, workEnergy: 1, skillGain: 1, biz: 1, bizRisk: 1, bizCost: 1, artPay: 1, travelCost: 1, explore: 1, study: 1, studyCost: 1,
  invest: 1, social: 1, livingCost: 1, rentIncome: 1, propPrice: 1, eventLuck: 1, reach: 0, ap: 0, restBonus: 0, stressDrift: 0, happyDrift: 0,
};
export const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
export const ROLE_STEPS = [0, 3, 7, 12, 18];
export const roleLevel = (p: Player) => ROLE_STEPS.filter((s) => p.roleXp >= s).length;
export const SLIDE = [1, 0.75, 0.5, 0.35];
/** Doing the same thing again in one round gives less each time. */
export const slide = (p: Player, key: string) => SLIDE[Math.min(p.repeats[key] ?? 0, SLIDE.length - 1)]!;
export const RES_ASSET: Record<'data' | 'minerals' | 'shards', string> = { data: 'res-data', minerals: 'res-minerals', shards: 'res-shards' };

/** One change to one game: the state being changed, plus the log that tells the screen what happened. */
export class Ctx {
  readonly log: LogEntry[] = [];
  readonly s: GameState;
  readonly x: Index;
  constructor(s: GameState, x: Index) { this.s = s; this.x = x; }

  // ---- chance
  rand(): number { const [v, seed] = nextRandom(this.s.rng); this.s.rng = seed; return v; }
  int(lo: number, hi: number): number { return lo + Math.floor(this.rand() * (hi - lo + 1)); }
  normal(): number { return (this.rand() + this.rand() + this.rand() + this.rand() - 2) * 1.73; }
  pick<T>(list: readonly T[]): T | undefined { return list[Math.floor(this.rand() * list.length)]; }
  weighted<T>(list: readonly T[], w: (x: T) => number): T | undefined {
    let r = this.rand() * list.reduce((a, x) => a + Math.max(0, w(x)), 0);
    for (const x of list) { r -= Math.max(0, w(x)); if (r <= 0) return x; }
    return list[list.length - 1];
  }

  // ---- lookups
  world(p: Player): WorldDef { return this.x.worlds.get(p.world)!; }
  board(p: Player) { return this.x.boards.get(p.world)!; }
  at(p: Player, f: Facility) { return hasFacility(this.board(p), p.node, f); }
  players(): Player[] { return this.s.order.map((id) => this.s.players[id]!); }
  /** What something costs in a world today: price level and exchange rate. */
  price(world: string, base: number): number { const w = this.x.worlds.get(world)!; return Math.round(base * w.cost * (this.s.market.fx[world] ?? 1)); }
  wage(world: string, base: number): number { const w = this.x.worlds.get(world)!; return base * w.wage * (this.s.market.fx[world] ?? 1); }
  note(p: Player | null, key: string, tone: 'good' | 'bad' | 'info' = 'info', params?: Params, big = false) {
    this.log.push({ t: 'note', key, tone, ...(p && { p: p.id }), ...(params && { params }), ...(big && { big }) });
  }
  milestone(p: Player, key: string, params?: Params) { p.milestones.push({ round: this.s.round, age: this.age(p), key, ...(params && { params }) }); }
  age(p: Player) { return Math.round(p.startAge + ((60 - p.startAge) * (Math.min(this.s.round, this.s.config.rounds) - 1)) / Math.max(1, this.s.config.rounds - 1)); }

  // ---- numbers that change rules
  mods(p: Player): Mods {
    const m = { ...BASE_MODS };
    const add = (set?: ModSet, strength = 1) => {
      for (const k in set) { const key = k as keyof Mods, v = set[key]!; if (ADDED.has(key)) m[key] += v * strength; else m[key] *= 1 + (v - 1) * strength; }
    };
    add(this.x.by.roles.get(p.role)?.mods, 1 + 0.12 * (roleLevel(p) - 1));
    add(this.x.by.backgrounds.get(p.background)?.mods);
    for (const b of p.buffs) add(b.mods);
    for (const pet of p.pets) if (pet.bond >= 40) add(this.x.by.pets.get(pet.id)?.mods);
    if (p.vehicle) add(this.x.by.items.get(p.vehicle)?.mods);
    for (const id in p.items) { const it = this.x.by.items.get(id); if (it?.kind === 'gear') add(it.mods); }
    const home = this.homeProp(p);
    if (home) for (const f of home.furniture) add(this.x.by.furniture.get(f)?.mods);
    for (const e of this.s.worldEvents) if (e.world === p.world || e.world === 'any') add(this.x.by.worldEvents.get(e.id)?.mods);
    if (this.s.config.economy === 'easy') { m.livingCost *= 0.75; m.pay *= 1.1; }
    if (this.s.config.economy === 'hard') { m.livingCost *= 1.35; m.pay *= 0.92; m.bizRisk *= 1.3; }
    return m;
  }
  homeProp(p: Player): OwnedProp | undefined { return p.home?.owned ? p.props.find((o) => o.uid === p.home!.owned) : undefined; }
  homeQuality(p: Player): number {
    if (!p.home || this.x.worldOf.get(this.x.by.properties.get(p.home.id)!.loc) !== p.world) return 0;
    return this.homeProp(p)?.quality ?? this.x.by.properties.get(p.home.id)!.quality;
  }
  cycleFactor(): number { return { boom: 1.18, normal: 1, slump: 0.8 }[this.s.market.cycle]; }

  // ---- money. Every change goes through tx(), which writes the ledger.
  private tx(p: Player, amount: number, type: string, text: string, event?: string) {
    amount = Math.round(amount);
    if (!amount) return;
    p.money += amount;
    const w = this.world(p), rate = w.currency.rate * (this.s.market.fx[w.id] ?? 1);
    const tx: Tx = { id: `${this.s.id}-${++this.s.seq}`, player: p.id, type, amount, currency: w.currency.code, local: Math.round((amount / rate) * 100) / 100, text, round: this.s.round, balance: p.money, ...(event && { event }) };
    this.s.ledger.push(tx);
    if (this.s.ledger.length > 240) this.s.ledger.splice(0, this.s.ledger.length - 240);
    this.log.push({ t: 'tx', tx });
  }
  earn(p: Player, amount: number, type: string, text = `tx.${type}`, event?: string) { if (amount > 0) { this.tx(p, amount, type, text, event); this.bump(p, 'earn', Math.round(amount)); } }
  /** Income that is taxed before it arrives. */
  earnTaxed(p: Player, gross: number, type: string, text = `tx.${type}`) {
    if (gross <= 0) return 0;
    const tax = Math.round(gross * this.world(p).tax);
    this.earn(p, gross, type, text); this.tx(p, -tax, 'tax', 'tx.tax');
    return Math.round(gross) - tax;
  }
  /** Money that is not income: a loan, a withdrawal, a gift. */
  credit(p: Player, amount: number, type: string, text = `tx.${type}`) { this.tx(p, amount, type, text); }
  /** A payment the player chose. The check before it makes sure there is enough. */
  spend(p: Player, amount: number, type: string, text = `tx.${type}`) { this.tx(p, -Math.min(p.money, Math.abs(amount)), type, text); }
  /** A payment that cannot be refused: cash, then savings, then credit, then whatever can be sold. Never goes below zero. */
  charge(p: Player, amount: number, type: string, text = `tx.${type}`, event?: string) {
    let due = Math.round(Math.abs(amount));
    if (!due) return;
    if (p.money < due && p.savings > 0) { const take = Math.min(p.savings, due - p.money); p.savings -= take; this.tx(p, take, 'savings', 'tx.withdraw'); }
    if (p.money < due) { const take = Math.min(this.creditLeft(p), due - p.money); if (take > 0) { p.loan += take; this.tx(p, take, 'loan', 'tx.autoLoan'); this.note(p, 'note.autoLoan', 'bad', { n: take }); } }
    if (p.money < due) for (const id in p.assets) {
      if (p.money >= due) break;
      const held = p.assets[id]!; this.tx(p, held.qty * this.s.market.price[id]! * 0.95, 'invest', 'tx.forcedSale'); delete p.assets[id];
    }
    if (p.money < due) { due = Math.max(0, p.money); this.stat(p, 'happiness', -8); this.stat(p, 'stress', 14); this.bump(p, 'broke'); this.note(p, 'note.broke', 'bad'); }
    this.tx(p, -due, type, text, event);
  }
  salary(p: Player): number { const po = p.job && this.x.by.postings.get(p.job.posting); return po ? this.x.by.ladders.get(po.ladder)!.levels[p.job!.level]!.pay * po.pay * this.x.worlds.get(this.x.worldOf.get(po.loc)!)!.wage : 0; }
  creditLimit(p: Player): number { return Math.round(15000 + this.salary(p) * 3 + p.props.reduce((a, o) => a + this.propValue(o) * 0.4, 0)); }
  creditLeft(p: Player): number { return Math.max(0, this.creditLimit(p) - p.loan); }

  propValue(o: OwnedProp): number {
    const d = this.x.by.properties.get(o.id)!, w = this.x.worldOf.get(d.loc)!;
    return Math.round(d.price * (this.s.market.homes[w] ?? 1) * (1 + 0.16 * (o.quality - d.quality)));
  }
  bizValue(b: OwnedBiz): number { const d = this.x.by.businesses.get(b.id)!; return Math.round(this.price(b.world, d.capital) * (0.55 + 0.45 * (b.level - 1)) * (0.6 + b.rep / 125) + Math.max(0, b.profit)); }
  relicValue(id: string): number { const r = this.x.by.relics.get(id)!; return Math.round(r.value * this.x.worlds.get(r.world)!.cost); }
  assetsValue(p: Player): number { let v = 0; for (const id in p.assets) v += p.assets[id]!.qty * this.s.market.price[id]!; return v; }
  netWorth(p: Player): number {
    return Math.round(p.money + p.savings - p.loan + this.assetsValue(p) + p.props.reduce((a, o) => a + this.propValue(o), 0) + p.biz.reduce((a, b) => a + this.bizValue(b), 0) + p.relics.reduce((a, r) => a + this.relicValue(r) * 0.5, 0));
  }

  // ---- the player
  /** Joy is easy to find when life is grey and hard to add to when it is already bright. */
  stat(p: Player, k: Vital, v: number) { if (k === 'happiness' && v > 0 && p[k] > 55) v *= Math.max(0.2, 1 - (p[k] - 55) / 50); p[k] = Math.round(clamp(p[k] + v) * 10) / 10; }
  skill(p: Player, cat: Cat, v: number) { p.skills[cat] = Math.round(clamp(p.skills[cat] + v, 0, 10) * 100) / 100; }
  bestSkill(p: Player): Cat { return CATS.reduce((a, b) => (p.skills[b] > p.skills[a] ? b : a)); }
  bump(p: Player, key: string, n = 1) { p.count[key] = (p.count[key] ?? 0) + n; }
  buff(p: Player, b: BuffDef) { p.buffs = p.buffs.filter((o) => o.id !== b.id); p.buffs.push({ ...b, left: b.rounds } satisfies Buff); }
  drawCard(p: Player) {
    if (p.cards.length >= 5) return this.earn(p, this.price(p.world, 600), 'bonus', 'tx.cardFull');
    const options = this.x.c.cards.filter((k) => k.target === 'self' || this.s.config.pvp || (k.target === 'all' && this.s.config.mode === 'versus'));
    const card = this.weighted(options, (k) => k.weight);
    if (card) { p.cards.push(card.id); this.bump(p, 'cards'); this.log.push({ t: 'note', p: p.id, key: 'note.card', tone: 'good', params: { card: card.name } }); }
  }
  giveRelic(p: Player, world = p.world): string | null {
    const open = this.x.c.relics.filter((r) => r.world === world && !p.relics.includes(r.id));
    const r = this.weighted(open, (o) => [0, 10, 5, 2][o.rarity]!);
    if (!r) { this.earn(p, this.price(world, 6000), 'treasure'); return null; }
    p.relics.push(r.id); this.bump(p, 'relics');
    this.note(p, 'note.relic', 'good', { relic: r.name }, true); this.milestone(p, 'life.relic', { relic: r.name });
    return r.id;
  }
  meetSomeone(p: Player, gain: number) {
    const here = this.x.c.npcs.filter((n) => n.world === p.world);
    const n = this.pick(here); if (!n) return;
    this.affection(p, n.id, gain); this.note(p, 'note.met', 'good', { who: n.name });
  }
  affection(p: Player, npc: string, v: number) { const b = (p.bonds[npc] ??= { aff: 0, stage: 'friend', gifted: 0 }); b.aff = Math.round(clamp(b.aff + v) * 10) / 10; }
  partner(p: Player): string | undefined { return Object.keys(p.bonds).find((k) => p.bonds[k]!.stage !== 'friend'); }
  married(p: Player) { return Object.values(p.bonds).some((b) => b.stage === 'married'); }
  res(p: Player, k: Res, v: number) { p.res[k] = Math.max(0, Math.min(k === 'oxygen' ? 100 : 999, p.res[k] + v)); }
  findHidden(p: Player): boolean {
    const spot = this.world(p).locations.find((l) => l.hidden && !p.found.includes(l.id));
    if (!spot) return false;
    p.found.push(spot.id); this.bump(p, 'secret'); this.note(p, 'note.hidden', 'good', { place: spot.name }, true); this.milestone(p, 'life.hidden', { place: spot.name });
    return true;
  }
  loseJob(p: Player) { if (p.job) { p.job = null; this.note(p, 'note.lostJob', 'bad', undefined, true); this.milestone(p, 'life.lostJob'); } }
  promote(p: Player) {
    if (!p.job) return;
    const po = this.x.by.postings.get(p.job.posting)!, ladder = this.x.by.ladders.get(po.ladder)!;
    if (p.job.level >= ladder.levels.length - 1) return;
    p.job.level++; p.job.perf = 0; p.job.rounds = 0; p.jobs.push({ posting: po.id, level: p.job.level, round: this.s.round });
    this.bump(p, 'promo'); this.stat(p, 'happiness', 8);
    const title = ladder.levels[p.job.level]!.title;
    this.note(p, 'note.promoted', 'good', { title }, true); this.milestone(p, 'life.promoted', { title, at: po.employer });
  }

  /** Size of money in events: follows the world and grows with the player's own wealth, so events keep mattering. */
  scale(p: Player): number { return this.x.worlds.get(p.world)!.cost * (this.s.market.fx[p.world] ?? 1) * (1 + Math.min(3, Math.max(0, this.netWorth(p)) / 500_000)); }

  apply(p: Player, fx: Fx, scale = this.scale(p), event?: string) {
    if (fx.money) { const v = fx.money * scale; if (v > 0) this.earn(p, v, 'event', 'tx.event', event); else this.charge(p, v, 'event', 'tx.event', event); }
    if (fx.cashPct) { const v = (p.money * fx.cashPct) / 100; if (v > 0) this.earn(p, v, 'event', 'tx.event', event); else this.charge(p, v, 'event', 'tx.event', event); }
    if (fx.salary) { const v = Math.max(this.salary(p), 2500) * fx.salary; if (v > 0) this.earn(p, v, 'bonus', 'tx.bonus', event); else this.charge(p, v, 'event', 'tx.event', event); }
    for (const k of ['health', 'happiness', 'energy', 'stress', 'hygiene'] as const) if (fx[k]) this.stat(p, k, fx[k]);
    if (fx.intelligence) p.intelligence = clamp(p.intelligence + fx.intelligence);
    if (fx.social) p.social = clamp(p.social + fx.social);
    if (fx.xp) p.xp += fx.xp;
    if (fx.perf && p.job) p.job.perf = clamp(p.job.perf + fx.perf);
    if (fx.ap) p.ap = Math.max(0, p.ap + fx.ap);
    if (fx.apNext) p.apNext += fx.apNext;
    if (fx.reach) p.reach = Math.max(0, p.reach + fx.reach);
    if (fx.skill) { const [c, v] = fx.skill; this.skill(p, c === 'best' ? this.bestSkill(p) : c === 'job' ? this.jobCat(p) ?? this.bestSkill(p) : c, v); }
    for (let i = 0; i < (fx.card ?? 0); i++) this.drawCard(p);
    if (fx.item) p.items[fx.item] = (p.items[fx.item] ?? 0) + 1;
    if (fx.relic) this.giveRelic(p);
    if (fx.res) for (const k in fx.res) this.res(p, k as Res, fx.res[k as Res]!);
    for (const b of p.biz) { if (fx.bizRep) b.rep = clamp(b.rep + fx.bizRep); if (fx.bizSat) b.sat = clamp(b.sat + fx.bizSat); }
    if (fx.affection) { const who = this.partner(p) ?? Object.keys(p.bonds)[0]; if (who) this.affection(p, who, fx.affection); else if (fx.affection > 0) this.meetSomeone(p, fx.affection); }
    if (fx.bond) for (const pet of p.pets) pet.bond = clamp(pet.bond + fx.bond);
    if (fx.buff) this.buff(p, fx.buff);
    if (fx.market) for (const a of this.x.c.assets) if (a.tags.includes(fx.market[0])) this.s.market.price[a.id] = Math.max(1, this.s.market.price[a.id]! * (1 + fx.market[1] / 100));
    if (fx.cycle) { this.s.market.cycle = fx.cycle; this.s.market.cycleLeft = 3; }
    if (fx.loseJob) this.loseJob(p);
    if (fx.promote) this.promote(p);
    if (fx.discover) this.findHidden(p);
    if (fx.child) p.kids = Math.min(3, p.kids + 1);
    if (fx.study && p.study) p.study.left = Math.max(0, p.study.left - fx.study);
  }
  jobCat(p: Player): Cat | undefined { const po = p.job && this.x.by.postings.get(p.job.posting); return po ? this.x.by.ladders.get(po.ladder)!.cat : undefined; }
}
