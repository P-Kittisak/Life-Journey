import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const QUAD = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;
const EYE = /* glsl */ `
  varying vec2 vUv; uniform sampler2D depth; uniform mat4 back; uniform vec2 texel;
  vec3 eye(vec2 uv) { vec4 p = back * vec4(uv * 2. - 1., textureLod(depth, uv, 0.).r * 2. - 1., 1.); return p.xyz / p.w; }`;
/** How much of the sky each spot can see: corners, eaves and the ground under things get darker. */
const SHADE = /* glsl */ `${EYE} uniform mat4 lens; uniform float reach;
  void main() {
    if (texture2D(depth, vUv).r >= 1.) { gl_FragColor = vec4(1.); return; }
    vec3 p = eye(vUv), r = eye(vUv + vec2(texel.x, 0.)), l = eye(vUv - vec2(texel.x, 0.)), t = eye(vUv + vec2(0., texel.y)), b = eye(vUv - vec2(0., texel.y));
    vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(t.z - p.z) < abs(p.z - b.z) ? t - p : p - b, n = normalize(cross(dx, dy));
    float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0.;
    for (int i = 0; i < 18; i++) {
      float u = (float(i) + .5) / 18., a = turn + float(i) * 2.39996, d = reach * u * u + .02; vec3 s = p + n * .012 + (vec3(cos(a), sin(a), 0.) * sqrt(u) + n * (.25 + .55 * fract(float(i) * .618))) * d;
      vec4 q = lens * vec4(s, 1.); vec3 hit = eye(q.xy / q.w * .5 + .5); float gap = hit.z - s.z; sum += step(.006, gap) * smoothstep(1., 0., (gap - reach * .5) / reach);
    }
    // nothing to see that far away, only seams between the clouds
    gl_FragColor = vec4(vec3(1. - sum / 18. * smoothstep(62., 48., -p.z)), 1.);
  }`;
const LAST = /* glsl */ `${EYE} uniform sampler2D picture, shade; uniform float power;
  void main() {
    vec4 c = texture2D(picture, vUv); float z = eye(vUv).z, sum = 0., all = 0.;
    for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 uv = vUv + vec2(x, y) * texel; float w = exp(-abs(eye(uv).z - z) * 9.); sum += textureLod(shade, uv, 0.).r * w; all += w; }
    float open = pow(sum / all, power); c.rgb *= mix(vec3(.55, .6, .78) * open + (1. - vec3(.55, .6, .78)) * open * open, vec3(1.), open);
    // bright spots roll off softly, colours get a little deeper
    vec3 k = max(c.rgb - .92, 0.); c.rgb = min(c.rgb, .92) + .08 * k / (k + .08); float grey = dot(c.rgb, vec3(.2126, .7152, .0722)); c.rgb = max(mix(vec3(grey), c.rgb, 1.1), 0.);
    gl_FragColor = vec4(c.rgb, clamp(c.a, 0., 1.));
    #include <colorspace_fragment>
  }`;

/** The last steps of the best picture: shade in corners, a soft glow around lights, a gentle roll-off. Keeps the sky behind the canvas visible. */
export class Finish {
  private scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  private flat = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private shade = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.16, 0.35, 1.25);
  private size = new THREE.Vector2();
  private u = { depth: { value: this.scene.depthTexture }, back: { value: new THREE.Matrix4() }, lens: { value: new THREE.Matrix4() }, texel: { value: new THREE.Vector2() }, reach: { value: 0.55 }, picture: { value: this.flat.texture }, shade: { value: this.shade.texture }, power: { value: 1.35 } };
  private one = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  private copy = this.one('varying vec2 vUv; uniform sampler2D from; void main() { gl_FragColor = texture2D(from, vUv); }', { from: { value: this.scene.texture } });
  private corners = this.one(SHADE, this.u);
  private last = this.one(LAST, this.u);

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, dt: number) {
    gl.getDrawingBufferSize(this.size); const { x, y } = this.size;
    if (this.flat.width !== x || this.flat.height !== y) { for (const t of [this.scene, this.flat, this.shade]) t.setSize(x, y); this.bloom.setSize(x, y); this.u.texel.value.set(1 / x, 1 / y); }
    this.u.back.value.copy(camera.projectionMatrixInverse); this.u.lens.value.copy(camera.projectionMatrix);
    gl.setRenderTarget(this.scene); gl.clear(); gl.render(scene, camera);
    gl.setRenderTarget(this.flat); this.copy.render(gl); this.bloom.render(gl, this.flat, this.flat, dt, false);
    gl.setRenderTarget(this.shade); this.corners.render(gl); gl.setRenderTarget(null); this.last.render(gl);
  }
  dispose() { this.scene.depthTexture?.dispose(); for (const t of [this.scene, this.flat, this.shade, this.bloom]) t.dispose(); for (const q of [this.copy, this.corners, this.last]) { (q.material as THREE.Material).dispose(); q.dispose(); } }
}
