import type { GameState, LogEntry, Player } from '@lj/engine';
import type { Prisma } from '@prisma/client';
import type { Db } from '../common/prisma.ts';
import { engine } from '../content/engine.ts';
import { uid } from '../content/seed.ts';

type Seats = Map<string, string>; // player id in the game -> row id
const big = (n: number) => BigInt(Math.round(n)), json = (v: unknown) => v as Prisma.InputJsonValue;

/** Writes down what just happened: money, trades, turns and story. This is history, so rows are only ever added. */
export async function record(db: Db, before: GameState, s: GameState, log: LogEntry[], seats: Seats, version: number) {
  const gameId = s.id, seat = (p: string) => seats.get(p)!;
  const tx = log.filter((e) => e.t === 'tx').map(({ tx }) => ({ gameId, playerId: seat(tx.player), currencyId: uid('currency', tx.currency), key: tx.id.slice(gameId.length + 1), type: tx.type, amount: big(tx.amount), local: tx.local, balance: big(tx.balance), textKey: tx.text, round: tx.round, event: tx.event ?? null }));
  if (tx.length) await db.transaction.createMany({ data: tx, skipDuplicates: true });
  const trades = s.order.flatMap((id) => { const a = before.players[id]!.assets, b = s.players[id]!.assets; return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => { const quantity = (b[k]?.qty ?? 0) - (a[k]?.qty ?? 0); return quantity ? [{ playerId: seat(id), assetId: uid('asset', k), quantity, price: before.market.price[k]!, round: before.round }] : []; }); });
  if (trades.length) await db.investmentTransaction.createMany({ data: trades });
  let round = before.round; const turns: Prisma.GameTurnCreateManyInput[] = [], events: Prisma.GameEventCreateManyInput[] = [], times = new Map<string, number>();
  for (const e of log) {
    if (e.t === 'round') round = e.round;
    else if (e.t === 'turn') turns.push({ gameId, playerId: seat(e.p), round, version });
    else if (e.t === 'event') events.push({ gameId, playerId: seat(e.p), round, kind: 'event', key: e.event });
    else if (e.t === 'outcome') events.push({ gameId, playerId: seat(e.p), round, kind: 'outcome', key: e.event, data: { text: e.text } });
    else if (e.t === 'world') events.push({ gameId, round, kind: 'world', key: e.id, data: { world: e.world } });
    else if (e.t === 'over') events.push({ gameId, round, kind: 'over', key: 'over', data: json(s.result) });
    else if (e.t === 'did' && (e.action === 'hangout' || e.action === 'give')) { const to = s.order.find((id) => id !== e.p && s.players[id]!.name === e.params?.who); if (to) times.set(`${e.p} ${to}`, (times.get(`${e.p} ${to}`) ?? 0) + 1); }
  }
  if (turns.length) await db.gameTurn.createMany({ data: turns });
  if (events.length) await db.gameEvent.createMany({ data: events });
  for (const [pair, n] of times) { const [a, b] = pair.split(' ') as [string, string], key = { playerId: seat(a), friendId: seat(b) }; await db.friendship.upsert({ where: { playerId_friendId: key }, create: { ...key, times: n }, update: { times: { increment: n } } }); }
}

/** Copies each life into its tables, at the end of every round, so that it can be queried without reading game states. */
export async function project(db: Db, s: GameState, seats: Seats) { for (const id of s.order) await life(db, s, s.players[id]!, seats.get(id)!); }

