import type { Look } from '@lj/engine';
import { DiceFive, Minus, Plus } from '@phosphor-icons/react';
import { audio } from '../audio/audio.ts';
import { content } from '../lib/engine.ts';
import { money, useT } from '../lib/i18n.ts';
import { CLOTH, HAIR, PICK, randomLook, SKIN } from '../lib/look.ts';
import { Avatar } from '../ui/Avatar.tsx';
import { Btn, Pill } from '../ui/kit.tsx';
import { CatIcon } from '../panels/common.tsx';
import { fmt } from '../lib/i18n.ts';

export interface Draft { name: string; look: Look; role: string; background: string }
const NAMES = ['Nara', 'Kai', 'Mint', 'Leo', 'Fah', 'Ari', 'Tonkla', 'Juno', 'Bua', 'Remy', 'Nont', 'Isla'];
const any = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;
export const newDraft = (name = '', used: string[] = []): Draft => ({ name: name || any(NAMES.filter((n) => !used.includes(n))), look: randomLook(), role: any(content.roles).id, background: any(content.backgrounds).id });

function Steps({ k, look, set }: { k: 'body' | 'hair' | 'eyes' | 'outfit' | 'extra'; look: Look; set: (l: Look) => void }) {
  const t = useT(), n = PICK[k], now = k === 'body' ? 'abc'.indexOf(look.body) : look[k], go = (d: number) => { const v = (now + d + n) % n; audio.play('tap'); set({ ...look, [k]: k === 'body' ? 'abc'[v] : v } as Look); };
  return <div className="flex items-center justify-between gap-2"><span>{t(`look.${k}`)}</span><span className="flex items-center gap-1"><button type="button" aria-label={`${t(`look.${k}`)}: ${t('ui.prev')}`} onClick={() => go(-1)} className="grid size-10 place-items-center rounded-xl bg-ink/8 hover:bg-ink/15"><Minus weight="bold" /></button><b className="nums w-8 text-center">{now + 1}</b><button type="button" aria-label={`${t(`look.${k}`)}: ${t('ui.next')}`} onClick={() => go(1)} className="grid size-10 place-items-center rounded-xl bg-ink/8 hover:bg-ink/15"><Plus weight="bold" /></button></span></div>;
}
function Swatches({ k, look, set, colors }: { k: 'skin' | 'hairColor' | 'outfitColor'; look: Look; set: (l: Look) => void; colors: string[] }) {
  const t = useT();
  return <div><div className="mb-1">{t(`look.${k}`)}</div><div role="radiogroup" aria-label={t(`look.${k}`)} className="flex flex-wrap gap-1.5">{colors.slice(0, PICK[k]).map((c, i) => <button key={c} type="button" role="radio" aria-checked={look[k] === i} aria-label={`${t(`look.${k}`)} ${i + 1}`} onClick={() => { audio.play('tap'); set({ ...look, [k]: i }); }} className={`size-9 rounded-full border-2 border-white ${look[k] === i ? 'outline-3 outline-offset-1 outline-sea' : ''}`} style={{ background: c }} />)}</div></div>;
}

/** The passport page where a life begins. */
export function CharacterEditor({ d, set }: { d: Draft; set: (d: Draft) => void }) {
  const t = useT(), role = content.roles.find((r) => r.id === d.role)!, bg = content.backgrounds.find((b) => b.id === d.background)!, look = (l: Look) => set({ ...d, look: l });
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[210px_1fr]">
        <div className="card flex flex-col items-center gap-3 self-start p-4"><Avatar look={d.look} size={168} label={t('look.preview')} /><Btn size="sm" icon={<DiceFive weight="fill" />} onClick={() => look(randomLook())}>{t('look.random')}</Btn></div>
        <div className="space-y-3">
          <label className="block"><span className="mb-1 block">{t('new.name')}</span><input className="field" value={d.name} maxLength={16} autoComplete="off" onChange={(e) => set({ ...d, name: e.target.value })} data-field="name" /></label>
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">{(['body', 'hair', 'eyes', 'outfit', 'extra'] as const).map((k) => <Steps key={k} k={k} look={d.look} set={look} />)}</div>
          <Swatches k="skin" look={d.look} set={look} colors={SKIN} /><Swatches k="hairColor" look={d.look} set={look} colors={HAIR} /><Swatches k="outfitColor" look={d.look} set={look} colors={CLOTH} />
        </div>
      </div>
      <section><h3 className="mb-2 text-lg">{t('new.role')}</h3><div role="radiogroup" aria-label={t('new.role')} className="grid grid-cols-2 gap-2 md:grid-cols-3">{content.roles.map((r) => <button key={r.id} type="button" role="radio" aria-checked={d.role === r.id} data-role={r.id} onClick={() => { audio.play('tap'); set({ ...d, role: r.id }); }} className={`rounded-2xl p-3 text-left transition-colors ${d.role === r.id ? 'bg-sea-deep text-white' : 'bg-card hover:bg-white/60'}`}><span className="font-display block leading-tight">{t(r.name)}</span><span className={`mt-0.5 block text-[.86em] leading-snug ${d.role === r.id ? 'text-white/85' : 'text-soft'}`}>{t(r.desc)}</span></button>)}</div>
        <div className="card mt-2 space-y-1.5 p-3"><div className="flex flex-wrap gap-1.5">{role.good.map((g) => <Pill key={g} tone="good">{t(g)}</Pill>)}<Pill tone="bad">{t(role.bad)}</Pill></div><p className="text-[.92em]"><b>{t(role.ability.name)}:</b> {t(role.ability.desc)}</p></div></section>
      <section><h3 className="mb-2 text-lg">{t('new.background')}</h3><div role="radiogroup" aria-label={t('new.background')} className="flex flex-wrap gap-2">{content.backgrounds.map((b) => <button key={b.id} type="button" role="radio" aria-checked={d.background === b.id} onClick={() => { audio.play('tap'); set({ ...d, background: b.id }); }} className={`font-display min-h-11 rounded-xl px-3.5 ${d.background === b.id ? 'bg-sea-deep text-white' : 'bg-card hover:bg-white/60'}`}>{t(b.name)}</button>)}</div>
        <div className="card mt-2 space-y-1.5 p-3"><p>{t(bg.desc)}</p><div className="flex flex-wrap gap-1.5"><Pill>{t('life.age', { n: bg.age })}</Pill><Pill tone={bg.money >= 0 ? 'good' : 'bad'}>{t('stat.money')} {bg.money >= 0 ? '+' : ''}{money(bg.money)}</Pill><Pill>{t(`edu.${bg.edu}`)}</Pill><Pill>{t('stat.intelligence')} {bg.int}</Pill><Pill>{t('stat.social')} {bg.soc}</Pill>{Object.entries(bg.skills).map(([k, v]) => <Pill key={k} icon={<CatIcon cat={k} size={13} />}>{t(`cat.${k}`)} {fmt(v)}</Pill>)}</div></div></section>
    </div>
  );
}
