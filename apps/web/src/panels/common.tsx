import { type Action, type Check, type Fx, type GameState, PAPER, type Player } from '@lj/engine';
import { ArrowRight, CreditCard, Lightning } from '@phosphor-icons/react';
import { type ReactNode, useMemo, useState } from 'react';
import { act, canAct, useGame } from '../game/store.ts';
import { engine } from '../lib/engine.ts';
import { fmt, money, tr, useT } from '../lib/i18n.ts';
import { CAT, RESOURCE, VITAL } from '../ui/icons.tsx';
import { Btn, Pill } from '../ui/kit.tsx';

/** While everyone plans at once, the screens show life as it will be after the steps lined up so far. */
export function ahead(s: GameState, me: string, plan: { to: string | null; acts: Action[] }): GameState {
  if (s.phase !== 'planning' || (!plan.to && !plan.acts.length)) return s;
  const p: Player = { ...s.players[me]!, node: plan.to ?? s.players[me]!.node, repeats: { ...s.players[me]!.repeats } }, next: GameState = { ...s, players: { ...s.players, [me]: p } };
  for (const a of plan.acts) { const k = engine.check(next, me, a); if (!k.ok) continue; p.ap -= k.ap; p.money -= k.cost; const key = a.type === 'buy' ? 'shop' : a.type === 'meet' ? `meet:${a.npc}` : a.type === 'care' ? `care:${a.pet}` : a.type === 'apply' ? `apply:${a.posting}` : a.type === 'hangout' ? `hang:${a.player}` : a.type; p.repeats[key] = (p.repeats[key] ?? 0) + 1; }
  return next;
}
export function useMe() {
  const state = useGame((g) => g.state)!, me = useGame((g) => g.me)!, plan = useGame((g) => g.plan);
  const s = useMemo(() => ahead(state, me, plan), [state, me, plan]);
  return { s, me, p: s.players[me]!, may: canAct(state, me) && !state.players[me]!.pending.length };
}

export function Cost({ k }: { k: Pick<Check, 'ap' | 'cost' | 'chance'> }) {
  if (!k.ap && !k.cost && k.chance === undefined) return null;
  return (
    <span className="nums inline-flex items-center gap-2 text-[.86em]">
      {k.ap > 0 && <span className="inline-flex items-center gap-0.5"><Lightning size={14} weight="fill" aria-label={tr('ui.ap')} />{k.ap}</span>}
      {k.cost > 0 && <span>{money(k.cost)}</span>}
      {k.chance !== undefined && <span>{tr('ui.chanceN', { n: Math.round(k.chance * 100) })}</span>}
    </span>
  );
}
/** One thing a player can do. It asks the rules what it costs, and says why when it is not possible. */
export function Do({ a, children, kind, icon, small, full, after, quiet }: { a: Action; children?: ReactNode; kind?: 'go' | 'sun' | 'leaf'; icon?: ReactNode; small?: boolean; full?: boolean; after?: () => void; quiet?: boolean }) {
  const t = useT(), { s, me, may } = useMe(), k = engine.check(s, me, a), planning = s.phase === 'planning' && !PAPER.has(a.type), on = may && k.ok;
  const why = !may ? null : !k.ok && k.why ? t(k.why, k.params) : null;
  const go = () => { if (planning) useGame.setState((g) => ({ plan: { ...g.plan, acts: [...g.plan.acts, a] } })); else act(a); after?.(); };
  return (
    <span className={`inline-flex flex-col ${full ? 'w-full' : 'max-w-full'}`}>
      <Btn {...(kind && { kind })} {...(small && { size: 'sm' as const })} {...(icon !== undefined && { icon })} disabled={!on} onClick={go} data-act={a.type} className={full ? 'w-full' : ''}><span className="flex flex-wrap items-center justify-center gap-x-2 leading-tight">{children ?? t(`act.${a.type}`)}<Cost k={k} /></span></Btn>
      {why && !quiet && <span className="mt-1 text-center text-[.78em] leading-tight text-soft">{why}</span>}
    </span>
  );
}

