// Everything the rules know about: first the content (data written once), then the state of one game.

/** A translation key. The content package turns every Thai/English pair into one of these. */
export type Text = string;

export const CATS = ['tech', 'business', 'finance', 'health', 'education', 'arts', 'hospitality', 'engineering', 'science', 'space'] as const;
export type Cat = (typeof CATS)[number];
export const VITALS = ['health', 'happiness', 'energy', 'stress', 'hygiene'] as const;
export type Vital = (typeof VITALS)[number];
export const RES = ['oxygen', 'fuel', 'cells', 'data', 'minerals', 'shards'] as const;
export type Res = (typeof RES)[number];

export type Facility =
  | 'jobs' | 'school' | 'shop' | 'clinic' | 'homes' | 'market' | 'explore' | 'gate' | 'pets' | 'nature'
  | 'bazaar' | 'supply' | 'mine' | 'lab' | 'port';
export type TileKind = 'place' | 'event' | 'card' | 'bonus' | 'quest' | 'risk' | 'friend' | 'calm';
export type Transport = 'walk' | 'bus' | 'train' | 'ship' | 'plane' | 'spacecraft';

/** Numbers that multiply or add to a rule. Multipliers default to 1, those marked + default to 0. */
export interface Mods {
  pay: number; perf: number; workStress: number; workEnergy: number; skillGain: number;
  biz: number; bizRisk: number; bizCost: number; artPay: number; travelCost: number; explore: number; study: number; studyCost: number;
  invest: number; social: number; livingCost: number; rentIncome: number; propPrice: number; eventLuck: number;
  /* + */ reach: number; ap: number; restBonus: number; stressDrift: number; happyDrift: number;
}
export type ModSet = Partial<Mods>;

export interface BuffDef { id: string; rounds: number; mods?: ModSet; forecast?: boolean; sureFind?: boolean; shield?: boolean }

/** What something does to a player. Money is in the base unit and is scaled by the world's price level. */
export interface Fx {
  money?: number; cashPct?: number; salary?: number;
  health?: number; happiness?: number; energy?: number; stress?: number; hygiene?: number;
  intelligence?: number; social?: number; xp?: number; perf?: number; ap?: number; apNext?: number;
  skill?: [Cat | 'job' | 'best', number]; card?: number; item?: string; relic?: 1; res?: Partial<Record<Res, number>>;
  bizRep?: number; bizSat?: number; affection?: number; bond?: number; buff?: BuffDef;
  market?: [string, number]; cycle?: Cycle; loseJob?: 1; promote?: 1; discover?: 1; child?: 1; study?: number; reach?: number;
}

export interface Cond {
  world?: string[]; notWorld?: string[]; job?: boolean; cat?: Cat[]; married?: boolean; dating?: boolean; kids?: boolean; biz?: boolean; pet?: boolean;
  owns?: boolean; minRound?: number; minMoney?: number; maxMoney?: number; minStat?: [Vital | 'intelligence' | 'social', number]; maxStat?: [Vital, number];
  invested?: boolean; studying?: boolean; indebted?: boolean; minEdu?: number; vehicle?: boolean; space?: boolean;
}
export interface Outcome { p: number; text: Text; fx: Fx }
export interface Choice { label: Text; cost?: number; need?: Cond; skill?: [Cat | 'intelligence' | 'social', number]; outcomes: Outcome[] }
export type EventCategory = 'personal' | 'career' | 'finance' | 'social' | 'travel' | 'disaster' | 'world' | 'space' | 'mystery';
export interface EventDef { id: string; cat: EventCategory; weight: number; when?: Cond; title: Text; text: Text; choices: Choice[]; once?: boolean; risk?: boolean }

export interface WorldEventDef {
  id: string; world: string | 'any'; every?: [number, number]; weight?: number; rounds: number; title: Text; text: Text;
  mods?: ModSet; fx?: Fx; market?: [string, number]; good: boolean;
}

export interface LocationDef { id: string; name: Text; desc: Text; x: number; z: number; has: Facility[]; focus?: Cat; hidden?: boolean }
export interface RoadDef { a: string; b: string; tiles: number; bend?: number; via: Transport }
export interface UnlockRule { money?: number; edu?: number; netWorth?: number; visited?: number; relics?: number; course?: string; or?: UnlockRule }
export interface WorldDef {
  id: string; name: Text; tagline: Text; desc: Text; unlockText: Text;
  currency: { code: string; symbol: string; rate: number; name: Text }; cost: number; wage: number; tax: number; volatility: number;
  ticket: number; ticketAp: number; via: Transport; gate: string; unlock: UnlockRule | null; space?: boolean;
  locations: LocationDef[]; roads: RoadDef[];
}

