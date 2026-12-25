import { reachable } from './board.ts';
import { clamp, type Ctx } from './ctx.ts';
import { checkGoals, claim, refreshQuests } from './quests.ts';
import { finish, score } from './score.ts';
import type { Player } from './types.ts';

export const BASE_AP = 6;

/** Rent, income and the wear of living: everything that happens to a player before their turn. */
export function upkeep(c: Ctx, p: Player) {
  const w = c.world(p), m = c.mods(p), pay = (base: number) => c.price(p.world, base);
  p.buffs = p.buffs.filter((b) => --b.left > 0);
  if (c.s.round > 1) {
    let rents = 0;
    for (const o of p.props) {
      const d = c.x.by.properties.get(o.id)!, world = c.x.worldOf.get(d.loc)!;
      c.charge(p, c.price(world, d.upkeep), 'upkeep');
      if (o.mode === 'let') rents += c.price(world, d.rent) * (1.2 + 0.12 * (o.quality - d.quality) + o.furniture.length * 0.03) * m.rentIncome;
    }
    if (rents) c.earnTaxed(p, rents, 'rentIncome');
    for (const b of p.biz) runBusiness(c, p, b);
    if (p.savings) { const gain = Math.round(p.savings * 0.035); p.savings += gain; c.note(p, 'note.interest', 'good', { n: gain }); }
    for (const id in p.assets) { const a = c.x.by.assets.get(id)!; if (a.dividend) c.earnTaxed(p, p.assets[id]!.qty * c.s.market.price[id]! * a.dividend, 'dividend'); }
    c.charge(p, pay(2300) * m.livingCost, 'living');
    if (p.kids) c.charge(p, pay(900) * p.kids * m.livingCost, 'family');
    if (p.pets.length) c.charge(p, pay(p.pets.reduce((a, o) => a + c.x.by.pets.get(o.id)!.food, 0)), 'pets');
    if (p.home && !p.home.owned) c.charge(p, c.price(c.x.worldOf.get(c.x.by.properties.get(p.home.id)!.loc)!, c.x.by.properties.get(p.home.id)!.rent), 'rent');
    if (!c.homeQuality(p)) c.charge(p, pay(1700) * m.livingCost, 'hostel');
    if (p.loan) c.charge(p, p.loan * 0.045, 'interest');

    const q = c.homeQuality(p), age = c.age(p);
    c.stat(p, 'energy', 16 + q * 4 + furniture(c, p, 'energy'));
    c.stat(p, 'hygiene', -14 + q + furniture(c, p, 'hygiene'));
    c.stat(p, 'stress', -4 - q + m.stressDrift + (p.loan > c.creditLimit(p) * 1.5 ? 4 : 0) + p.kids * 2 + furniture(c, p, 'stress'));
    const love = c.partner(p), warm = love ? p.bonds[love]!.aff / 100 : 0;
    c.stat(p, 'happiness', -11 + q * 1.3 + m.happyDrift + warm * (c.married(p) ? 7 : 4) + p.kids * 2 + p.pets.reduce((a, o) => a + (c.x.by.pets.get(o.id)!.happiness * o.bond) / 100, 0)
      + furniture(c, p, 'happiness') - (p.stress > 70 ? 7 : 0) - (p.job ? 0 : 2) - (p.health < 35 ? 4 : 0));
    c.stat(p, 'health', -2 - (age > 45 ? 2 : 0) - (age > 55 ? 2 : 0) - (p.hygiene < 25 ? 5 : 0) - (p.energy < 15 ? 5 : 0) - (p.stress > 85 ? 4 : 0));
    p.social = clamp(p.social - 0.5);
    for (const k in p.bonds) c.affection(p, k, p.bonds[k]!.stage === 'married' ? -3 : p.bonds[k]!.stage === 'dating' ? -4 : -2);
    for (const pet of p.pets) pet.bond = clamp(pet.bond - 9);
    if (p.job) p.job.rounds++;
    if (w.space) {
      c.res(p, 'oxygen', -25);
      if (p.res.oxygen <= 0) { c.stat(p, 'health', -28); c.stat(p, 'stress', 15); c.note(p, 'note.noOxygen', 'bad', undefined, true); }
      else if (p.res.oxygen <= 25) c.note(p, 'note.lowOxygen', 'bad');
    }
  }

  let ap = BASE_AP + m.ap + p.apNext + (c.homeQuality(p) >= 4 ? 1 : 0);
  p.apNext = 0;
  if (p.energy < 20) ap -= 2; else if (p.energy < 40) ap -= 1;
  if (p.health < 30) ap -= 1;
  if (p.stress >= 100) { ap -= 2; p.stress = 65; c.stat(p, 'health', -10); c.note(p, 'note.burnout', 'bad', undefined, true); c.milestone(p, 'life.burnout'); }
  if (p.health <= 0) { ap = Math.min(ap, 3); c.charge(p, pay(6000), 'medical'); p.health = 45; p.energy = Math.max(p.energy, 45); c.stat(p, 'happiness', -10); c.note(p, 'note.hospital', 'bad', undefined, true); c.milestone(p, 'life.hospital'); }
  p.ap = Math.max(2, Math.round(ap)); p.dice = null; p.reach = 0; p.moved = false; p.done = false; p.repeats = {}; p.plan = null;
  if (c.s.round % 3 === 1) c.drawCard(p);
  refreshQuests(c, p); checkGoals(c, p);
}
function furniture(c: Ctx, p: Player, k: 'energy' | 'happiness' | 'stress' | 'hygiene') { return c.homeQuality(p) ? (c.homeProp(p)?.furniture ?? []).reduce((a, f) => a + (c.x.by.furniture.get(f)![k] ?? 0), 0) : 0; }

