import type { ItemDef } from '@lj/engine';
import { Bicycle, Car, CoffeeBean, Diamond, FirstAid, Gift, PawPrint, Watch, Wrench } from '@phosphor-icons/react';
import { content, engine } from '../lib/engine.ts';
import { money, useT } from '../lib/i18n.ts';
import { Fold, Meter, Pill } from '../ui/kit.tsx';
import { Do, Line, useMe } from './common.tsx';

const KIND = { food: CoffeeBean, care: FirstAid, gift: Gift, ring: Diamond, vehicle: Car, luxury: Watch, gear: Wrench };
export const ItemIcon = ({ it, size = 20 }: { it: ItemDef; size?: number }) => { const I = it.id === 'bike' ? Bicycle : KIND[it.kind]; return <I size={size} weight="fill" />; };

export function ShopList({ shop }: { shop: 'shop' | 'bazaar' }) {
  const t = useT(), { p } = useMe(), list = content.items.filter((i) => i.shop === shop && (!i.worlds || i.worlds.includes(p.world)));
  const groups = [['food', 'care'], ['gift', 'ring'], ['vehicle', 'gear', 'luxury']] as const;
  return <>{groups.map((g, i) => { const items = list.filter((it) => (g as readonly string[]).includes(it.kind)); return items.length > 0 && (
    <Fold key={g[0]} title={t(`shop.${g[0]}`)} open={i === 0 || shop === 'bazaar'}>{items.map((it) => (
      <Line key={it.id} icon={<ItemIcon it={it} />} title={t(it.name)} sub={t(it.desc)} {...(p.vehicle === it.id && { tone: 'on' as const })}>{p.items[it.id] ? <Pill>{t('bag.have', { n: p.items[it.id]! })}</Pill> : null}{it.shards && <Pill>{t('res.shards')} {it.shards}</Pill>}<Do small kind="leaf" a={{ type: 'buy', item: it.id }} /></Line>))}</Fold>); })}</>;
}
export function SellRelics() {
  const t = useT(), { p } = useMe(); if (!p.relics.length) return null;
  return <Fold title={t('bag.sellRelics')} open={false}>{p.relics.map((id) => { const r = engine.x.by.relics.get(id)!; return <Line key={id} icon={<Diamond size={20} weight="fill" />} title={t(r.name)} sub={t(r.desc)} right={money(r.value * engine.x.worlds.get(r.world)!.cost)}><Do small a={{ type: 'sellRelic', relic: id }} /></Line>; })}</Fold>;
}
export function AdoptList() {
  const t = useT(), { p, s } = useMe();
  return <>{content.pets.filter((d) => !d.worlds || d.worlds.includes(p.world)).map((d) => <Line key={d.id} icon={<PawPrint size={20} weight="fill" />} title={t(d.name)} sub={t(d.desc)}><span className="flex w-full flex-wrap gap-1.5"><Pill tone="good">{t(d.perk)}</Pill><Pill>{t('people.food', { n: money(engine.price(s, p.world, d.food)) })}</Pill></span><Do small kind="leaf" a={{ type: 'adopt', pet: d.id }} /></Line>)}</>;
}
export function Pets() {
  const t = useT(), { p } = useMe();
  return <>{p.pets.map((o, i) => { const d = engine.x.by.pets.get(o.id)!; return <Line key={o.id} icon={<PawPrint size={20} weight="fill" />} title={t(d.name)} sub={t(d.perk)} right={`${Math.round(o.bond)}%`}><div className="w-full"><Meter value={o.bond} color="#e63f56" label={t('people.petBond')} thin /></div><Do small a={{ type: 'care', pet: i }} /></Line>; })}</>;
}