export interface LadderLevel { title: Text; pay: number; edu: number; skill: number; stress: number }
export interface LadderDef { id: string; cat: Cat; name: Text; levels: LadderLevel[] }
export interface PostingDef { id: string; ladder: string; loc: string; employer: Text; pay: number; part?: boolean; course?: string }

export interface CourseDef {
  id: string; kind: 'degree' | 'cert' | 'skill' | 'online' | 'research' | 'space'; name: Text; desc: Text; cat?: Cat; edu?: number; needEdu: number; needInt?: number;
  sessions: number; cost: number; skill: number; int: number; worlds?: string[]; anywhere?: boolean;
}
export interface PropertyDef { id: string; loc: string; kind: 'apartment' | 'condo' | 'house' | 'commercial' | 'unusual'; name: Text; price: number; rent: number; upkeep: number; rooms: number; slots: number; quality: number }
export interface FurnitureDef { id: string; name: Text; price: number; desc: Text; energy?: number; happiness?: number; stress?: number; hygiene?: number; mods?: ModSet }
export interface BizDef { id: string; name: Text; desc: Text; capital: number; revenue: number; wage: number; staff: number; risk: number; cat: Cat; worlds?: string[]; minerals?: number; data?: number }
export interface AssetDef { id: string; name: Text; desc: Text; kind: 'fund' | 'share' | 'resource'; price: number; drift: number; vol: number; tags: string[]; dividend?: number }
export interface ItemDef {
  id: string; kind: 'food' | 'care' | 'gift' | 'ring' | 'vehicle' | 'luxury' | 'gear'; name: Text; desc: Text; price: number; worlds?: string[]; shop: 'shop' | 'bazaar';
  shards?: number; fx?: Fx; tag?: string; mods?: ModSet; score?: number; keep?: boolean;
}
export interface RelicDef { id: string; world: string; name: Text; desc: Text; rarity: 1 | 2 | 3; value: number }
export interface PetDef { id: string; name: Text; desc: Text; price: number; food: number; worlds?: string[]; mods?: ModSet; perk: Text; happiness: number }
export interface NpcDef { id: string; world: string; loc: string; name: Text; job: Text; bio: Text; likes: string[]; look: Look }
export interface CardDef { id: string; name: Text; desc: Text; target: 'self' | 'rival' | 'all'; fx: Fx; weight: number }

export type Goal =
  | { count: string; n: number; arg?: string }
  | { reach: 'money' | 'netWorth' | 'edu' | 'jobLevel' | 'relics' | 'props' | 'biz' | 'kids' | 'married' | 'affection' | 'pets' | 'visited' | 'worlds' | 'skill' | 'homeQuality' | 'cards' | 'savings' | Vital | 'intelligence' | 'social'; n: number };
export type QuestKind = 'main' | 'round' | 'season' | 'career' | 'explore' | 'personal' | 'multi' | 'hidden';
export interface QuestDef { id: string; kind: QuestKind; title: Text; text?: Text; goal: Goal; reward: Fx; world?: string; role?: string; next?: string; step?: number; when?: Cond; roleXp?: number }

export interface RoleDef { id: string; name: Text; desc: Text; good: Text[]; bad: Text; mods: ModSet; ability: { name: Text; desc: Text; cooldown: number; fx: Fx; special?: 'art' | 'pitch' }; personality: Personality }
export interface BackgroundDef { id: string; name: Text; desc: Text; age: number; money: number; edu: number; int: number; soc: number; skills: Partial<Record<Cat, number>>; mods?: ModSet; item?: string }
export interface AchievementDef { id: string; name: Text; desc: Text; goal: Goal; secret?: boolean; world?: string }
export interface TeamGoalDef { id: string; name: Text; goal: { sum: 'explore' | 'netWorth' | 'work' | 'study' | 'relics' | 'fund' | 'biz' | 'promo' | 'friends' | 'worlds'; per: number } }
export interface CrisisDef { id: string; title: Text; text: Text; per: number; fail: Fx; win: Fx }

