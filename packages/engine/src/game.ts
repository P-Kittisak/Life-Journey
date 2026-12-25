import { check, jobCheck, perform, workPay } from './actions.ts';
import { decide } from './ai.ts';
import { type Board, type Index, indexContent } from './board.ts';
import { clamp, Ctx, roleLevel, ROLE_STEPS } from './ctx.ts';
import { choiceCost, choiceOpen, odds, skilled } from './events.ts';
import { checkGoals, progress } from './quests.ts';
import { advance, beginRound, endRound, endTurn, forecast, options, planMarket, reachOf, teamProgress } from './rounds.ts';
import { score, scoreCap } from './score.ts';
import type { Action, Applied, Cat, Check, Choice, Content, GameConfig, GameState, OwnedBiz, Player, PlayerSetup, Res, ScorePart } from './types.ts';
import { CATS, RES } from './types.ts';

export const DEFAULT_CONFIG: GameConfig = { mode: 'versus', turns: 'turn', rounds: 20, money: 20000, startWorld: 'thailand', events: 'normal', pvp: true, economy: 'normal', worldEvents: true, aiLevel: 'normal', planSeconds: 90 };
export const ROUND_CHOICES = [10, 20, 30, 40, 50];
/** Actions a player may take while others are still planning: they only touch that player's own papers. */
export const PAPER = new Set<Action['type']>(['trade', 'save', 'borrow', 'repay', 'claim', 'use', 'homeMode', 'staff', 'furnish']);
const STEPS_PER_TURN = 60;

export class Engine {
  readonly x: Index;
  constructor(content: Content) { this.x = indexContent(content); }
  get content() { return this.x.c; }
  board(world: string): Board { return this.x.boards.get(world)!; }

  create(id: string, seed: number, config: GameConfig, setups: PlayerSetup[]): Applied {
    const market = { price: {}, past: {}, next: {}, cycle: 'normal', cycleLeft: 4, fx: {}, homes: {} } as GameState['market'];
    for (const a of this.x.c.assets) { market.price[a.id] = a.price; market.past[a.id] = [a.price]; }
    for (const w of this.x.c.worlds) { market.fx[w.id] = 1; market.homes[w.id] = 1; }
    const s: GameState = {
      id, content: this.x.c.version, config, rng: seed | 0, phase: 'turn', round: 1, order: setups.map((p) => p.id), turn: 0, players: {}, market, worldEvents: [],
      team: config.mode === 'coop' ? { fund: 0, goals: [], crisis: null, won: null } : null, seq: 0, ledger: [], result: null,
    };
    for (const u of setups) s.players[u.id] = this.newPlayer(u, config);
    const c = new Ctx(s, this.x);
    planMarket(c);
    if (s.team) { const pool = this.x.c.teamGoals.map((g) => g.id); while (s.team.goals.length < 3 && pool.length) s.team.goals.push(pool.splice(c.int(0, pool.length - 1), 1)[0]!); }
    for (const p of c.players()) { p.cards = []; c.milestone(p, 'life.start', { world: c.world(p).name }); }
    c.log.push({ t: 'round', round: 1 });
    beginRound(c);
    return { state: s, log: c.log };
  }

