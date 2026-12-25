import { resources } from '@lj/localization';
import i18next from 'i18next';
import { useSyncExternalStore } from 'react';

export type Lang = 'th' | 'en';
/** Keys are whole paths such as `worlds.japan.name`, so no separators are used. */
void i18next.init({ lng: 'th', fallbackLng: 'en', resources: { th: { translation: resources.th }, en: { translation: resources.en } }, keySeparator: false, nsSeparator: false, interpolation: { escapeValue: false }, initAsync: false, parseMissingKeyHandler: (k) => { console.error(`Missing text: ${k}`); return k; } });

const number = (n: number) => (Number.isInteger(n) ? n : Math.round(n * 10) / 10).toLocaleString('en-US');
/** English puts one of something in the singular. */
const one = (s: string) => (i18next.language === 'en' ? s.replace(/(?<![\d.,])1 (time|tile|item|card|place|gift|date|round|turn|session|action|player|friend|step|relic|world|point|quest|year|pet|home)s\b/g, '1 $1') : s);
/** Translates a key. Values that are keys themselves are translated too, and numbers get separators. */
export function tr(key: string, params?: Record<string, string | number>): string {
  if (!params) return i18next.t(key);
  const p: Record<string, string> = {};
  for (const k in params) { const v = params[k]!; p[k] = typeof v === 'number' ? number(v) : i18next.exists(v) ? i18next.t(v) : v; }
  return one(i18next.t(key, p));
}
export const has = (key: string) => i18next.exists(key);
export function setLang(l: Lang) { document.documentElement.lang = l; void i18next.changeLanguage(l); }
export const lang = () => i18next.language as Lang;
const subscribe = (f: () => void) => { i18next.on('languageChanged', f); return () => i18next.off('languageChanged', f); };
/** Re-renders the component when the language changes. */
export function useT() { useSyncExternalStore(subscribe, lang); return tr; }

export const fmt = number;
export function money(n: number, symbol = '฿'): string { return `${n < 0 ? '−' : ''}${symbol}${Math.round(Math.abs(n)).toLocaleString('en-US')}`; }
export function short(n: number, symbol = '฿'): string {
  const a = Math.abs(n), s = n < 0 ? '−' : '';
  return a >= 1e6 ? `${s}${symbol}${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M` : a >= 1e5 ? `${s}${symbol}${Math.round(a / 1e3)}K` : `${s}${symbol}${Math.round(a).toLocaleString('en-US')}`;
}
