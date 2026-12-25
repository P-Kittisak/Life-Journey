import { CaretDown, X } from '@phosphor-icons/react';
import { type ButtonHTMLAttributes, type ReactNode, useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '../audio/audio.ts';
import { useT } from '../lib/i18n.ts';

export type Layout = 'desk' | 'port' | 'land';
const measure = (): Layout => (innerWidth >= 1080 && innerHeight >= 600 ? 'desk' : innerWidth > innerHeight * 1.05 ? 'land' : 'port');
let layout = measure(); const watchers = new Set<() => void>();
addEventListener('resize', () => { const l = measure(); if (l !== layout) { layout = l; watchers.forEach((f) => f()); } });
/** Desktop, or a phone or tablet held upright or sideways. Each has its own arrangement, not a scaled one. */
export const useLayout = () => useSyncExternalStore((f) => { watchers.add(f); return () => watchers.delete(f); }, () => layout);

export function Btn({ kind, size, icon, children, className = '', onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'go' | 'sun' | 'leaf'; size?: 'sm'; icon?: ReactNode }) {
  return <button type="button" {...rest} onClick={(e) => { audio.play('tap'); onClick?.(e); }} className={`btn ${kind ? `btn-${kind}` : ''} ${size ? 'btn-sm' : ''} ${children === undefined ? 'btn-icon' : ''} ${className}`}>{icon}{children}</button>;
}

/** A window over the page. On phones it rises from the bottom. Escape and the back area close it, and focus stays inside. */
export function Modal({ title, onClose, children, wide, foot, plain }: { title: string; onClose?: () => void; children: ReactNode; wide?: boolean; foot?: ReactNode; plain?: boolean }) {
  const t = useT(), box = useRef<HTMLDivElement>(null), id = useId(), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = box.current!; (el.querySelector<HTMLElement>('[data-first]') ?? el).focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && close.current) { e.stopPropagation(); close.current(); }
      if (e.key !== 'Tab') return; const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent); if (!all.length) return;
      const first = all[0]!, last = all.at(-1)!, at = document.activeElement; if (e.shiftKey ? at === first || at === el : at === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    el.addEventListener('keydown', key); return () => { el.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return createPortal(
    <div className="a-fade fixed inset-0 z-50 flex items-end justify-center bg-[#08222f]/60 sm:items-center sm:p-5" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} className={`a-rise flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[24px] bg-paper outline-none sm:rounded-[24px] ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`} style={{ paddingBottom: 'var(--safe-b)' }}>
        <div className={`flex items-center justify-between gap-3 px-5 pt-4 ${plain ? 'sr-only' : 'pb-2'}`}><h2 id={id} className="text-xl">{title}</h2>{onClose && <button type="button" onClick={onClose} aria-label={t('ui.close')} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/8 hover:bg-ink/15"><X size={20} weight="bold" /></button>}</div>
        <div tabIndex={0} className={`scroll min-h-0 flex-1 outline-offset-[-3px] ${plain ? '' : 'px-5 pb-5'}`}>{children}</div>
        {foot && <div className="flex flex-wrap justify-end gap-3 border-t border-line bg-card px-5 py-3">{foot}</div>}
      </div>
    </div>, document.body);
}

export function Meter({ value, max = 100, color, label, thin }: { value: number; max?: number; color: string; label?: string; thin?: boolean }) {
  return <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} className={`w-full overflow-hidden rounded-full bg-ink/12 ${thin ? 'h-1.5' : 'h-2.5'}`}><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, (value / max) * 100))}%`, background: color }} /></div>;
}
export function Segments<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; name: ReactNode }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-[14px] bg-ink/8 p-1">
      {options.map((o) => <button key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} onClick={() => { audio.play('tap'); onChange(o.id); }} className={`font-display min-h-10 min-w-11 flex-1 rounded-[11px] px-3 py-1 text-[.93em] leading-tight transition-colors ${value === o.id ? 'bg-sea-deep text-white' : 'hover:bg-ink/8'}`}>{o.name}</button>)}
    </div>
  );
}
export function Toggle({ on, onChange, label, note }: { on: boolean; onChange: (v: boolean) => void; label: string; note?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => { audio.play('tap'); onChange(!on); }} className="flex min-h-12 w-full items-center justify-between gap-4 text-left">
      <span><span className="block font-medium">{label}</span>{note && <span className="block text-sm text-soft">{note}</span>}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-leaf' : 'bg-ink/25'}`}><span className={`absolute top-1 size-5 rounded-full bg-white transition-[left] ${on ? 'left-6' : 'left-1'}`} /></span>
    </button>
  );
}
export function Slider({ value, onChange, label, min = 0, max = 1, step = 0.05, show }: { value: number; onChange: (v: number) => void; label: string; min?: number; max?: number; step?: number; show?: string }) {
  return <label className="block"><span className="flex justify-between gap-3"><span className="font-medium">{label}</span><span className="nums text-soft">{show ?? `${Math.round(value * 100)}%`}</span></span><input type="range" className="h-9 w-full accent-[var(--color-sea)]" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
/** A part of a panel that can be folded away. */
export function Fold({ title, icon, children, open = true, extra }: { title: ReactNode; icon?: ReactNode; children: ReactNode; open?: boolean; extra?: ReactNode }) {
  return (
    <details open={open} className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-1 [&::-webkit-details-marker]:hidden">{icon}<h3 className="text-[1.06em]">{title}</h3><span className="ml-auto flex items-center gap-2 text-sm text-soft">{extra}<CaretDown weight="bold" className="transition-transform group-open:rotate-180" /></span></summary>
      <div className="space-y-2 pb-3">{children}</div>
    </details>
  );
}
export const Pill = ({ children, tone = 'plain', icon }: { children: ReactNode; tone?: 'plain' | 'good' | 'bad' | 'sun' | 'dark'; icon?: ReactNode }) => (
  <span className={`nums inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[.82em] font-semibold whitespace-nowrap ${{ plain: 'bg-ink/8 text-ink', good: 'bg-leaf/14 text-leaf-deep', bad: 'bg-bad/12 text-[#9c1f32]', sun: 'bg-mango/30 text-[#6b4500]', dark: 'bg-sea-deep text-white' }[tone]}`}>{icon}{children}</span>
);
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-2xl bg-ink/5 px-4 py-3 text-soft">{children}</p>;

/** A message straight on the picture behind a page. */
export const Note = ({ children }: { children: ReactNode }) => <p className="panel px-4 py-3">{children}</p>;

/** A small line chart without axes: enough to see where something is heading. */
export function Spark({ data, color, h = 36, fill, label }: { data: number[]; color: string; h?: number; fill?: boolean; label?: string }) {
  if (data.length < 2) return <div style={{ height: h }} className="grid items-center"><div className="h-0.5 rounded bg-ink/15" /></div>;
  const lo = Math.min(...data), hi = Math.max(...data), W = 100, y = (v: number) => 3 + (1 - (v - lo) / (hi - lo || 1)) * (h - 6), pts = data.map((v, i) => `${((i / (data.length - 1)) * W).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" className="block w-full" style={{ height: h }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{fill && <polygon points={`0,${h} ${pts} ${W},${h}`} fill={color} opacity=".16" />}<polyline points={pts} fill="none" stroke={color} strokeWidth="2.400" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}
