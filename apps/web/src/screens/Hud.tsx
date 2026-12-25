import type { GameState, Player } from '@lj/engine';
import { CaretDoubleRight, Check, Clock, DiceFive, Dot, Footprints, Lightning, TrendDown, TrendUp, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { act, canAct, isAuto, type Toast, useGame } from '../game/store.ts';
import { engine } from '../lib/engine.ts';
import { fmt, money, short, useT } from '../lib/i18n.ts';
import { playerColor } from '../lib/look.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { VITAL } from '../ui/icons.tsx';
import { Btn, Meter, Pill } from '../ui/kit.tsx';

export const indexOf = (s: GameState, id: string) => Object.keys(s.players).sort().indexOf(id);

const PIPS: Record<number, [number, number][]> = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [1, 3], [3, 1], [3, 3]], 5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]], 6: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]] };
/** Which way to turn the cube so that a number faces the viewer. */
const FACE: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
function Die({ n, i }: { n: number; i: number }) {
  const [x, y] = FACE[n]!, out = 'translateZ(calc(var(--d) / 2))', sides: [number, string][] = [[1, out], [2, `rotateY(90deg) ${out}`], [3, `rotateX(90deg) ${out}`], [4, `rotateX(-90deg) ${out}`], [5, `rotateY(-90deg) ${out}`], [6, `rotateY(180deg) ${out}`]], wait = { animationDelay: `${i * 70}ms` };
  return (
    <div className="die-throw" style={wait}><div className="die" style={{ '--x': `${x}deg`, '--y': `${y}deg`, ...wait } as React.CSSProperties}>
      {sides.map(([v, tf]) => <div key={v} className="die-face" style={{ transform: tf }}><Pips n={v} /></div>)}
    </div></div>
  );
}
const Pips = ({ n }: { n: number }) => <>{PIPS[n]!.map(([r, c]) => <i key={`${r}${c}`} style={{ gridArea: `${r}/${c}`, background: n === 1 ? '#e63f56' : '#14324a' }} />)}</>;
/** What was rolled, small and flat, for as long as it matters. */
export function Rolled({ dice }: { dice: [number, number] }) {
  const t = useT();
  return <span role="img" aria-label={t('play.rolled', { a: dice[0], b: dice[1] })} data-rolled={dice.join()} className="flex shrink-0 gap-1">{dice.map((n, i) => <span key={i} className="grid size-8 grid-cols-3 grid-rows-3 rounded-lg bg-white p-1 shadow-[inset_0_0_0_1.5px_#b9cdd0] [&>i]:size-[6px] [&>i]:place-self-center [&>i]:rounded-full"><Pips n={n} /></span>)}</span>;
}
/** The throw itself, over the part of the board that no panel covers. */
export function Dice({ pad }: { pad: { l: number; r: number; t: number; b: number } }) {
  const t = useT(), d = useGame((s) => s.dice), s = useGame((g) => g.state), own = useGame((g) => g.me) === d?.p; if (!d || !s) return null;
  return (
    <div key={d.n} data-dice={d.dice.join()} className={`a-fade pointer-events-none absolute inset-0 z-20 grid place-content-center justify-items-center gap-9 ${own ? 'bg-[#08222f]/45' : ''}`} style={{ '--d': own ? '92px' : '68px', '--roll': `${d.roll}ms`, paddingLeft: pad.l, paddingRight: pad.r, paddingTop: pad.t, paddingBottom: pad.b } as React.CSSProperties}>
      <div className="flex gap-11">{d.dice.map((n, i) => <Die key={i} n={n} i={i} />)}</div>
      <div className="a-pop rounded-[20px] bg-sea-deep px-6 py-2.5 text-center text-white shadow-2xl" style={{ animationDelay: `${d.roll * 0.8}ms`, animationFillMode: 'backwards' }}><div className="font-display nums text-3xl leading-tight">{d.dice[0]} + {d.dice[1]}</div><div className="font-display">{s.players[d.p]!.name}: {t('play.reach', { n: d.reach })}</div></div>
    </div>
  );
}

