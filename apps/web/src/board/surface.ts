import * as THREE from 'three';

/** What a part is made of. The number travels with every corner of the melted models and tells the shader which pattern to draw. */
export const SURF = { plain: 0, wall: 1, roof: 2, leaf: 3, glass: 4, wood: 5, brick: 6, gold: 7, metal: 8, road: 9, rock: 10, cloth: 11, hair: 12, skin: 13, thatch: 14, snow: 15, paving: 16, light: 17 } as const;
export type Surf = keyof typeof SURF;

// the landmarks name colours, not materials: these colours are always the same thing
const KNOWN: Record<string, Surf> = {};
const known = (s: Surf, ...colors: string[]) => { for (const c of colors) KNOWN[c] = s; };
known('gold', '#ffc63d', '#ffd260');
known('wood', '#80583c', '#76523a', '#a67c52', '#6b4a35', '#7d5639', '#9c5b38', '#7b3f2a', '#93503a', '#b98254', '#8a5a3c', '#8a5f43', '#a8653c', '#5a4334', '#a86b45', '#c0392b', '#e2452f', '#a33a2c');
known('brick', '#a9603f', '#b96d48', '#c67d55', '#c9c6bd', '#a5948c', '#d9a95c', '#c99a55', '#b98945', '#c9a56f', '#d9b87f', '#e0d3b4', '#b9b4ab', '#c9c4ba');
known('metal', '#dfe7ea', '#7b8794', '#e8edf1', '#c8d3de', '#8494a8', '#eef3f7', '#dbe4ec', '#68788c', '#d8dee6', '#9aa7b4', '#9a7b5c', '#a98a69', '#8a6d50', '#c9d6e6', '#7c88a8', '#dfe6ee', '#93a3b8', '#e6edf5');
known('rock', '#c9bfa8', '#b3a88f', '#6e5f60', '#a07a5e', '#86634b', '#cdb994', '#75655f', '#8b93a0', '#98a0ae', '#a34e33', '#a9c9dd', '#553c86', '#2f3650', '#5b7fb0');
known('snow', '#f6fbff', '#f7fbff');
export const surfOf = (color: THREE.ColorRepresentation): Surf => (typeof color === 'string' ? KNOWN[color] : undefined) ?? 'plain';

const NOISE = /* glsl */ `
  float hs(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.7 + 5.) * .3 + vn(p * 7.1 + 9.) * .15; }`;

/** Height in board units, and in `tone` how light or dark the spot is. */
const RELIEF = /* glsl */ `
  float relief(int m, vec3 p, vec3 a, out float tone) {
    vec2 q = a.y > .8 ? p.xz : vec2(a.x > a.z ? p.z : p.x, p.y); tone = 1.;
    if (m == 2) { float r = q.y / .062, c = q.x / .066 + .5 * mod(floor(r), 2.), f = fract(r), w = fract(c) * 2. - 1.; tone = (.8 + .34 * hs(vec2(floor(c), floor(r)))) * (1. - .45 * smoothstep(.72, 1., f)) * (1. - .25 * smoothstep(.75, 1., abs(w))); return (1. - f) * .013 + sqrt(max(0., 1. - w * w)) * .009; }
    if (m == 6) { float r = q.y / .07, c = q.x / .15 + .5 * mod(floor(r), 2.), e = min(min(fract(r), 1. - fract(r)) * .07, min(fract(c), 1. - fract(c)) * .15), k = smoothstep(.0, .009, e); tone = mix(.68, .88 + .24 * hs(vec2(floor(c), floor(r))), k) * (.94 + .12 * vn(q * 40.)); return k * .008 + vn(q * 34.) * .003; }
    if (m == 5) { float r = q.y / .075, k = smoothstep(.0, .1, min(fract(r), 1. - fract(r))); float g = vn(vec2(q.x * 7. + hs(vec2(floor(r), 3.)) * 30., q.y * 95.)); tone = (.82 + .3 * g) * (.9 + .18 * hs(vec2(floor(r), 1.))) * mix(.66, 1., k); return k * .006 + g * .002; }
    if (m == 1) { float s = vn(vec2(q.x * 16., q.y * 1.7)); tone = .9 + .1 * fbm(q * 3.) + .07 * s; return fbm(q * 46.) * .0035; }
    if (m == 9) { tone = .82 + .36 * vn(p.xz * 70.) * vn(p.xz * 31.) + .14 * vn(p.xz * 5.); return vn(p.xz * 62.) * .004; }
    if (m == 10) { float n = fbm(q * 5.) + .35 * vn(vec2(q.x * 2., q.y * 15.)); tone = .66 + .5 * n; return n * .05 + vn(q * 38.) * .006; }
    if (m == 11) { tone = .93 + .14 * vn(q * 26.); return (sin(q.x * 420.) + sin(q.y * 420.)) * .0006 + vn(q * 14.) * .008; }
    if (m == 12) { float g = vn(vec2((q.x + p.z * .3) * 74., q.y * 5.)); tone = .74 + .46 * g; return g * .011; }
    if (m == 14) { float g = vn(vec2(q.x * 85., q.y * 9.)); tone = .7 + .5 * g; return g * .012; }
    if (m == 15) { tone = .96 + .06 * vn(p.xz * 9.); return fbm(p.xz * 7. + p.y * 5.) * .03; }
    if (m == 16) { float r = length(fract(p.xz / .17 + vec2(.5 * mod(floor(p.z / .17), 2.), 0.)) - .5); tone = .93 + .1 * hs(floor(p.xz / .17 + vec2(.5 * mod(floor(p.z / .17), 2.), 0.))); return 0. * r; }
    if (m == 8) { tone = .95 + .08 * vn(q * 21.); vec2 e = abs(fract(q / .32) - .5); float k = smoothstep(.485, .47, max(e.x, e.y)); tone *= mix(.8, 1., k); return k * .003; }
    if (m == 7) { return vn(q * 23.) * .003; }
    if (m == 0) { tone = .95 + .09 * vn(q * 12.); return vn(q * 40.) * .0015; }
    return 0.;
  }`;
