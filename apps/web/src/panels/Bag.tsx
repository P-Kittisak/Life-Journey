import { CATS, type CardDef, type Goal, type QuestDef } from '@lj/engine';
import { Check, Diamond, Target, Trophy } from '@phosphor-icons/react';
import { useState } from 'react';
import { content, engine } from '../lib/engine.ts';
import { fmt, has, money, short, tr, useT } from '../lib/i18n.ts';
import { RESOURCE } from '../ui/icons.tsx';
import { Empty, Fold, Meter, Pill } from '../ui/kit.tsx';
import { Do, Gains, Line, useMe } from './common.tsx';
import { ItemIcon } from './more.tsx';

const x = engine.x; void CATS;
export function CardFace({ d }: { d: CardDef }) {
  const t = useT(), { s, me, p } = useMe(), others = Object.values(s.players).filter((o) => o.id !== me), [to, setTo] = useState(others[0]?.id ?? ''), bad = d.target === 'rival';
  return (
    <div className="flex w-full flex-col rounded-2xl p-1.5 text-white" style={{ background: bad ? '#8c2348' : d.target === 'all' ? '#0c5f43' : '#173f86' }}>
      <div className="flex-1 rounded-xl border-2 border-white/30 p-3"><h3>{t(d.name)}</h3><p className="mt-1 text-[.88em] leading-snug">{t(d.desc)}</p></div>
      <div className="flex flex-wrap items-start gap-2 p-2 [&_span]:!text-current">{bad && others.length > 1 && <select aria-label={t('bag.target')} className="field !min-h-9 !w-auto !py-1 text-sm !text-ink" value={to} onChange={(e) => setTo(e.target.value)}>{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>}<Do small kind="sun" a={{ type: 'card', card: d.id, ...(bad && { target: to }) }} /></div>
      <span className="sr-only">{p.name}</span>
    </div>
  );
}
export function Bag() {
  const t = useT(), { p } = useMe(), items = Object.keys(p.items).map((id) => ({ it: x.by.items.get(id)!, n: p.items[id]! })), res = (['shards', 'data', 'minerals', 'cells', 'fuel'] as const).filter((r) => p.res[r] > 0);
  return (
    <div className="space-y-4">
      <Fold title={t('bag.cards')} extra={<span className="nums">{p.cards.length}/5</span>}>{p.cards.length ? <div className="grid gap-2 sm:grid-cols-2">{p.cards.map((c, i) => <CardFace key={`${c}${i}`} d={x.by.cards.get(c)!} />)}</div> : <Empty>{t('bag.noCards')}</Empty>}</Fold>
      <Fold title={t('bag.items')}>{items.length || p.vehicle ? <>{p.vehicle && <Line icon={<ItemIcon it={x.by.items.get(p.vehicle)!} />} title={t(x.by.items.get(p.vehicle)!.name)} sub={t(x.by.items.get(p.vehicle)!.desc)} tone="on" />}{items.map(({ it, n }) => <Line key={it.id} icon={<ItemIcon it={it} />} title={t(it.name)} sub={t(it.desc)} right={`×${n}`}>{it.fx && <Do small a={{ type: 'use', item: it.id }} />}</Line>)}</> : <Empty>{t('bag.empty')}</Empty>}</Fold>
      {res.length > 0 && <Fold title={t('bag.res')}><div className="flex flex-wrap gap-2">{res.map((r) => { const I = RESOURCE[r]!; return <Pill key={r} icon={<I size={14} weight="fill" />}>{t(`res.${r}`)} {fmt(p.res[r])}</Pill>; })}</div></Fold>}
      <Fold title={t('bag.relics')} extra={<span className="nums">{p.relics.length}/{content.relics.length}</span>}>{content.worlds.map((w) => { const all = content.relics.filter((r) => r.world === w.id), got = all.filter((r) => p.relics.includes(r.id)); return (
        <div key={w.id}><div className="mb-1 flex justify-between text-[.9em]"><b className="font-display">{t(w.name)}</b><span className="nums text-soft">{got.length}/{all.length}</span></div><div className="grid grid-cols-2 gap-1.5">{all.map((r) => { const on = p.relics.includes(r.id); return <div key={r.id} className={`flex items-center gap-2 rounded-xl p-2 text-[.86em] leading-tight ${on ? 'bg-card' : 'bg-ink/6 text-soft'}`} title={on ? t(r.desc) : undefined}><Diamond size={18} weight={on ? 'fill' : 'regular'} color={on ? ['', '#5aa9a2', '#6d43a8', '#d78800'][r.rarity] : undefined} className="shrink-0" />{on ? t(r.name) : t('bag.unknown')}</div>; })}</div></div>); })}</Fold>
    </div>
  );
}
/** Puts a goal into words. */
export function goalText(g: Goal): string {
  if ('count' in g) { const key = `goal.${g.arg ? `${g.count}In` : g.count}`; return has(key) ? tr(key, { n: g.n, ...(g.arg && { world: `worlds.${g.arg}.name` }) }) : ''; }
  return tr(`goal.${g.reach}`, { n: g.reach === 'netWorth' || g.reach === 'money' ? money(g.n) : g.n, ...(g.reach === 'edu' && { edu: `edu.${g.n}` }) });
}
function Quest({ a, q }: { a: { id: string; base: number; done: boolean }; q: QuestDef }) {
  const t = useT(), { s, me } = useMe(), have = a.done ? q.goal.n : engine.questProgress(s, me, a);
  return (
    <div className={`card p-3 ${a.done ? 'ring-2 ring-leaf' : ''}`}>
      <div className="flex items-start justify-between gap-2"><h3 className="leading-snug">{t(q.title)}</h3><Pill tone={q.kind === 'main' || q.kind === 'personal' ? 'sun' : 'plain'}>{t(`quest.${q.kind}`)}</Pill></div>
      <p className="text-[.9em] text-soft">{q.text ? t(q.text) : goalText(q.goal)}</p>
      <div className="my-2 grid grid-cols-[1fr_auto] items-center gap-2"><Meter value={have} max={q.goal.n} color={a.done ? '#14845f' : '#f2a413'} label={t(q.title)} /><span className="nums text-[.85em] font-semibold">{q.goal.n >= 1000 ? `${short(have)} / ${short(q.goal.n)}` : `${fmt(have)}/${q.goal.n}`}</span></div>
      <Gains fx={q.reward} scale={q.world ? 1 : 1} />
      {a.done && <div className="mt-2"><Do small kind="leaf" a={{ type: 'claim', quest: q.id }} icon={<Check weight="bold" />} /></div>}
    </div>
  );
}
export function Quests() {
  const t = useT(), { p, s } = useMe(), team = s.team, crisis = team?.crisis && x.by.crises.get(team.crisis.id)!, list = [...p.quests].sort((a, b) => Number(b.done) - Number(a.done));
  return (
    <div className="space-y-4">
      {team && <Fold title={t('team.goals')}>{crisis && <div className="card p-3 ring-2 ring-bad"><h3 className="text-bad">{t(crisis.title)}</h3><p className="text-[.9em]">{t(crisis.text)}</p><div className="my-2"><Meter value={team.crisis!.got} max={team.crisis!.need} color="#c22f43" label={t(crisis.title)} /></div><p className="nums text-[.9em]">{money(team.crisis!.got)} / {money(team.crisis!.need)} · {t('ui.rounds', { n: team.crisis!.left })}</p></div>}{team.goals.map((id) => { const g = engine.teamGoal(s, id); return <div key={id} className="card p-3"><div className="mb-1.5 flex justify-between gap-2"><span className="font-display">{t(x.by.teamGoals.get(id)!.name)}</span><span className="nums text-[.9em]">{short(g.have, '')} / {short(g.need, '')}</span></div><Meter value={g.have} max={g.need} color={g.have >= g.need ? '#14845f' : '#0f7698'} label={t(x.by.teamGoals.get(id)!.name)} /></div>; })}</Fold>}
      <Fold title={t('quest.now')} icon={<Target size={20} weight="fill" className="text-guava" />}>{list.map((a) => <Quest key={a.id} a={a} q={x.by.quests.get(a.id)!} />)}</Fold>
      <Fold title={t('quest.achievements')} icon={<Trophy size={20} weight="fill" className="text-mango-deep" />} extra={<span className="nums">{p.achievements.length}/{content.achievements.length}</span>} open={false}><Achievements got={p.achievements} /></Fold>
    </div>
  );
}
export function Achievements({ got }: { got: string[] }) {
  const t = useT();
  return <div className="grid gap-1.5 sm:grid-cols-2">{content.achievements.map((a) => { const on = got.includes(a.id); return <div key={a.id} className={`flex items-center gap-3 rounded-xl p-2.5 ${on ? 'bg-card' : 'bg-ink/6 text-soft'}`}><Trophy size={24} weight={on ? 'fill' : 'regular'} className={`shrink-0 ${on ? 'text-mango-deep' : ''}`} /><div className="min-w-0 leading-snug"><div className="font-display text-[.95em]">{a.secret && !on ? t('quest.secret') : t(a.name)}</div><div className="text-[.82em] text-soft">{a.secret && !on ? t('quest.secretSub') : t(a.desc)}</div></div></div>; })}</div>;
}