const sign = (n: number) => `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
/** What something gives, as small labels. */
export function Gains({ fx, scale = 1 }: { fx: Fx; scale?: number }) {
  const t = useT(), out: ReactNode[] = [], add = (k: string, text: string, good: boolean, icon?: ReactNode) => out.push(<Pill key={k} tone={good ? 'good' : 'bad'} icon={icon}>{text}</Pill>);
  if (fx.money) add('money', `${fx.money > 0 ? '+' : '−'}${money(Math.abs(fx.money * scale))}`, fx.money > 0);
  for (const k of ['health', 'happiness', 'energy', 'stress', 'hygiene'] as const) if (fx[k]) { const I = VITAL[k]!.icon; add(k, `${t(`stat.${k}`)} ${sign(fx[k])}`, k === 'stress' ? fx[k] < 0 : fx[k] > 0, <I size={13} weight="fill" />); }
  for (const k of ['intelligence', 'social', 'xp'] as const) if (fx[k]) add(k, `${t(`stat.${k}`)} ${sign(fx[k])}`, fx[k] > 0);
  if (fx.skill) add('skill', `${t('ui.skill')} ${sign(fx.skill[1])}`, fx.skill[1] > 0);
  if (fx.card) add('card', `${t('ui.card')} +${fx.card}`, true, <CreditCard size={13} weight="fill" />);
  if (fx.relic) add('relic', t('ui.relic1'), true);
  if (fx.perf) add('perf', `${t('work.perf')} ${sign(fx.perf)}`, fx.perf > 0);
  if (fx.ap) add('ap', `${t('ui.ap')} ${sign(fx.ap)}`, fx.ap > 0);
  for (const k in fx.res) { const I = RESOURCE[k]!, v = fx.res[k as 'fuel']!; add(k, `${t(`res.${k}`)} ${sign(v)}`, v > 0, <I size={13} weight="fill" />); }
  if (fx.bizRep) add('rep', `${t('biz.rep')} ${sign(fx.bizRep)}`, fx.bizRep > 0); if (fx.bizSat) add('sat', `${t('biz.sat')} ${sign(fx.bizSat)}`, fx.bizSat > 0);
  if (fx.affection) add('aff', `${t('people.bond')} ${sign(fx.affection)}`, fx.affection > 0); if (fx.bond) add('bond', `${t('people.petBond')} ${sign(fx.bond)}`, fx.bond > 0);
  if (fx.discover) add('find', t('ui.secret'), true); if (fx.buff) add('buff', t('ui.buff'), true);
  return <span className="flex flex-wrap gap-1.5">{out}</span>;
}
export const CatIcon = ({ cat, size = 18 }: { cat: string; size?: number }) => { const I = CAT[cat]!; return <I size={size} weight="fill" className="shrink-0" />; };

/** A box with a title, some text and buttons: the usual line in a list. */
export function Line({ icon, title, sub, right, children, tone }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; children?: ReactNode; tone?: 'on' }) {
  return (
    <div className={`card p-3 ${tone === 'on' ? 'ring-2 ring-mango' : ''}`}>
      <div className="flex items-start gap-3">{icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-paper text-sea">{icon}</span>}<div className="min-w-0 flex-1"><div className="font-display leading-snug">{title}</div>{sub && <div className="text-[.88em] leading-snug text-soft">{sub}</div>}</div>{right && <div className="nums shrink-0 text-right">{right}</div>}</div>
      {children && <div className="mt-2.5 flex flex-wrap items-start gap-2">{children}</div>}
    </div>
  );
}
/** Lets the player choose an amount with a few taps. */
export function Amount({ max, onPick, label, disabled, steps = [1000, 5000, 20000] }: { max: number; onPick: (n: number) => void; label: string; disabled?: boolean; steps?: number[] }) {
  const t = useT(), [v, set] = useState(''), n = Math.floor(Number(v)), ok = !disabled && n > 0 && n <= max;
  return (
    <div className="w-full">
      <div className="flex gap-2"><input className="field nums" type="number" inputMode="numeric" min={1} max={Math.floor(max)} placeholder={t('ui.amount')} aria-label={`${label}: ${t('ui.amount')}`} value={v} onChange={(e) => set(e.target.value)} /><Btn kind="leaf" disabled={!ok} onClick={() => { onPick(n); set(''); }}>{label}</Btn></div>
      <div className="mt-2 flex flex-wrap gap-1.5">{steps.filter((x) => x <= max).map((x) => <button key={x} type="button" className="nums min-h-9 rounded-full bg-ink/8 px-3 text-sm hover:bg-ink/15" onClick={() => set(String(x))}>{fmt(x)}</button>)}{max >= 1 && <button type="button" className="min-h-9 rounded-full bg-ink/8 px-3 text-sm hover:bg-ink/15" onClick={() => set(String(Math.floor(max)))}>{t('ui.all')}</button>}</div>
    </div>
  );
}
export const Goto = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <button type="button" onClick={onClick} className="inline-flex min-h-10 items-center gap-1 font-medium text-sea underline-offset-4 hover:underline">{children}<ArrowRight weight="bold" /></button>;
