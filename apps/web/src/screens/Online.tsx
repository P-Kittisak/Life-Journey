import { DEFAULT_CONFIG } from '@lj/engine';
import { CheckCircle, Copy, Crown, HourglassMedium, MagnifyingGlass, PencilSimple, PlugsConnected, Plus, ShareNetwork, SignIn, UserMinus, WifiSlash } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useGame } from '../game/store.ts';
import { useT } from '../lib/i18n.ts';
import { useSettings } from '../lib/settings.ts';
import { ApiError, restore, signIn, useAccount } from '../net/account.ts';
import { type Character, connect, rooms, useOnline } from '../net/online.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Btn, Modal, Note, Pill, Segments, Toggle } from '../ui/kit.tsx';
import { CharacterEditor, newDraft } from './Character.tsx';
import { Page } from './Page.tsx';
import { RulesEditor } from './Rules.tsx';

const MINE = 'lj-character';
export const myCharacter = (name = ''): Character => { try { const c = JSON.parse(localStorage.getItem(MINE) ?? '') as Character; if (c.look && c.role) return c; } catch { /* none yet */ } return newDraft(name); };
const keepCharacter = (c: Character) => localStorage.setItem(MINE, JSON.stringify(c));

/** Shows its children only once there is a server and somebody is signed in, and helps to get there. */
function Gate({ children }: { children: React.ReactNode }) {
  const t = useT(), nav = useNavigate(), { user, server } = useAccount(), link = useOnline((s) => s.link), saved = useSettings((s) => s.name), [busy, setBusy] = useState(true), [err, setErr] = useState<string | null>(null);
  useEffect(() => { void restore().finally(() => setBusy(false)); }, []);
  useEffect(() => { if (user) connect(); }, [user]);
  const again = () => { setBusy(true); useAccount.setState({ server: 'unknown' }); void restore().finally(() => setBusy(false)); };
  const guest = async () => { setBusy(true); setErr(null); try { await signIn('guest', { name: saved || myCharacter().name }); } catch (e) { setErr(e instanceof ApiError ? e.key : 'neterr.unknown'); } finally { setBusy(false); } };
  if (busy) return <Note><HourglassMedium weight="fill" className="mr-1 inline" />{t('online.checking')}</Note>;
  if (!user && server === 'down') return <div className="card mx-auto max-w-lg p-6 text-center"><WifiSlash size={44} weight="fill" className="mx-auto text-soft" /><h2 className="mt-2 text-xl">{t('online.noServer')}</h2><p className="mt-1 text-soft">{t('online.noServerSub')}</p><div className="mt-4 flex flex-wrap justify-center gap-3"><Btn onClick={again}>{t('ui.retry')}</Btn><Btn kind="go" onClick={() => nav('/new')}>{t('menu.new')}</Btn></div></div>;
  if (!user) return <div className="card mx-auto max-w-lg space-y-3 p-6 text-center"><h2 className="text-xl">{t('online.signin')}</h2><p className="text-soft">{t('online.signinSub')}</p>{err && <p role="alert" className="font-medium text-bad">{t(err)}</p>}<div className="flex flex-wrap justify-center gap-3"><Btn kind="go" data-guest onClick={() => void guest()}>{t('online.guest')}</Btn><Btn icon={<SignIn weight="bold" />} onClick={() => nav('/account')}>{t('menu.account')}</Btn></div></div>;
  if (link !== 'on') return <Note><PlugsConnected weight="fill" className="mr-1 inline" />{t(link === 'lost' ? 'online.lost' : 'online.connecting')}</Note>;
  return children;
}
const Problem = () => { const t = useT(), e = useOnline((s) => s.error); return e ? <p role="alert" className="rounded-2xl bg-[#fbe3e7] px-4 py-2.5 font-medium text-[#9c1f32]">{t(e)}</p> : null; };

