import { type GameConfig, ROUND_CHOICES } from '@lj/engine';
import { content } from '../lib/engine.ts';
import { money, useT } from '../lib/i18n.ts';
import { THEMES } from '../board/themes.ts';
import { Segments, Toggle } from '../ui/kit.tsx';

/** The rules of one game, shared by local and online setup. */
export function RulesEditor({ c, set, readOnly }: { c: GameConfig; set: (c: GameConfig) => void; readOnly?: boolean }) {
  const t = useT(), up = (p: Partial<GameConfig>) => set({ ...c, ...p }), seg = <K extends 'events' | 'economy'>(k: K, ids: GameConfig[K][]) => <div><div className="mb-1">{t(`rule.${k}`)}</div><Segments label={t(`rule.${k}`)} value={c[k] as string} onChange={(v) => up({ [k]: v } as Partial<GameConfig>)} options={ids.map((id) => ({ id: id as string, name: t(`rule.${k}.${id}`) }))} /></div>;
  return (
    <fieldset disabled={readOnly} className="min-w-0 space-y-4">
      <div><div className="mb-1">{t('rule.world')}</div><div role="radiogroup" aria-label={t('rule.world')} className="grid grid-cols-2 gap-2 sm:grid-cols-5">{content.worlds.map((w) => { const th = THEMES[w.id]!, on = c.startWorld === w.id; return <button key={w.id} type="button" role="radio" aria-checked={on} data-world={w.id} onClick={() => up({ startWorld: w.id })} className={`min-h-20 rounded-2xl p-3 text-left text-white transition-transform ${on ? 'outline-4 outline-mango' : 'hover:brightness-110'}`} style={{ background: `linear-gradient(150deg, ${th.accent}, ${th.accentDeep})` }}><span className="font-display block text-[1.05em] leading-tight">{t(w.name)}</span><span className="mt-1 block text-[.8em] leading-snug">{t(w.tagline)}</span></button>; })}</div><p className="mt-2 text-[.9em] text-soft">{t(content.worlds.find((w) => w.id === c.startWorld)!.desc)}</p></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><div className="mb-1">{t('rule.mode')}</div><Segments label={t('rule.mode')} value={c.mode} onChange={(mode) => up({ mode, ...(mode === 'coop' && { pvp: false }) })} options={(['versus', 'coop'] as const).map((id) => ({ id, name: t(`rule.mode.${id}`) }))} /></div>
        <div><div className="mb-1">{t('rule.rounds')}</div><Segments label={t('rule.rounds')} value={c.rounds} onChange={(rounds) => up({ rounds })} options={ROUND_CHOICES.map((id) => ({ id, name: id }))} /></div>
        <div><div className="mb-1">{t('rule.turns')}</div><Segments label={t('rule.turns')} value={c.turns} onChange={(turns) => up({ turns })} options={(['turn', 'simultaneous'] as const).map((id) => ({ id, name: t(`rule.turns.${id}`) }))} /></div>
        <div><div className="mb-1">{t('rule.money')}</div><Segments label={t('rule.money')} value={c.money} onChange={(m) => up({ money: m })} options={[10000, 20000, 50000].map((id) => ({ id, name: money(id) }))} /></div>
        {seg('events', ['low', 'normal', 'high'])}{seg('economy', ['easy', 'normal', 'hard'])}
      </div>
      <div className="card divide-y divide-line px-4">{c.mode === 'versus' && <Toggle on={c.pvp} onChange={(pvp) => up({ pvp })} label={t('rule.pvp')} note={t('rule.pvpSub')} />}<Toggle on={c.worldEvents} onChange={(worldEvents) => up({ worldEvents })} label={t('rule.worldEvents')} note={t('rule.worldEventsSub')} /></div>
      <p className="text-[.88em] text-soft">{t(c.turns === 'turn' ? 'rule.turns.turnSub' : 'rule.turns.simultaneousSub')} {t(c.mode === 'coop' ? 'rule.mode.coopSub' : 'rule.mode.versusSub')}</p>
    </fieldset>
  );
}