export function Toasts() {
  const t = useT(), list = useGame((s) => s.toasts);
  return <div role="status" aria-live="polite" className="pointer-events-none flex flex-col items-center gap-2">{list.map((m) => <div key={m.id} className={`a-pop max-w-[min(92vw,30rem)] rounded-2xl px-4 py-2 text-center font-medium shadow-lg ${m.tone === 'bad' ? 'bg-bad text-white' : m.tone === 'good' ? 'bg-leaf text-white' : 'bg-card text-ink'}`}>{t(m.key, m.params)}</div>)}</div>;
}
export function Banner({ b }: { b: Toast | null }) {
  const t = useT(); if (!b) return null;
  return <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center p-6"><div key={b.id} className={`a-pop font-display max-w-xl rounded-[22px] px-8 py-5 text-center text-[1.5rem] leading-snug shadow-2xl ${b.tone === 'bad' ? 'bg-bad text-white' : b.tone === 'good' ? 'bg-mango text-[#3b2500]' : 'bg-sea-deep text-white'}`}>{t(b.key, b.params)}</div></div>;
}
/** The boarding pass shown while the board changes to another world. */
export function Trip() {
  const t = useT(), trip = useGame((s) => s.trip), s = useGame((g) => g.state); if (!trip || !s) return null;
  const p = s.players[trip.p]!;
  return (
    <div className="a-fade absolute inset-0 z-40 grid place-items-center bg-sea-deep/92 p-5"><div className="ticket a-pop flex w-full max-w-md items-stretch" style={{ '--at': '72%' } as React.CSSProperties}>
      <div className="w-[72%] p-5"><div className="text-sm text-soft">{t('trip.pass')}</div><div className="font-display truncate text-xl">{p.name}</div><div className="mt-3 flex items-center gap-2 font-display"><span>{t(`worlds.${trip.from}.name`)}</span><CaretDoubleRight className="shrink-0 text-guava" weight="bold" /><span>{t(`worlds.${trip.to}.name`)}</span></div></div>
      <div className="tear grid flex-1 place-items-center p-3"><Avatar look={p.look} size={60} /></div>
    </div></div>
  );
}
/** Small numbers that float up when something changed. */
export function Deltas() {
  const t = useT(), list = useGame((s) => s.deltas);
  return <div aria-hidden className="pointer-events-none flex flex-wrap justify-center gap-1.5">{list.map((d) => { const good = d.key === 'stress' ? d.v < 0 : d.v > 0; return <span key={d.id} className={`nums rounded-full px-2.5 py-0.5 text-sm font-bold text-white ${good ? 'bg-leaf' : 'bg-bad'}`} style={{ animation: 'float-up 1.6s ease-in forwards' }}>{t(`stat.${d.key}`)} {d.v > 0 ? '+' : '−'}{d.key === 'money' ? money(Math.abs(d.v)) : fmt(Math.abs(d.v))}</span>; })}</div>;
}