export function Online() {
  const t = useT(), nav = useNavigate();
  return <Page title={t('menu.online')} back={() => nav('/')} world="global"><Gate><Lobby /></Gate></Page>;
}
function Lobby() {
  const t = useT(), nav = useNavigate(), user = useAccount((s) => s.user)!, { room, finding } = useOnline(), [c, setC] = useState<Character>(() => myCharacter(user.name)), [edit, setEdit] = useState(false), [code, setCode] = useState('');
  useEffect(() => { if (room) nav(`/room/${room.code}`); }, [room, nav]);
  useEffect(() => { keepCharacter(c); }, [c]);
  const ok = c.name.trim().length > 0;
  return (
    <div className="space-y-5">
      <Problem />
      <div className="card flex items-center gap-4 p-4"><Avatar look={c.look} size={68} /><div className="min-w-0 flex-1"><div className="font-display truncate text-xl">{c.name}</div><div className="text-soft">{t(`roles.${c.role}.name`)} · {t(`backgrounds.${c.background}.name`)}</div></div><Btn icon={<PencilSimple weight="fill" />} onClick={() => setEdit(true)}>{t('online.edit')}</Btn></div>
      <div className="grid gap-4 md:grid-cols-3">
        <section className="card flex flex-col gap-2 p-5"><h2 className="text-lg">{t('online.find')}</h2><p className="flex-1 text-soft">{t('online.findSub')}</p>{finding === null ? <Btn kind="go" disabled={!ok} icon={<MagnifyingGlass weight="bold" />} data-find onClick={() => void rooms.find(c)}>{t('online.findNow')}</Btn> : <><p role="status" className="font-medium">{t('online.finding', { n: finding })}</p><Btn onClick={() => void rooms.stopFinding()}>{t('ui.cancel')}</Btn></>}</section>
        <section className="card flex flex-col gap-2 p-5"><h2 className="text-lg">{t('online.join')}</h2><p className="flex-1 text-soft">{t('online.joinSub')}</p><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void rooms.join(code, c); }}><input className="field nums uppercase" value={code} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-label={t('online.code')} placeholder={t('online.code')} data-field="code" onChange={(e) => setCode(e.target.value.toUpperCase())} /><Btn type="submit" kind="sun" disabled={!ok || code.trim().length < 6} data-join>{t('online.joinNow')}</Btn></form></section>
        <section className="card flex flex-col gap-2 p-5"><h2 className="text-lg">{t('online.create')}</h2><p className="flex-1 text-soft">{t('online.createSub')}</p><Btn kind="leaf" disabled={!ok} icon={<Plus weight="bold" />} data-create onClick={() => void rooms.create(c, { config: { ...DEFAULT_CONFIG }, open: false, max: 4, bots: 0 })}>{t('online.createNow')}</Btn></section>
      </div>
      {edit && <Modal title={t('online.edit')} wide onClose={() => setEdit(false)} foot={<Btn kind="go" onClick={() => setEdit(false)}>{t('ui.ok')}</Btn>}><CharacterEditor d={c} set={setC} /></Modal>}
    </div>
  );
}