/** What a business would make this round if luck were average. The screen shows it as a forecast. */
export function forecast(c: Ctx, p: Player, b: Player['biz'][number]): number {
  const d = c.x.by.businesses.get(b.id)!, m = c.mods(p), hands = Math.min(1.1, b.staff / (d.staff * b.level));
  const skill = 1 + p.skills[d.cat] * 0.025;
  const revenue = c.price(b.world, d.revenue) * 0.52 * b.level ** 0.9 * (0.35 + 0.65 * hands) * (0.4 + 0.6 * (b.sat / 100)) * (0.5 + 0.6 * (b.rep / 100)) * skill * c.cycleFactor() * m.biz;
  return Math.round(revenue - c.price(b.world, d.wage) * b.staff - c.price(b.world, d.capital) * 0.03 * b.level);
}
function runBusiness(c: Ctx, p: Player, b: Player['biz'][number]) {
  const d = c.x.by.businesses.get(b.id)!, m = c.mods(p);
  const luck = c.normal() * 0.14 * d.risk * m.bizRisk;
  let profit = Math.round(forecast(c, p, b) + c.price(b.world, d.revenue) * b.level * luck);
  if (c.rand() < 0.045 * d.risk * m.bizRisk) { profit -= Math.round(c.price(b.world, d.capital) * 0.18); b.rep = clamp(b.rep - 10); c.note(p, 'note.bizTrouble', 'bad', { biz: d.name }); }
  b.profit = profit; b.total += profit;
  if (profit > 0) c.earnTaxed(p, profit, 'business'); else c.charge(p, profit, 'business', 'tx.bizLoss');
  c.bump(p, 'bizProfit', profit);
  b.sat = clamp(b.sat - (b.managed ? 5 : 11) - (p.biz.length - 1) * 2.5 - (b.staff < d.staff * b.level * 0.7 ? 6 : 0));
  b.rep = clamp(b.rep + (b.sat > 65 ? 5 : b.sat < 40 ? -7 : 0));
  b.managed = false;
}

export function startTurn(c: Ctx, p: Player) { upkeep(c, p); c.log.push({ t: 'turn', p: p.id }); }

export function roll(c: Ctx, p: Player) {
  p.dice = [c.int(1, 6), c.int(1, 6)];
  p.reach = Math.max(1, p.dice[0] + p.dice[1] + Math.round(c.mods(p).reach));
  c.log.push({ t: 'dice', p: p.id, dice: p.dice, reach: p.reach });
}
/** In space a long hop burns fuel. Without fuel only short ones are possible. */
export const FREE_HOP = 5;
export function reachOf(c: Ctx, p: Player): number { return c.world(p).space && p.res.fuel < 1 ? Math.min(FREE_HOP, p.reach) : p.reach; }
export const options = (c: Ctx, p: Player) => reachable(c.board(p), p.node, p.dice && !p.moved ? reachOf(c, p) : 0, p.found);

export function endTurn(c: Ctx, p: Player) {
  for (const q of p.quests.filter((q) => q.done)) claim(c, p, q.id);
  p.done = true; checkGoals(c, p);
}

/** The next player, or the next round when everyone has had a turn. */
export function advance(c: Ctx) {
  const s = c.s;
  if (s.config.turns === 'simultaneous') return endRound(c);
  s.turn++;
  if (s.turn >= s.order.length) return endRound(c);
  startTurn(c, s.players[s.order[s.turn]!]!);
}

export function endRound(c: Ctx) {
  const s = c.s;
  market(c); calendar(c);
  if (s.team) teamRound(c);
  for (const p of c.players()) p.history.push({ round: s.round, money: p.money, net: c.netWorth(p), score: score(c, p).total, happiness: p.happiness });
  if (s.round >= s.config.rounds) {
    if (s.team) s.team.won = s.team.goals.every((g) => teamProgress(c, g).have >= teamProgress(c, g).need);
    s.phase = 'over'; s.result = finish(c); c.log.push({ t: 'over' });
    return;
  }
  s.round++; s.turn = 0;
  s.order.push(s.order.shift()!); // someone else goes first
  c.log.push({ t: 'round', round: s.round });
  beginRound(c);
}
export function beginRound(c: Ctx) {
  if (c.s.config.turns === 'simultaneous') { c.s.phase = 'planning'; for (const p of c.players()) { startTurn(c, p); roll(c, p); } }
  else { c.s.phase = 'turn'; startTurn(c, c.s.players[c.s.order[0]!]!); }
}

