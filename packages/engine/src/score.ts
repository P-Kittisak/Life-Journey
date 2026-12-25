import type { Ctx } from './ctx.ts';
import { roleLevel } from './ctx.ts';
import type { Player, Result, Score, ScorePart } from './types.ts';
import { SCORE_PARTS } from './types.ts';

/** Rises quickly at first and flattens towards the cap, so no single part can win the game alone. */
const curve = (v: number, half: number, cap: number) => cap * (1 - 2 ** (-Math.max(0, v) / half));
const CAPS: Record<ScorePart, number> = { wealth: 130, career: 130, education: 100, health: 50, happiness: 90, social: 150, property: 100, business: 100, exploration: 145, collection: 110, quests: 110 };
export const scoreCap = (k: ScorePart) => CAPS[k];

export function score(c: Ctx, p: Player): Score {
  const k = 20 / c.s.config.rounds; // a short life has less time: counts are measured against its length
  const joy = p.history.length ? p.history.reduce((a, h) => a + h.happiness, 0) / p.history.length : p.happiness;
  const best = Math.max(0, ...p.jobs.map((j) => (c.x.by.postings.get(j.posting)!.part ? 0.5 : j.level + 1)));
  const bonds = Object.values(p.bonds), props = p.props.map((o) => ({ v: c.propValue(o), q: o.quality + o.furniture.length * 0.4 }));
  const items = Object.keys(p.items).reduce((a, i) => a + (c.x.by.items.get(i)?.score ?? 0), 0) + (p.vehicle ? c.x.by.items.get(p.vehicle)?.score ?? 0 : 0);
  const relics = p.relics.map((r) => c.x.by.relics.get(r)!);
  const sets = c.x.c.worlds.filter((w) => c.x.c.relics.filter((r) => r.world === w.id).every((r) => p.relics.includes(r.id))).length;
  const main = p.doneQuests.filter((q) => ['main', 'personal'].includes(c.x.by.quests.get(q)?.kind ?? '')).length;
  const raw: Record<ScorePart, number> = {
    wealth: curve((c.netWorth(p) + (p.count.investProfit ?? 0)) * k, 560_000, CAPS.wealth),
    career: curve(best * 16 + (p.count.promo ?? 0) * 6 + Math.min(60, (p.count.work ?? 0) * k), 48, CAPS.career),
    education: curve(p.edu * 22 + p.courses.length * 9 + Math.max(0, p.intelligence - 40) * 0.5 + Math.max(...Object.values(p.skills)) * 2, 60, CAPS.education),
    health: (p.health / 100) * CAPS.health,
    happiness: (joy * 0.7 + p.happiness * 0.3) / 100 * CAPS.happiness,
    social: curve((c.married(p) ? 34 : 0) + p.kids * 20 + bonds.reduce((a, b) => a + b.aff * 0.16, 0) + Math.max(0, p.social - 30) * 0.4 + (p.count.friends ?? 0) * 2 * k, 56, CAPS.social),
    property: curve(props.reduce((a, o) => a + o.v / 11_000 + o.q * 4, 0) * Math.sqrt(k), 58, CAPS.property),
    business: curve(p.biz.reduce((a, b) => a + 7 + b.level * 7 + b.rep * 0.1, 0) + Math.max(0, (p.count.bizProfit ?? 0) * k) / 18_000, 105, CAPS.business),
    exploration: curve(p.visited.length * 2.2 * Math.sqrt(k) + new Set(p.visited.map((v) => c.x.worldOf.get(v))).size * 7 - 7 + (p.count.explore ?? 0) * 2.2 * k + p.found.length * 6, 52, CAPS.exploration),
    collection: curve(relics.reduce((a, r) => a + [0, 6, 11, 20][r.rarity]!, 0) * Math.sqrt(k) + sets * 25 + items + p.pets.reduce((a, o) => a + 4 + o.bond * 0.06, 0), 48, CAPS.collection),
    quests: curve((p.doneQuests.length * 3.2 + main * 7 + (roleLevel(p) - 1) * 4) * Math.sqrt(k), 62, CAPS.quests),
  };
  const parts = Object.fromEntries(SCORE_PARTS.map((s) => [s, Math.round(raw[s])])) as Record<ScorePart, number>;
  return { parts, total: SCORE_PARTS.reduce((a, s) => a + parts[s], 0) };
}

export function finish(c: Ctx): Result {
  const list = c.players().map((p) => ({ id: p.id, score: score(c, p) })).sort((a, b) => b.score.total - a.score.total);
  return {
    teamWon: c.s.team?.won ?? null,
    ranking: list.map((r) => {
      const top = SCORE_PARTS.reduce((a, s) => (r.score.parts[s] / CAPS[s] > r.score.parts[a] / CAPS[a] && s !== 'health' && s !== 'happiness' ? s : a), 'wealth' as ScorePart);
      return { ...r, rank: 1 + list.filter((o) => o.score.total > r.score.total).length, title: `title.${top}` };
    }),
  };
}