export function Ap({ p, big }: { p: Player; big?: boolean }) {
  const t = useT();
  return <span className={`nums inline-flex items-center gap-1 rounded-full bg-mango font-bold text-[#3b2500] ${big ? 'px-3.5 py-1 text-lg' : 'px-2.5 py-0.5'}`} title={t('ui.apLeft', { n: p.ap })}><Lightning weight="fill" /><span aria-hidden>{p.ap}{big && <span className="ml-1 text-[.72em] font-semibold">{t('ui.ap')}</span>}</span><span className="sr-only">{t('ui.apLeft', { n: p.ap })}</span></span>;
}
const vitals = (p: Player) => Object.entries(VITAL).map(([k, v]) => { const n = Math.round(p[k as 'health']), warn = v.bad ? n > 70 : n < 25; return { k, n, I: v.icon, warn, color: warn ? '#c22f43' : v.color }; });
/** The five needs side by side, for narrow places. */
export function MiniVitals({ p, names }: { p: Player; names?: boolean }) {
  const t = useT();
  return <div className="grid grid-cols-5 gap-1.5">{vitals(p).map(({ k, n, I, warn, color }) => <div key={k} title={t(`stat.${k}`)} className={`min-w-0 rounded-lg px-1 py-0.5 ${warn ? 'bg-bad/15' : ''}`}><div className="flex items-center justify-center gap-0.5"><I size={16} weight="fill" color={color} className="shrink-0" /><b aria-hidden className="nums text-[12px] leading-4">{n}</b></div><Meter value={n} color={color} label={t(`stat.${k}`)} thin />{names && <div aria-hidden className="mt-0.5 truncate text-center text-[10.5px] leading-[13px]">{t(`stat.${k}`)}</div>}</div>)}</div>;
}
/** The same with room for words. */
export function Vitals({ p }: { p: Player }) {
  const t = useT();
  return <div className="space-y-1">{vitals(p).map(({ k, n, I, warn, color }) => <div key={k} className={`grid grid-cols-[18px_5.6rem_1fr_1.7rem] items-center gap-1.5 rounded-lg px-1 text-[.9em] leading-[22px] ${warn ? 'bg-bad/15' : ''}`}><I size={18} weight="fill" color={color} /><span className="truncate">{t(`stat.${k}`)}</span><Meter value={n} color={color} label={t(`stat.${k}`)} thin /><b aria-hidden className="nums text-right">{n}</b></div>)}</div>;
}
/** The time left to plan or to act. */
export function Timer() {
  const t = useT(), timer = useGame((s) => s.timer), [, tick] = useState(0);
  useEffect(() => { if (!timer) return; const i = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(i); }, [timer]);
  if (!timer) return null; const left = Math.max(0, Math.ceil((timer.until - Date.now()) / 1000));
  return <Pill tone={left <= 10 ? 'bad' : 'plain'} icon={<Clock weight="bold" />}><span aria-label={t('play.timeLeft', { n: left })}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></Pill>;
}

/** Everyone in the game, best score first, with whose turn it is. */
export function Standings({ s, me }: { s: GameState; me: string }) {
  const t = useT(), list = Object.values(s.players).map((p) => ({ p, h: p.history.at(-1), i: indexOf(s, p.id) })).sort((a, b) => (b.h?.score ?? 0) - (a.h?.score ?? 0));
  return (
    <ol className="space-y-1.5">{list.map(({ p, h, i }) => { const on = s.phase === 'turn' && s.order[s.turn] === p.id, was = p.history.at(-2), up = h && was ? h.net - was.net : 0; return (
      <li key={p.id} className={`flex items-center gap-2.5 rounded-2xl px-2 py-1.5 ${on ? 'bg-mango/35' : p.id === me ? 'bg-card' : ''}`}><Avatar look={p.look} size={38} ring={playerColor(i)} /><div className="min-w-0 flex-1 leading-tight"><div className="truncate font-medium">{p.name}{p.away && <Pill>{t('play.away')}</Pill>}</div><div className="truncate text-[.8em] text-soft">{t(`worlds.${p.world}.name`)}{s.phase === 'planning' && !isAuto(s, p.id) && ` · ${t(p.plan ? 'play.ready' : 'play.thinking')}`}</div></div><div className="nums text-right leading-tight"><b>{h?.score ?? 0}</b><div className="flex items-center justify-end gap-0.5 text-[.78em] text-soft">{up > 0 ? <TrendUp className="text-leaf" weight="bold" /> : up < 0 ? <TrendDown className="text-bad" weight="bold" /> : null}{short(h?.net ?? p.money)}</div></div></li>); })}</ol>
  );
}
export function Feed({ max = 40 }: { max?: number }) {
  const t = useT(), list = useGame((s) => s.feed), s = useGame((g) => g.state)!;
  return <ol className="space-y-1 text-[.88em] leading-snug">{[...list].reverse().slice(0, max).map((f) => f.key === 'feed.round' ? <li key={f.id} className="font-display pt-1.5 text-sea">{t(f.key, f.params)}</li> : <li key={f.id} className="flex gap-1"><Dot size={20} weight="bold" className="-ml-1 shrink-0" color={f.p ? playerColor(indexOf(s, f.p)) : '#55708a'} /><span className={f.tone === 'bad' ? 'text-[#9c1f32]' : f.tone === 'good' ? 'text-leaf-deep' : ''}>{f.p && <b>{s.players[f.p]!.name} </b>}{t(f.key, f.params)}</span></li>)}</ol>;
}