export function RoomPage() {
  const t = useT(), nav = useNavigate(), { code = '' } = useParams(), room = useOnline((s) => s.room), link = useOnline((s) => s.link);
  const leave = () => { void rooms.leave().then(() => nav('/online')); };
  return <Page title={room ? t('room.title', { code: room.code }) : t('room.title', { code })} back={leave} world={room?.config.startWorld ?? 'global'}><Gate>{room ? <RoomBody leave={leave} /> : link === 'on' ? <Invite code={code} /> : null}</Gate></Page>;
}
/** Somebody opened an invitation link. */
function Invite({ code }: { code: string }) {
  const t = useT(), nav = useNavigate(), user = useAccount((s) => s.user)!, [c, setC] = useState<Character>(() => myCharacter(user.name));
  return <div className="space-y-4"><Problem /><div className="panel p-4 sm:p-5"><CharacterEditor d={c} set={(d) => { setC(d); keepCharacter(d); }} /></div><div className="flex flex-wrap justify-end gap-3"><Btn onClick={() => nav('/online')}>{t('ui.back')}</Btn><Btn kind="go" data-join onClick={() => void rooms.join(code, c)}>{t('room.join', { code: code.toUpperCase() })}</Btn></div></div>;
}
function RoomBody({ leave }: { leave: () => void }) {
  const t = useT(), nav = useNavigate(), user = useAccount((s) => s.user)!, r = useOnline((s) => s.room)!, playing = useGame((s) => s.session?.kind === 'online' && !!s.state), host = r.host === user.id, me = r.members.find((m) => m.id === user.id), [copied, setCopied] = useState(false), [edit, setEdit] = useState<Character | null>(null);
  useEffect(() => { if (playing) nav('/play'); }, [playing, nav]);
  const link = `${location.origin}${location.pathname}#/room/${r.code}`, share = async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'LIFE JOURNEY', url: link }); else { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } } catch { /* closed by the user */ } };
  const total = r.members.length + r.bots, all = r.members.every((m) => m.ready || m.id === r.host), start = host && total >= 2 && all;
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.35fr]">
      <div className="space-y-4">
        <Problem />
        <div className="ticket flex items-stretch"><div className="w-[68%] p-4"><div className="text-soft">{t('online.code')}</div><div className="font-display text-4xl font-semibold tracking-[.14em]" data-code={r.code}>{r.code}</div></div><div className="tear grid flex-1 place-items-center"><Btn size="sm" icon={copied ? <CheckCircle weight="fill" /> : 'share' in navigator ? <ShareNetwork weight="fill" /> : <Copy weight="fill" />} onClick={() => void share()}>{t(copied ? 'room.copied' : 'room.share')}</Btn></div></div>
        <section className="card p-4"><h2 className="mb-2 text-lg">{t('room.people', { n: total, max: r.max })}</h2><ul className="space-y-2">{r.members.map((m) => <li key={m.id} className="flex items-center gap-3"><Avatar look={m.look} size={46} className={m.online ? '' : 'opacity-40'} /><div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 truncate font-medium">{m.name}{m.id === r.host && <Crown weight="fill" className="text-mango-deep" aria-label={t('room.host')} />}</div><div className="text-[.88em] text-soft">{t(`roles.${m.role}.name`)}</div></div>{m.id === r.host ? <Pill tone="sun">{t('room.host')}</Pill> : <Pill tone={m.ready ? 'good' : 'plain'}>{t(m.ready ? 'play.ready' : 'room.notReady')}</Pill>}{host && m.id !== user.id && <button type="button" aria-label={t('room.kick', { who: m.name })} onClick={() => void rooms.kick(m.id)} className="grid size-10 place-items-center rounded-xl text-bad hover:bg-bad/10"><UserMinus size={20} weight="fill" /></button>}</li>)}{r.bots > 0 && <li className="text-soft">{t('room.bots', { n: r.bots })}</li>}</ul></section>
        <div className="flex flex-wrap gap-3">{host ? <Btn kind="go" className="flex-1" disabled={!start} data-start onClick={() => void rooms.start()}>{t('new.start')}</Btn> : <Btn kind={me?.ready ? undefined! : 'go'} className="flex-1" data-ready onClick={() => void rooms.ready(!me?.ready)}>{t(me?.ready ? 'room.unready' : 'room.ready')}</Btn>}<Btn icon={<PencilSimple weight="fill" />} onClick={() => setEdit(me ? { name: me.name, look: me.look, role: me.role, background: me.background } : null)}>{t('online.edit')}</Btn><Btn onClick={leave}>{t('room.leave')}</Btn></div>
        {host && !start && <Note>{t(total < 2 ? 'room.needMore' : 'room.needReady')}</Note>}
      </div>
      <section className="panel space-y-4 p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2"><div><div className="mb-1">{t('room.max')}</div><Segments label={t('room.max')} value={r.max} onChange={(max) => { if (host) void rooms.settings({ max }); }} options={[2, 3, 4, 5, 6].map((id) => ({ id, name: id }))} /></div><div><div className="mb-1">{t('new.bots')}</div><Segments label={t('new.bots')} value={r.bots} onChange={(bots) => { if (host) void rooms.settings({ bots }); }} options={Array.from({ length: r.max - r.members.length + 1 }, (_, id) => ({ id, name: id }))} /></div></div>
        <div className="card px-4"><Toggle on={r.open} onChange={(open) => { if (host) void rooms.settings({ open }); }} label={t('room.open')} note={t('room.openSub')} /></div>
        <RulesEditor c={r.config} set={(config) => void rooms.settings({ config })} readOnly={!host} />{!host && <p className="text-soft">{t('room.hostSets')}</p>}
      </section>
      {edit && <Modal title={t('online.edit')} wide onClose={() => setEdit(null)} foot={<Btn kind="go" disabled={!edit.name.trim()} onClick={() => { keepCharacter(edit); void rooms.character(edit); setEdit(null); }}>{t('ui.ok')}</Btn>}><CharacterEditor d={edit} set={setEdit} /></Modal>}
    </div>
  );
}
