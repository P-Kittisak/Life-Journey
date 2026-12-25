import { FilmSlate, FolderOpen, Gear, GlobeHemisphereEast, Play, Question, Trash, Trophy, Translate, User } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { audio } from '../audio/audio.ts';
import { Board } from '../board/Board.tsx';
import { Film, firstVisit } from '../film/Film.tsx';
import { startLocal } from '../game/local.ts';
import { useUi } from '../game/ui.ts';
import { content } from '../lib/engine.ts';
import { useT } from '../lib/i18n.ts';
import { deleteSave, listSaves, loadSave } from '../lib/saves.ts';
import { useSettings } from '../lib/settings.ts';
import { useAccount } from '../net/account.ts';
import { Btn, Modal } from '../ui/kit.tsx';

const TOUR = content.worlds.map((w) => w.id), first = TOUR[new Date().getDate() % 3]!;
export function Menu() {
  const t = useT(), nav = useNavigate(), lang = useSettings((s) => s.lang), set = useSettings((s) => s.set), user = useAccount((s) => s.user), [saves, setSaves] = useState(listSaves), [list, setList] = useState(false), [film, setFilm] = useState<'auto' | 'asked' | null>(() => (firstVisit() ? 'auto' : null));
  useEffect(() => audio.world('menu'), []);
  const resume = (id: string) => { const s = loadSave(id); if (s) { startLocal(s); nav('/play'); } else setSaves(listSaves()); };
  const last = saves[0];
  return (
    <main className="relative h-full overflow-hidden">
      {film ? null : <Board world={first} show />}{/* the film needs the whole graphics card on a small phone */}
      <div className="absolute inset-0 bg-[linear-gradient(100deg,#0a2c40f2_0%,#0a2c40cc_32%,#0a2c4000_66%)] max-md:bg-[linear-gradient(#0a2c4030_0%,#0a2c40e0_52%,#0a2c40f5)]" />
      <div className="absolute top-[calc(12px+var(--safe-t))] right-3 z-10 flex gap-2"><Btn size="sm" icon={<Translate weight="bold" />} onClick={() => set({ lang: lang === 'th' ? 'en' : 'th' })} data-lang>{lang === 'th' ? 'English' : 'ไทย'}</Btn><Btn size="sm" icon={<Question weight="bold" size={18} />} aria-label={t('help.title')} onClick={() => useUi.setState({ help: true })} /><Btn size="sm" icon={<Gear weight="fill" size={18} />} aria-label={t('set.title')} onClick={() => useUi.setState({ settings: true })} /></div>
      <div className="scroll absolute inset-0 flex flex-col justify-end p-6 pb-[calc(26px+var(--safe-b))] text-white md:justify-center md:p-14 md:pt-20 short:!px-8 short:!py-4">
        <div className="max-w-md">
          <h1 className="leading-[1.02]"><span className="block text-[clamp(2.9rem,7vw,4.7rem)] font-semibold tracking-tight short:text-[2.4rem]">LIFE<br className="short:hidden" /> JOURNEY</span><span className="mt-2 block short:mt-0 text-[clamp(1.05rem,2.4vw,1.4rem)] font-normal text-[#ffd27a]">Beyond the World</span></h1>
          <p className="mt-3 mb-6 max-w-[36ch] short:mt-1 short:mb-3 short:max-w-none text-[1.08em] text-white/90 max-[700px]:mb-4">{t('menu.line')}</p>
          <div className="flex flex-col gap-3 short:gap-2">
            {last && <Btn kind="go" className="!min-h-14 !text-lg" icon={<Play weight="fill" />} data-continue onClick={() => resume(last.id)}>{t('menu.continue', { n: last.round, total: last.rounds, name: last.names[0]! })}</Btn>}
            <Btn kind={last ? 'sun' : 'go'} className="!min-h-14 !text-lg" data-new onClick={() => nav('/new')}>{t('menu.new')}</Btn>
            <Btn className="!min-h-13" icon={<GlobeHemisphereEast weight="fill" size={20} />} data-online onClick={() => nav('/online')}>{t('menu.online')}</Btn>
            <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1">{saves.length > 1 && <button type="button" onClick={() => setList(true)} className="inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-4 hover:underline"><FolderOpen weight="fill" />{t('menu.saves', { n: saves.length })}</button>}<button type="button" onClick={() => nav('/account')} className="inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-4 hover:underline"><User weight="fill" />{user ? user.name : t('menu.account')}</button><button type="button" onClick={() => nav('/ranks')} className="inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-4 hover:underline"><Trophy weight="fill" />{t('menu.ranks')}</button><button type="button" data-film-open onClick={() => setFilm('asked')} className="inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-4 hover:underline"><FilmSlate weight="fill" />{t('menu.film')}</button></div>
          </div>
        </div>
      </div>
      {film && <Film auto={film === 'auto'} onClose={() => setFilm(null)} />}
      {list && <Modal title={t('menu.savesTitle')} onClose={() => setList(false)}><ul className="space-y-2">{saves.map((s) => <li key={s.id} className="card flex items-center gap-2 p-3"><button type="button" className="min-w-0 flex-1 text-left" onClick={() => resume(s.id)}><span className="font-display block truncate">{s.names.join(', ')}</span><span className="nums text-[.88em] text-soft">{t('banner.round', { n: s.round, total: s.rounds })} · {t(`worlds.${s.world}.name`)} · {new Date(s.at).toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span></button><Btn size="sm" kind="go" onClick={() => resume(s.id)}>{t('menu.load')}</Btn><button type="button" aria-label={t('ui.remove')} onClick={() => { deleteSave(s.id); setSaves(listSaves()); }} className="grid size-11 place-items-center rounded-xl text-bad hover:bg-bad/10"><Trash size={20} weight="fill" /></button></li>)}</ul></Modal>}
    </main>
  );
}
