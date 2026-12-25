import { content, engine } from '../lib/engine.ts';
import { fmt, money, useT } from '../lib/i18n.ts';
import { Empty, Fold, Meter, Pill, Toggle } from '../ui/kit.tsx';
import { useState } from 'react';
import { CatIcon, Do, Line, useMe } from './common.tsx';
import { CourseRow, JobRow, placeName } from './lists.tsx';

const x = engine.x;
export function Work() {
  const t = useT(), { p, s, me } = useMe(), [fit, setFit] = useState(true), po = p.job && x.by.postings.get(p.job.posting)!, ladder = po && x.by.ladders.get(po.ladder)!, next = ladder && ladder.levels[p.job!.level + 1];
  const list = content.postings.filter((o) => x.worldOf.get(o.loc) === p.world && o.id !== p.job?.posting).map((o) => ({ o, ok: x.by.ladders.get(o.ladder)!.levels.some((_l, i) => engine.jobCheck(s, me, o.id, i).ok) })).filter((j) => !fit || j.ok).sort((a, b) => Number(b.o.loc === p.node) - Number(a.o.loc === p.node));
  return (
    <div className="space-y-4">
      {po && ladder ? (
        <div className="card space-y-3 p-4">
          <div className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-xl bg-leaf text-white"><CatIcon cat={ladder.cat} size={22} /></span><div className="min-w-0 flex-1"><h2 className="text-lg">{t(ladder.levels[p.job!.level]!.title)}</h2><p className="text-[.9em] text-soft">{t(po.employer)} · {t(placeName(po.loc))}</p></div><div className="nums text-right"><b>{money(engine.workPay(s, me))}</b><div className="text-xs text-soft">{t('work.each')}</div></div></div>
          <div><div className="mb-1 flex justify-between text-[.88em]"><span>{t('work.perf')}</span><span className="nums">{Math.round(p.job!.perf)}/100</span></div><Meter value={p.job!.perf} color="#f2a413" label={t('work.perf')} /></div>
          {next ? <div className="text-[.9em]"><span className="text-soft">{t('work.next')}: </span><b>{t(next.title)}</b> · {money(next.pay * po.pay * x.worlds.get(x.worldOf.get(po.loc)!)!.wage)}<div className="mt-1 flex flex-wrap gap-1.5"><Pill tone={p.edu >= next.edu ? 'good' : 'bad'}>{t(`edu.${next.edu}`)}</Pill><Pill tone={p.skills[ladder.cat] >= next.skill ? 'good' : 'bad'}>{t(`cat.${ladder.cat}`)} {fmt(p.skills[ladder.cat])}/{next.skill}</Pill></div></div> : <Pill tone="sun">{t('work.top')}</Pill>}
          <div className="flex flex-wrap gap-2"><Do kind="leaf" a={{ type: 'work' }} /><Do small a={{ type: 'resign' }} /></div>
          <p className="text-[.82em] text-soft">{t('work.hereBonus', { place: placeName(po.loc) })}</p>
        </div>) : <Empty>{t('work.none')}</Empty>}
      <Line title={t('act.freelance')} sub={t('work.freelanceSub')}><Do small a={{ type: 'freelance' }} /></Line>
      <Fold title={t('work.openings')}><Toggle on={fit} onChange={setFit} label={t('work.onlyFit')} />{list.length ? list.map(({ o }) => <JobRow key={o.id} po={o} showPlace />) : <Empty>{t('work.noFit')}</Empty>}</Fold>
      {p.jobs.length > 0 && <Fold title={t('work.past')} open={false}>{p.jobs.map((j, i) => { const o = x.by.postings.get(j.posting)!; return <div key={i} className="flex gap-2 text-[.92em]"><span className="nums text-soft">{t('feed.round', { n: j.round })}</span>{t(x.by.ladders.get(o.ladder)!.levels[j.level]!.title)}</div>; })}</Fold>}
    </div>
  );
}
export function Study() {
  const t = useT(), { p } = useMe(), d = p.study && x.by.courses.get(p.study.course)!, list = content.courses.filter((c) => !c.worlds || c.worlds.includes(p.world)).filter((c) => !p.courses.includes(c.id) && (c.edu === undefined || c.edu > p.edu));
  return (
    <div className="space-y-4">
      <div className="card flex items-center justify-between gap-3 p-4"><div><div className="text-[.88em] text-soft">{t('study.now')}</div><h2 className="text-lg">{t(`edu.${p.edu}`)}</h2></div><div className="nums text-right"><div className="text-[.88em] text-soft">{t('stat.intelligence')}</div><b className="text-lg">{Math.round(p.intelligence)}</b></div></div>
      {d ? <Line icon={<CatIcon cat={d.cat ?? p.study!.major ?? 'education'} />} title={t(d.name)} sub={t('study.left', { n: fmt(p.study!.left) })} tone="on"><div className="w-full"><Meter value={d.sessions - p.study!.left} max={d.sessions} color="#0f7698" label={t(d.name)} /></div><Do kind="sun" a={{ type: 'study' }} /></Line> : <Empty>{t('study.none')}</Empty>}
      <Fold title={t('study.courses')}>{list.map((c) => <CourseRow key={c.id} d={c} />)}</Fold>
      {p.courses.length > 0 && <Fold title={t('study.finished')} open={false}><div className="flex flex-wrap gap-1.5">{p.courses.map((c) => <Pill key={c} tone="sun">{t(x.by.courses.get(c)!.name)}</Pill>)}</div></Fold>}
    </div>
  );
}
