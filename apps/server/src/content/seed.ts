import { type Prisma, PrismaClient } from '@prisma/client';
import { content, texts } from '@lj/content';
import { resources } from '@lj/localization';
import { createHash } from 'node:crypto';

/** Content rows get ids made from their names, so that every database has the same ones and seeding twice changes nothing. */
export const uid = (table: string, key: string) => { const h = createHash('sha1').update(`life-journey:${table}:${key}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const json = (v: unknown) => v as Prisma.InputJsonValue;
const stamp = createHash('sha1').update(JSON.stringify([content, texts, resources])).digest('hex').slice(0, 12);
/** Changes when any data or text changes. */
export const contentVersion = `${content.version}+${stamp}`;

/** Fills the content tables. Rows that players point to are changed in place, never removed. */
export async function seed(prisma: PrismaClient): Promise<boolean> {
  const c = content;
  return prisma.$transaction(async (db) => {
    // several servers may start at once
    await db.$executeRaw`SELECT pg_advisory_xact_lock(7205)`;
    if (await db.contentVersion.findUnique({ where: { version: contentVersion } })) return false;
    const each = async <T>(list: readonly T[], f: (x: T, i: number) => Promise<unknown>) => { for (const [i, x] of list.entries()) await f(x, i); };
    const loc = (id: string) => uid('location', id);
    await each(c.worlds, async (w, i) => {
      const id = uid('world', w.id), row = { position: i, nameKey: w.name, descKey: w.desc }, cur = { symbol: w.currency.symbol, rate: w.currency.rate };
      await db.world.upsert({ where: { id }, create: { id, key: w.id, ...row }, update: row });
      await db.currency.upsert({ where: { code: w.currency.code }, create: { id: uid('currency', w.currency.code), code: w.currency.code, ...cur }, update: cur });
      const eco = { currencyId: uid('currency', w.currency.code), cost: w.cost, wage: w.wage, tax: w.tax, volatility: w.volatility, ticket: w.ticket };
      await db.worldEconomy.upsert({ where: { worldId: id }, create: { worldId: id, ...eco }, update: eco });
      if (w.unlock) { const u = { rule: json(w.unlock), textKey: w.unlockText }; await db.worldUnlock.upsert({ where: { worldId: id }, create: { worldId: id, ...u }, update: u }); }
      await each(w.locations, (l) => { const d = { worldId: id, nameKey: l.name, descKey: l.desc, x: l.x, z: l.z, facilities: l.has as string[], hidden: !!l.hidden }; return db.worldLocation.upsert({ where: { id: loc(l.id) }, create: { id: loc(l.id), key: l.id, ...d }, update: d }); });
    });
    await each(c.worldEvents, (e) => { const d = { worldId: e.world === 'any' ? null : uid('world', e.world), titleKey: e.title, rounds: e.rounds, good: e.good, data: json(e) }; return db.worldEvent.upsert({ where: { key: e.id }, create: { id: uid('worldEvent', e.id), key: e.id, ...d }, update: d }); });
    await each(c.roles, (r) => { const d = { nameKey: r.name, data: json(r) }; return db.characterRole.upsert({ where: { key: r.id }, create: { id: uid('role', r.id), key: r.id, ...d }, update: d }); });
    await each(c.assets, (a) => { const d = { nameKey: a.name, kind: a.kind, price: a.price, drift: a.drift, volatility: a.vol, dividend: a.dividend ?? 0 }; return db.investmentAsset.upsert({ where: { key: a.id }, create: { id: uid('asset', a.id), key: a.id, ...d }, update: d }); });
    await each(c.postings, (p) => { const d = { locationId: loc(p.loc), ladder: p.ladder, employerKey: p.employer, pay: p.pay, partTime: !!p.part }; return db.job.upsert({ where: { key: p.id }, create: { id: uid('job', p.id), key: p.id, ...d }, update: d }); });
    await each(c.ladders, (l) => each(l.levels, (v, level) => { const d = { category: l.cat as string, titleKey: v.title, pay: v.pay, education: v.edu, skill: v.skill, stress: v.stress }; return db.careerLevel.upsert({ where: { ladder_level: { ladder: l.id, level } }, create: { ladder: l.id, level, ...d }, update: d }); }));
    await each(c.courses, (k) => { const d = { nameKey: k.name, kind: k.kind as string, cost: k.cost, sessions: k.sessions, grants: k.edu ?? null, needs: k.needEdu }; return db.educationProgram.upsert({ where: { key: k.id }, create: { id: uid('course', k.id), key: k.id, ...d }, update: d }); });
    await each(c.properties, (p) => { const d = { locationId: loc(p.loc), nameKey: p.name, kind: p.kind as string, price: p.price, rent: p.rent, quality: p.quality }; return db.property.upsert({ where: { key: p.id }, create: { id: uid('property', p.id), key: p.id, ...d }, update: d }); });
    await each(c.furniture, (f) => { const d = { nameKey: f.name, price: f.price }; return db.furniture.upsert({ where: { key: f.id }, create: { id: uid('furniture', f.id), key: f.id, ...d }, update: d }); });
    await each(c.quests, (q) => { const d = { titleKey: q.title, kind: q.kind as string, world: q.world ?? null, goal: json(q.goal), reward: json(q.reward) }; return db.quest.upsert({ where: { key: q.id }, create: { id: uid('quest', q.id), key: q.id, ...d }, update: d }); });
    await each(c.achievements, (a) => { const d = { nameKey: a.name, secret: !!a.secret, goal: json(a.goal) }; return db.achievement.upsert({ where: { key: a.id }, create: { id: uid('achievement', a.id), key: a.id, ...d }, update: d }); });
    // texts: nobody points to them, so they are simply written again
    await db.translation.deleteMany(); await db.localizedContent.deleteMany();
    for (const lang of ['th', 'en'] as const) await db.translation.createMany({ data: Object.entries(resources[lang]).map(([key, value]) => ({ lang, key, value })) });
    await db.localizedContent.createMany({ data: Object.keys(texts.en).flatMap((key) => { const p = key.split('.'); return p.length >= 3 ? [{ kind: p[0]!, item: p.slice(1, -1).join('.'), field: p.at(-1)!.slice(0, 16), key }] : []; }), skipDuplicates: true });
    await db.contentVersion.create({ data: { version: contentVersion } });
    return true;
  }, { timeout: 60_000 });
}
