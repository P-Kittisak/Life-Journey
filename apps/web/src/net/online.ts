import type { Action, GameConfig, GameState, Level, LogEntry, Look } from '@lj/engine';
import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { begin, nextId, receive, refuse, toast, useGame } from '../game/store.ts';
import { API, renew, useAccount } from './account.ts';

export interface Character { name: string; look: Look; role: string; background: string }
export interface Member extends Character { id: string; ready: boolean; online: boolean }
export interface Room { code: string; host: string; open: boolean; max: number; bots: number; config: GameConfig; members: Member[]; status: 'lobby' | 'playing' | 'over'; gameId: string | null }
interface Update { v: number; state: GameState; log: LogEntry[]; deadline: number | null }
interface Online { link: 'off' | 'connecting' | 'on' | 'lost'; room: Room | null; error: string | null; finding: number | null }
export const useOnline = create<Online>()(() => ({ link: 'off', room: null, error: null, finding: null }));
const set = useOnline.setState;
let socket: Socket | null = null, version = -1, skew = 0;

type Reply<T> = { ok: true; data: T } | { ok: false; error: string; params?: Record<string, string | number> };
/** Asks the server for something and waits for its answer. */
function ask<T = void>(event: string, body: unknown = {}): Promise<T> {
  return new Promise((ok, fail) => { if (!socket) return fail(new Error('neterr.offline')); socket.timeout(8000).emit(event, body, (err: Error | null, r: Reply<T>) => { if (err) fail(new Error('neterr.offline')); else if (r.ok) ok(r.data); else fail(new Error(r.error.startsWith('why.') ? r.error : `neterr.${r.error}`)); }); });
}
const show = (e: unknown) => { set({ error: e instanceof Error ? e.message : 'neterr.unknown' }); };
const attempt = async <T,>(p: Promise<T>): Promise<T | null> => { set({ error: null }); try { return await p; } catch (e) { show(e); return null; } };

export function connect() {
  if (socket) return;
  set({ link: 'connecting', error: null });
  const s = (socket = io(API || undefined, { path: '/socket.io', transports: ['websocket', 'polling'], auth: (cb) => cb({ token: useAccount.getState().token }), reconnectionDelayMax: 5000 }));
  s.on('connect', () => { set({ link: 'on' }); void ask<{ room: Room | null; now: number }>('session:hello').then((h) => { skew = h.now - Date.now(); set({ room: h.room }); if (h.room?.gameId) s.emit('game:resync', { gameId: h.room.gameId }); }).catch(show); });
  s.on('disconnect', (why) => { set({ link: 'lost' }); if (why === 'io server disconnect') void renew().then((ok) => (ok ? s.connect() : disconnect())); });
  s.on('connect_error', (e) => { set({ link: 'lost' }); if (e.message === 'unauthorized') void renew().then((ok) => { if (ok) s.connect(); else { disconnect(); set({ error: 'neterr.signin' }); } }); });
  s.on('room:updated', (room: Room | null) => { set({ room, ...(room && { finding: null }) }); });
  s.on('match:waiting', (n: number) => set({ finding: n }));
  s.on('game:started', (u: Update) => open(u));
  s.on('game:state_updated', (u: Update) => update(u));
  s.on('game:resynced', (u: Update) => { if (useGame.getState().session?.kind === 'online' && useGame.getState().state?.id === u.state.id) { if (u.v !== version) { version = u.v; receive({ state: u.state, log: [] }); } clock(u); } else open(u); });
  s.on('game:player_disconnected', (d: { name: string }) => toast({ key: 'online.left', params: { who: d.name }, tone: 'bad' }));
  s.on('game:player_reconnected', (d: { name: string }) => toast({ key: 'online.back', params: { who: d.name }, tone: 'good' }));
}
export function disconnect() { socket?.disconnect(); socket = null; set({ link: 'off', room: null, finding: null }); }

function clock(u: Update) { const total = u.state.config.planSeconds * 1000; useGame.setState({ timer: u.deadline ? { until: u.deadline - skew, total } : null }); }
function open(u: Update) {
  const me = useAccount.getState().user!.id; version = u.v;
  begin({ kind: 'online', send: (_pid, action) => play(u.state.id, action), leave: () => { void attempt(ask('room:leave')); } }, u.state, me); clock(u);
}
function update(u: Update) {
  if (useGame.getState().state?.id !== u.state.id) return open(u);
  // a missed step: take the whole state instead of animating from the wrong place
  if (u.v !== version + 1) { if (u.v <= version) return; version = u.v; receive({ state: u.state, log: [] }); clock(u); return; }
  version = u.v; const phase = useGame.getState().state!.phase, round = useGame.getState().state!.round;
  if (u.state.phase === 'planning' && (phase !== 'planning' || round !== u.state.round)) useGame.setState({ plan: { to: null, acts: [] } });
  receive(u); clock(u);
}
/** Every action carries its own id. When the line drops and the same action is sent again, the server does it only once. */
function play(gameId: string, action: Action, id: string = crypto.randomUUID(), tries = 0) {
  if (!socket) return;
  socket.timeout(5000).emit('game:action_submitted', { id, gameId, action }, (err: Error | null, r: Reply<null>) => {
    if (err) { if (tries < 3) play(gameId, action, id, tries + 1); else refuse({ key: 'neterr.offline' }); return; }
    if (!r.ok) refuse({ key: r.error.startsWith('why.') ? r.error : `neterr.${r.error}`, ...(r.params && { params: r.params }) });
  });
}

export const rooms = {
  create: (character: Character, o: { config: GameConfig; open: boolean; max: number; bots: number }) => attempt(ask<Room>('room:create', { character, ...o })),
  join: (code: string, character: Character) => attempt(ask<Room>('room:join', { code: code.trim().toUpperCase(), character })),
  leave: () => attempt(ask('room:leave')).then(() => set({ room: null })),
  ready: (ready: boolean) => attempt(ask('room:ready', { ready })),
  character: (character: Character) => attempt(ask('room:character', { character })),
  settings: (o: { config?: GameConfig; open?: boolean; max?: number; bots?: number; level?: Level }) => attempt(ask('room:settings', o)),
  kick: (id: string) => attempt(ask('room:kick', { id })),
  start: () => attempt(ask('room:start')),
  find: (character: Character) => { set({ finding: 1 }); return attempt(ask('match:find', { character })).then((r) => { if (r === null && useOnline.getState().error) set({ finding: null }); }); },
  stopFinding: () => attempt(ask('match:cancel')).then(() => set({ finding: null })),
};
export const stamp = nextId;
