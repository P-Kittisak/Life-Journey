import { type NpcDef, type Player } from '@lj/engine';
import { Baby, Gift, Heart, Sword } from '@phosphor-icons/react';
import { useState } from 'react';
import { act, useGame } from '../game/store.ts';
import { content, engine } from '../lib/engine.ts';
import { playerColor } from '../lib/look.ts';
import { short, useT } from '../lib/i18n.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Empty, Fold, Meter, Pill } from '../ui/kit.tsx';
import { Amount, Do, useMe } from './common.tsx';
import { placeName } from './lists.tsx';
import { Pets } from './more.tsx';

function Npc({ n }: { n: NpcDef }) {
  const t = useT(), { p } = useMe(), b = p.bonds[n.id], [gift, setGift] = useState(''), gifts = Object.keys(p.items).filter((i) => { const it = engine.x.by.items.get(i)!; return it.kind === 'gift' || it.kind === 'food'; }), item = gifts.includes(gift) ? gift : gifts[0];
  return (
    <div className="card p-3">
      <div className="flex items-start gap-3"><Avatar look={n.look} size={56} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3>{t(n.name)}</h3>{b && b.stage !== 'friend' && <Pill tone="bad" icon={<Heart size={12} weight="fill" />}>{t(`people.${b.stage}`)}</Pill>}{n.loc === p.node && <Pill tone="sun">{t('people.here')}</Pill>}</div><p className="text-[.88em] text-soft">{t(n.job)} · {t(placeName(n.loc))}</p></div></div>
      <p className="mt-2 text-[.9em]">{t(n.bio)}</p>
      <div className="my-2 grid grid-cols-[1fr_2.4rem] items-center gap-2"><Meter value={b?.aff ?? 0} color="#e63f56" label={t('people.bond')} /><span className="nums text-right text-sm font-semibold">{Math.round(b?.aff ?? 0)}</span></div>
      <p className="mb-2 text-[.82em] text-soft">{t('people.likes')}: {n.likes.map((l) => t(`tag.${l}`)).join(', ')}</p>
      <div className="flex flex-wrap items-start gap-2">
        <Do small kind="leaf" a={{ type: 'meet', npc: n.id }} />
        {(b?.aff ?? 0) >= 30 && <Do small a={{ type: 'date', npc: n.id }} icon={<Heart weight="fill" />} />}
        {b?.stage === 'dating' && <Do small kind="go" a={{ type: 'propose', npc: n.id }} />}
        {item && <span className="flex flex-wrap items-start gap-1.5"><select aria-label={t('act.gift')} className="field !min-h-9 !w-auto !py-1 text-sm" value={item} onChange={(e) => setGift(e.target.value)}>{gifts.map((g) => <option key={g} value={g}>{t(engine.x.by.items.get(g)!.name)}</option>)}</select><Do small a={{ type: 'gift', npc: n.id, item }} icon={<Gift weight="fill" />} /></span>}
      </div>
    </div>
  );
}
function Rival({ o }: { o: Player }) {
  const t = useT(), { s, p, may } = useMe(), i = Object.keys(s.players).sort().indexOf(o.id), h = o.history.at(-1);
  return (
    <div className="card p-3">
      <div className="flex items-center gap-3"><Avatar look={o.look} size={48} ring={playerColor(i)} /><div className="min-w-0 flex-1"><h3 className="truncate">{o.name}</h3><p className="text-[.86em] text-soft">{t(engine.x.by.roles.get(o.role)!.name)} · {t(`worlds.${o.world}.name`)}</p></div>{h && <div className="nums text-right text-[.9em]"><b>{h.score}</b> {t('ui.pts')}<div className="text-soft">{short(h.net)}</div></div>}</div>
      <div className="mt-2.5 flex flex-wrap items-start gap-2"><Do small kind="leaf" a={{ type: 'hangout', player: o.id }} />{s.config.pvp && o.node === p.node && (['intelligence', 'social', 'health'] as const).map((on) => <Do key={on} small quiet a={{ type: 'challenge', player: o.id, on }} icon={<Sword weight="fill" />}>{t('people.duel', { on: `stat.${on}` })}</Do>)}</div>
      <Fold title={t('act.give')} open={false}><Amount label={t('act.give')} max={p.money} disabled={!may} steps={[500, 2000, 10000]} onPick={(n) => { if (s.phase === 'planning') useGame.setState((g) => ({ plan: { ...g.plan, acts: [...g.plan.acts, { type: 'give', player: o.id, amount: n }] } })); else act({ type: 'give', player: o.id, amount: n }); }} /></Fold>
    </div>
  );
}
export function People() {
  const t = useT(), { s, p, me } = useMe(), here = content.npcs.filter((n) => n.world === p.world).sort((a, b) => (p.bonds[b.id]?.aff ?? 0) - (p.bonds[a.id]?.aff ?? 0)), married = Object.values(p.bonds).some((b) => b.stage === 'married'), others = Object.values(s.players).filter((o) => o.id !== me);
  return (
    <div className="space-y-4">
      {(married || p.kids > 0) && <div className="card flex flex-wrap items-center justify-between gap-3 p-3"><span className="flex items-center gap-2"><Baby size={22} weight="fill" className="text-guava" />{t('people.kids', { n: p.kids })}</span>{married && p.kids < 3 && <Do small a={{ type: 'child' }} />}</div>}
      <Fold title={t('people.folks')}>{here.map((n) => <Npc key={n.id} n={n} />)}</Fold>
      {others.length > 0 && <Fold title={t('people.players')}>{others.map((o) => <Rival key={o.id} o={o} />)}</Fold>}
      <Fold title={t('people.pets')}>{p.pets.length ? <Pets /> : <Empty>{t('people.noPets')}</Empty>}</Fold>
    </div>
  );
}
