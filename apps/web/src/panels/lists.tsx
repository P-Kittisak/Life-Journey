import type { CourseDef, Player, PostingDef, PropertyDef, WorldDef } from '@lj/engine';
import { CATS, type Cat } from '@lj/engine';
import { Airplane, Bed, Buildings, HouseLine, Lock, MapPin, Rocket, Storefront } from '@phosphor-icons/react';
import { useState } from 'react';
import { look } from '../game/store.ts';
import { content, engine } from '../lib/engine.ts';
import { fmt, money, short, useT } from '../lib/i18n.ts';
import { Btn, Pill } from '../ui/kit.tsx';
import { THEMES } from '../board/themes.ts';
import { CatIcon, Do, Line, useMe } from './common.tsx';

const x = engine.x;
export const placeName = (id: string) => `worlds.${x.worldOf.get(id)}.locations.${id}.name`;

/** The best level of a job that this person may ask for. */
export function JobRow({ po, showPlace }: { po: PostingDef; showPlace?: boolean }) {
  const t = useT(), { s, me, p } = useMe(), ladder = x.by.ladders.get(po.ladder)!, own = p.job?.posting === po.id;
  const tries = ladder.levels.map((_l, i) => engine.jobCheck(s, me, po.id, i)); let best = 0; tries.forEach((k, i) => { if (k.ok) best = i; });
  const k = tries[best]!, l = ladder.levels[best]!, here = p.node === po.loc;
  return (
    <Line icon={<CatIcon cat={ladder.cat} />} title={t(l.title)} sub={<>{t(po.employer)}{showPlace && <> · {t(placeName(po.loc))}</>}{po.part && <> · {t('work.part')}</>}</>} right={<><b>{money(engine.jobPay(s, po.id, best))}</b><div className="text-xs text-soft">{t('work.each')}</div></>} {...(own && { tone: 'on' as const })}>
      {own ? <Pill tone="sun">{t('work.yours')}</Pill> : here ? <Do small kind="leaf" a={{ type: 'apply', posting: po.id, level: best }} /> : k.ok ? <><Pill tone="good">{t('work.odds', { n: Math.round(k.chance * 100) })}</Pill><Btn size="sm" icon={<MapPin weight="fill" />} onClick={() => look(x.worldOf.get(po.loc)!, po.loc)}>{t('ui.show')}</Btn></> : <Pill tone="bad">{t(k.why!, k.params)}</Pill>}
    </Line>
  );
}
export function CourseRow({ d }: { d: CourseDef }) {
  const t = useT(), { s, p } = useMe(), [major, setMajor] = useState<Cat>(CATS.reduce((a, b) => (p.skills[b] > p.skills[a] ? b : a)));
  const done = p.courses.includes(d.id), m = engine.mods(s, p.id);
  return (
    <Line icon={d.cat ? <CatIcon cat={d.cat} /> : <CatIcon cat="education" />} title={t(d.name)} sub={t(d.desc)} right={<><b>{money(engine.price(s, p.world, d.cost) * m.studyCost)}</b><div className="text-xs text-soft">{t('study.sessions', { n: d.sessions })}</div></>}>
      <span className="flex w-full flex-wrap gap-1.5"><Pill tone="good">{t('ui.skill')} +{fmt(d.skill)}</Pill><Pill tone="good">{t('stat.intelligence')} +{d.int}</Pill>{d.edu !== undefined && <Pill tone="sun">{t(`edu.${d.edu}`)}</Pill>}{d.anywhere && <Pill>{t('study.anywhere')}</Pill>}</span>
      {done ? <Pill tone="sun">{t('study.done')}</Pill> : <>{d.kind === 'degree' && <select aria-label={t('study.major')} className="field !w-auto" value={major} onChange={(e) => setMajor(e.target.value as Cat)}>{CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</select>}<Do small kind="leaf" a={{ type: 'enroll', course: d.id, ...(d.kind === 'degree' && { major }) }} /></>}
    </Line>
  );
}
const HOME = { apartment: Bed, condo: Buildings, house: HouseLine, commercial: Storefront, unusual: Rocket };
export const Stars = ({ n }: { n: number }) => { const t = useT(); return <span aria-label={`${t('home.quality')} ${n}/6`} className="text-mango-deep">{'★'.repeat(n)}<span className="text-ink/20">{'★'.repeat(Math.max(0, 6 - n))}</span></span>; };
export function HomeRow({ d, showPlace }: { d: PropertyDef; showPlace?: boolean }) {
  const t = useT(), { s, p } = useMe(), I = HOME[d.kind], price = d.price * (s.market.fx[p.world] ?? 1) * (s.market.homes[p.world] ?? 1) * engine.mods(s, p.id).propPrice, here = p.node === d.loc;
  return (
    <Line icon={<I size={20} weight="fill" />} title={t(d.name)} sub={<><Stars n={d.quality} />{showPlace && <> · {t(placeName(d.loc))}</>}</>} right={<><b>{short(price)}</b><div className="text-xs text-soft">{t('home.rentPer', { n: money(engine.price(s, p.world, d.rent)) })}</div></>} {...(p.home?.id === d.id && { tone: 'on' as const })}>
      {here ? <>{d.kind !== 'commercial' && <Do small a={{ type: 'rentHome', prop: d.id }} />}<Do small kind="leaf" a={{ type: 'buyHome', prop: d.id }} /><Do small kind="sun" a={{ type: 'buyHome', prop: d.id, mortgage: true }}>{t('home.mortgage')}</Do></> : <Btn size="sm" icon={<MapPin weight="fill" />} onClick={() => look(x.worldOf.get(d.loc)!, d.loc)}>{t('ui.show')}</Btn>}
    </Line>
  );
}
export function OpenBizList() {
  const t = useT(), { p, s } = useMe();
  return <>{content.businesses.filter((d) => !d.worlds || d.worlds.includes(p.world)).map((d) => (
    <Line key={d.id} icon={<CatIcon cat={d.cat} />} title={t(d.name)} sub={t(d.desc)}>
      <span className="flex w-full flex-wrap gap-1.5"><Pill>{t('biz.revenue', { n: short(engine.price(s, p.world, d.revenue * 0.64)) })}</Pill><Pill>{t('biz.staffN', { n: d.staff })}</Pill><Pill tone={d.risk > 1.1 ? 'bad' : 'good'}>{t(d.risk > 1.1 ? 'biz.risk.high' : d.risk > 0.85 ? 'biz.risk.mid' : 'biz.risk.low')}</Pill>{d.minerals && <Pill>{t('res.minerals')} {d.minerals}</Pill>}{d.data && <Pill>{t('res.data')} {d.data}</Pill>}</span>
      <Do small kind="leaf" a={{ type: 'openBiz', biz: d.id }} />
    </Line>))}</>;
}
export function WorldRow({ w }: { w: WorldDef }) {
  const t = useT(), { s, p } = useMe(), open = p.worlds.includes(w.id), here = p.world === w.id, theme = THEMES[w.id]!, fx = s.market.fx[w.id] ?? 1;
  return (
    <div className="card overflow-hidden">
      <div className="flex items-end justify-between gap-2 px-3 py-2 text-white" style={{ background: `linear-gradient(110deg, ${theme.accentDeep}, ${theme.accent})` }}><span className="font-display text-lg">{t(w.name)}</span>{open ? <Airplane size={22} weight="fill" /> : <Lock size={20} weight="fill" />}</div>
      <div className="space-y-2 p-3">
        <p className="text-[.9em] text-soft">{t(w.desc)}</p>
        <div className="flex flex-wrap gap-1.5"><Pill>{t('travel.cost', { n: fmt(w.cost) })}</Pill><Pill>{t('travel.wage', { n: fmt(w.wage) })}</Pill><Pill>{t('travel.tax', { n: Math.round(w.tax * 100) })}</Pill>{w.volatility > 0 && <Pill tone={fx > 1.02 ? 'bad' : fx < 0.98 ? 'good' : 'plain'}>{t('travel.fx', { n: Math.round((fx - 1) * 100) })}</Pill>}</div>
        {here ? <Pill tone="sun">{t('travel.here')}</Pill> : open ? <Do small kind="go" a={{ type: 'travel', world: w.id }} icon={w.space ? <Rocket weight="fill" /> : <Airplane weight="fill" />} /> : <p className="text-[.9em] font-medium">{t('travel.unlock')}: {t(w.unlockText)}</p>}
      </div>
    </div>
  );
}
export const localPrice = (p: Player) => x.worlds.get(p.world)!.currency;
