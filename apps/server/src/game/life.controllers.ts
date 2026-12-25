import type { Action, Player } from '@lj/engine';
import { Controller, Get, Inject, Injectable, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Fail } from '../common/errors.ts';
import { Me, Route, ZBody, ZQuery } from '../common/http.ts';
import { Prismas } from '../common/prisma.ts';
import { engine } from '../content/engine.ts';
import { GameService } from './game.service.ts';
import { ActionIn, StepOut } from './schemas.ts';

// Parts of a life, for programs that do not want the whole game. Changes go through the same rules as everything else.
const Which = z.object({ gameId: z.uuid().optional().describe('Leave out for the game I am in now') });
/** `id` makes a repeated request harmless, like in /games/:id/actions. */
const Doing = Which.extend({ id: z.uuid().optional() });

@Injectable()
export class Lives {
  constructor(@Inject(GameService) private readonly games: GameService, @Inject(Prismas) readonly db: Prismas) {}
  async game(me: string, gameId?: string) { const id = gameId ?? (await this.games.active(me)); if (!id) throw new Fail('notFound'); return id; }
  async mine(me: string, gameId?: string) { const { g, step } = await this.games.view(me, await this.game(me, gameId)); if (!step) throw new Fail('notFound'); const row = g.players.find((p) => p.userId === me)!; return { state: step.state, player: step.state.players[row.pid]!, row }; }
  async act(me: string, b: { gameId?: string | undefined; id?: string | undefined }, a: unknown) { const action = ActionIn.safeParse(a); if (!action.success) throw new Fail('invalid'); return this.games.act(me, await this.game(me, b.gameId), b.id ?? randomUUID(), action.data as Action); }
}

const Careers = z.object({ careers: z.array(z.object({ id: z.string(), ladder: z.string(), category: z.string(), employer: z.string(), location: z.string(), pay: z.number(), partTime: z.boolean(), levels: z.array(z.object({ level: z.number(), title: z.string(), pay: z.number(), education: z.number(), skill: z.number(), stress: z.number() })) })) });
const MyCareer = z.object({ job: z.object({ posting: z.string(), level: z.number(), perf: z.number(), rounds: z.number() }).nullable(), pay: z.number(), past: z.array(z.object({ posting: z.string(), level: z.number(), round: z.number() })), skills: z.record(z.string(), z.number()), education: z.number() });
const ApplyIn = Doing.extend({ posting: z.string().min(1).max(60), level: z.number().int().min(0).max(20).default(0) });
@ApiTags('careers') @Controller('careers')
export class CareersController {
  constructor(@Inject(Lives) private readonly lives: Lives) {}
  @Get() @Route('Every place that hires, with its career ladder. Texts are translation keys.', { reply: Careers, open: true })
  async all(): Promise<z.infer<typeof Careers>> {
    const [jobs, levels] = await Promise.all([this.lives.db.job.findMany({ include: { location: true }, orderBy: { key: 'asc' } }), this.lives.db.careerLevel.findMany({ orderBy: { level: 'asc' } })]);
    return { careers: jobs.map((j) => { const ladder = levels.filter((l) => l.ladder === j.ladder); return { id: j.key, ladder: j.ladder, category: ladder[0]?.category ?? '', employer: j.employerKey, location: j.location.key, pay: j.pay, partTime: j.partTime, levels: ladder.map((l) => ({ level: l.level, title: l.titleKey, pay: l.pay, education: l.education, skill: l.skill, stress: l.stress })) }; }) };
  }
  @Get('me') @Route('My job and what I can do', { query: Which, reply: MyCareer })
  async me(@Me() me: string, @ZQuery(Which) q: z.infer<typeof Which>): Promise<z.infer<typeof MyCareer>> { const { state, player: p } = await this.lives.mine(me, q.gameId); return { job: p.job, pay: engine.workPay(state, p.id), past: p.jobs, skills: p.skills, education: p.edu }; }
  @Post('apply') @Route('Apply for a job', { body: ApplyIn, reply: StepOut })
  apply(@Me() me: string, @ZBody(ApplyIn) b: z.infer<typeof ApplyIn>) { return this.lives.act(me, b, { type: 'apply', posting: b.posting, level: b.level }); }
}