export interface Content {
  version: string; worlds: WorldDef[]; ladders: LadderDef[]; postings: PostingDef[]; courses: CourseDef[]; properties: PropertyDef[]; furniture: FurnitureDef[];
  businesses: BizDef[]; assets: AssetDef[]; items: ItemDef[]; relics: RelicDef[]; pets: PetDef[]; npcs: NpcDef[]; cards: CardDef[]; events: EventDef[]; worldEvents: WorldEventDef[];
  quests: QuestDef[]; roles: RoleDef[]; backgrounds: BackgroundDef[]; achievements: AchievementDef[]; teamGoals: TeamGoalDef[]; crises: CrisisDef[];
}

// ---------------------------------------------------------------- one game

export type Personality = 'investor' | 'career' | 'family' | 'explorer' | 'builder' | 'balanced';
export type Level = 'easy' | 'normal' | 'hard';
export type Cycle = 'boom' | 'normal' | 'slump';

export interface Look { body: 'a' | 'b' | 'c'; skin: number; hair: number; hairColor: number; eyes: number; outfit: number; outfitColor: number; extra: number }

export interface PlayerSetup { id: string; name: string; kind: 'human' | 'ai'; look: Look; role: string; background: string; age?: number; personality?: Personality; level?: Level }
export interface GameConfig {
  mode: 'versus' | 'coop'; turns: 'turn' | 'simultaneous'; rounds: number; money: number; startWorld: string; events: 'low' | 'normal' | 'high';
  pvp: boolean; economy: 'easy' | 'normal' | 'hard'; worldEvents: boolean; aiLevel: Level; planSeconds: number;
}

export interface Tx { id: string; player: string; type: string; amount: number; currency: string; local: number; text: Text; round: number; event?: string; balance: number }
export interface Job { posting: string; level: number; perf: number; rounds: number }
export interface OwnedProp { uid: string; id: string; mode: 'live' | 'let' | 'empty'; quality: number; furniture: string[]; paid: number }
export interface OwnedBiz { uid: string; id: string; world: string; loc: string; level: number; staff: number; rep: number; sat: number; profit: number; total: number; managed: boolean }
export interface Bond { aff: number; stage: 'friend' | 'dating' | 'married'; gifted: number }
export interface OwnedPet { id: string; bond: number }
export interface Buff extends BuffDef { left: number }
export interface ActiveQuest { id: string; base: number; round: number; done: boolean }
export interface PendingEvent { id: string; kind: 'event' | 'promotion'; scale: number }
export interface Milestone { round: number; age: number; key: string; params?: Params }
export type Params = Record<string, string | number>;

export interface Player {
  id: string; name: string; kind: 'human' | 'ai'; away: boolean; personality: Personality; level: Level; look: Look; role: string; background: string; startAge: number;
  world: string; node: string; money: number; savings: number; loan: number;
  health: number; happiness: number; energy: number; stress: number; hygiene: number; intelligence: number; social: number; xp: number; edu: number;
  skills: Record<Cat, number>; courses: string[]; study: { course: string; major?: Cat; left: number } | null;
  job: Job | null; jobs: { posting: string; level: number; round: number }[];
  home: { id: string; owned?: string } | null; props: OwnedProp[]; biz: OwnedBiz[]; assets: Record<string, { qty: number; cost: number }>;
  bonds: Record<string, Bond>; kids: number; pets: OwnedPet[]; items: Record<string, number>; vehicle: string | null; relics: string[]; cards: string[];
  quests: ActiveQuest[]; doneQuests: string[]; achievements: string[]; count: Record<string, number>; worlds: string[]; found: string[]; visited: string[];
  res: Record<Res, number>; pending: PendingEvent[]; buffs: Buff[]; seenEvents: string[]; roleXp: number; abilityReady: number;
  ap: number; apNext: number; dice: [number, number] | null; reach: number; moved: boolean; done: boolean; repeats: Record<string, number>;
  plan: { to: string | null; acts: Action[] } | null; milestones: Milestone[]; history: { round: number; money: number; net: number; score: number; happiness: number }[];
}

export interface Market { price: Record<string, number>; past: Record<string, number[]>; next: Record<string, number>; cycle: Cycle; cycleLeft: number; fx: Record<string, number>; homes: Record<string, number> }

