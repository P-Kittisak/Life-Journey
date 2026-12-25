import type { Facility } from '@lj/engine';
import { Barbell, Bathtub, Bed, Books, Briefcase, Laptop, Moon, Path } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { content, engine } from '../lib/engine.ts';
import { fmt, money, useT } from '../lib/i18n.ts';
import { FACILITY, type PanelId, RESOURCE, TILE } from '../ui/icons.tsx';
import { Empty, Fold, Pill } from '../ui/kit.tsx';
import { Do, Goto, Line, useMe } from './common.tsx';
import { CourseRow, HomeRow, JobRow, OpenBizList, WorldRow } from './lists.tsx';
import { AdoptList, SellRelics, ShopList } from './more.tsx';

/** What can be done anywhere, any time. */
export function Anywhere() {
  const t = useT(), { p } = useMe();
  return (
    <div className="grid grid-cols-2 gap-2">
      {p.job && <Do full a={{ type: 'work' }} kind="leaf" icon={<Briefcase weight="fill" />} />}
      <Do full a={{ type: 'freelance' }} icon={<Laptop weight="fill" />} />
      {p.study && <Do full a={{ type: 'study' }} kind="sun" icon={<Books weight="fill" />} />}
      <Do full a={{ type: 'rest' }} icon={<Moon weight="fill" />} />
      <Do full a={{ type: 'exercise' }} icon={<Barbell weight="fill" />} />
      <Do full a={{ type: 'wash' }} icon={<Bathtub weight="fill" />} />
      <p className="col-span-2 text-[.82em] text-soft">{t('here.repeat')}</p>
    </div>
  );
}

function Section({ f, open }: { f: Facility; open: (p: PanelId) => void }) {
  const t = useT(), { p, s } = useMe(), x = engine.x;
  switch (f) {
    case 'jobs': return <>{content.postings.filter((o) => o.loc === p.node).map((o) => <JobRow key={o.id} po={o} />)}</>;
    case 'school': return <>{p.study && <Line title={t(x.by.courses.get(p.study.course)!.name)} sub={t('study.left', { n: Math.ceil(p.study.left) })}><Do small kind="sun" a={{ type: 'study' }} /></Line>}{content.courses.filter((d) => (!d.worlds || d.worlds.includes(p.world)) && (d.edu === undefined || d.edu === p.edu + 1) && !p.courses.includes(d.id)).map((d) => <CourseRow key={d.id} d={d} />)}</>;
    case 'shop': case 'bazaar': return <><ShopList shop={f} />{f === 'bazaar' && <SellRelics />}</>;
    case 'clinic': return <Line title={t('here.clinic')} sub={t('here.clinicSub')}><Do small kind="leaf" a={{ type: 'heal' }} /></Line>;
    case 'homes': return <>{content.properties.filter((d) => d.loc === p.node).map((d) => <HomeRow key={d.id} d={d} />)}</>;
    case 'market': return <><OpenBizList /><SellRelics /><Goto onClick={() => open('money')}>{t('here.toMarket')}</Goto></>;
    case 'explore': { const left = content.relics.filter((r) => r.world === p.world && !p.relics.includes(r.id)).length; return <Line icon={<Path size={20} weight="fill" />} title={t('here.explore')} sub={t('here.exploreSub', { n: left })}><Do small kind="go" a={{ type: 'explore' }} /></Line>; }
    case 'gate': return <>{content.worlds.filter((w) => w.id !== p.world).map((w) => <WorldRow key={w.id} w={w} />)}</>;
    case 'pets': return <AdoptList />;
    case 'nature': return <Line title={t('here.nature')} sub={t('here.natureSub')}><Do small a={{ type: 'exercise' }} icon={<Barbell weight="fill" />} /><Do small a={{ type: 'rest' }} icon={<Bed weight="fill" />} /></Line>;
    case 'supply': return <>{(['oxygen', 'fuel', 'cells'] as const).map((r) => { const I = RESOURCE[r]!; return <Line key={r} icon={<I size={20} weight="fill" />} title={t(`res.${r}`)} sub={t(`here.res.${r}`)} right={fmt(p.res[r])}><Do small kind="leaf" a={{ type: 'supply', res: r }} /></Line>; })}</>;
    case 'mine': return <Line title={t('here.mine')} sub={t('here.mineSub')} right={`${fmt(p.res.minerals)}`}><Do small kind="go" a={{ type: 'mine' }} /></Line>;
    case 'lab': return <Line title={t('here.lab')} sub={t('here.labSub')} right={`${fmt(p.res.data)}`}><Do small kind="go" a={{ type: 'research' }} /></Line>;
    case 'port': return <>{(['data', 'minerals', 'shards'] as const).map((r) => { const I = RESOURCE[r]!, price = s.market.price[{ data: 'res-data', minerals: 'res-minerals', shards: 'res-shards' }[r]]!; return <Line key={r} icon={<I size={20} weight="fill" />} title={t(`res.${r}`)} sub={t('here.sellAt', { n: money(price) })} right={fmt(p.res[r])}><Do small a={{ type: 'sellRes', res: r, n: 1 }}>{t('ui.sellN', { n: 1 })}</Do>{p.res[r] > 1 && <Do small kind="leaf" a={{ type: 'sellRes', res: r, n: p.res[r] }}>{t('ui.sellAll')}</Do>}</Line>; })}</>;
  }
}

export function Here({ open }: { open: (p: PanelId) => void }) {
  const t = useT(), { p } = useMe(), n = engine.board(p.world).nodes.get(p.node)!, has = n.loc?.has ?? [], [f, setF] = useState<Facility | null>(has.find((f) => f !== 'gate' && f !== 'port') ?? has[0] ?? null);
  useEffect(() => setF(has[0] ?? null), [p.node]); // eslint-disable-line
  const I = TILE[n.kind]!;
  return (
    <div className="space-y-3">
      <div><h2 className="flex items-center gap-2 text-xl"><I size={24} weight="fill" className="text-guava" />{t(n.loc?.name ?? `tile.${n.kind}.name`)}</h2><p className="text-soft">{t(n.loc?.desc ?? `tile.${n.kind}.desc`)}</p></div>
      {has.length > 0 && (
        <>
          <div role="tablist" aria-label={t('here.facilities')} className="flex flex-wrap gap-1.5">{has.map((k) => { const F = FACILITY[k]; return <button key={k} type="button" role="tab" aria-selected={f === k} onClick={() => setF(k)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-[.9em] font-medium transition-colors ${f === k ? 'bg-sea-deep text-white' : 'bg-card hover:bg-white/60'}`}><F size={18} weight="fill" />{t(`facility.${k}`)}</button>; })}</div>
          <div role="tabpanel" className="space-y-2">{f && has.includes(f) && <Section f={f} open={open} />}</div>
        </>
      )}
      {!has.length && <Empty>{t('here.small')}</Empty>}
      <Fold title={t('here.anywhere')} extra={<Pill tone="dark">{t('ui.apLeft', { n: p.ap })}</Pill>}><Anywhere /></Fold>
    </div>
  );
}
