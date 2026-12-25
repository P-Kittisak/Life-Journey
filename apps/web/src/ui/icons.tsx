import { Airplane, Backpack, Barbell, Bank, Basket, Bathtub, Briefcase, Brain, Buildings, Calculator, CloudRain, Compass, CurrencyCircleDollar, FirstAidKit, Flask, Flower, ForkKnife, GasPump, GraduationCap, Hammer, HandCoins, Handshake, Heart, HouseLine, IdentificationCard, type Icon, Laptop, Leaf, Lightning, MapPin, MapTrifold, PaintBrush, PawPrint, Planet, Rocket, Scroll, ShoppingBag, SmileySticker, Sparkle, Star, Storefront, Stethoscope, Tooth, Trophy, UsersThree, Wind, Diamond, Database, BatteryHigh, Mountains, Question, Cards, Warning, Tree } from '@phosphor-icons/react';
import type { Facility } from '@lj/engine';

export const FACILITY: Record<Facility, Icon> = { jobs: Briefcase, school: GraduationCap, shop: Basket, clinic: FirstAidKit, homes: HouseLine, market: Buildings, explore: Compass, gate: Airplane, pets: PawPrint, nature: Leaf, bazaar: Diamond, supply: GasPump, mine: Hammer, lab: Flask, port: Handshake };
export const VITAL: Record<string, { icon: Icon; color: string; bad?: boolean }> = { health: { icon: Heart, color: '#e63f56' }, happiness: { icon: SmileySticker, color: '#f2a413' }, energy: { icon: Lightning, color: '#14845f' }, stress: { icon: CloudRain, color: '#6d43a8', bad: true }, hygiene: { icon: Bathtub, color: '#1f8fc4' } };
export const RESOURCE: Record<string, Icon> = { oxygen: Wind, fuel: GasPump, cells: BatteryHigh, data: Database, minerals: Mountains, shards: Sparkle };
export const TILE: Record<string, Icon> = { event: Question, bonus: Star, card: Cards, risk: Warning, friend: Heart, quest: Scroll, calm: Tree, place: MapPin };
export const SCORE: Record<string, Icon> = { wealth: CurrencyCircleDollar, career: Briefcase, education: GraduationCap, health: Heart, happiness: SmileySticker, social: UsersThree, property: HouseLine, business: Storefront, exploration: Compass, collection: Trophy, quests: Scroll };
export const CAT: Record<string, Icon> = { tech: Laptop, business: Storefront, finance: Calculator, health: Stethoscope, education: Brain, arts: PaintBrush, hospitality: ForkKnife, engineering: Hammer, science: Flask, space: Rocket };
export const PANEL = { here: MapPin, life: IdentificationCard, work: Briefcase, study: GraduationCap, home: HouseLine, business: Storefront, money: Bank, people: UsersThree, travel: MapTrifold, bag: Backpack, quests: Scroll } satisfies Record<string, Icon>;
export type PanelId = keyof typeof PANEL;
export const PANELS = Object.keys(PANEL) as PanelId[];
export { Barbell, Flower, HandCoins, Planet, ShoppingBag, Tooth };