export interface GameState {
  id: string; content: string; config: GameConfig; rng: number; phase: 'turn' | 'planning' | 'reacting' | 'over'; round: number; order: string[]; turn: number;
  players: Record<string, Player>; market: Market; worldEvents: { id: string; world: string; left: number }[];
  team: { fund: number; goals: string[]; crisis: { id: string; need: number; got: number; left: number } | null; won: boolean | null } | null;
  seq: number; ledger: Tx[]; result: Result | null;
}

export const SCORE_PARTS = ['wealth', 'career', 'education', 'health', 'happiness', 'social', 'property', 'business', 'exploration', 'collection', 'quests'] as const;
export type ScorePart = (typeof SCORE_PARTS)[number];
export interface Score { total: number; parts: Record<ScorePart, number> }
export interface Result { ranking: { id: string; score: Score; rank: number; title: string }[]; teamWon: boolean | null }

export type Action =
  | { type: 'roll' } | { type: 'move'; to: string } | { type: 'end' } | { type: 'choose'; choice: number }
  | { type: 'work' } | { type: 'freelance' } | { type: 'apply'; posting: string; level: number } | { type: 'resign' }
  | { type: 'enroll'; course: string; major?: Cat } | { type: 'study' }
  | { type: 'rest' } | { type: 'exercise' } | { type: 'wash' } | { type: 'heal' }
  | { type: 'buy'; item: string } | { type: 'use'; item: string } | { type: 'sellRelic'; relic: string }
  | { type: 'rentHome'; prop: string } | { type: 'buyHome'; prop: string; mortgage?: boolean } | { type: 'sellHome'; uid: string } | { type: 'homeMode'; uid: string; mode: OwnedProp['mode'] }
  | { type: 'upgradeHome'; uid: string } | { type: 'furnish'; uid: string; item: string }
  | { type: 'openBiz'; biz: string } | { type: 'manage'; uid: string; focus: 'service' | 'promote' } | { type: 'staff'; uid: string; n: number } | { type: 'growBiz'; uid: string } | { type: 'sellBiz'; uid: string }
  | { type: 'trade'; asset: string; qty: number } | { type: 'save'; amount: number } | { type: 'borrow'; amount: number } | { type: 'repay'; amount: number }
  | { type: 'meet'; npc: string } | { type: 'gift'; npc: string; item: string } | { type: 'date'; npc: string } | { type: 'propose'; npc: string } | { type: 'child' }
  | { type: 'hangout'; player: string } | { type: 'give'; player: string; amount: number }
  | { type: 'adopt'; pet: string } | { type: 'care'; pet: number }
  | { type: 'explore' } | { type: 'mine' } | { type: 'research' } | { type: 'supply'; res: 'oxygen' | 'fuel' | 'cells' } | { type: 'sellRes'; res: 'data' | 'minerals' | 'shards'; n: number }
  | { type: 'express'; to: string } | { type: 'travel'; world: string }
  | { type: 'card'; card: string; target?: string } | { type: 'ability' } | { type: 'challenge'; player: string; on: 'intelligence' | 'social' | 'health' }
  | { type: 'fund'; amount: number } | { type: 'claim'; quest: string }
  | { type: 'plan'; to: string | null; acts: Action[] } | { type: 'timeout' } | { type: 'away'; away: boolean };
export type ActionType = Action['type'];

/** Why something is not possible, or what it takes. */
export interface Check { ok: boolean; why?: string; params?: Params; ap: number; cost: number; chance?: number }

export type LogEntry =
  | { t: 'round'; round: number }
  | { t: 'turn'; p: string }
  | { t: 'dice'; p: string; dice: [number, number]; reach: number }
  | { t: 'move'; p: string; path: string[]; via: Transport }
  | { t: 'travel'; p: string; world: string; from: string; via: Transport }
  | { t: 'event'; p: string; event: string }
  | { t: 'outcome'; p: string; event: string; text: Text }
  | { t: 'note'; p?: string; key: string; params?: Params; tone: 'good' | 'bad' | 'info'; big?: boolean }
  | { t: 'tx'; tx: Tx }
  | { t: 'did'; p: string; action: ActionType; text: Text | null; params?: Params }
  | { t: 'quest'; p: string; quest: string }
  | { t: 'achievement'; p: string; id: string }
  | { t: 'card'; p: string; card: string; target?: string }
  | { t: 'world'; id: string; world: string }
  | { t: 'over' };

export interface Applied { state: GameState; log: LogEntry[]; error?: { key: string; params?: Params } }
