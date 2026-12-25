import { isOpen } from '@lj/engine';
import { Bus, MapPin } from '@phosphor-icons/react';
import { look, useGame } from '../game/store.ts';
import { content, engine } from '../lib/engine.ts';
import { fmt, useT } from '../lib/i18n.ts';
import { FACILITY, RESOURCE, type PanelId } from '../ui/icons.tsx';
import { Btn, Fold, Pill } from '../ui/kit.tsx';
import { Do, Goto, Line, useMe } from './common.tsx';
import { WorldRow } from './lists.tsx';

export function Travel({ close }: { close: (p: PanelId | null) => void }) {
  const t = useT(), { p } = useMe(), board = engine.board(p.world), w = board.world, places = w.locations.filter((l) => isOpen(board, l.id, p.found));
  return (
    <div className="space-y-4">
      {w.space && <div className="card grid grid-cols-3 gap-2 p-3 text-center">{(['oxygen', 'fuel', 'cells'] as const).map((r) => { const I = RESOURCE[r]!; return <div key={r}><I size={22} weight="fill" className="mx-auto text-sea" /><b className="nums">{fmt(p.res[r])}</b><div className="text-[.8em] text-soft">{t(`res.${r}`)}</div></div>; })}</div>}
      <Fold title={t('travel.places', { world: w.name })}><p className="text-[.88em] text-soft">{t('travel.express')}</p>{places.map((l) => (
        <Line key={l.id} title={<span className="flex flex-wrap items-center gap-2">{t(l.name)}{p.node === l.id && <Pill tone="sun">{t('travel.here')}</Pill>}{!p.visited.includes(l.id) && <Pill>{t('travel.new')}</Pill>}</span>} sub={t(l.desc)}>
          <span className="flex w-full flex-wrap gap-1.5">{l.has.map((f) => { const F = FACILITY[f]; return <span key={f} title={t(`facility.${f}`)} className="inline-flex items-center gap-1 rounded-lg bg-ink/6 px-1.5 py-0.5 text-[.78em]"><F size={14} weight="fill" />{t(`facility.${f}`)}</span>; })}</span>
          <Btn size="sm" icon={<MapPin weight="fill" />} onClick={() => { look(w.id, l.id); useGame.setState({ picked: l.id }); close(null); }}>{t('ui.show')}</Btn>{p.node !== l.id && <Do small a={{ type: 'express', to: l.id }} icon={<Bus weight="fill" />} after={() => close(null)} />}
        </Line>))}</Fold>
      <Fold title={t('travel.worlds')}>{content.worlds.map((o) => <WorldRow key={o.id} w={o} />)}{!board.nodes.get(p.node)?.loc?.has.includes('gate') && <Goto onClick={() => { look(w.id, w.gate); useGame.setState({ picked: w.gate }); close(null); }}>{t('travel.toGate')}</Goto>}</Fold>
    </div>
  );
}
