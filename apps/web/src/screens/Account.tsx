import { SignOut, Trophy } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '../lib/i18n.ts';
import { useSettings } from '../lib/settings.ts';
import { api, ApiError, restore, signIn, signOut, updateMe, useAccount } from '../net/account.ts';
import { disconnect } from '../net/online.ts';
import { Btn, Note, Segments } from '../ui/kit.tsx';
import { Page } from './Page.tsx';

export function Account() {
  const t = useT(), nav = useNavigate(), user = useAccount((s) => s.user), server = useAccount((s) => s.server), [mode, setMode] = useState<'login' | 'register'>('login'), [f, setF] = useState({ name: useSettings.getState().name, email: '', password: '' }), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false), [saved, setSaved] = useState(false);
  useEffect(() => { void restore(); }, []);
  const run = async (job: () => Promise<unknown>) => { setBusy(true); setErr(null); setSaved(false); try { await job(); return true; } catch (e) { setErr(e instanceof ApiError ? e.key : 'neterr.unknown'); return false; } finally { setBusy(false); } };
  const field = (k: 'name' | 'email' | 'password', type: string, auto: string, min = 1) => <label className="block"><span className="mb-1 block">{t(`auth.${k}`)}</span><input className="field" type={type} required minLength={min} maxLength={k === 'name' ? 16 : 120} autoComplete={auto} value={f[k]} data-field={k} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{k === 'password' && mode === 'register' && <span className="text-[.86em] text-soft">{t('auth.passwordSub')}</span>}</label>;
  const lang = useSettings.getState().lang, upgrade = !!user?.guest;
  return (
    <Page title={t('menu.account')} back={() => nav('/')} world="japan">
      <div className="mx-auto max-w-lg space-y-5">
        {server === 'down' && <Note>{t('online.noServer')}. {t('online.noServerSub')}</Note>}
        {user && (
          <section className="card space-y-4 p-5"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><h2 className="truncate text-xl">{user.name}</h2><p className="truncate text-soft">{user.email ?? t('auth.guest')}</p></div><Btn icon={<SignOut weight="bold" />} data-logout onClick={() => void run(async () => { disconnect(); await signOut(); })}>{t('auth.logout')}</Btn></div>
            <dl className="grid grid-cols-3 gap-2 text-center">{(['games', 'wins', 'best'] as const).map((k) => <div key={k} className="rounded-2xl bg-paper p-3"><dd className="nums font-display text-2xl">{user[k]}</dd><dt className="text-[.86em] text-soft">{t(`auth.${k}`)}</dt></div>)}</dl>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void run(() => updateMe({ name: f.name.trim(), lang })).then((ok) => setSaved(ok)); }}><div className="flex-1">{field('name', 'text', 'nickname')}</div><Btn type="submit" disabled={busy || !f.name.trim()}>{t(saved ? 'auth.saved' : 'auth.rename')}</Btn></form></section>)}
        {(!user || upgrade) && (
          <form className="card space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void run(() => signIn(mode, mode === 'register' ? { ...f, name: f.name.trim(), lang } : { email: f.email, password: f.password })); }}>
            {upgrade && <p className="text-soft">{t('auth.upgrade')}</p>}
            <Segments label={t('menu.account')} value={mode} onChange={(m) => { setMode(m); setErr(null); }} options={[{ id: 'login', name: t('auth.login') }, { id: 'register', name: t('auth.register') }]} />
            {mode === 'register' && field('name', 'text', 'nickname')}{field('email', 'email', 'email')}{field('password', 'password', mode === 'login' ? 'current-password' : 'new-password', mode === 'login' ? 1 : 8)}
            {err && <p role="alert" className="font-medium text-bad">{t(err)}</p>}
            <Btn type="submit" kind="go" className="w-full" disabled={busy}>{t(mode === 'login' ? 'auth.login' : 'auth.register')}</Btn>
          </form>)}
        {user && err && <p role="alert" className="panel px-4 py-3 font-medium text-bad">{t(err)}</p>}
      </div>
    </Page>
  );
}

interface Rank { id: string; name: string; best: number; wins: number; games: number }
export function Ranks() {
  const t = useT(), nav = useNavigate(), [list, setList] = useState<Rank[] | null>(null), [err, setErr] = useState<string | null>(null), me = useAccount((s) => s.user?.id);
  useEffect(() => { api<{ players: Rank[] }>('/players').then((r) => setList(r.players), (e: ApiError) => setErr(e.key)); }, []);
  return (
    <Page title={t('menu.ranks')} back={() => nav('/')} world="mystery">
      {err ? <Note>{t(err)}</Note> : !list ? <Note>{t('online.checking')}</Note> : !list.length ? <Note>{t('ranks.empty')}</Note> : <ol className="card mx-auto max-w-2xl divide-y divide-line px-4">{list.map((r, i) => <li key={r.id} className={`flex items-center gap-4 py-3 ${r.id === me ? 'font-semibold' : ''}`}><b className="nums font-display w-8 text-center text-xl">{i < 3 ? <Trophy weight="fill" color={['#d78800', '#8494a8', '#a8653c'][i]} className="mx-auto" aria-label={String(i + 1)} /> : i + 1}</b><span className="min-w-0 flex-1 truncate">{r.name}</span><span className="nums text-soft">{t('ranks.wins', { n: r.wins, total: r.games })}</span><b className="nums font-display w-16 text-right text-xl">{r.best}</b></li>)}</ol>}
    </Page>
  );
}
