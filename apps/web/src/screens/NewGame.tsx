import { DEFAULT_CONFIG, type GameConfig, type Level, type PlayerSetup, TASTES } from '@lj/engine';
import { ArrowLeft, Plus, Robot, Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { startLocal } from '../game/local.ts';
import { content, engine } from '../lib/engine.ts';
import { useT } from '../lib/i18n.ts';
import { randomLook } from '../lib/look.ts';
import { useSettings } from '../lib/settings.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Btn, Segments } from '../ui/kit.tsx';
import { CharacterEditor, type Draft, newDraft } from './Character.tsx';
import { Page } from './Page.tsx';
import { RulesEditor } from './Rules.tsx';

const BOTS = ['Somchai', 'Hana', 'Diego', 'Amara', 'Lin', 'Oskar', 'Priya', 'Teo'];
const shuffle = <T,>(l: T[]) => l.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function bots(n: number, level: Level, used: string[]): PlayerSetup[] {
  const names = shuffle(BOTS.filter((b) => !used.includes(b))), kinds = shuffle(Object.keys(TASTES) as (keyof typeof TASTES)[]);
  return Array.from({ length: n }, (_, i) => { const personality = kinds[i % kinds.length]!, fit = content.roles.filter((r) => r.personality === personality); return { id: `b${i + 1}`, name: names[i]!, kind: 'ai', level, personality, look: randomLook(), role: shuffle(fit.length ? fit : content.roles)[0]!.id, background: shuffle(content.backgrounds)[0]!.id }; });
}

export function NewGame() {
  const t = useT(), nav = useNavigate(), saved = useSettings((s) => s.name), [step, setStep] = useState(0), [people, setPeople] = useState<Draft[]>(() => [newDraft(saved)]), [who, setWho] = useState(0), [ai, setAi] = useState(2), [level, setLevel] = useState<Level>('normal'), [c, setC] = useState<GameConfig>({ ...DEFAULT_CONFIG });
  const names = people.map((p) => p.name.trim()), bad = names.some((n) => !n) || new Set(names).size < names.length, room = 6 - people.length, count = people.length + Math.min(ai, room);
  const start = () => {
    useSettings.getState().set({ name: names[0]! });
    const setups: PlayerSetup[] = [...people.map((p, i) => ({ id: `p${i + 1}`, kind: 'human' as const, ...p, name: p.name.trim() })), ...bots(Math.min(ai, room), level, names)];
    const { state } = engine.create(`g${Date.now().toString(36)}`, crypto.getRandomValues(new Int32Array(1))[0]!, { ...c, aiLevel: level }, setups);
    startLocal(state); nav('/play');
  };
  return (
    <Page world={c.startWorld} title={t(['new.who', 'new.rules'][step]!)} back={() => (step ? setStep(0) : nav('/'))} foot={
      <><span className="mr-auto text-soft">{t('new.step', { n: step + 1, total: 2 })}{bad && <b className="ml-2 text-bad">{t('new.badNames')}</b>}</span>{step > 0 && <Btn icon={<ArrowLeft weight="bold" />} onClick={() => setStep(0)}>{t('ui.back')}</Btn>}{step === 0 ? <Btn kind="sun" disabled={bad} data-next onClick={() => setStep(1)}>{t('new.toRules')}</Btn> : <Btn kind="go" data-start disabled={count < 1} onClick={start}>{t('new.start')}</Btn>}</>}>
      {step === 0 ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {people.map((p, i) => <button key={i} type="button" aria-pressed={who === i} onClick={() => setWho(i)} className={`flex min-h-13 items-center gap-2 rounded-2xl px-2.5 py-1.5 ${who === i ? 'bg-sea-deep text-white' : 'bg-card'}`}><Avatar look={p.look} size={36} /><span className="font-display max-w-28 truncate">{p.name || '…'}</span></button>)}
            {people.length < 6 && <Btn size="sm" icon={<Plus weight="bold" />} data-add onClick={() => { setPeople([...people, newDraft('', names)]); setWho(people.length); }}>{t('new.addPerson')}</Btn>}
            {people.length > 1 && <Btn size="sm" icon={<Trash weight="fill" />} onClick={() => { setPeople(people.filter((_, i) => i !== who)); setWho(0); }}>{t('ui.remove')}</Btn>}
          </div>
          <div className="panel space-y-4 p-4 sm:p-5">{people.length > 1 && <p className="text-[.9em] text-soft">{t('new.shared')}</p>}<CharacterEditor key={who} d={people[who]!} set={(d) => setPeople(people.map((p, i) => (i === who ? d : p)))} /></div>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="card space-y-3 p-4"><h3 className="flex items-center gap-2 text-lg"><Robot size={24} weight="fill" className="text-sea" />{t('new.bots')}</h3><div className="grid gap-3 md:grid-cols-2"><div><div className="mb-1">{t('new.botCount')}</div><Segments label={t('new.botCount')} value={Math.min(ai, room)} onChange={setAi} options={Array.from({ length: room + 1 }, (_, i) => ({ id: i, name: i }))} /></div><div><div className="mb-1">{t('new.botLevel')}</div><Segments label={t('new.botLevel')} value={level} onChange={setLevel} options={(['easy', 'normal', 'hard'] as const).map((id) => ({ id, name: t(`level.${id}`) }))} /></div></div></section>
          <div className="panel p-4 sm:p-5"><RulesEditor c={c} set={setC} /></div>
        </div>
      )}
    </Page>
  );
}