  private newPlayer(u: PlayerSetup, config: GameConfig): Player {
    const bg = this.x.by.backgrounds.get(u.background)!, world = this.x.worlds.get(config.startWorld)!, start = world.locations[0]!.id, age = clamp(Math.round(u.age ?? bg.age), 18, 45);
    return {
      id: u.id, name: u.name, kind: u.kind, away: false, personality: u.personality ?? this.x.by.roles.get(u.role)!.personality, level: u.level ?? config.aiLevel, look: u.look, role: u.role, background: u.background, startAge: age,
      world: world.id, node: start, money: config.money + bg.money, savings: 0, loan: 0, health: 85, happiness: 65, energy: 85, stress: 20, hygiene: 85, intelligence: bg.int, social: bg.soc, xp: (age - 18) * 2, edu: bg.edu,
      skills: Object.fromEntries(CATS.map((k) => [k, bg.skills[k] ?? 0])) as Record<Cat, number>, courses: [], study: null, job: null, jobs: [], home: null, props: [], biz: [], assets: {}, bonds: {}, kids: 0, pets: [],
      items: bg.item ? { [bg.item]: 1 } : {}, vehicle: null, relics: [], cards: [], quests: [], doneQuests: [], achievements: [], count: {}, worlds: [...new Set(this.x.c.worlds.filter((w) => !w.unlock || w.id === world.id).map((w) => w.id))],
      found: [], visited: [start], res: Object.fromEntries(RES.map((k) => [k, k === 'oxygen' ? 100 : world.space && k !== 'shards' ? 2 : 0])) as Record<Res, number>, pending: [], buffs: [], seenEvents: [], roleXp: 0, abilityReady: 1,
      ap: 0, apNext: 0, dice: null, reach: 0, moved: false, done: false, repeats: {}, plan: null, milestones: [], history: [],
    };
  }

  /** Does everything that an action names exist? Plans are carried out later, so a wrong name in one would hit everybody. */
  private known(s: GameState, a: Action): boolean {
    const { by, worlds, worldOf } = this.x, has = (m: Map<string, unknown>, k: unknown) => typeof k === 'string' && m.has(k), player = (k: unknown) => typeof k === 'string' && Object.hasOwn(s.players, k);
    switch (a.type) {
      case 'move': case 'express': return has(worldOf, a.to);
      case 'plan': return (a.to === null || has(worldOf, a.to)) && Array.isArray(a.acts) && a.acts.every((k) => k.type !== 'plan' && this.known(s, k));
      case 'apply': return has(by.postings, a.posting) && Number.isInteger(a.level);
      case 'enroll': return has(by.courses, a.course);
      case 'buy': case 'use': return has(by.items, a.item);
      case 'gift': return has(by.items, a.item) && has(by.npcs, a.npc);
      case 'furnish': return has(by.furniture, a.item);
      case 'sellRelic': return has(by.relics, a.relic);
      case 'rentHome': case 'buyHome': return has(by.properties, a.prop);
      case 'openBiz': return has(by.businesses, a.biz);
      case 'trade': return has(by.assets, a.asset) && Number.isInteger(a.qty);
      case 'meet': case 'date': case 'propose': return has(by.npcs, a.npc);
      case 'hangout': case 'give': case 'challenge': return player(a.player);
      case 'adopt': return has(by.pets, a.pet);
      case 'travel': return has(worlds, a.world);
      case 'card': return has(by.cards, a.card) && (a.target === undefined || player(a.target));
      case 'claim': return has(by.quests, a.quest);
      default: return true;
    }
  }

  /** The only way a game changes. The given state is left as it was. */
  apply(state: GameState, pid: string, a: Action): Applied {
    const fail = (key: string, params?: Check['params']): Applied => ({ state, log: [], error: { key, ...(params && { params }) } });
    const p0 = state.players[pid];
    if (!p0) return fail('why.unknown');
    if (state.phase === 'over') return fail('why.over');
    if (!this.known(state, a)) return fail('why.unknown');
    const c = new Ctx(structuredClone(state), this.x), s = c.s, p = s.players[pid]!;
    const ok = (): Applied => { for (const q of c.players()) checkGoals(c, q); return { state: s, log: c.log }; };

    if (a.type === 'away') { p.away = a.away; if (s.phase === 'planning') this.tryResolve(c); else if (s.phase === 'reacting') this.settle(c); return ok(); }
    if (a.type === 'timeout') return this.timeout(c, p) ? ok() : fail('why.notTurn');

    if (s.phase === 'planning') {
      if (a.type === 'plan') {
        if (p.plan) return fail('why.planned');
        if (!Array.isArray(a.acts) || a.acts.length > 20) return fail('why.unknown');
        p.plan = { to: a.to, acts: a.acts.filter((k) => !['roll', 'move', 'plan', 'timeout', 'away', 'end', 'choose'].includes(k.type)) };
        this.tryResolve(c); return ok();
      }
      if (!PAPER.has(a.type) || p.plan) return fail('why.planning');
      const k = perform(c, p, a); return k.ok ? ok() : fail(k.why!, k.params);
    }
    if (s.phase === 'reacting') {
      if (a.type !== 'choose') return fail('why.reacting');
      const k = perform(c, p, a); if (!k.ok) return fail(k.why!, k.params);
      this.settle(c); return ok();
    }
    if (s.order[s.turn] !== pid) return fail('why.notTurn');
    if (p.pending.length && a.type !== 'choose') return fail('why.pending');
    if (a.type === 'end') { endTurn(c, p); advance(c); return ok(); }
    const k = perform(c, p, a);
    return k.ok ? ok() : fail(k.why!, k.params);
  }