async function life(db: Db, s: GameState, p: Player, playerId: string) {
  const world = engine.x.worlds.get(p.world)!, currencyId = uid('currency', world.currency.code), mine = { where: { playerId } };
  const wallet = { currencyId, balance: big(p.money), savings: big(p.savings) };
  await db.playerWallet.upsert({ ...mine, create: { playerId, ...wallet }, update: wallet });
  if (p.loan > 0) await db.loan.upsert({ ...mine, create: { playerId, balance: big(p.loan) }, update: { balance: big(p.loan) } }); else await db.loan.deleteMany(mine);
  const c = await db.character.update({ ...mine, data: { worldId: uid('world', p.world), node: p.node } }), characterId = c.id;
  const stats = { health: p.health, happiness: p.happiness, energy: p.energy, stress: p.stress, hygiene: p.hygiene, intelligence: p.intelligence, social: p.social, xp: p.xp };
  await db.characterStats.upsert({ where: { characterId }, create: { characterId, ...stats }, update: stats });
  await db.characterSkill.deleteMany({ where: { characterId } });
  await db.characterSkill.createMany({ data: Object.entries(p.skills).map(([skill, level]) => ({ characterId, skill, level })) });
  const count = (kind: string, list: string[]) => [...new Set(list)].map((item) => ({ characterId, kind, item, quantity: list.filter((x) => x === item).length }));
  const bag = [...Object.entries(p.items).filter(([, n]) => n > 0).map(([item, quantity]) => ({ characterId, kind: 'item', item, quantity })), ...count('relic', p.relics), ...count('card', p.cards)];
  await db.characterInventory.deleteMany({ where: { characterId } }); if (bag.length) await db.characterInventory.createMany({ data: bag });

  await db.playerCareer.deleteMany(mine);
  const jobs = [...p.jobs.map((j) => ({ playerId, jobId: uid('job', j.posting), level: j.level, performance: 0, startRound: j.round, current: false })), ...(p.job ? [{ playerId, jobId: uid('job', p.job.posting), level: p.job.level, performance: p.job.perf, startRound: Math.max(1, s.round - p.job.rounds), current: true }] : [])];
  if (jobs.length) await db.playerCareer.createMany({ data: jobs });
  await db.playerEducation.deleteMany(mine);
  const study = [...new Set(p.courses)].filter((k) => k !== p.study?.course).map((k) => ({ playerId, programId: uid('course', k), left: 0, done: true })), now = p.study ? [{ playerId, programId: uid('course', p.study.course), left: p.study.left, done: false }] : [];
  if (study.length + now.length) await db.playerEducation.createMany({ data: [...study, ...now] });

  await db.playerProperty.deleteMany(mine);
  for (const o of p.props) await db.playerProperty.create({ data: { playerId, propertyId: uid('property', o.id), uid: o.uid, mode: o.mode, quality: Math.round(o.quality), paid: big(o.paid), furniture: { create: o.furniture.map((f) => ({ furnitureId: uid('furniture', f) })) } } });
  await db.business.deleteMany({ where: { playerId, uid: { notIn: p.biz.map((b) => b.uid) } } });
  for (const b of p.biz) {
    const d = { kind: b.id, location: b.loc, level: b.level, reputation: b.rep, satisfaction: b.sat, totalProfit: big(b.total) };
    const row = await db.business.upsert({ where: { playerId_uid: { playerId, uid: b.uid } }, create: { playerId, uid: b.uid, ...d }, update: d }), wage = engine.price(s, b.world, engine.x.by.businesses.get(b.id)!.wage);
    await db.businessEmployee.deleteMany({ where: { businessId: row.id } }); if (b.staff) await db.businessEmployee.createMany({ data: Array.from({ length: b.staff }, (_, post) => ({ businessId: row.id, post, wage })) });
    if (s.round > 1) await db.businessTransaction.createMany({ data: [{ businessId: row.id, round: s.phase === 'over' ? s.round : s.round - 1, profit: big(b.profit) }], skipDuplicates: true });
  }
  await db.relationship.deleteMany(mine); const bonds = Object.entries(p.bonds).map(([npc, b]) => ({ playerId, npc, affection: b.aff, stage: b.stage })); if (bonds.length) await db.relationship.createMany({ data: bonds });
  await db.pet.deleteMany(mine); if (p.pets.length) await db.pet.createMany({ data: p.pets.map((t, position) => ({ playerId, position, kind: t.id, bond: t.bond })) });
  await db.playerQuest.deleteMany(mine);
  const quests = new Map([...p.doneQuests.map((q) => [q, 'claimed'] as const), ...p.quests.map((q) => [q.id, q.done ? 'done' : 'active'] as const)]); if (quests.size) await db.playerQuest.createMany({ data: [...quests].map(([q, status]) => ({ playerId, questId: uid('quest', q), status })) });
  if (p.achievements.length) await db.playerAchievement.createMany({ data: p.achievements.map((a) => ({ playerId, achievementId: uid('achievement', a) })), skipDuplicates: true });
}
