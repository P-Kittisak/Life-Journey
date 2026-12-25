import { create } from 'zustand';
import type { PanelId } from '../ui/icons.tsx';
/** What is open on the screen. Not part of a game and never saved. */
export const useUi = create<{ panel: PanelId | null; settings: boolean; help: boolean; feed: boolean; open: (p: PanelId | null) => void }>()((set) => ({ panel: null, settings: false, help: false, feed: false, open: (panel) => set({ panel }) }));
