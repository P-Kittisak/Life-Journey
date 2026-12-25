import type { Text } from '@lj/engine';

/** A Thai and an English text side by side. `compile` replaces it with a translation key, so both languages always exist. */
export const t = (th: string, en: string) => ({ th, en }) as unknown as Text;
type Pair = { th: string; en: string };
const isPair = (v: unknown): v is Pair => !!v && typeof v === 'object' && Object.keys(v).length === 2 && typeof (v as Pair).th === 'string' && typeof (v as Pair).en === 'string';

/** Walks the data and moves every text into two dictionaries. A text's key is its path, with ids in place of positions. */
export function compile<T>(root: T): { data: T; th: Record<string, string>; en: Record<string, string> } {
  const th: Record<string, string> = {}, en: Record<string, string> = {};
  const walk = (v: unknown, path: string): unknown => {
    if (isPair(v)) { if (path in th) throw new Error(`Two texts share the key ${path}`); th[path] = v.th; en[path] = v.en; return path; }
    if (Array.isArray(v)) return v.map((x, i) => walk(x, `${path}.${(x as { id?: string } | null)?.id ?? i}`));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, path ? `${path}.${k}` : k)]));
    return v;
  };
  return { data: walk(root, '') as T, th, en };
}
