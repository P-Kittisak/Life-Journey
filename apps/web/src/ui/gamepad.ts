import { useEffect } from 'react';
import { camera, pan } from '../board/Board.tsx';

const items = () => { const top = [...document.querySelectorAll<HTMLElement>('[role=dialog]')].at(-1) ?? document; return [...top.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && e.tabIndex >= 0; }); };
/** Moves the focus to the nearest control in one direction. */
export function steer(dx: number, dy: number) {
  const list = items(), at = document.activeElement as HTMLElement | null; if (!list.length) return;
  if (!at || !list.includes(at)) { (list.find((e) => e.matches('[data-main], [data-first], [data-choice]')) ?? list[0]!).focus(); return; }
  const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | null = null, score = 1e9;
  for (const e of list) { if (e === at) continue; const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay, along = x * dx + y * dy; if (along < 4) continue; const s = along + Math.abs(x * dy) * 2.2 + Math.abs(y * dx) * 2.2; if (s < score) { score = s; best = e; } }
  best?.focus(); best?.scrollIntoView({ block: 'nearest' });
}
/** Gamepad: d-pad moves the focus, A presses, B closes, X is the main button, the right stick moves the map, shoulders zoom. */
export function useGamepad() {
  useEffect(() => {
    let raf = 0, held = new Set<number>();
    const loop = () => {
      const pad = navigator.getGamepads().find((g) => g?.connected); raf = requestAnimationFrame(loop); if (!pad) return;
      const now = new Set<number>(); pad.buttons.forEach((b, i) => { if (b.pressed) now.add(i); }); const hit = (i: number) => now.has(i) && !held.has(i);
      const [lx = 0, ly = 0, rx = 0, ry = 0] = pad.axes; if (lx < -0.7) now.add(114); if (lx > 0.7) now.add(115); if (ly < -0.7) now.add(112); if (ly > 0.7) now.add(113);
      if (hit(12) || hit(112)) steer(0, -1); if (hit(13) || hit(113)) steer(0, 1); if (hit(14) || hit(114)) steer(-1, 0); if (hit(15) || hit(115)) steer(1, 0);
      if (hit(0)) (document.activeElement as HTMLElement | null)?.click(); if (hit(1)) document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if (hit(2)) document.querySelector<HTMLButtonElement>('[data-main]:not(:disabled)')?.click(); if (hit(3)) camera('me'); if (hit(4)) camera('out'); if (hit(5)) camera('in');
      if (Math.hypot(rx, ry) > 0.25) pan(rx, ry); held = now;
    };
    const on = () => { cancelAnimationFrame(raf); loop(); }, off = () => { if (!navigator.getGamepads().some((g) => g?.connected)) cancelAnimationFrame(raf); };
    addEventListener('gamepadconnected', on); addEventListener('gamepaddisconnected', off); return () => { cancelAnimationFrame(raf); removeEventListener('gamepadconnected', on); removeEventListener('gamepaddisconnected', off); };
  }, []);
}
