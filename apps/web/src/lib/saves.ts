import type { GameState } from '@lj/engine';
import { content } from './engine.ts';

export interface SaveInfo { id: string; at: number; round: number; rounds: number; world: string; names: string[]; mode: string }
interface Save { v: 1; info: SaveInfo; state: GameState }
const KEY = 'lj-save:', MAX = 6;

const read = (key: string): Save | null => {
  try { const s = JSON.parse(localStorage.getItem(key) ?? 'null') as Save | null; return s?.v === 1 && s.state?.players && s.state.content === content.version ? s : null; } catch { return null; }
};
export function listSaves(): SaveInfo[] {
  return Object.keys(localStorage).filter((k) => k.startsWith(KEY)).map((k) => read(k)?.info).filter((i): i is SaveInfo => !!i).sort((a, b) => b.at - a.at);
}
export function loadSave(id: string): GameState | null { return read(KEY + id)?.state ?? null; }
export function deleteSave(id: string) { localStorage.removeItem(KEY + id); }
/** Saves after every step. When the device is full, the oldest other save makes room. Returns false if that did not help. */
export function writeSave(state: GameState): boolean {
  const first = state.players[state.order.find((id) => state.players[id]!.kind === 'human') ?? state.order[0]!]!;
  const save: Save = { v: 1, state, info: { id: state.id, at: Date.now(), round: state.round, rounds: state.config.rounds, world: first.world, names: Object.values(state.players).map((p) => p.name), mode: state.config.mode } };
  const others = listSaves().filter((s) => s.id !== state.id);
  for (const old of others.slice(MAX - 1)) deleteSave(old.id);
  for (;;) {
    try { localStorage.setItem(KEY + state.id, JSON.stringify(save)); return true; } catch { const old = others.pop(); if (!old) return false; deleteSave(old.id); }
  }
}