  /** Time is up: whatever is still open is settled in the plainest way. */
  private timeout(c: Ctx, p: Player): boolean {
    const s = c.s;
    if (s.phase === 'turn') { if (s.order[s.turn] !== p.id) return false; this.answerAll(c, p); endTurn(c, p); advance(c); return true; }
    if (s.phase === 'planning') { if (p.plan) return false; p.plan = { to: null, acts: [] }; this.tryResolve(c); return true; }
    if (!p.pending.length) return false;
    this.answerAll(c, p); this.settle(c); return true;
  }
  private answerAll(c: Ctx, p: Player) {
    for (let i = 0; p.pending.length && i < 12; i++) {
      const e = p.pending[0]!, choices = e.kind === 'event' ? this.x.by.events.get(e.id)!.choices : null;
      const n = choices ? choices.findLastIndex((ch) => choiceOpen(c, p, ch, e.scale)) : 0;
      if (!perform(c, p, { type: 'choose', choice: Math.max(0, n) }).ok) p.pending.shift();
    }
  }
  private auto = (p: Player) => p.kind === 'ai' || p.away;

  /** Simultaneous mode: once every person has a plan, all plans happen in turn order. */
  private tryResolve(c: Ctx) {
    if (c.players().some((p) => !this.auto(p) && !p.plan)) return;
    for (const p of c.players()) {
      c.log.push({ t: 'turn', p: p.id });
      if (this.auto(p)) { this.autoplay(c, p); continue; }
      const plan = p.plan!;
      if (plan.to && plan.to !== p.node) this.planned(c, p, { type: 'move', to: plan.to });
      for (const a of plan.acts) this.planned(c, p, a);
    }
    c.s.phase = 'reacting';
    this.settle(c);
  }
  private planned(c: Ctx, p: Player, a: Action) {
    const k = perform(c, p, a);
    if (!k.ok) c.note(p, 'note.skipped', 'bad', { action: `act.${a.type}`, why: k.why! });
  }
  private autoplay(c: Ctx, p: Player) {
    for (let i = 0; i < STEPS_PER_TURN; i++) { const a = decide(c, p); if (a.type === 'end' || !perform(c, p, a).ok) break; }
  }
  private settle(c: Ctx) {
    for (const p of c.players()) if (this.auto(p)) for (let i = 0; p.pending.length && i < 12; i++) if (!perform(c, p, decide(c, p)).ok) p.pending.shift();
    if (c.players().some((p) => p.pending.length)) return;
    for (const p of c.players()) endTurn(c, p);
    endRound(c);
  }

