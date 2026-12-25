import { Play, SkipForward, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '../audio/audio.ts';
import { useT } from '../lib/i18n.ts';
import { useSettings } from '../lib/settings.ts';
import { Btn } from '../ui/kit.tsx';
import posterTall from './poster-tall.webp';
import posterWide from './poster-wide.webp';
import tall from './trailer-tall.mp4';
import wide from './trailer-wide.mp4';
import en from './trailer.en.vtt?no-inline';
import th from './trailer.th.vtt?no-inline';

/** Whether the film should open by itself: once, and not for people who asked for less movement or less data. */
export function firstVisit() {
  const { seenFilm, calm } = useSettings.getState(), net = (navigator as { connection?: { saveData?: boolean } }).connection;
  return !seenFilm && !calm && !net?.saveData && navigator.onLine;
}
/** One minute about the game. `auto` means that nobody asked for it: then it steps aside if it cannot be played. */
export function Film({ auto, onClose }: { auto: boolean; onClose: () => void }) {
  const t = useT(), lang = useSettings((s) => s.lang), video = useRef<HTMLVideoElement>(null), skip = useRef<HTMLButtonElement>(null), [upright] = useState(() => innerHeight > innerWidth), [muted, setMuted] = useState(false), [state, setState] = useState<'load' | 'play' | 'ask' | 'failed'>('load');
  const close = () => { useSettings.getState().set({ seenFilm: true }); onClose(); }, end = useRef(close); end.current = close;
  const failed = () => { if (auto) onClose(); else setState('failed'); };
  useEffect(() => {
    const v = video.current!, root = document.getElementById('root')!, before = document.activeElement as HTMLElement | null, { muted: off } = useSettings.getState(); let gone = false;
    audio.hush(true); root.inert = true; skip.current?.focus(); v.volume = 0.8;
    // browsers only let a page make sound after a tap or a key, so the first time it often has to start silently
    const start = async () => { v.muted = off; try { await v.play(); } catch (e) { if (gone || (e as Error).name !== 'NotAllowedError') return; v.muted = true; try { await v.play(); } catch { if (!gone) setState('ask'); } } if (!gone) setMuted(v.muted); };
    void start();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); end.current(); } }, hide = () => { if (document.hidden) v.pause(); else void v.play().catch(() => undefined); };
    addEventListener('keydown', key, true); document.addEventListener('visibilitychange', hide);
    return () => { gone = true; removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', hide); v.pause(); root.inert = false; audio.hush(false); before?.focus?.(); };
  }, []);
  const sound = (on: boolean) => { const v = video.current!; v.muted = !on; setMuted(!on); if (on && v.currentTime < 10) v.currentTime = 0; /* the opening is made for the ear too */ void v.play().catch(() => undefined); };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('film.title')} data-film={state} className="fixed inset-0 z-[70] bg-[#08222f]">
      <video ref={video} className="absolute inset-0 size-full object-contain" src={upright ? tall : wide} poster={upright ? posterTall : posterWide} playsInline preload="auto" onPlaying={() => setState('play')} onEnded={close} onError={failed} onClick={() => { if (muted) sound(true); }}>
        <track kind="captions" srcLang="en" label="English" src={en} default={lang === 'en'} /><track kind="captions" srcLang="th" label="ไทย" src={th} />
      </video>
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3" style={{ paddingTop: 'calc(12px + var(--safe-t))', paddingLeft: 'calc(12px + var(--safe-l))', paddingRight: 'calc(12px + var(--safe-r))' }}>
        {state === 'play' ? (muted ? <Btn kind="sun" className="a-nudge" icon={<SpeakerSlash weight="fill" size={20} />} data-film-sound onClick={() => sound(true)}>{t('film.sound')}</Btn> : <Btn icon={<SpeakerHigh weight="fill" size={20} />} aria-label={t('film.mute')} data-film-sound onClick={() => sound(false)} />) : <span />}
        <button ref={skip} type="button" className="btn" data-film-skip onClick={close}>{t(state === 'failed' ? 'ui.close' : 'film.skip')}<SkipForward weight="fill" size={18} /></button>
      </div>
      {state === 'ask' && <div className="absolute inset-0 grid place-items-center"><Btn kind="go" className="!min-h-16 !px-8 !text-xl" icon={<Play weight="fill" />} onClick={() => sound(true)}>{t('film.play')}</Btn></div>}
      {state === 'failed' && <p role="alert" className="panel absolute inset-x-4 top-1/2 mx-auto max-w-md p-5 text-center font-medium">{t('film.failed')}</p>}
    </div>, document.body);
}
