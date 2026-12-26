import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type Lang, setLang } from './i18n.ts';

export type Quality = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
export interface Settings {
  lang: Lang; music: number; sfx: number; muted: boolean; quality: Quality; speed: 1 | 2 | 4; largeText: boolean; calm: boolean; name: string; seenHelp: boolean; seenFilm: boolean;
  set: (p: Partial<Omit<Settings, 'set'>>) => void;
}
export const useSettings = create<Settings>()(persist((set) => ({
  lang: navigator.language.startsWith('th') ? 'th' : 'en', music: 0.5, sfx: 0.8, muted: false, quality: 'auto', speed: 1, largeText: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, name: '', seenHelp: false, seenFilm: false,
  set: (p) => set(p),
}), { name: 'lj-settings', partialize: ({ set: _set, ...rest }) => rest }));

const apply = (s: Settings) => {
  setLang(s.lang);
  document.body.toggleAttribute('data-large', s.largeText); document.body.toggleAttribute('data-calm', s.calm);
};
apply(useSettings.getState());
useSettings.subscribe((s, old) => { if (s.lang !== old.lang || s.largeText !== old.largeText || s.calm !== old.calm) apply(s); });
