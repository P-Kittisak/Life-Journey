/** The one clock of the trailer. Everything on screen is worked out from it, so that any moment can be drawn on its own. */
export const now = { t: 0 };
export const tall = innerHeight > innerWidth;
export const BEAT = 0.5;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** How far `t` has come between a and b, from 0 to 1. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const out = (k: number) => 1 - (1 - k) ** 4;
export const into = (k: number) => k ** 3;
export const both = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** Overshoots a little and settles, like something with weight that is put down. */
export const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2);
export type V3 = [number, number, number];
export type Cam = [at: V3, to: V3, fov: number];
export const camMix = (a: Cam, b: Cam, k: number): Cam => [a[0].map((v, i) => mix(v, b[0][i]!, k)) as V3, a[1].map((v, i) => mix(v, b[1][i]!, k)) as V3, mix(a[2], b[2], k)];
