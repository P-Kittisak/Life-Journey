import { useEffect, useState } from 'react';
import { THEMES } from '../board/themes.ts';

const FILES = import.meta.glob<string>('../scenes/*.webp', { eager: true, query: '?url', import: 'default' });
const file = (world: string, shape: 'wide' | 'tall') => FILES[`../scenes/${world}-${shape}.webp`];

/** A view of one of the game's worlds behind a page. Another world fades in over the old one as soon as its picture is there. */
export function Backdrop({ world }: { world: string }) {
  const [list, setList] = useState([world]), [ready, setReady] = useState<string[]>([]), sky = THEMES[world]!.sky;
  useEffect(() => { setList((l) => (l.at(-1) === world ? l : [...l.filter((w) => w !== world), world])); }, [world]);
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden" style={{ background: `linear-gradient(${sky[0]}, ${sky[1]})` }}>
      <div className="drift absolute inset-0">
        {list.map((w, i) => { const top = i === list.length - 1; return (
          <picture key={w}><source media="(orientation: portrait)" srcSet={file(w, 'tall')} />
            <img src={file(w, 'wide')} alt="" draggable={false} onLoad={() => setReady((l) => [...l, w])} onTransitionEnd={() => { if (top) { setList([w]); setReady([w]); } }} className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${!top || ready.includes(w) ? 'opacity-100' : 'opacity-0'}`} />
          </picture>); })}
      </div>
    </div>
  );
}