const nameOf = (s: GameState, me: string, id: string) => { const n = engine.board(s.players[me]!.world).nodes.get(id)!; return n.loc?.name ?? `tile.${n.kind}.name`; };
/** The big button is always the next thing to do: roll, go to the picked place, hand in the plan or end the turn. */
export function MainButton({ compact, wide, dests, go, things }: { compact?: boolean; wide?: boolean; dests: string[]; go: (id: string) => void; things?: () => void }) {
  const t = useT(), rolling = useGame((g) => !!g.dice), outcome = useGame((g) => g.outcome), s = useGame((g) => g.state)!, me = useGame((g) => g.me)!, busy = useGame((g) => g.busy), plan = useGame((g) => g.plan), picked = useGame((g) => g.picked), p = s.players[me]!, size = `${compact ? '' : '!min-h-[58px] !px-6 !text-xl'} ${wide ? 'w-full !min-h-[52px] !text-lg' : ''}`;
  let may = canAct(s, me) && !busy;
  if (s.phase === 'reacting') return <Btn className={size} disabled>{t(p.pending.length ? 'play.answer' : 'play.waiting')}</Btn>;
  const now = s.players[s.order[s.turn] ?? me]!; // after the last turn there is nobody left to wait for
  if (s.phase !== 'planning' && now.id !== me) return <Btn className={size} disabled><Avatar look={now.look} size={28} />{t('play.turnOf', { who: now.name })}</Btn>;
  if (may && picked && dests.includes(picked)) return <Btn kind="go" className={size} icon={<Footprints weight="fill" className="shrink-0" />} data-main="go" onClick={() => go(picked)}>{t('play.goTo', { place: t(nameOf(s, me, picked)) })}</Btn>;
  if (s.phase === 'planning') return <Btn kind="go" className={size} disabled={!may} data-main="plan" onClick={() => act({ type: 'plan', ...plan })}>{p.plan ? t('play.waiting') : t('play.submit')}</Btn>;
  if (!p.dice || rolling) return <Btn kind="go" className={`${size} ${may ? 'a-nudge' : ''}`} icon={<DiceFive weight="fill" className="shrink-0" />} disabled={!may} data-main="roll" onClick={() => act({ type: 'roll' })}>{t('play.roll')}</Btn>;
  may &&= !p.pending.length && !outcome; // an event card has to be answered and read first
  // quiet while there is still something to do, so that nobody ends a turn by mistake
  const end = <Btn {...(!p.ap && { kind: 'go' as const })} className={size} disabled={!may} data-main="end" onClick={() => act({ type: 'end' })}>{t('act.end')}</Btn>;
  // on phones the panel with the things to do is closed, so the way there gets the strong colour
  return things && p.moved && p.ap ? <div className={`flex gap-2 ${wide ? '' : 'flex-col'}`}>{end}<Btn kind="go" className={size} disabled={!may} data-things onClick={things}>{t('play.doThings')}</Btn></div> : end;
}
function useStep(dests: string[]) {
  const rolling = useGame((g) => !!g.dice), s = useGame((g) => g.state)!, me = useGame((g) => g.me)!, plan = useGame((g) => g.plan), picked = useGame((g) => g.picked), p = s.players[me]!, planning = s.phase === 'planning';
  if (!canAct(s, me) || s.phase === 'reacting') return null;
  const aim = !!picked && dests.includes(picked), steps = planning ? ['pick', 'plan', 'send'] : ['roll', 'move', 'act', 'end'];
  const at = planning ? (plan.acts.length ? 2 : plan.to ? 1 : 0) : !p.dice || rolling ? 0 : !p.moved ? 1 : p.ap > 0 ? 2 : 3;
  const key = aim ? 'hint.go' : planning ? (plan.to ? 'hint.planAct' : 'hint.plan') : ['hint.roll', 'hint.move', 'hint.act', 'hint.end'][at]!;
  return { steps, at, key, n: planning || !p.moved ? p.reach : p.ap, dice: p.dice && !p.moved && !rolling ? p.dice : null };
}
/** What to do next, in one line. */
export function Hint({ dests }: { dests: string[] }) {
  const t = useT(), busy = useGame((g) => g.busy), h = useStep(dests);
  return h && !busy ? <p className="font-display flex items-center gap-2 rounded-2xl bg-sea-deep/90 px-3 py-1.5 text-center text-[.92em] leading-snug text-white">{h.dice && <Rolled dice={h.dice} />}{t(h.key, { n: h.n })}</p> : null;
}
/** Where in the turn the player is, what was rolled and what to do now. */
export function Guide({ dests }: { dests: string[] }) {
  const t = useT(), h = useStep(dests); if (!h) return null;
  return (
    <div className="@container w-full">
      <ol aria-label={t('step.label')} className="flex items-center gap-1.5">{h.steps.map((k, i) => <li key={k} aria-current={i === h.at ? 'step' : undefined} className={`flex items-center gap-1.5 ${i ? 'min-w-0 flex-1 before:h-0.5 before:min-w-2 before:flex-1 before:rounded before:bg-ink/20' : ''}`}>
        <span className={`nums grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-bold ${i < h.at ? 'bg-leaf text-white' : i === h.at ? 'bg-guava text-white' : 'bg-ink/12'}`}>{i < h.at ? <Check size={14} weight="bold" aria-hidden /> : i + 1}</span><span className={`font-display text-[.9em] whitespace-nowrap ${i === h.at ? '' : 'text-soft max-[1240px]:sr-only @max-[430px]:sr-only'}`}>{t(`step.${k}`)}</span></li>)}</ol>
      <p className="mt-1.5 flex min-h-8 items-center gap-2 leading-snug font-medium">{h.dice && <Rolled dice={h.dice} />}<span>{t(h.key, { n: h.n })}</span></p>
    </div>
  );
}
/** The steps lined up for this round in simultaneous mode. */
export function PlanList() {
  const t = useT(), s = useGame((g) => g.state)!, plan = useGame((g) => g.plan), x = engine.x; if (s.phase !== 'planning' || (!plan.to && !plan.acts.length)) return null;
  const drop = (i: number) => useGame.setState((g) => ({ plan: { ...g.plan, acts: g.plan.acts.filter((_a, j) => j !== i) } })), node = plan.to && engine.board(x.worldOf.get(plan.to)!).nodes.get(plan.to)!;
  return (
    <div className="panel p-3"><div className="font-display mb-1.5 text-[.95em]">{t('play.plan')}</div><div className="flex flex-wrap gap-1.5">
      {node && <button type="button" onClick={() => useGame.setState({ plan: { to: null, acts: [] }, picked: null })} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-guava px-3 text-sm font-medium text-white">{t(node.loc?.name ?? `tile.${node.kind}.name`)}<X weight="bold" aria-label={t('ui.remove')} /></button>}
      {plan.acts.map((a, i) => <button key={i} type="button" onClick={() => drop(i)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-medium">{i + 1}. {t(`act.${a.type}`)}<X weight="bold" aria-label={t('ui.remove')} /></button>)}
    </div></div>
  );
}
