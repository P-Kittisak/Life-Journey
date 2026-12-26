import { BatteryFull, Cards, Compass, DiceFive, Lightning, SpeakerHigh, SpeakerSlash, Trophy } from '@phosphor-icons/react';
import { useUi } from '../game/ui.ts';
import { useT } from '../lib/i18n.ts';
import { useSettings } from '../lib/settings.ts';
import { TILE } from '../ui/icons.tsx';
import { TILE_COLORS } from '../board/themes.ts';
import { Btn, Modal, Segments, Slider, Toggle } from '../ui/kit.tsx';

export function SettingsModal() {
  const t = useT(), s = useSettings(), set = s.set;
  return (
    <Modal title={t('set.title')} onClose={() => useUi.setState({ settings: false })}>
      <div className="space-y-5">
        <div><div className="mb-1 font-medium">{t('set.lang')}</div><Segments label={t('set.lang')} value={s.lang} onChange={(lang) => set({ lang })} options={[{ id: 'th', name: 'ไทย' }, { id: 'en', name: 'English' }]} /></div>
        <div className="card space-y-3 p-4"><Slider label={t('set.music')} value={s.music} onChange={(music) => set({ music })} /><Slider label={t('set.sfx')} value={s.sfx} onChange={(sfx) => set({ sfx })} /><Btn size="sm" icon={s.muted ? <SpeakerSlash weight="fill" /> : <SpeakerHigh weight="fill" />} aria-pressed={s.muted} onClick={() => set({ muted: !s.muted })}>{t(s.muted ? 'set.unmute' : 'set.mute')}</Btn></div>
        <div><div className="mb-1 font-medium">{t('set.quality')}</div><Segments label={t('set.quality')} value={s.quality} onChange={(quality) => set({ quality })} options={(['auto', 'low', 'medium', 'high', 'ultra'] as const).map((id) => ({ id, name: t(`set.q.${id}`) }))} /><p className="mt-1 text-[.86em] text-soft">{t('set.qualitySub')}</p></div>
        <div><div className="mb-1 font-medium">{t('set.speed')}</div><Segments label={t('set.speed')} value={s.speed} onChange={(speed) => set({ speed })} options={([1, 2, 4] as const).map((id) => ({ id, name: `${id}×` }))} /></div>
        <div className="card divide-y divide-line px-4"><Toggle on={s.largeText} onChange={(largeText) => set({ largeText })} label={t('set.large')} /><Toggle on={s.calm} onChange={(calm) => set({ calm })} label={t('set.calm')} note={t('set.calmSub')} /></div>
      </div>
    </Modal>
  );
}
export function HelpModal() {
  const t = useT(), close = () => { useUi.setState({ help: false }); useSettings.getState().set({ seenHelp: true }); };
  return (
    <Modal title={t('help.title')} onClose={close} wide foot={<Btn kind="go" onClick={close}>{t('help.go')}</Btn>}>
      <div className="space-y-5">
        <p className="text-[1.05em]">{t('help.intro')}</p>
        <div className="grid gap-3 sm:grid-cols-2">{([['roll', DiceFive], ['act', Lightning], ['stats', BatteryFull], ['cards', Cards], ['worlds', Compass], ['win', Trophy]] as const).map(([k, I]) => <div key={k} className="card flex gap-3 p-3.5"><I size={30} weight="fill" className="shrink-0 text-guava" /><div><h3>{t(`help.${k}`)}</h3><p className="text-[.92em] text-soft">{t(`help.${k}Sub`)}</p></div></div>)}</div>
        <section><h3 className="mb-2 text-lg">{t('help.tiles')}</h3><div className="grid gap-2 sm:grid-cols-2">{Object.entries(TILE_COLORS).map(([k, c]) => { const I = TILE[k]!; return <div key={k} className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full border-3 border-white text-white" style={{ background: c }}><I size={20} weight="fill" /></span><span className="leading-snug"><b className="font-display">{t(`tile.${k}.name`)}</b> <span className="text-[.92em] text-soft">{t(`tile.${k}.desc`)}</span></span></div>; })}</div></section>
        <section><h3 className="mb-2 text-lg">{t('help.keys')}</h3><p className="text-[.95em]">{t('help.keysSub')}</p></section>
      </div>
    </Modal>
  );
}
