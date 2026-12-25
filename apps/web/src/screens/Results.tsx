import { type GameState, SCORE_PARTS } from '@lj/engine';
import { Crown, House } from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { quit } from '../game/store.ts';
import { engine } from '../lib/engine.ts';
import { short, useT } from '../lib/i18n.ts';
import { playerColor } from '../lib/look.ts';
import { Story } from '../panels/Life.tsx';
import { Avatar } from '../ui/Avatar.tsx';
import { SCORE } from '../ui/icons.tsx';
import { Backdrop } from '../ui/Backdrop.tsx';
import { Btn, Meter, Segments } from '../ui/kit.tsx';
import { indexOf } from './Hud.tsx';

/** The end of a life: who did what with it. */
export function Results({ s, me }: { s: GameState; me: string }) {
  const t = useT(), nav = useNavigate(), r = s.result!, [who, setWho] = useState(me), p = s.players[who]!, mine = r.ranking.find((x) => x.id === who)!, first = s.players[r.ranking[0]!.id]!, all = Object.values(s.players);
  const lo = Math.min(...all.flatMap((q) => q.history.map((h) => h.net))), hi = Math.max(...all.flatMap((q) => q.history.map((h) => h.net)), lo + 1), n = Math.max(2, s.config.rounds);
  return (
    <main className="relative isolate h-full" data-scenic data-results><Backdrop world={p.world} /><div className="scroll h-full">
      <div className="bg-[linear-gradient(#0f3b52f2_55%,#0f3b5200)] px-5 pt-[calc(28px+var(--safe-t))] pb-24 text-center text-white"><p className="text-white/85">{t('end.title')}</p><h1 className="mt-1 text-3xl sm:text-4xl">{r.teamWon === null ? t('end.winner', { who: first.name }) : t(r.teamWon ? 'end.teamWon' : 'end.teamLost')}</h1></div>
      <div className="mx-auto -mt-16 max-w-5xl px-4 pb-12">
        <ol className="space-y-2.5">{r.ranking.map((x) => { const q = s.players[x.id]!; return (
          <li key={x.id}><button type="button" aria-pressed={who === x.id} onClick={() => setWho(x.id)} className={`ticket flex w-full items-stretch text-left`} style={{ '--at': '76%' } as React.CSSProperties}><span className="flex w-[76%] items-center gap-3 px-3 py-2.5 sm:px-5"><b className="font-display w-7 text-center text-2xl">{x.rank}</b><Avatar look={q.look} size={52} ring={playerColor(indexOf(s, q.id))} /><span className="min-w-0"><span className="font-display flex items-center gap-1.5 truncate text-lg leading-tight">{q.name}{x.rank === 1 && <Crown weight="fill" className="text-mango-deep" />}</span><span className="block truncate text-[.9em] text-soft">{t(x.title)} · {t(engine.x.by.roles.get(q.role)!.name)}</span></span></span><span className="tear grid flex-1 place-content-center text-center"><b className="nums font-display text-2xl leading-none">{x.score.total}</b><span className="text-[.82em] text-soft">{t('ui.pts')}</span></span></button></li>); })}</ol>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Btn kind="go" onClick={() => { nav('/new'); setTimeout(quit); }}>{t('end.again')}</Btn><Btn icon={<House weight="fill" />} onClick={() => { nav('/'); setTimeout(quit); }}>{t('end.home')}</Btn></div>
        <div className="panel mt-8 p-1.5"><Segments label={t('play.players')} value={who} onChange={setWho} options={r.ranking.map((x) => ({ id: x.id, name: s.players[x.id]!.name }))} /></div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="card p-5"><h2 className="mb-3 text-xl">{t('end.parts')}</h2><div className="space-y-2.5">{SCORE_PARTS.map((k) => { const I = SCORE[k]!; return <div key={k} className="grid grid-cols-[1.5rem_7rem_1fr_3.8rem] items-center gap-2"><I size={20} weight="fill" className="text-sea" /><span className="truncate">{t(`score.${k}`)}</span><Meter value={mine.score.parts[k]} max={engine.scoreCap(k)} color={playerColor(indexOf(s, who))} label={t(`score.${k}`)} /><span className="nums text-right text-[.9em]">{mine.score.parts[k]}/{engine.scoreCap(k)}</span></div>; })}</div>
            <h2 className="mt-6 mb-2 text-xl">{t('ui.netWorth')}</h2><svg viewBox="0 0 100 46" preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label={t('end.chart')}>{all.map((q) => <polyline key={q.id} fill="none" stroke={playerColor(indexOf(s, q.id))} strokeWidth={q.id === who ? 4 : 2} opacity={q.id === who ? 1 : 0.45} vectorEffect="non-scaling-stroke" strokeLinejoin="round" points={q.history.map((h, i) => `${((i / (n - 1)) * 100).toFixed(1)},${(44 - ((h.net - lo) / (hi - lo)) * 42).toFixed(1)}`).join(' ')} />)}</svg><div className="nums flex justify-between text-[.85em] text-soft"><span>{t('feed.round', { n: 1 })}</span><span>{t('end.best', { n: short(hi) })}</span><span>{t('feed.round', { n: s.config.rounds })}</span></div></section>
          <section className="card p-5"><h2 className="mb-3 text-xl">{t('end.story', { who: p.name })}</h2><Story list={p.milestones} /></section>
        </div>
      </div>
    </div></main>
  );
}