  // ---- questions a screen or a computer player may ask. None of them changes the state.
  private ask<T>(s: GameState, f: (c: Ctx) => T): T { return f(new Ctx(s, this.x)); }
  /** What a computer player would do now. The same state always gives the same answer. */
  suggest(s: GameState, pid: string): Action { const copy = structuredClone(s); return this.ask(copy, (c) => decide(c, copy.players[pid]!)); }
  check(s: GameState, pid: string, a: Action): Check { return this.ask(s, (c) => check(c, s.players[pid]!, a)); }
  destinations(s: GameState, pid: string) { return this.ask(s, (c) => options(c, s.players[pid]!)); }
  score(s: GameState, pid: string) { return this.ask(s, (c) => score(c, s.players[pid]!)); }
  scoreCap(k: ScorePart) { return scoreCap(k); }
  netWorth(s: GameState, pid: string) { return this.ask(s, (c) => c.netWorth(s.players[pid]!)); }
  age(s: GameState, pid: string) { return this.ask(s, (c) => c.age(s.players[pid]!)); }
  price(s: GameState, world: string, base: number) { return this.ask(s, (c) => c.price(world, base)); }
  workPay(s: GameState, pid: string) { return s.players[pid]!.job ? this.ask(s, (c) => Math.round(workPay(c, s.players[pid]!))) : 0; }
  jobPay(s: GameState, posting: string, level: number) { const po = this.x.by.postings.get(posting)!; return this.ask(s, (c) => Math.round(c.wage(this.x.worldOf.get(po.loc)!, this.x.by.ladders.get(po.ladder)!.levels[level]!.pay * po.pay))); }
  jobCheck(s: GameState, pid: string, posting: string, level: number) { return this.ask(s, (c) => jobCheck(c, s.players[pid]!, this.x.by.postings.get(posting)!, level)); }
  forecast(s: GameState, pid: string, b: OwnedBiz) { return this.ask(s, (c) => forecast(c, s.players[pid]!, b)); }
  propValue(s: GameState, uid: string, pid: string) { return this.ask(s, (c) => c.propValue(s.players[pid]!.props.find((o) => o.uid === uid)!)); }
  bizValue(s: GameState, b: OwnedBiz) { return this.ask(s, (c) => c.bizValue(b)); }
  credit(s: GameState, pid: string) { return this.ask(s, (c) => c.creditLeft(s.players[pid]!)); }
  choice(s: GameState, pid: string, ch: Choice, scale: number) { return this.ask(s, (c) => { const p = s.players[pid]!; return { open: choiceOpen(c, p, ch, scale), cost: choiceCost(ch, scale), odds: odds(c, p, ch), skilled: skilled(p, ch) }; }); }
  questProgress(s: GameState, pid: string, q: { id: string; base: number }) { return this.ask(s, (c) => progress(c, s.players[pid]!, this.x.by.quests.get(q.id)!, q.base)); }
  teamGoal(s: GameState, id: string) { return this.ask(s, (c) => teamProgress(c, id)); }
  homeQuality(s: GameState, pid: string) { return this.ask(s, (c) => c.homeQuality(s.players[pid]!)); }
  mods(s: GameState, pid: string) { return this.ask(s, (c) => c.mods(s.players[pid]!)); }
  reach(s: GameState, pid: string) { return this.ask(s, (c) => reachOf(c, s.players[pid]!)); }
  role(p: Player) { const level = roleLevel(p); return { level, xp: p.roleXp, next: ROLE_STEPS[level] ?? null }; }

  /** The game as one player may see it: no dice seed, no coming prices, no foreign cards or plans. */
  view(state: GameState, pid: string | null): GameState {
    const s = structuredClone(state), me = pid ? s.players[pid] : undefined;
    s.rng = 0;
    if (!me?.buffs.some((b) => b.forecast)) for (const k in s.market.next) s.market.next[k] = 0;
    s.ledger = s.ledger.filter((t) => t.player === pid).slice(-60);
    for (const p of Object.values(s.players)) if (p.id !== pid) {
      p.cards = p.cards.map(() => 'hidden'); if (p.plan) p.plan = { to: null, acts: [] };
      p.seenEvents = []; p.assets = {}; p.repeats = {};
    }
    return s;
  }
}