const Wallet = z.object({ cash: z.number(), savings: z.number(), loan: z.number(), creditLeft: z.number(), netWorth: z.number(), assets: z.record(z.string(), z.object({ qty: z.number(), cost: z.number() })) });
const Page = Which.extend({ before: z.string().max(12).optional().describe('`next` of the last page'), limit: z.coerce.number().int().min(1).max(100).default(50) });
const Entries = z.object({ transactions: z.array(z.object({ id: z.uuid(), type: z.string(), amount: z.number(), local: z.number(), currency: z.string(), balance: z.number(), text: z.string(), round: z.number(), at: z.string() })), next: z.string().nullable() });
const MoneyIn = z.discriminatedUnion('type', [z.object({ type: z.literal('trade'), asset: z.string().max(60), qty: z.number().int() }), z.object({ type: z.enum(['save', 'borrow', 'repay', 'fund']), amount: z.number().int() })]);
const TransactIn = Doing.extend({ do: MoneyIn });
@ApiTags('economy') @Controller('economy')
export class EconomyController {
  constructor(@Inject(Lives) private readonly lives: Lives) {}
  @Get('wallet') @Route('What I have', { query: Which, reply: Wallet })
  async wallet(@Me() me: string, @ZQuery(Which) q: z.infer<typeof Which>): Promise<z.infer<typeof Wallet>> { const { state: s, player: p } = await this.lives.mine(me, q.gameId); return { cash: p.money, savings: p.savings, loan: p.loan, creditLeft: engine.credit(s, p.id), netWorth: engine.netWorth(s, p.id), assets: p.assets }; }
  @Get('transactions') @Route('Every change of my money, newest first', { query: Page, reply: Entries })
  async entries(@Me() me: string, @ZQuery(Page) q: z.infer<typeof Page>): Promise<z.infer<typeof Entries>> {
    const { row } = await this.lives.mine(me, q.gameId), before = q.before ? new Date(Number.parseInt(q.before, 36)) : undefined; if (before && Number.isNaN(before.getTime())) throw new Fail('invalid');
    const list = await this.lives.db.transaction.findMany({ where: { playerId: row.id, ...(before && { createdAt: { lt: before } }) }, orderBy: [{ createdAt: 'desc' }, { key: 'desc' }], take: q.limit, include: { currency: true } });
    // entries of one step share a moment: a page never ends in the middle of one
    const last = list.at(-1), more = last && list.length === q.limit ? await this.lives.db.transaction.findMany({ where: { playerId: row.id, createdAt: last.createdAt, id: { notIn: list.map((t) => t.id) } }, include: { currency: true } }) : [];
    const all = [...list, ...more];
    return { transactions: all.map((t) => ({ id: t.id, type: t.type, amount: Number(t.amount), local: t.local, currency: t.currency.code, balance: Number(t.balance), text: t.textKey, round: t.round, at: t.createdAt.toISOString() })), next: list.length === q.limit ? last!.createdAt.getTime().toString(36) : null };
  }
  @Post('transactions') @Route('Trade, save, borrow or pay back', { body: TransactIn, reply: StepOut })
  transact(@Me() me: string, @ZBody(TransactIn) b: z.infer<typeof TransactIn>) { return this.lives.act(me, b, b.do); }
}

const Goal = z.any(), QuestOut = z.object({ id: z.string(), kind: z.string(), title: z.string(), world: z.string().nullable(), goal: Goal, reward: z.any() });
const Quests = z.object({ quests: z.array(QuestOut) }), MyQuests = z.object({ active: z.array(z.object({ id: z.string(), title: z.string(), progress: z.number(), needed: z.number(), done: z.boolean() })), claimed: z.array(z.string()) });
@ApiTags('quests') @Controller('quests')
export class QuestsController {
  constructor(@Inject(Lives) private readonly lives: Lives) {}
  @Get() @Route('Every quest there is', { reply: Quests, open: true })
  async all(): Promise<z.infer<typeof Quests>> { return { quests: (await this.lives.db.quest.findMany({ where: { kind: { not: 'hidden' } }, orderBy: { key: 'asc' } })).map((q) => ({ id: q.key, kind: q.kind, title: q.titleKey, world: q.world, goal: q.goal, reward: q.reward })) }; }
  @Get('me') @Route('My quests and how far they are', { query: Which, reply: MyQuests })
  async me(@Me() me: string, @ZQuery(Which) q: z.infer<typeof Which>): Promise<z.infer<typeof MyQuests>> { const { state, player: p } = await this.lives.mine(me, q.gameId); return { active: p.quests.map((a) => { const d = engine.x.by.quests.get(a.id)!; return { id: a.id, title: d.title, progress: a.done ? d.goal.n : engine.questProgress(state, p.id, a), needed: d.goal.n, done: a.done }; }), claimed: p.doneQuests }; }
  @Post(':id/claim') @Route('Take the reward of a finished quest', { body: Doing, reply: StepOut })
  claim(@Me() me: string, @Param('id') quest: string, @ZBody(Doing) b: z.infer<typeof Doing>) { return this.lives.act(me, b, { type: 'claim', quest }); }
}

const Bag = z.object({ items: z.record(z.string(), z.number()), vehicle: z.string().nullable(), relics: z.array(z.string()), cards: z.array(z.string()) }), ItemIn = Doing.extend({ item: z.string().min(1).max(60) });
const bag = (p: Player): z.infer<typeof Bag> => ({ items: p.items, vehicle: p.vehicle, relics: p.relics, cards: p.cards });
@ApiTags('inventory') @Controller('inventory')
export class InventoryController {
  constructor(@Inject(Lives) private readonly lives: Lives) {}
  @Get() @Route('What I carry', { query: Which, reply: Bag })
  async mine(@Me() me: string, @ZQuery(Which) q: z.infer<typeof Which>) { return bag((await this.lives.mine(me, q.gameId)).player); }
  @Post('purchase') @Route('Buy a thing where I am', { body: ItemIn, reply: StepOut })
  buy(@Me() me: string, @ZBody(ItemIn) b: z.infer<typeof ItemIn>) { return this.lives.act(me, b, { type: 'buy', item: b.item }); }
  @Post('use') @Route('Use a thing I have', { body: ItemIn, reply: StepOut })
  use(@Me() me: string, @ZBody(ItemIn) b: z.infer<typeof ItemIn>) { return this.lives.act(me, b, { type: 'use', item: b.item }); }
}
