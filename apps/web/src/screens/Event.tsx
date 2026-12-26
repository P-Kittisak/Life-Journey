import { negotiateChance, PROMOTION } from '@lj/engine';
import { Airplane, Briefcase, CloudLightning, Coins, GlobeHemisphereEast, Heart, type Icon, Planet, Sparkle, UsersThree } from '@phosphor-icons/react';
import { act, useGame } from '../game/store.ts';
import { engine } from '../lib/engine.ts';
import { money, useT } from '../lib/i18n.ts';
import { Btn, Modal, Pill } from '../ui/kit.tsx';

const LOOK: Record<string, [Icon, string]> = { personal: [Heart, '#c9406e'], career: [Briefcase, '#14845f'], finance: [Coins, '#9c6400'], social: [UsersThree, '#2560c4'], travel: [Airplane, '#087d75'], disaster: [CloudLightning, '#b32640'], world: [GlobeHemisphereEast, '#0f7698'], space: [Planet, '#3b3a8f'], mystery: [Sparkle, '#6d43a8'], promotion: [Briefcase, '#14845f'] };

/** The story card for whatever just happened, and the answer to it. */
export function EventCard() {
  const t = useT(), state = useGame((s) => s.state)!, me = useGame((s) => s.me)!, busy = useGame((s) => s.busy), outcome = useGame((s) => s.outcome), handover = useGame((s) => s.handover), p = state.players[me]!, ev = p.pending[0], x = engine.x;
  const can = state.phase === 'reacting' || (state.phase === 'turn' && state.order[state.turn] === me);
  if (busy || handover) return null;
  if (outcome) {
    const e = x.by.events.get(outcome.event), [I, c] = LOOK[e?.cat ?? 'promotion']!, close = () => useGame.setState({ outcome: null });
    return <Modal title={t(e?.title ?? 'promotion.title')} onClose={close} plain><div className="p-6 text-center"><span className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl text-white" style={{ background: c }}><I size={32} weight="fill" /></span><p className="mx-auto max-w-[34ch] text-lg leading-relaxed">{t(outcome.text)}</p><Btn kind="go" className="mt-5 min-w-40" data-first onClick={close}>{t('ui.ok')}</Btn></div></Modal>;
  }
  if (!ev || !can) return null;
  const choose = (choice: number) => act({ type: 'choose', choice });
  if (ev.kind === 'promotion') {
    const po = p.job && x.by.postings.get(p.job.posting)!, title = po ? x.by.ladders.get(po.ladder)!.levels[p.job!.level + 1]?.title ?? '' : '';
    return <Frame cat="promotion" title={t('promotion.title')} text={t('promotion.text', { title })}>{PROMOTION.map((k, i) => <Choice key={k} onClick={() => choose(i)} label={t(`promotion.${k}`)} {...(k === 'negotiate' && { odds: Math.round(negotiateChance(p) * 100) })} />)}</Frame>;
  }
  const d = x.by.events.get(ev.id)!;
  return (
    <Frame cat={d.cat} title={t(d.title)} text={t(d.text)}>
      {d.choices.map((ch, i) => { const k = engine.choice(state, me, ch, ev.scale); return <Choice key={i} onClick={() => choose(i)} label={t(ch.label)} off={!k.open} cost={k.cost} {...(ch.outcomes.length > 1 && { odds: Math.round(k.odds[0]! * 100) })} {...(ch.skill && { skill: t(ch.skill[0] === 'intelligence' || ch.skill[0] === 'social' ? `stat.${ch.skill[0]}` : `cat.${ch.skill[0]}`), skilled: k.skilled })} />; })}
    </Frame>
  );
}
function Frame({ cat, title, text, children }: { cat: string; title: string; text: string; children: React.ReactNode }) {
  const t = useT(), [I, c] = LOOK[cat]!;
  return (
    <Modal title={title} plain>
      <div className="flex items-center gap-3 px-5 py-4 text-white" style={{ background: c }}><I size={34} weight="fill" /><div><div className="text-[.86em] text-white">{t(`event.${cat}`)}</div><div className="font-display text-xl leading-tight">{title}</div></div></div>
      <div className="p-5"><p className="text-[1.06em] leading-relaxed">{text}</p><div className="mt-4 space-y-2.5">{children}</div></div>
    </Modal>
  );
}
function Choice({ label, onClick, off, cost, odds, skill, skilled }: { label: string; onClick: () => void; off?: boolean; cost?: number; odds?: number; skill?: string; skilled?: boolean }) {
  const t = useT();
  return (
    <button type="button" data-choice disabled={off} onClick={onClick} className="ticket flex w-full items-stretch text-left transition-transform enabled:hover:translate-x-1 disabled:opacity-50">
      <span className="font-display flex min-h-14 w-[68%] items-center px-4 py-2.5 leading-snug">{label}</span>
      <span className="tear flex flex-1 flex-col items-center justify-center gap-1 px-2 py-2 text-center">{cost ? <b className="nums text-[.92em]">{money(cost)}</b> : <span className="text-[.85em] text-soft">{t('ui.free')}</span>}{odds !== undefined && <span className="nums text-[.8em] text-soft">{t('event.odds', { n: odds })}</span>}{skill && <Pill tone={skilled ? 'good' : 'plain'}>{skill}</Pill>}</span>
    </button>
  );
}
