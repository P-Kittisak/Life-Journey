import { CATS, SCORE_PARTS } from '@lj/engine';
import { engine } from '../lib/engine.ts';
import { fmt, short, useT } from '../lib/i18n.ts';
import { SCORE, VITAL } from '../ui/icons.tsx';
import { Avatar } from '../ui/Avatar.tsx';
import { Empty, Fold, Meter, Pill, Spark } from '../ui/kit.tsx';
import { CatIcon, Do, Goto, useMe } from './common.tsx';
import { Stars } from './lists.tsx';
import type { PanelId } from '../ui/icons.tsx';

export function Vitals() {
  const t = useT(), { p } = useMe();
  return <div className="space-y-2">{Object.entries(VITAL).map(([k, v]) => { const n = p[k as 'health'], I = v.icon; return <div key={k} className="grid grid-cols-[1.4rem_5.6rem_1fr_2.2rem] items-center gap-2"><I size={20} weight="fill" color={v.color} /><span className="text-[.92em]">{t(`stat.${k}`)}</span><Meter value={n} color={(v.bad ? n > 70 : n < 25) ? '#c22f43' : v.color} label={t(`stat.${k}`)} /><span className="nums text-right font-semibold">{Math.round(n)}</span></div>; })}</div>;
}
export function Life({ open }: { open: (p: PanelId) => void }) {
  const t = useT(), { p, s, me } = useMe(), role = engine.x.by.roles.get(p.role)!, lv = engine.role(p), sc = engine.score(s, me), q = engine.homeQuality(s, me);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3"><Avatar look={p.look} size={72} /><div className="min-w-0"><h2 className="truncate text-xl">{p.name}</h2><p className="text-soft">{t('life.age', { n: engine.age(s, me) })} · {t(role.name)} · {t(engine.x.by.backgrounds.get(p.background)!.name)}</p><p className="nums font-semibold">{t('ui.netWorth')} {short(engine.netWorth(s, me))}</p></div></div>
      <div className="card p-3"><Vitals /></div>
      <div className="card space-y-2 p-3"><div className="flex items-center justify-between gap-2"><h3>{t(role.ability.name)}</h3><Pill tone="sun">{t('life.level', { n: lv.level })}</Pill></div><p className="text-[.9em] text-soft">{t(role.ability.desc)}</p>{lv.next !== null && <Meter value={lv.xp} max={lv.next} color="#f2a413" label={t('life.level', { n: lv.level })} thin />}<Do small kind="sun" a={{ type: 'ability' }} /></div>
      <Fold title={t('life.score')} extra={<b className="nums text-base text-ink">{sc.total}</b>}><div className="card space-y-2 p-3">{SCORE_PARTS.map((k) => { const I = SCORE[k]!; return <div key={k} className="grid grid-cols-[1.4rem_7.2rem_1fr_3.6rem] items-center gap-2"><I size={18} weight="fill" className="text-sea" /><span className="truncate text-[.9em]">{t(`score.${k}`)}</span><Meter value={sc.parts[k]} max={engine.scoreCap(k)} color="var(--color-sea)" label={t(`score.${k}`)} thin /><span className="nums text-right text-[.85em]">{sc.parts[k]}/{engine.scoreCap(k)}</span></div>; })}<p className="text-[.82em] text-soft">{t('life.scoreNote')}</p></div></Fold>
      <Fold title={t('life.skills')} open={false}><div className="card grid gap-x-5 gap-y-2 p-3 sm:grid-cols-2">{[['intelligence', p.intelligence], ['social', p.social]].map(([k, v]) => <div key={k} className="grid grid-cols-[1fr_4.5rem_2rem] items-center gap-2"><span className="text-[.9em]">{t(`stat.${k}`)}</span><Meter value={Number(v)} color="#6d43a8" thin /><span className="nums text-right">{Math.round(Number(v))}</span></div>)}{CATS.map((c) => <div key={c} className="grid grid-cols-[1.3rem_1fr_4.5rem_2rem] items-center gap-2"><CatIcon cat={c} size={16} /><span className="truncate text-[.9em]">{t(`cat.${c}`)}</span><Meter value={p.skills[c]} max={10} color="#14845f" thin /><span className="nums text-right">{fmt(p.skills[c])}</span></div>)}</div></Fold>
      <Fold title={t('life.homeNow')} open={false}><div className="card p-3">{q ? <><Stars n={q} /> <span>{t(engine.x.by.properties.get(p.home!.id)!.name)}</span></> : <span>{t('home.none')}</span>}<div><Goto onClick={() => open('home')}>{t('panel.home')}</Goto></div></div></Fold>
      {p.buffs.length > 0 && <Fold title={t('life.buffs')}>{p.buffs.map((b) => <Pill key={b.id} tone="good">{t(`buff.${b.id}`)} · {t('ui.rounds', { n: b.left })}</Pill>)}</Fold>}
      <Fold title={t('life.path')} open={false}>{p.history.length > 1 && <div className="card p-3"><div className="text-[.85em] text-soft">{t('ui.netWorth')}</div><Spark data={p.history.map((h) => h.net)} color="#14845f" h={54} fill label={t('ui.netWorth')} /></div>}{p.milestones.length ? <Story list={p.milestones} /> : <Empty>{t('life.empty')}</Empty>}</Fold>
    </div>
  );
}
export function Story({ list }: { list: import('@lj/engine').Milestone[] }) {
  const t = useT();
  return <ol className="ml-2 border-l-2 border-dashed border-sea/40 pl-4">{list.map((m, i) => <li key={i} className="relative pb-2.5"><span className="absolute top-1.5 -left-[1.42rem] size-3 rounded-full border-2 border-paper bg-guava" /><span className="nums text-[.82em] font-semibold text-sea">{t('life.age', { n: m.age })}</span><div className="leading-snug">{t(m.key, m.params)}</div></li>)}</ol>;
}
