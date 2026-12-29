import type * as Three from 'three';

/* سطح سائل فوق المشهد: تُرسم الذرة في لوحة وسيطة، ثم تنحني بموجات تنتشر من موضع اللمس وتخمد */
const MAX = 14, LIFE = 2.8;
export function liquid(T: typeof Three, gl: Three.WebGLRenderer) {
  const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: 4 }), W = Array.from({ length: MAX }, () => new T.Vector4(0, 0, 99, 0));
  const mat = new T.ShaderMaterial({
    uniforms: { map: { value: rt.texture }, w: { value: W }, asp: { value: 1 } }, blending: T.NoBlending, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec4 w[${MAX}]; uniform float asp; varying vec2 u;
      void main(){
        vec2 p = (u - .5) * vec2(asp, 1.), o = vec2(0.);
        float core = smoothstep(.17, .36, length(p));
        for (int i = 0; i < ${MAX}; i++) {
          float s = w[i].w, a = w[i].z; if (s == 0. || a > ${LIFE.toFixed(1)}) continue;
          vec2 d = p - w[i].xy; float r = length(d), x = r - a * .42, k = abs(s) * exp(-a * 1.7) * (1. - a / ${LIFE.toFixed(1)}) * exp(-x * x * 46.) * (s < 0. ? core : 1.);
          o += d / max(r, .02) * sin(x * 24. - 1.2) * k;
        }
        vec2 e = smoothstep(vec2(0.), vec2(.09), u) * smoothstep(vec2(0.), vec2(.09), 1. - u); o *= e.x * e.y;
        vec4 c = texture2D(map, u - o / vec2(asp, 1.));
        vec3 q = c.a > .001 ? c.rgb / c.a : vec3(0.);
        float g = dot(o, vec2(-.55, .83)) * 9.;
        q *= 1. + clamp(g, -.25, .5);
        gl_FragColor = vec4(q, c.a);
        #include <colorspace_fragment>
        float glint = clamp(g, 0., .6) * .17;
        gl_FragColor = vec4(gl_FragColor.rgb * c.a + vec3(.84, .93, .82) * glint, max(c.a, glint));
      }` });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat), sc = new T.Scene(), cm = new T.Camera(); quad.frustumCulled = false; sc.add(quad);
  let n = 0;
  return {
    size(w: number, h: number) { const r = gl.getPixelRatio(); rt.setSize(Math.round(w * r), Math.round(h * r)); mat.uniforms.asp.value = w / h; },
    /* x وy من 0 إلى 1. القوة السالبة موجة تلقائية تتجنب النواة */
    drop(x: number, y: number, s: number) { W[n].set((x - .5) * mat.uniforms.asp.value, .5 - y, 0, s); n = (n + 1) % MAX; },
    step(d: number) { W.forEach(v => { v.z += d; }); },
    render(scene: Three.Scene, cam: Three.Camera) { gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(sc, cm); },
    dispose() { rt.dispose(); mat.dispose(); quad.geometry.dispose(); }
  };
}
