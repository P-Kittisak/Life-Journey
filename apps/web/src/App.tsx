import { Component, lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useUi } from './game/ui.ts';
import { tr, useT } from './lib/i18n.ts';
import { useSettings } from './lib/settings.ts';
import { Menu } from './screens/Menu.tsx';
import { NewGame } from './screens/NewGame.tsx';
import { Play } from './screens/Play.tsx';
import { HelpModal, SettingsModal } from './screens/Settings.tsx';
import { Btn } from './ui/kit.tsx';
import { useGamepad } from './ui/gamepad.ts';

const Online = lazy(() => import('./screens/Online.tsx').then((m) => ({ default: m.Online }))), RoomPage = lazy(() => import('./screens/Online.tsx').then((m) => ({ default: m.RoomPage })));
const Account = lazy(() => import('./screens/Account.tsx').then((m) => ({ default: m.Account }))), Ranks = lazy(() => import('./screens/Account.tsx').then((m) => ({ default: m.Ranks })));

/** If something breaks, the player gets a way back instead of an empty page. Games are saved after every step. */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  override render() {
    return this.state.broken ? <main role="alert" className="grid h-full place-items-center bg-sea-deep p-6 text-center text-white"><div><h1 className="text-3xl">{tr('ui.crash')}</h1><p className="mt-2 mb-6 text-white/85">{tr('ui.crashSub')}</p><Btn kind="sun" onClick={() => { location.hash = '#/'; location.reload(); }}>{tr('ui.reload')}</Btn></div></main> : this.props.children;
  }
}
export function App() {
  const t = useT(), { settings, help } = useUi(), lang = useSettings((s) => s.lang); useGamepad();
  useEffect(() => { document.title = t('app.title'); }, [t, lang]);
  return (
    <Safe><HashRouter>
      <Suspense fallback={<div className="grid h-full place-items-center bg-sea-deep text-white">{t('ui.loading')}</div>}>
        <Routes><Route path="/" element={<Menu />} /><Route path="/new" element={<NewGame />} /><Route path="/play" element={<Play />} /><Route path="/online" element={<Online />} /><Route path="/room/:code" element={<RoomPage />} /><Route path="/account" element={<Account />} /><Route path="/ranks" element={<Ranks />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>
      </Suspense>
      {settings && <SettingsModal />}{help && <HelpModal />}<Update />
    </HashRouter></Safe>
  );
}
/** A new version waits until the player agrees, so that a game is never cut off. */
function Update() {
  const t = useT(), { needRefresh: [need], updateServiceWorker } = useRegisterSW(), [later, setLater] = useState(false);
  return need && !later ? <div role="status" className="panel a-pop fixed bottom-4 left-1/2 z-[60] flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-3 p-3"><span className="flex-1">{t('ui.newVersion')}</span><Btn size="sm" onClick={() => setLater(true)}>{t('ui.later')}</Btn><Btn size="sm" kind="go" onClick={() => void updateServiceWorker(true)}>{t('ui.update')}</Btn></div> : null;
}
