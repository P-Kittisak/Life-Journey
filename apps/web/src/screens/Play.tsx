import { reachable } from '@lj/engine';
import { ArrowsOutSimple, Broadcast, Crosshair, DotsThree, Gear, ListBullets, MagnifyingGlassMinus, MagnifyingGlassPlus, MapTrifold, Question, SignOut, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Board, camera, type Pad, type Tag } from '../board/Board.tsx';
import { THEMES, TILE_COLORS } from '../board/themes.ts';
import { startLocal, takeOver } from '../game/local.ts';
import { act, canAct, look, quit, useGame, wasPlaying } from '../game/store.ts';
import { useUi } from '../game/ui.ts';
import { engine } from '../lib/engine.ts';
import { short, useT } from '../lib/i18n.ts';
import { loadSave } from '../lib/saves.ts';
import { playerColor } from '../lib/look.ts';
import { Business, Home, Money } from '../panels/Assets.tsx';
import { Bag, Quests } from '../panels/Bag.tsx';
import { Study, Work } from '../panels/Career.tsx';
import { Here } from '../panels/Here.tsx';
import { Life } from '../panels/Life.tsx';
import { People } from '../panels/People.tsx';
import { Travel } from '../panels/Travel.tsx';
import { Avatar } from '../ui/Avatar.tsx';
import { PANEL, PANELS, type PanelId, TILE } from '../ui/icons.tsx';
import { Btn, type Layout, Modal, Pill, useLayout } from '../ui/kit.tsx';
import { EventCard } from './Event.tsx';
import { Ap, Banner, Deltas, Dice, Feed, Guide, Hint, indexOf, MainButton, MiniVitals, PlanList, Standings, Timer, Toasts, Trip, Vitals } from './Hud.tsx';
import { Results } from './Results.tsx';

const NONE: string[] = [];
export function Play() {
  const state = useGame((s) => s.state);
  // after a reload: games on this device go on from their save, online games by way of the server
  const [lost] = useState(() => { if (useGame.getState().state) return null; const id = wasPlaying(), save = id && id !== 'online' ? loadSave(id) : null; if (save) startLocal(save); return id === 'online' ? '/online' : save ? null : '/'; });
  return state ? <Table /> : useGame.getState().state ? null : <Navigate to={lost ?? '/'} replace />;
}
export function PanelBody({ id, close }: { id: PanelId; close: () => void }) {
  const open = useUi((s) => s.open);
  switch (id) {
    case 'here': return <Here open={open} />; case 'life': return <Life open={open} />; case 'work': return <Work />; case 'study': return <Study />; case 'home': return <Home />; case 'business': return <Business open={open} />;
    case 'money': return <Money />; case 'people': return <People />; case 'travel': return <Travel close={() => close()} />; case 'bag': return <Bag />; case 'quests': return <Quests />;
  }
}

