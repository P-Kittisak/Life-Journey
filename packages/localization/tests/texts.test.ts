import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resources } from '../src/index.ts';

const web = join(import.meta.dirname, '../../../apps/web/src');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
const source = files(web).map((f) => readFileSync(f, 'utf8')).join('\n');
const { th, en } = resources;

describe('texts', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(th).filter((k) => !(k in en))).toEqual([]);
    expect(Object.keys(en).filter((k) => !(k in th))).toEqual([]);
  });

  it('leaves no text empty', () => {
    for (const lang of [th, en]) expect(Object.entries(lang).filter(([, v]) => typeof v !== 'string' || !v.trim()).map(([k]) => k)).toEqual([]);
  });

  it('uses the same values in both languages', () => {
    const holes = (s: string) => [...new Set(s.match(/\{\{[^}]+\}\}/g) ?? [])].sort().join();
    expect(Object.keys(th).filter((k) => holes(th[k]!) !== holes(en[k]!))).toEqual([]);
  });

  it('has Thai letters in the Thai texts and none in the English ones', () => {
    expect(Object.entries(en).filter(([, v]) => /[\u0E01-\u0E3A\u0E40-\u0E7F]/.test(v)).map(([k]) => k)).toEqual([]);
    const plain = Object.entries(th).filter(([, v]) => !/[\u0E01-\u0E3A\u0E40-\u0E7F]/.test(v.replace(/\{\{[^}]+\}\}/g, '')) && /[a-z]{3}/i.test(v.replace(/\{\{[^}]+\}\}/g, ''))).map(([k, v]) => `${k}: ${v}`);
    expect(plain.length, plain.join('\n')).toBeLessThan(30);
  });

  it('has every key that the web app names', () => {
    const used = [...source.matchAll(/\bt\(\s*'([^']+)'/g)].map((m) => m[1]!);
    expect(used.length).toBeGreaterThan(150);
    expect([...new Set(used)].filter((k) => !(k in en))).toEqual([]);
    const made = [...source.matchAll(/\bt\(\s*`([^`]+)`/g)].map((m) => m[1]!);
    const keys = Object.keys(en), bad = [...new Set(made)].filter((k) => {
      const re = new RegExp(`^${k.replace(/\$\{[^}]*\}/g, '\u0000').replace(/[.*+?^()|[\]\\]/g, '\\$&').replace(/\u0000/g, '.+')}$`);
      return !keys.some((x) => re.test(x));
    });
    expect(bad).toEqual([]);
  });
});
