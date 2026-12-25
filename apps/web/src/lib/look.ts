import type { Look } from '@lj/engine';

export const SKIN = ['#ffe3d0', '#f8cfae', '#e9b48a', '#d1956a', '#b0744a', '#8a5535', '#5f3a26', '#c9d4dc', '#8fd6a0'];
export const HAIR = ['#2a2024', '#5a3422', '#a8652e', '#e3b04b', '#8a8f9c', '#d9567f', '#eef2f5'];
export const CLOTH = ['#e63f56', '#2f7fd1', '#14a07a', '#ffb52e', '#6d43a8', '#f07b3f', '#f4f1ea', '#2d3a4d'];
export const HAIR_STYLES = 7, OUTFITS = 7, EXTRAS = 4, EYES = 4;
/** How many choices a person making a character has. The last skins and one hair style belong to androids and aliens. */
export const PICK = { body: 3, skin: 7, hair: 6, hairColor: 7, eyes: 4, outfit: 6, outfitColor: 8, extra: 4 } as const;
const roll = (n: number) => Math.floor(Math.random() * n);
export const randomLook = (): Look => ({ body: (['a', 'b', 'c'] as const)[roll(3)]!, skin: roll(PICK.skin), hair: roll(PICK.hair), hairColor: roll(5), eyes: roll(PICK.eyes), outfit: roll(PICK.outfit), outfitColor: roll(PICK.outfitColor), extra: roll(PICK.extra) });
/** The colour that marks a player on the board and in lists. */
export const PLAYER_COLORS = ['#e63f56', '#1f7ed6', '#14a07a', '#f2a413', '#8b52d6', '#ff7ab0'];
export const playerColor = (i: number) => PLAYER_COLORS[((i % 6) + 6) % 6]!;
