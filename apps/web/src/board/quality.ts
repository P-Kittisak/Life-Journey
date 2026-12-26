import { useMemo, useState } from 'react';
import { useSettings } from '../lib/settings.ts';

export type Detail = 0 | 1 | 2;
/** `sharp` is the lowest number of picture points per screen point, `finish` adds shaded corners and glow. */
export interface Tier { name: 'low' | 'medium' | 'high' | 'ultra'; dpr: number; sharp: number; shadow: number; detail: Detail; drift: number; finish: boolean }
export const TIERS: Tier[] = [
  { name: 'low', dpr: 1, sharp: 1, shadow: 0, detail: 0, drift: 0, finish: false },
  { name: 'medium', dpr: 1.5, sharp: 1, shadow: 1024, detail: 1, drift: 60, finish: false },
  { name: 'high', dpr: 2, sharp: 1, shadow: 3072, detail: 2, drift: 130, finish: false },
  { name: 'ultra', dpr: 3, sharp: 1.5, shadow: 4096, detail: 2, drift: 220, finish: true },
];
const weak = () => matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
/** The chosen quality, or in automatic mode one that steps down when frames get slow. Automatic goes up to high; ultra is only for those who ask for it. */
export function useQuality() {
  const chosen = useSettings((s) => s.quality), [auto, setAuto] = useState(() => (weak() ? 1 : 2));
  const [drops, setDrops] = useState(0);
  const tier = useMemo<Tier>(() => {
    if (chosen !== 'auto') return TIERS.find((t) => t.name === chosen)!;
    // the first step down swaps the fine models for the plain ones; after that the board is not built again
    return { ...TIERS[auto]!, detail: auto > 1 ? 2 : 1, ...(drops > 2 && { dpr: 0.75, sharp: 0.75 }) };
  }, [chosen, auto, drops]);
  return { tier, slower: chosen === 'auto' && (auto > 0 || drops < 3) ? () => { setAuto((a) => Math.max(0, a - 1)); setDrops((d) => d + 1); } : undefined };
}