export function planMarket(c: Ctx) {
  const drift = { boom: 0.03, normal: 0, slump: -0.045 }[c.s.market.cycle];
  for (const a of c.x.c.assets) {
    // resources are pulled back to their usual price, shares wander
    const pull = a.kind === 'resource' ? Math.log(a.price / c.s.market.price[a.id]!) * 0.35 : 0;
    c.s.market.next[a.id] = Math.max(-0.6, a.drift + (a.kind === 'resource' ? 0 : drift) + pull + c.normal() * a.vol);
  }
}
function market(c: Ctx) {
  const m = c.s.market;
  for (const a of c.x.c.assets) {
    m.price[a.id] = Math.max(1, Math.round(m.price[a.id]! * (1 + m.next[a.id]!) * 100) / 100);
    m.past[a.id] = [...m.past[a.id]!, m.price[a.id]!].slice(-24);
  }
  if (--m.cycleLeft <= 0) {
    const was = m.cycle;
    m.cycle = c.weighted([['boom', was === 'boom' ? 0 : 3], ['normal', was === 'normal' ? 0 : 5], ['slump', was === 'slump' ? 0 : c.s.config.economy === 'hard' ? 4 : 2.2]] as const, (o) => o[1])![0];
    m.cycleLeft = c.int(3, 5);
    c.note(null, `note.cycle.${m.cycle}`, m.cycle === 'boom' ? 'good' : m.cycle === 'slump' ? 'bad' : 'info', undefined, true);
  }
  for (const w of c.x.c.worlds) {
    if (w.volatility) m.fx[w.id] = Math.round(clamp(m.fx[w.id]! + (1 - m.fx[w.id]!) * 0.2 + c.normal() * w.volatility, 0.75, 1.3) * 1000) / 1000;
    m.homes[w.id] = Math.round(clamp(m.homes[w.id]! * (1.014 + { boom: 0.02, normal: 0, slump: -0.03 }[m.cycle] + c.normal() * 0.015), 0.5, 4) * 1000) / 1000;
  }
  planMarket(c);
}

function calendar(c: Ctx) {
  const s = c.s;
  s.worldEvents = s.worldEvents.filter((e) => --e.left > 0);
  if (!s.config.worldEvents) return;
  const next = s.round + 1;
  for (const e of c.x.c.worldEvents) {
    const due = e.every ? next % e.every[0] === e.every[1] : c.rand() < (e.weight ?? 0);
    if (!due || s.worldEvents.some((o) => o.id === e.id)) continue;
    s.worldEvents.push({ id: e.id, world: e.world, left: e.rounds });
    const here = c.players().filter((p) => e.world === 'any' || p.world === e.world);
    if (here.length || e.world === 'any') c.log.push({ t: 'world', id: e.id, world: e.world });
    if (e.market) for (const a of c.x.c.assets) if (a.tags.includes(e.market[0])) s.market.price[a.id] = Math.max(1, s.market.price[a.id]! * (1 + e.market[1] / 100));
    if (e.fx) for (const p of here) if (e.good || !p.buffs.some((b) => b.shield)) c.apply(p, e.fx);
  }
}

// ---- co-op
export function teamProgress(c: Ctx, id: string): { have: number; need: number } {
  const g = c.x.by.teamGoals.get(id)!, all = c.players(), n = all.length * (c.s.config.rounds / 20);
  const sum = g.goal.sum, have = sum === 'fund' ? c.s.team!.fund : all.reduce((a, p) => a + (sum === 'netWorth' ? c.netWorth(p) : sum === 'relics' ? p.relics.length : sum === 'worlds' ? new Set(p.visited.map((v) => c.x.worldOf.get(v))).size : p.count[sum] ?? 0), 0);
  return { have: Math.max(0, have), need: Math.max(1, Math.round(g.goal.per * n)) };
}
function teamRound(c: Ctx) {
  const t = c.s.team!, all = c.players();
  if (t.crisis) {
    const d = c.x.by.crises.get(t.crisis.id)!;
    if (t.crisis.got >= t.crisis.need) { for (const p of all) c.apply(p, d.win); c.note(null, 'note.crisisWon', 'good', { crisis: d.title }, true); t.crisis = null; }
    else if (--t.crisis.left <= 0) { for (const p of all) c.apply(p, d.fail); c.note(null, 'note.crisisLost', 'bad', { crisis: d.title }, true); t.crisis = null; }
  } else if (c.s.round % 4 === 3) {
    const d = c.pick(c.x.c.crises)!;
    t.crisis = { id: d.id, need: Math.round(d.per * all.length * (1 + c.s.round / 12)), got: 0, left: 2 };
    c.note(null, 'note.crisis', 'bad', { crisis: d.title, n: t.crisis.need }, true);
  }
}
