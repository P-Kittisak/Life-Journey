import { ArrowLeft } from '@phosphor-icons/react';
import { type ReactNode, useEffect, useRef } from 'react';
import { useT } from '../lib/i18n.ts';
import { Backdrop } from '../ui/Backdrop.tsx';

/** A full page outside the board: a world behind it, heading, scrolling middle, buttons that stay in reach below. Text needs a card or panel under it to be readable. */
export function Page({ title, back, children, foot, right, world }: { title: string; back: () => void; children: ReactNode; foot?: ReactNode; right?: ReactNode; world: string }) {
  const t = useT(), body = useRef<HTMLDivElement>(null);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [title]);
  return (
    <main data-scenic className="relative isolate flex h-full flex-col">
      <Backdrop world={world} />
      <header className="bg-sea-deep/90 text-white" style={{ paddingTop: 'var(--safe-t)' }}><div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-2.5"><button type="button" onClick={back} aria-label={t('ui.back')} className="grid size-11 place-items-center rounded-full hover:bg-white/15"><ArrowLeft size={22} weight="bold" /></button><h1 className="text-xl">{title}</h1><div className="ml-auto">{right}</div></div></header>
      <div ref={body} className={`scroll min-h-0 flex-1 ${foot ? '[mask-image:linear-gradient(#000_calc(100%-16px),transparent)]' : ''}`}><div className="mx-auto max-w-5xl px-4 py-5">{children}</div></div>
      {foot && <footer className="mx-auto w-full max-w-5xl px-2 sm:px-4" style={{ paddingBottom: 'calc(8px + var(--safe-b))' }}><div className="panel flex flex-wrap items-center justify-end gap-3 px-4 py-3">{foot}</div></footer>}
    </main>
  );
}
