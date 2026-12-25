import { type AssetDef, type OwnedBiz, type OwnedProp, RES_ASSET } from '@lj/engine';
import { Bank, Minus, Plus, Storefront, TrendDown, TrendUp } from '@phosphor-icons/react';
import { useState } from 'react';
import { act, useGame } from '../game/store.ts';
import { content, engine } from '../lib/engine.ts';
import { fmt, money, short, useT } from '../lib/i18n.ts';
import { Empty, Fold, Meter, Pill, Segments, Spark } from '../ui/kit.tsx';
import { Amount, CatIcon, Do, Goto, Line, useMe } from './common.tsx';
import { HomeRow, OpenBizList, placeName, Stars } from './lists.tsx';
import type { PanelId } from '../ui/icons.tsx';

const x = engine.x;
function Owned({ o }: { o: OwnedProp }) {
  const t = useT(), { p, s, me } = useMe(), d = x.by.properties.get(o.id)!, v = engine.propValue(s, o.uid, me), left = content.furniture.filter((f) => !o.furniture.includes(f.id));
  return (
    <Line title={t(d.name)} sub={<><Stars n={o.quality} /> · {t(placeName(d.loc))}</>} right={<><b>{short(v)}</b><div className={`text-xs ${v >= o.paid ? 'text-leaf' : 'text-bad'}`}>{v >= o.paid ? '+' : '−'}{Math.round(Math.abs(v / o.paid - 1) * 100)}%</div></>} {...(p.home?.owned === o.uid && { tone: 'on' as const })}>
      <div className="w-full"><Segments label={t('act.homeMode')} value={o.mode} onChange={(mode) => act({ type: 'homeMode', uid: o.uid, mode })} options={(d.kind === 'commercial' ? ['let', 'empty'] as const : ['live', 'let', 'empty'] as const).map((m) => ({ id: m, name: t(`home.mode.${m}`) }))} /></div>
      {o.furniture.length > 0 && <span className="flex w-full flex-wrap gap-1.5">{o.furniture.map((f) => <Pill key={f} tone="good">{t(x.by.furniture.get(f)!.name)}</Pill>)}</span>}
      <Do small kind="leaf" a={{ type: 'upgradeHome', uid: o.uid }} /><Do small a={{ type: 'sellHome', uid: o.uid }} />
      {o.furniture.length < d.slots && left.length > 0 && <div className="w-full"><Fold title={t('home.furnish', { n: d.slots - o.furniture.length })} open={false}>{left.map((f) => <Line key={f.id} title={t(f.name)} sub={t(f.desc)}><Do small a={{ type: 'furnish', uid: o.uid, item: f.id }} /></Line>)}</Fold></div>}
    </Line>
  );
}
export function Home() {
  const t = useT(), { p, s, me } = useMe(), q = engine.homeQuality(s, me), rented = p.home && !p.home.owned ? x.by.properties.get(p.home.id)! : null, list = content.properties.filter((d) => x.worldOf.get(d.loc) === p.world).sort((a, b) => Number(b.loc === p.node) - Number(a.loc === p.node));
  return (
    <div className="space-y-4">
      <div className="card p-4"><div className="text-[.88em] text-soft">{t('life.homeNow')}</div><h2 className="text-lg">{p.home ? t(x.by.properties.get(p.home.id)!.name) : t('home.none')}</h2>{q > 0 ? <Stars n={q} /> : <p className="text-[.9em] text-soft">{t(p.home ? 'home.far' : 'home.noneSub')}</p>}{rented && <p className="nums text-[.9em]">{t('home.rentPer', { n: money(engine.price(s, x.worldOf.get(rented.loc)!, rented.rent)) })}</p>}</div>
      {p.props.length > 0 && <Fold title={t('home.owned')}>{p.props.map((o) => <Owned key={o.uid} o={o} />)}</Fold>}
      <Fold title={t('home.market')}>{list.map((d) => <HomeRow key={d.id} d={d} showPlace />)}</Fold>
    </div>
  );
}
function BizCard({ b }: { b: OwnedBiz }) {
  const t = useT(), { s, me } = useMe(), d = x.by.businesses.get(b.id)!, f = engine.forecast(s, me, b), staff = (n: number) => act({ type: 'staff', uid: b.uid, n }), full = Math.ceil(d.staff * b.level * 1.1);
  return (
    <div className="card space-y-3 p-4">
      <div className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-xl bg-guava text-white"><CatIcon cat={d.cat} size={22} /></span><div className="min-w-0 flex-1"><h3 className="text-lg">{t(d.name)}</h3><p className="text-[.88em] text-soft">{t(placeName(b.loc))} · {t('biz.level', { n: b.level })}</p></div><div className="nums text-right"><b className={f >= 0 ? 'text-leaf' : 'text-bad'}>{f >= 0 ? '+' : ''}{money(f)}</b><div className="text-xs text-soft">{t('biz.next')}</div></div></div>
      {([['sat', b.sat, '#14845f'], ['rep', b.rep, '#6d43a8']] as const).map(([k, v, c]) => <div key={k}><div className="mb-1 flex justify-between text-[.88em]"><span>{t(`biz.${k}`)}</span><span className="nums">{Math.round(v)}</span></div><Meter value={v} color={c} label={t(`biz.${k}`)} thin /></div>)}
      <div className="flex items-center justify-between"><span>{t('biz.staff')}</span><span className="flex items-center gap-2"><button type="button" aria-label={t('biz.fewer')} disabled={b.staff <= 1} onClick={() => staff(b.staff - 1)} className="grid size-10 place-items-center rounded-xl bg-ink/8 disabled:opacity-40"><Minus weight="bold" /></button><b className="nums w-8 text-center">{b.staff}</b><button type="button" aria-label={t('biz.more')} disabled={b.staff >= full} onClick={() => staff(b.staff + 1)} className="grid size-10 place-items-center rounded-xl bg-ink/8 disabled:opacity-40"><Plus weight="bold" /></button></span></div>
      {!b.managed && <Pill tone="bad">{t('biz.neglected')}</Pill>}
      <div className="flex flex-wrap gap-2"><Do small kind="leaf" a={{ type: 'manage', uid: b.uid, focus: 'service' }}>{t('biz.service')}</Do><Do small kind="sun" a={{ type: 'manage', uid: b.uid, focus: 'promote' }}>{t('biz.promote')}</Do><Do small a={{ type: 'growBiz', uid: b.uid }} /><Do small a={{ type: 'sellBiz', uid: b.uid }}>{t('biz.sellFor', { n: short(engine.bizValue(s, b) * 0.9) })}</Do></div>
      <p className="nums text-[.85em] text-soft">{t('biz.total', { n: money(b.total) })}</p>
    </div>
  );
}
export function Business({ open }: { open: (p: PanelId) => void }) {
  const t = useT(), { p } = useMe(), here = engine.board(p.world).nodes.get(p.node)!.loc?.has.includes('market');
  return <div className="space-y-4">{p.biz.length ? p.biz.map((b) => <BizCard key={b.uid} b={b} />) : <Empty><Storefront size={22} weight="fill" className="mb-1 inline" /> {t('biz.none')}</Empty>}<Fold title={t('biz.open')} open={!p.biz.length}>{!here && <p className="text-[.9em] text-soft">{t('biz.where')} <Goto onClick={() => open('travel')}>{t('panel.travel')}</Goto></p>}<OpenBizList /></Fold></div>;
}
function AssetRow({ d }: { d: AssetDef }) {
  const t = useT(), { p, s } = useMe(), price = s.market.price[d.id]!, past = s.market.past[d.id]!, was = past.at(-2) ?? price, ch = (price / was - 1) * 100, held = p.assets[d.id], next = s.market.next[d.id] ?? 0, sees = p.buffs.some((b) => b.forecast), lot = Math.max(1, Math.floor(p.money / (price * 1.01) / 4));
  const gain = held ? price * held.qty - held.cost : 0;
  return (
    <Line title={t(d.name)} sub={t(d.desc)} right={<><b>{money(price)}</b><div className={`flex items-center justify-end gap-0.5 text-[.85em] font-semibold ${ch >= 0 ? 'text-leaf' : 'text-bad'}`}>{ch >= 0 ? <TrendUp weight="bold" /> : <TrendDown weight="bold" />}{fmt(Math.abs(ch))}%</div></>} {...(held && { tone: 'on' as const })}>
      <div className="w-full"><Spark data={past} color={ch >= 0 ? '#14845f' : '#c22f43'} fill label={t(d.name)} /></div>
      {sees && d.kind !== 'resource' && <Pill tone={next >= 0 ? 'good' : 'bad'}>{t('money.forecast', { n: `${next >= 0 ? '+' : '−'}${fmt(Math.abs(next * 100))}` })}</Pill>}
      {held && <Pill tone={gain >= 0 ? 'good' : 'bad'}>{t('money.held', { n: held.qty, v: `${gain >= 0 ? '+' : '−'}${money(Math.abs(gain))}` })}</Pill>}
      {d.kind !== 'resource' && <span className="flex w-full flex-wrap gap-2"><Do small kind="leaf" a={{ type: 'trade', asset: d.id, qty: 1 }}>{t('money.buyN', { n: 1 })}</Do>{lot > 1 && <Do small kind="leaf" a={{ type: 'trade', asset: d.id, qty: lot }}>{t('money.buyN', { n: lot })}</Do>}{held && <><Do small a={{ type: 'trade', asset: d.id, qty: -1 }}>{t('ui.sellN', { n: 1 })}</Do><Do small a={{ type: 'trade', asset: d.id, qty: -held.qty }}>{t('ui.sellAll')}</Do></>}</span>}
    </Line>
  );
}
export function Money() {
  const t = useT(), { p, s, me, may } = useMe(), [tab, setTab] = useState<'market' | 'bank' | 'book'>('market'), w = x.worlds.get(p.world)!, team = s.team;
  const book = s.ledger.filter((l) => l.player === me).slice(-40).reverse(), credit = engine.credit(s, me);
  return (
    <div className="space-y-4">
      <div className="card grid grid-cols-2 gap-3 p-4 text-center sm:grid-cols-4">{([['stat.money', p.money], ['money.saved', p.savings], ['money.debt', -p.loan], ['ui.netWorth', engine.netWorth(s, me)]] as const).map(([k, v]) => <div key={k}><div className="text-[.82em] text-soft">{t(k)}</div><b className="nums text-[1.05em]">{short(v)}</b></div>)}{w.currency.code !== 'THB' && <p className="col-span-full text-[.82em] text-soft">{t('money.local', { n: `${w.currency.symbol}${Math.round(p.money / (w.currency.rate * (s.market.fx[w.id] ?? 1))).toLocaleString('en-US')}`, name: w.currency.name })}</p>}</div>
      <div className="flex items-center gap-2"><Pill tone={s.market.cycle === 'boom' ? 'good' : s.market.cycle === 'slump' ? 'bad' : 'plain'}>{t(`cycle.${s.market.cycle}`)}</Pill><span className="text-[.85em] text-soft">{t(`cycle.${s.market.cycle}.sub`)}</span></div>
      <Segments label={t('panel.money')} value={tab} onChange={setTab} options={[{ id: 'market', name: t('money.market') }, { id: 'bank', name: t('money.bank') }, { id: 'book', name: t('money.book') }]} />
      {tab === 'market' && <div className="space-y-2">{(['fund', 'share', 'resource'] as const).map((k) => <Fold key={k} title={t(`money.${k}`)} open={k !== 'resource'}>{content.assets.filter((d) => d.kind === k).map((d) => <AssetRow key={d.id} d={d} />)}</Fold>)}<p className="text-[.82em] text-soft">{t('money.fee')}</p></div>}
      {tab === 'bank' && (
        <div className="space-y-3">
          <div className="card space-y-2 p-4"><h3 className="flex items-center gap-2"><Bank weight="fill" />{t('money.savings')}</h3><p className="text-[.9em] text-soft">{t('money.savingsSub')}</p><Amount label={t('money.deposit')} max={p.money} disabled={!may} onPick={(n) => act({ type: 'save', amount: n })} />{p.savings > 0 && <Amount label={t('money.withdraw')} max={p.savings} disabled={!may} onPick={(n) => act({ type: 'save', amount: -n })} />}</div>
          <div className="card space-y-2 p-4"><h3>{t('money.loan')}</h3><p className="text-[.9em] text-soft">{t('money.loanSub', { n: money(credit) })}</p>{credit > 0 && <Amount label={t('act.borrow')} max={credit} disabled={!may} onPick={(n) => act({ type: 'borrow', amount: n })} />}{p.loan > 0 && <Amount label={t('act.repay')} max={Math.min(p.loan, p.money)} disabled={!may} onPick={(n) => act({ type: 'repay', amount: n })} />}</div>
          {team && <div className="card space-y-2 p-4"><h3>{t('act.fund')}</h3><p className="nums text-[.9em] text-soft">{t('team.fund', { n: money(team.fund) })}</p><Amount label={t('act.fund')} max={p.money} disabled={!may} onPick={(n) => { if (s.phase === 'planning') useGame.setState((g) => ({ plan: { ...g.plan, acts: [...g.plan.acts, { type: 'fund', amount: n }] } })); else act({ type: 'fund', amount: n }); }} /></div>}
        </div>)}
      {tab === 'book' && (book.length ? <div className="card divide-y divide-line px-3">{book.map((l) => <div key={l.id} className="flex items-baseline gap-3 py-2 text-[.92em]"><span className="nums w-7 shrink-0 text-soft">{l.round}</span><span className="min-w-0 flex-1 truncate">{t(l.text)}</span><b className={`nums ${l.amount > 0 ? 'text-leaf' : 'text-bad'}`}>{l.amount > 0 ? '+' : ''}{money(l.amount)}</b></div>)}</div> : <Empty>{t('money.noBook')}</Empty>)}
    </div>
  );
}
export const resourcePrice = (s: import('@lj/engine').GameState, r: keyof typeof RES_ASSET) => s.market.price[RES_ASSET[r]]!;