const GROUND = /* glsl */ `
  float relief(int m, vec3 p, vec3 a, out float tone) {
    vec3 c = vColor.rgb; float green = smoothstep(.0, .16, c.g - max(c.r * .82, c.b)), pale = smoothstep(.62, .8, min(c.r, c.b));
    float blades = vn(p.xz * vec2(74., 30.)) * .6 + vn(p.xz * vec2(27., 66.) + 7.) * .4, clump = fbm(p.xz * 2.3), wave = sin(p.x * 21. + p.z * 34. + fbm(p.xz * 1.7) * 9.);
    float grain = vn(p.xz * 95.);
    tone = mix(.9 + .1 * grain + .03 * wave + .08 * clump, .68 + .32 * blades + .34 * clump, green); tone = mix(tone, .97 + .05 * grain, pale);
    return mix(wave * .004 + grain * .003, blades * .02 + clump * .03, green) * (1. - pale) + fbm(p.xz * 3.) * .02 * pale;
  }`;

export const wind = { value: 0 };
function make(ground: boolean) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: ground ? THREE.FrontSide : THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float surf; flat varying float vSurf; varying vec3 vAt, vFace; uniform float wind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vAt = position; vFace = normal; if (surf == 3.) transformed.xz += vec2(sin(wind * 1.5 + position.x * 1.9 + position.y * 3.), cos(wind * 1.2 + position.z * 2.3)) * .016 * smoothstep(.05, 1., position.y);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying float vSurf; varying vec3 vAt, vFace;${NOISE}`)
      .replace('#include <color_pars_fragment>', `#include <color_pars_fragment>\n${ground ? GROUND : RELIEF}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 face = abs(normalize(vFace)); int kind = int(vSurf + .5); if (kind == 2 && face.y < .15) kind = 5; vec3 px = dFdx(vAt), py = dFdy(vAt); float tone, spare;
        float near = 1. - smoothstep(.013, .045, max(length(px), length(py))), high = relief(kind, vAt, face, tone); vec2 rise = near * vec2(relief(kind, vAt + px, face, spare) - high, relief(kind, vAt + py, face, spare) - high);
        diffuseColor.rgb *= mix(1., tone, max(near, kind == 10 ? .7 : 0.));`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `float roughnessFactor = ${ground ? '.95' : 'kind == 4 ? .07 : kind == 7 ? .24 : kind == 8 ? .34 : kind == 2 ? .62 : kind == 12 ? .5 : kind == 13 ? .52 : kind == 0 ? .58 : kind == 15 ? .7 : kind == 16 ? .6 : .88'};`)
      .replace('#include <metalnessmap_fragment>', /* glsl */ `float metalnessFactor = ${ground ? '0.' : 'kind == 7 ? .5 : kind == 8 ? .55 : kind == 4 ? .35 : 0.'};`)
      // leaves and open shells are lit like the crown they belong to, whichever side is seen
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); if (abs(det) > 1e-12) normal = normalize(abs(det) * normal - sign(det) * (rise.x * r1 + rise.y * r2)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${ground ? '' : 'if (kind == 3) totalEmissiveRadiance += diffuseColor.rgb * .1; else if (kind == 7) totalEmissiveRadiance += diffuseColor.rgb * .14; else if (kind == 17) totalEmissiveRadiance += diffuseColor.rgb * .8;'}`);
  };
  mat.customProgramCacheKey = () => (ground ? 'lj-ground' : 'lj-surface');
  return mat;
}
let solid: THREE.MeshStandardMaterial | null = null, ground: THREE.MeshStandardMaterial | null = null;
/** Shared by everything on a board; never thrown away. */
export const surface = () => (solid ??= make(false));
export const groundSurface = () => (ground ??= make(true));
