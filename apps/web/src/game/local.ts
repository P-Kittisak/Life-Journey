import type { Action, GameState } from '@lj/engine';
import { deleteSave } from '../lib/saves.ts';
import { engine } from '../lib/engine.ts';
import { begin, canAct, idle, isAuto, onIdle, receive, refuse, save, type Session, useGame } from './store.ts';

/** A game whose rules run in this browser: alone, against computer players, or several people on one screen. */
export function startLocal(state: GameState) {
  let full = state, over = false, planTimer: ReturnType<typeof setTimeout> | undefined;
  const people = state.order.filter((id) => state.players[id]!.kind === 'human').sort();
  const waiting = () => people.find((id) => canAct(full, id) && !isAuto(full, id)) ?? null;

  const step = (pid: string, a: Action) => {
    const r = engine.apply(full, pid, a);
    if (r.error) { if (!isAuto(full, pid)) refuse(r.error); return false; }
    full = r.state;
    // emptied here and not when the next round's clock starts: by then the player may already be planning again
    if (a.type === 'plan') useGame.setState({ plan: { to: null, acts: [] } });
    if (full.phase === 'over') { if (!over) { over = true; deleteSave(full.id); } } else save(full);
    receive({ state: full, log: r.log });
    return true;
  };
  /** After everything has been shown: computer players move, or the screen goes to the next person. */
  const next = () => {
    clearTimeout(planTimer);
    if (over || !idle()) return;
    if (full.phase === 'turn' && isAuto(full, full.order[full.turn]!)) {
      const pid = full.order[full.turn]!, a = engine.suggest(full, pid);
      if (!step(pid, a)) step(pid, { type: 'end' });
      return;
    }
    const w = waiting(), { me } = useGame.getState();
    if (w && w !== me) useGame.setState(people.length > 1 ? { handover: w } : { me: w });
    clock();
  };
  const clock = () => {
    if (full.phase !== 'planning' || people.length > 1) { useGame.setState({ timer: null }); return; }
    const old = useGame.getState().timer, ms = full.config.planSeconds * 1000, key = full.round;
    if (!old || round !== key) { round = key; useGame.setState({ timer: { until: Date.now() + ms, total: ms } }); }
    planTimer = setTimeout(() => { const w = waiting(); if (w && full.phase === 'planning') step(w, { type: 'plan', ...useGame.getState().plan }); }, Math.max(0, useGame.getState().timer!.until - Date.now()));
  };
  let round = 0;
  const off = onIdle(next);
  const session: Session = { kind: 'local', send: step, leave: () => { over = true; clearTimeout(planTimer); off(); } };
  begin(session, full, people.length === 1 ? people[0]! : waiting() ?? people[0]!);
  if (people.length > 1) useGame.setState({ handover: waiting() });
  save(full);
  setTimeout(next, 500);
}
/** The next person has taken over the screen. */
export function takeOver() {
  const { handover, state } = useGame.getState(); if (!handover || !state) return;
  const p = state.players[handover]!;
  useGame.setState({ me: handover, handover: null, outcome: null, plan: { to: null, acts: [] }, boardWorld: p.world, lookAt: { world: p.world, node: p.node, n: Date.now() } });
}
