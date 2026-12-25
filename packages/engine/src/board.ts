import type { Content, Facility, LocationDef, TileKind, Transport, WorldDef } from './types.ts';

export interface BoardNode { id: string; world: string; kind: TileKind; x: number; z: number; loc?: LocationDef; links: { to: string; via: Transport }[] }
export interface Board { world: WorldDef; nodes: Map<string, BoardNode> }

const PATTERN: TileKind[] = ['event', 'bonus', 'card', 'risk', 'friend', 'event', 'quest', 'calm', 'bonus', 'event', 'card'];

/** Turns places and roads into tiles. Tile order follows the data, so every player and server builds the same board. */
export function buildBoard(world: WorldDef): Board {
  const nodes = new Map<string, BoardNode>();
  for (const loc of world.locations) nodes.set(loc.id, { id: loc.id, world: world.id, kind: 'place', x: loc.x, z: loc.z, loc, links: [] });
  let n = world.id.length;
  const join = (a: string, b: string, via: Transport) => { nodes.get(a)!.links.push({ to: b, via }); nodes.get(b)!.links.push({ to: a, via }); };
  for (const road of world.roads) {
    const a = nodes.get(road.a)!, b = nodes.get(road.b)!;
    const bend = road.bend ?? 0, dx = b.x - a.x, dz = b.z - a.z;
    const cx = (a.x + b.x) / 2 - dz * bend, cz = (a.z + b.z) / 2 + dx * bend;
    let last = road.a;
    for (let i = 1; i <= road.tiles; i++) {
      // the ends are pulled in, so that the first and last tile stay clear of the place itself
      const t = 0.5 + (i / (road.tiles + 1) - 0.5) * 0.92, u = 1 - t;
      const id = `${road.a}~${road.b}~${i}`;
      nodes.set(id, { id, world: world.id, kind: PATTERN[n++ % PATTERN.length]!, x: u * u * a.x + 2 * u * t * cx + t * t * b.x, z: u * u * a.z + 2 * u * t * cz + t * t * b.z, links: [] });
      join(last, id, road.via); last = id;
    }
    join(last, road.b, road.via);
  }
  return { world, nodes };
}

export interface Index {
  c: Content; worlds: Map<string, WorldDef>; boards: Map<string, Board>; worldOf: Map<string, string>;
  by: { [K in Listed]: Map<string, Content[K][number]> };
}
type Listed = 'ladders' | 'postings' | 'courses' | 'properties' | 'furniture' | 'businesses' | 'assets' | 'items' | 'relics' | 'pets' | 'npcs' | 'cards' | 'events' | 'worldEvents' | 'quests' | 'roles' | 'backgrounds' | 'achievements' | 'teamGoals' | 'crises';

export function indexContent(c: Content): Index {
  const map = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
  const boards = new Map(c.worlds.map((w) => [w.id, buildBoard(w)]));
  const worldOf = new Map<string, string>();
  for (const b of boards.values()) for (const id of b.nodes.keys()) worldOf.set(id, b.world.id);
  const by = Object.fromEntries((['ladders', 'postings', 'courses', 'properties', 'furniture', 'businesses', 'assets', 'items', 'relics', 'pets', 'npcs', 'cards', 'events', 'worldEvents', 'quests', 'roles', 'backgrounds', 'achievements', 'teamGoals', 'crises'] as Listed[])
    .map((k) => [k, map(c[k] as { id: string }[])])) as unknown as Index['by'];
  return { c, worlds: map(c.worlds), boards, worldOf, by };
}

/** Steps to every tile that can be reached, and the way there. Hidden places only count once found. */
export function reachable(board: Board, from: string, steps: number, found: string[]): Map<string, { dist: number; prev: string | null }> {
  const seen = new Map<string, { dist: number; prev: string | null }>([[from, { dist: 0, prev: null }]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]!, { dist } = seen.get(id)!;
    if (dist >= steps) continue;
    for (const { to } of board.nodes.get(id)!.links) {
      if (seen.has(to) || !isOpen(board, to, found)) continue;
      seen.set(to, { dist: dist + 1, prev: id }); queue.push(to);
    }
  }
  return seen;
}

/** A hidden place and the tiles leading to it stay closed until the player finds it. */
export function isOpen(board: Board, id: string, found: string[]): boolean {
  const ends = id.includes('~') ? id.split('~').slice(0, 2) : [id];
  return ends.every((e) => !board.nodes.get(e)?.loc?.hidden || found.includes(e));
}

export function pathTo(seen: Map<string, { dist: number; prev: string | null }>, to: string): string[] {
  const path: string[] = [];
  for (let at: string | null = to; at; at = seen.get(at)!.prev) path.unshift(at);
  return path;
}
export const hasFacility = (board: Board, node: string, f: Facility) => board.nodes.get(node)?.loc?.has.includes(f) ?? false;