function Table() {
  const t = useT(), layout = useLayout(), s = useGame((g) => g.state)!, me = useGame((g) => g.me)!, world = useGame((g) => g.boardWorld), picked = useGame((g) => g.picked), busy = useGame((g) => g.busy), shown = useGame((g) => g.shown), plan = useGame((g) => g.plan), banner = useGame((g) => g.banner), handover = useGame((g) => g.handover), online = useGame((g) => g.session?.kind === 'online');
  const { panel, open } = useUi(), p = s.players[me]!, theme = THEMES[world]!, [more, setMore] = useState(false), [leaving, setLeaving] = useState(false);
  const may = canAct(s, me) && !busy, planning = s.phase === 'planning';
  const dests = useMemo(() => (may && world === p.world && p.dice && !p.moved && !p.pending.length && !(planning && plan.acts.length) ? [...engine.destinations(s, me).keys()].filter((d) => d !== p.node) : NONE), [s, me, may, world, p, planning, plan.acts.length]);
  const go = useCallback((to: string) => { if (useGame.getState().state?.phase === 'planning') useGame.setState({ plan: { to, acts: [] }, picked: null }); else { useGame.setState({ picked: null }); act({ type: 'move', to }); } }, []);
  const onPick = useCallback((id: string | null) => useGame.setState((g) => ({ picked: g.picked === id ? null : id })), []);
  // on a wide screen the panel of the place opens by itself after arriving
  const desk = layout === 'desk', side = panel ?? (desk ? 'here' : null);
  useEffect(() => { document.documentElement.style.setProperty('--world', theme.accent); }, [theme]);

  const tags = useMemo<Tag[]>(() => {
    const board = engine.board(world), found = p.found, list: Tag[] = [];
    for (const l of board.world.locations) { if (l.hidden && !found.includes(l.id)) continue; const can = dests.includes(l.id); list.push({ id: l.id, at: { node: l.id }, up: -0.05, z: 1, children: <button type="button" tabIndex={can ? 0 : -1} data-place={l.id} onClick={() => onPick(l.id)} className={`font-display pointer-events-auto translate-y-[calc(100%+20px)] rounded-full px-3 py-0.5 text-[15px] whitespace-nowrap ${can ? 'bg-guava text-white' : 'bg-white/92 text-ink'}`}>{t(l.name)}</button> }); }
    for (const q of Object.values(s.players)) { if (shown[q.id]?.world !== world) continue; const i = indexOf(s, q.id); list.push({ id: `@${q.id}`, at: { who: q.id }, up: 1.28, z: 2, children: <div className="rounded-full border-[2.5px] bg-white px-2 text-[12px] leading-[18px] font-bold whitespace-nowrap text-ink" style={{ borderColor: playerColor(i) }}>{q.id === me ? t('play.you') : q.name}</div> }); }
    const at = picked && board.nodes.get(picked);
    if (at) { const d = dests.includes(at.id), I = TILE[at.kind]!; list.push({ id: '#pick', at: { node: at.id }, up: 0.6, z: 5, children: (
      <div className="panel a-pop pointer-events-auto w-60 p-3 text-center"><div className="font-display flex items-center justify-center gap-1.5 text-[1.05em]"><I weight="fill" className="text-guava" />{t(at.loc?.name ?? `tile.${at.kind}.name`)}</div><p className="mt-0.5 text-[.84em] leading-snug text-soft">{at.loc ? at.loc.has.slice(0, 5).map((f) => t(`facility.${f}`)).join(' · ') : t(`tile.${at.kind}.desc`)}</p>
        {d ? <Btn size="sm" kind="go" className="mt-2 w-full" data-go={at.id} onClick={() => go(at.id)}>{t(planning ? 'play.planGo' : 'play.go')}</Btn> : p.node !== at.id && p.world === world && <p className="mt-1.5 text-[.84em] font-medium">{t('play.steps', { n: reachable(board, p.node, 99, p.found).get(at.id)?.dist ?? 0 })}</p>}</div>) }); }
    return list;
  }, [world, dests, picked, s, shown, me, t, go, onPick, p, planning]);

  // keys: space for the main button, letters for panels, arrows are handled by the camera
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea, [role=dialog]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space' && !(e.target as HTMLElement).closest('button, summary')) { e.preventDefault(); document.querySelector<HTMLButtonElement>('[data-main]:not(:disabled)')?.click(); }
      const n = '1234567890-'.indexOf(e.key); if (n >= 0 && PANELS[n]) { const id = PANELS[n]; open(useUi.getState().panel === id ? null : id); }
      if (e.key === 'Escape') { if (useGame.getState().picked) useGame.setState({ picked: null }); else open(null); }
      if (e.key === '+' || e.key === '=') camera('in'); if (e.key === '_') camera('out'); if (e.key.toLowerCase() === 'm') camera('all'); if (e.key.toLowerCase() === 'c') camera('me');
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [open]);

  const pad: Pad = desk ? { l: 300, r: 392, t: 64, b: 190 } : layout === 'port' ? { l: 0, r: 0, t: 130, b: 240 } : { l: 0, r: panel ? Math.min(innerWidth * 0.5, 460) : 76, t: 50, b: 0 };
  if (s.phase === 'over' && !busy) return <Results s={s} me={me} />;
  const props = { s, me, side, panel, open, setMore, setLeaving, layout, dests, go, onPick };
  return (
    <main className="relative h-full overflow-hidden select-none" data-phase={s.phase} data-busy={busy || undefined} data-round={s.round}>
      <h1 className="sr-only">{t('app.name')}</h1>
      <Board world={world} found={p.found} dests={dests} picked={picked} onPick={onPick} tags={tags} pad={pad} />
      {desk ? <Desk {...props} /> : <Hand {...props} />}
      <div className={`pointer-events-none absolute z-40 flex flex-col items-center gap-2 ${desk ? 'top-20 left-[300px] right-[392px]' : layout === 'port' ? 'inset-x-0 top-[calc(136px+var(--safe-t))]' : 'left-0 right-20 top-14'}`}><Deltas /><Toasts /></div>
      <Dice pad={pad} /><Banner b={banner} /><Trip /><EventCard />
      {handover && <Handover />}
      {more && <Modal title={t('play.menu')} onClose={() => setMore(false)}><div className="grid grid-cols-3 gap-2.5">{PANELS.map((id) => { const I = PANEL[id]; return <button key={id} type="button" className="card grid min-h-24 place-items-center gap-1 p-2" onClick={() => { open(id); setMore(false); }}><I size={30} weight="fill" className="text-sea" /><span className="font-display text-[.95em]">{t(`panel.${id}`)}</span></button>; })}
        <button type="button" className="card grid min-h-24 place-items-center gap-1 p-2" onClick={() => { useUi.setState({ feed: true }); setMore(false); }}><ListBullets size={30} weight="bold" className="text-soft" /><span className="font-display">{t('play.news')}</span></button>
        <button type="button" className="card grid min-h-24 place-items-center gap-1 p-2" onClick={() => { useUi.setState({ help: true }); setMore(false); }}><Question size={30} weight="bold" className="text-soft" /><span className="font-display">{t('help.title')}</span></button>
        <button type="button" className="card grid min-h-24 place-items-center gap-1 p-2" onClick={() => { useUi.setState({ settings: true }); setMore(false); }}><Gear size={30} weight="fill" className="text-soft" /><span className="font-display">{t('set.title')}</span></button>
        <button type="button" className="card grid min-h-24 place-items-center gap-1 p-2" onClick={() => { setMore(false); setLeaving(true); }}><SignOut size={30} weight="fill" className="text-guava" /><span className="font-display">{t('play.leave')}</span></button></div></Modal>}
      <NewsModal />
      {leaving && <Leave online={online} close={() => setLeaving(false)} />}
    </main>
  );
}
/** The same choice as the rings on the board, as buttons: every place in reach and the nearest tile of each kind. */
function Dests({ s, me, dests, onPick, go, wrap }: Pick<Parts, 's' | 'me' | 'dests' | 'onPick' | 'go'> & { wrap?: boolean }) {
  const t = useT(), picked = useGame((g) => g.picked), p = s.players[me]!;
  const list = useMemo(() => {
    if (!dests.length) return [];
    const board = engine.board(p.world), far = reachable(board, p.node, 99, p.found), seen = new Set<string>();
    return dests.map((id) => ({ n: board.nodes.get(id)!, d: far.get(id)?.dist ?? 0 })).sort((a, b) => a.d - b.d).filter(({ n }) => { const k = n.loc ? n.id : n.kind; return !seen.has(k) && seen.add(k); }).sort((a, b) => Number(!!b.n.loc) - Number(!!a.n.loc));
  }, [dests, p]);
  if (!list.length) return null;
  return (
    <div role="group" aria-label={t('step.move')} tabIndex={0} className={`scroll pointer-events-auto flex w-full gap-1.5 pb-1 ${wrap ? 'max-h-[112px] flex-wrap' : 'overflow-x-auto [scrollbar-width:none]'}`}>{list.map(({ n, d }) => { const I = TILE[n.kind]!, on = picked === n.id; return (
      <button key={n.id} type="button" data-dest={n.id} data-kind={n.kind} aria-pressed={on} onClick={() => { if (on) return go(n.id); onPick(n.id); useGame.setState({ lookAt: { world: p.world, node: n.id, n: performance.now() } }); }} className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl pr-3 pl-1.5 text-[.92em] font-medium shadow-[inset_0_0_0_1.5px_var(--color-line)] ${on ? 'bg-guava text-white' : 'bg-white text-ink hover:bg-mango/20'}`}>
        <span className="grid size-7 place-items-center rounded-lg text-white" style={{ background: on ? '#ffffff33' : TILE_COLORS[n.kind] ?? 'var(--world)' }}><I size={17} weight="fill" /></span>{t(n.loc?.name ?? `tile.${n.kind}.name`)}<span className={`nums text-[.88em] font-normal ${on ? '' : 'text-soft'}`}>{t('play.tiles', { n: d })}</span></button>); })}</div>
  );
}
interface Parts { onPick: (id: string) => void; s: import('@lj/engine').GameState; me: string; side: PanelId | null; panel: PanelId | null; open: (p: PanelId | null) => void; setMore: (v: boolean) => void; setLeaving: (v: boolean) => void; layout: Layout; dests: string[]; go: (id: string) => void }

function NewsModal() { const t = useT(), on = useUi((s) => s.feed); return on ? <Modal title={t('play.news')} onClose={() => useUi.setState({ feed: false })}><Standings s={useGame.getState().state!} me={useGame.getState().me!} /><div className="mt-4"><Feed /></div></Modal> : null; }
function Leave({ online, close }: { online: boolean; close: () => void }) {
  const t = useT(), nav = useNavigate();
  return <Modal title={t('play.leaveTitle')} onClose={close} foot={<><Btn onClick={close}>{t('play.stay')}</Btn><Btn kind="go" onClick={() => { nav('/'); setTimeout(quit); }}>{t('play.leave')}</Btn></>}><p>{t(online ? 'play.leaveOnline' : 'play.leaveLocal')}</p></Modal>;
}
function Handover() {
  const t = useT(), id = useGame((g) => g.handover)!, p = useGame((g) => g.state)!.players[id]!;
  return <div className="absolute inset-0 z-50 grid place-items-center bg-sea-deep p-6 text-white"><div className="a-pop text-center"><Avatar look={p.look} size={128} className="mx-auto" /><h2 className="mt-4 text-3xl">{t('play.handover', { who: p.name })}</h2><p className="mt-1 text-white/85">{t('play.handoverSub')}</p><Btn kind="sun" className="mt-6 !min-h-14 !px-9 !text-xl" data-first data-main="ready" onClick={takeOver}>{t('play.imReady')}</Btn></div></div>;
}

function WorldLine({ s }: { s: Parts['s'] }) {
  const t = useT(), world = useGame((g) => g.boardWorld), ev = s.worldEvents.filter((e) => e.world === world || e.world === 'any');
  return <>{ev.map((e) => { const d = engine.x.by.worldEvents.get(e.id)!; return <Pill key={e.id} tone={d.good ? 'sun' : 'bad'} icon={<Broadcast weight="fill" />}><span title={t(d.text)}>{t(d.title)}</span></Pill>; })}{s.market.cycle !== 'normal' && <Pill tone={s.market.cycle === 'boom' ? 'good' : 'bad'}>{t(`cycle.${s.market.cycle}`)}</Pill>}</>;
}
function MapButtons({ col, few }: { col?: boolean; few?: boolean }) {
  const t = useT(), full = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => undefined); };
  const list = [['me', Crosshair, () => camera('me')], ['all', MapTrifold, () => camera('all')], ['in', MagnifyingGlassPlus, () => camera('in')], ['out', MagnifyingGlassMinus, () => camera('out')], ['full', ArrowsOutSimple, full]] as const;
  return <div className={`panel pointer-events-auto flex overflow-hidden !rounded-2xl ${col ? 'flex-col' : ''}`}>{list.filter(([k]) => (k !== 'full' || document.fullscreenEnabled) && !(few && (k === 'in' || k === 'out'))).map(([k, I, f]) => <button key={k} type="button" aria-label={t(`map.${k}`)} title={t(`map.${k}`)} onClick={f} className="grid size-11 place-items-center hover:bg-ink/8"><I size={20} weight="bold" /></button>)}</div>;
}

/** Desktop: who you are on the left, what you can do on the right, tools below. */
function Desk({ s, me, side, open, setLeaving, dests, onPick, go }: Parts) {
  const t = useT(), p = s.players[me]!, world = useGame((g) => g.boardWorld), news = useGame((g) => g.feed.length > 0), body = useRef<HTMLDivElement>(null), mine = canAct(s, me) && s.phase !== 'reacting';
  useEffect(() => { body.current?.scrollTo(0, 0); }, [side]);
  return (
    <>
      <header className="panel absolute top-3 right-[404px] left-[312px] flex h-13 items-center gap-3 !rounded-2xl px-4"><b className="font-display text-lg whitespace-nowrap text-[var(--world)]">{t(`worlds.${world}.name`)}</b><span className="nums whitespace-nowrap text-soft">{t('banner.round', { n: s.round, total: s.config.rounds })}</span><div className="flex min-w-0 flex-1 gap-1.5 overflow-hidden"><WorldLine s={s} /></div><Timer />
        <button type="button" aria-label={t('help.title')} onClick={() => useUi.setState({ help: true })} className="grid size-10 place-items-center rounded-xl hover:bg-ink/8"><Question size={22} weight="bold" /></button><button type="button" aria-label={t('set.title')} onClick={() => useUi.setState({ settings: true })} className="grid size-10 place-items-center rounded-xl hover:bg-ink/8"><Gear size={22} weight="fill" /></button><button type="button" aria-label={t('play.leave')} onClick={() => setLeaving(true)} className="grid size-10 place-items-center rounded-xl hover:bg-ink/8"><SignOut size={22} weight="bold" /></button></header>
      <aside aria-label={t('panel.life')} className="absolute top-3 bottom-3 left-3 flex w-72 flex-col gap-3">
        <div className="panel shrink-0 overflow-hidden"><div className="flex items-center gap-3 p-4 pb-3 text-white" style={{ background: 'var(--world)' }}><Avatar look={p.look} size={58} /><div className="min-w-0 leading-tight"><div className="font-display truncate text-lg">{p.name}</div><div className="text-[.88em]">{t('life.age', { n: engine.age(s, me) })} · {t(engine.x.by.roles.get(p.role)!.name)}</div></div></div><div className="space-y-3 p-4"><div className="flex items-end justify-between"><div><div className="text-[.82em] text-soft">{t('stat.money')}</div><b className="nums font-display text-2xl leading-none" data-money={p.money}>{short(p.money)}</b></div><Ap p={p} big /></div><div className="tall:hidden"><MiniVitals p={p} /></div><div className="hidden tall:block"><Vitals p={p} /></div></div></div>
        <div className="panel shrink-0 p-3"><h2 className="mb-1.5 px-1 text-[1em]">{t('play.players')}</h2><Standings s={s} me={me} /></div>
        {news && <div className="panel scroll min-h-0 p-4"><h2 className="mb-1 text-[1em]">{t('play.news')}</h2><Feed /></div>}
      </aside>
      <aside aria-label={t(`panel.${side ?? 'here'}`)} className="panel absolute top-3 right-3 bottom-3 flex w-[380px] flex-col overflow-hidden"><div ref={body} className="scroll min-h-0 flex-1 p-4" data-panel={side}><PanelBody key={side} id={side ?? 'here'} close={() => open('here')} /></div></aside>
      <div className="pointer-events-none absolute top-[76px] left-[312px]"><MapButtons col /></div>
      <div className="pointer-events-none absolute bottom-3 left-[312px] right-[404px] flex flex-col items-center gap-3">
        <PlanList />
        <div data-dock className={mine ? 'panel pointer-events-auto flex w-full flex-col gap-2 !rounded-2xl p-3' : 'pointer-events-auto self-end'}><div className="flex items-center gap-4">{mine && <Guide dests={dests} />}<div className="max-w-[46%] shrink-0"><MainButton dests={dests} go={go} /></div></div><Dests {...{ s, me, dests, onPick, go }} wrap /></div>
        <nav aria-label={t('play.menu')} className="panel pointer-events-auto flex w-full gap-0.5 !rounded-2xl p-1.5">{PANELS.map((id, i) => { const I = PANEL[id], on = side === id; return <button key={id} type="button" aria-pressed={on} data-tab={id} title={`${t(`panel.${id}`)} (${'1234567890-'[i]})`} onClick={() => open(id)} className={`grid h-14 min-w-0 flex-1 place-items-center content-center rounded-xl text-[.8em] leading-tight max-[1360px]:text-[.7em] transition-colors ${on ? 'bg-[var(--world)] text-white' : 'hover:bg-ink/8'}`}><I size={24} weight="fill" /><span className="font-display max-[1180px]:sr-only">{t(`panel.${id}`)}</span></button>; })}</nav>
      </div>
    </>
  );
}

/** Phones and tablets: the board fills the screen, panels slide over it. */
function Hand({ s, me, panel, open, setMore, layout, dests, onPick, go }: Parts) {
  const t = useT(), p = s.players[me]!, land = layout === 'land', world = useGame((g) => g.boardWorld), [page, setPage] = useState(0), strip = useRef<HTMLDivElement>(null), TABS: PanelId[] = ['here', 'life', 'money', 'people'], mine = canAct(s, me) && s.phase !== 'reacting';
  const pages = [
    <div key="v" className="flex h-full items-center gap-3 px-3"><div className="min-w-0 flex-1"><MiniVitals p={p} names /></div></div>,
    <div key="p" className="flex h-full items-center gap-1.5 overflow-hidden px-3">{Object.values(s.players).map((q) => <span key={q.id} className={`grid justify-items-center rounded-xl px-1 py-0.5 ${s.order[s.turn] === q.id && s.phase === 'turn' ? 'bg-mango/40' : ''}`}><Avatar look={q.look} size={28} ring={playerColor(indexOf(s, q.id))} /><b className="nums mt-1 text-[.72em]">{q.history.at(-1)?.score ?? 0}</b></span>)}</div>,
    <div key="w" className="flex h-full flex-wrap items-center gap-1.5 overflow-hidden px-3"><Pill tone="dark">{t(`worlds.${world}.name`)}</Pill><WorldLine s={s} /></div>,
  ];
  const nav = (
    <nav aria-label={t('play.menu')} className={`panel pointer-events-auto flex !rounded-none ${land ? 'h-full w-[68px] flex-col justify-around py-1 pr-[var(--safe-r)]' : 'w-full justify-around px-1 pt-1 pb-[calc(4px+var(--safe-b))]'}`}>
      {TABS.map((id) => { const I = PANEL[id], on = panel === id; return <button key={id} type="button" aria-pressed={on} data-tab={id} onClick={() => open(on ? null : id)} className={`grid min-h-13 min-w-15 place-items-center content-center rounded-xl text-[.76em] leading-tight ${on ? 'bg-[var(--world)] text-white' : ''}`}><I size={25} weight="fill" /><span className="font-display">{t(`panel.${id}`)}</span></button>; })}
      <button type="button" data-tab="more" onClick={() => setMore(true)} className="grid min-h-13 min-w-15 place-items-center content-center rounded-xl text-[.76em] leading-tight"><DotsThree size={25} weight="bold" /><span className="font-display">{t('play.more')}</span></button>
    </nav>);
  return (
    <>
      <header className={`absolute inset-x-0 top-0 z-10 ${land ? 'pointer-events-none flex items-start gap-2 p-1.5 pr-[76px]' : ''}`} style={{ paddingTop: land ? undefined : 'var(--safe-t)', background: land ? undefined : 'var(--color-paper)' }}>
        <div className={`flex items-center gap-2.5 ${land ? 'panel pointer-events-auto !rounded-2xl px-2 py-1' : 'px-3 pt-2 pb-1'}`}><button type="button" onClick={() => open('life')} aria-label={t('panel.life')}><Avatar look={p.look} size={land ? 34 : 42} ring={playerColor(indexOf(s, me))} /></button><div className="min-w-0 flex-1 leading-tight"><div className="font-display truncate text-[.95em]">{p.name}</div><b className="nums" data-money={p.money}>{short(p.money)}</b></div><Timer /><span className="nums text-[.84em] text-soft">{s.round}/{s.config.rounds}</span><Ap p={p} /></div>
        {land ? <div className="panel pointer-events-auto min-w-0 max-w-64 flex-1 !rounded-2xl p-1"><MiniVitals p={p} /></div> : (
          <div className="border-b border-line pb-1"><div ref={strip} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="flex h-13 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]" tabIndex={0} aria-label={t('play.dashboard')}>{pages.map((c, i) => <div key={i} className="h-full w-full shrink-0 snap-center">{c}</div>)}</div><div className="flex justify-center gap-1.5" aria-hidden>{pages.map((_, i) => <i key={i} className={`h-1.5 rounded-full transition-all ${page === i ? 'w-4 bg-sea' : 'w-1.5 bg-ink/25'}`} />)}</div></div>)}
      </header>
      {land ? (
        <>
          <div className="absolute inset-y-0 right-0 z-20">{nav}</div>
          {!panel && <div className="pointer-events-none absolute inset-x-0 right-[76px] bottom-2 z-10 flex items-end justify-between gap-2 px-2 pl-[calc(8px+var(--safe-l))]"><MapButtons /><div className="flex min-w-0 flex-1 flex-col items-center gap-2"><PlanList /><Hint dests={dests} /><Dests {...{ s, me, dests, onPick, go }} /></div><div className="pointer-events-auto max-w-[32%] shrink-0"><MainButton compact dests={dests} go={go} things={() => open('here')} /></div></div>}
          {panel && <section aria-label={t(`panel.${panel}`)} className="a-fade panel absolute top-0 right-[68px] bottom-0 z-20 flex w-[min(50vw,440px)] flex-col !rounded-none !rounded-l-[22px]"><SheetHead id={panel} close={() => open(null)} /><div className="scroll min-h-0 flex-1 px-4 pb-4" data-panel={panel}><PanelBody key={panel} id={panel} close={() => open(null)} /></div></section>}
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute top-[calc(126px+var(--safe-t))] right-2 z-10"><MapButtons col few /></div>
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(62px+var(--safe-b))] z-10 mx-auto flex max-w-2xl flex-col items-center gap-2 px-2 pb-2"><PlanList /><div data-dock className={`pointer-events-auto flex w-full flex-col gap-2 ${mine ? 'panel !rounded-2xl p-2.5' : ''}`}><Guide dests={dests} /><Dests {...{ s, me, dests, onPick, go }} /><MainButton wide dests={dests} go={go} things={() => open('here')} /></div></div>
          {panel && <Sheet id={panel} close={() => open(null)} />}
          <div className="absolute inset-x-0 bottom-0 z-30">{nav}</div>
        </>
      )}
    </>
  );
}
function SheetHead({ id, close }: { id: PanelId; close: () => void }) { const t = useT(), I = PANEL[id]; return <div className="flex shrink-0 items-center gap-2 px-4 py-2"><I size={22} weight="fill" className="text-[var(--world)]" /><b className="font-display text-lg">{t(`panel.${id}`)}</b><button type="button" onClick={close} aria-label={t('ui.close')} className="ml-auto grid size-11 place-items-center rounded-full hover:bg-ink/8"><X size={20} weight="bold" /></button></div>; }
/** A panel on a phone: it can be pulled down to close, like a map app's sheet. */
function Sheet({ id, close }: { id: PanelId; close: () => void }) {
  const t = useT(), [dy, setDy] = useState(0), from = useRef<number | null>(null);
  return (
    <section aria-label={t(`panel.${id}`)} className="a-rise panel absolute inset-x-0 mx-auto max-w-2xl bottom-[calc(60px+var(--safe-b))] z-20 flex h-[68%] flex-col !rounded-b-none" style={{ translate: `0 ${dy}px`, transition: from.current === null ? 'translate .2s' : 'none' }}>
      <div className="touch-none" onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (from.current !== null) setDy(Math.max(0, e.clientY - from.current)); }} onPointerUp={() => { from.current = null; if (dy > 90) close(); else setDy(0); }} onPointerCancel={() => { from.current = null; setDy(0); }}><div className="mx-auto mt-2 h-1.5 w-11 rounded-full bg-ink/25" /><SheetHead id={id} close={close} /></div>
      <div className="scroll min-h-0 flex-1 px-4 pb-5" data-panel={id}><PanelBody key={id} id={id} close={close} /></div>
    </section>
  );
}
export { look };
