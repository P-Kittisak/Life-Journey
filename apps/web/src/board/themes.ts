export type Biome = 'grass' | 'jungle' | 'sand' | 'snow' | 'city' | 'ice' | 'crystal' | 'cave' | 'blossom' | 'field' | 'mist' | 'none';
export interface Theme {
  accent: string; accentDeep: string; sky: [string, string]; fog: number; sun: string; sunPower: number; ambient: [string, string, number];
  sea: [deep: string, shallow: string, foam: string] | null; biomes: Record<string, Biome>; drift: 'cloud' | 'petal' | 'spark' | 'star' | 'leaf';
}
export const THEMES: Record<string, Theme> = {
  thailand: { accent: '#087d75', accentDeep: '#06615c', sky: ['#7fd4ee', '#d9f4ee'], fog: 0.006, sun: '#fff1cf', sunPower: 2.7, ambient: ['#d8f3ff', '#9cc48a', 1.35], sea: ['#1193b8', '#49d0cf', '#ffffff'], drift: 'cloud',
    biomes: { bangkok: 'city', ayutthaya: 'grass', chiangmai: 'jungle', chiangrai: 'jungle', isan: 'field', pattaya: 'sand', krabi: 'jungle', phuket: 'sand' } },
  japan: { accent: '#c9406e', accentDeep: '#8c2348', sky: ['#a9cdf0', '#fde6ee'], fog: 0.006, sun: '#fff0e2', sunPower: 2.6, ambient: ['#eaf0ff', '#b9b39a', 1.35], sea: ['#2b6fae', '#7cbfe0', '#ffffff'], drift: 'petal',
    biomes: { tokyo: 'city', fuji: 'grass', kyoto: 'blossom', osaka: 'city', hokkaido: 'snow', okinawa: 'sand' } },
  global: { accent: '#2560c4', accentDeep: '#173f86', sky: ['#7db8f2', '#e4f1fb'], fog: 0.0055, sun: '#fff6e0', sunPower: 2.7, ambient: ['#e2efff', '#a5b59a', 1.3], sea: ['#1c5fa8', '#58aee0', '#ffffff'], drift: 'cloud',
    biomes: { singapore: 'jungle', sydney: 'sand', seoul: 'city', dubai: 'sand', paris: 'grass', london: 'grass', newyork: 'city' } },
  mystery: { accent: '#6d43a8', accentDeep: '#472a75', sky: ['#4a3a86', '#c79bd6'], fog: 0.009, sun: '#ffdff5', sunPower: 2.1, ambient: ['#cdbcff', '#5d7a86', 1.5], sea: ['#43408f', '#8a7ad6', '#e9d5ff'], drift: 'spark',
    biomes: { mistisle: 'mist', floating: 'none', undersea: 'none', crystal: 'crystal', desert: 'sand', underground: 'cave', frozen: 'ice', skykingdom: 'none' } },
  space: { accent: '#177591', accentDeep: '#0f4e63', sky: ['#070b22', '#1c1a4a'], fog: 0, sun: '#fff4e6', sunPower: 3, ambient: ['#8fa2ff', '#2b2350', 1.15], sea: null, drift: 'star', biomes: {} },
};
export const LAND: Record<Biome, [top: string, edge: string]> = {
  grass: ['#83c66a', '#e9d9a0'], jungle: ['#56ad5c', '#ecdca4'], sand: ['#f3dda3', '#f7e9c0'], snow: ['#f4fafd', '#c9dbe6'], city: ['#b9c9bd', '#dcd6c0'], ice: ['#cfeef8', '#a5cfe6'], crystal: ['#8f86cf', '#c3b0e6'], cave: ['#8b7a78', '#b7a596'], blossom: ['#a8cf7e', '#efd9c4'], field: ['#b9cf5c', '#e6d28e'], mist: ['#7fa79a', '#c3bfd0'], none: ['#888888', '#888888'],
};
export const TILE_COLORS: Record<string, string> = { event: '#6d43a8', bonus: '#f2a413', card: '#2f7fd1', risk: '#d43a4e', friend: '#ea6a93', quest: '#14845f', calm: '#5aa9a2' };
