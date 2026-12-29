import { useEffect, useRef, useState } from 'react';
import { ELEMENTS } from '../data/chem';
import { SECTIONS } from '../data/structure';
import { calm } from './kit';
import { liquid } from './liquid';

export const secName = (n: string) => n === '01' ? 'البيانات المهنية' : SECTIONS.find(s => s.n === n)!.t;
export const secHref = (n: string) => n === '01' ? '#p-1' : '#s-' + n;
const RING = [[1.55, 2], [2.65, 8], [3.65, 2]] as const;

/* بديل ثنائي الأبعاد: يظهر فورًا، ويبقى حيث لا يعمل WebGL */
export function FlatAtom({ e, links }: { e: number[]; links?: boolean }) {
  let k = 0; const R = [58, 112, 168];
  return <svg className="flatom" viewBox="-200 -200 400 400" role={links ? 'group' : 'presentation'} aria-label={links ? 'ذرة مغنيسيوم، لكل قسم إلكترون' : undefined}>
    {R.map(r => <circle key={r} r={r} className="orb" />)}<circle r="26" className="nuc" /><text y="7" className="nt">Mg</text>
    {RING.flatMap(([, n], s) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2 - Math.PI / 2 + s * .5, q = k++, p = e[q] || 0, g = <g transform={`translate(${Math.cos(t) * R[s]} ${Math.sin(t) * R[s]})`} className={p >= 1 ? 'el full' : p > 0 ? 'el part' : 'el'}><circle r="14" /><text y="4.5">{ELEMENTS[q].sym}</text></g>;
      return links ? <a key={q} href={secHref(ELEMENTS[q].n)} aria-label={secName(ELEMENTS[q].n)}>{g}</a> : <g key={q}>{g}</g>; }))}
  </svg>;
}

/* ذرة المغنيسيوم-24: 12 بروتونًا و12 نيوترونًا، وإلكتروناتها 2 ثم 8 ثم 2. كل إلكترون باب إلى قسمه، ويذهّب حين يكتمل. */
export function Atom({ e, still }: { e: number[]; still?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [live, setLive] = useState(false), [tip, setTip] = useState<{ x: number; y: number; k: number } | null>(null);
  const data = useRef(e); data.current = e; const paint = useRef(() => {});
  useEffect(() => { paint.current(); }, [e.join()]);
  useEffect(() => {
    const el = box.current!; let dead = false, end = () => {};
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if ((nav.deviceMemory && nav.deviceMemory <= 2) || nav.connection?.saveData) return;
    import('three').then(T => {
      if (dead) return;
      let gl: InstanceType<typeof T.WebGLRenderer>;
      try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return; }
      const quiet = calm();
      gl.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true');
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 60), root = new T.Group(), body = new T.Group(), fog = new T.Fog('#0a3329', 1, 20), wet = quiet ? null : liquid(T, gl); scene.fog = fog; scene.add(body); body.add(root);
      scene.add(new T.HemisphereLight('#f4f1e4', '#12483a', 1.5)); const key = new T.DirectionalLight('#fff3d6', 2.6); key.position.set(-4, 6, 7); scene.add(key); const rim = new T.PointLight('#d8b565', 26, 14); scene.add(rim);
      const mat = (c: string, r = .38, m = .12) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      // النواة: 24 نيوكليونًا موزعة على كرتين متداخلتين
      const nuc = new T.Group(), ball = new T.SphereGeometry(.27, 28, 20), pm = mat('#d8b565', .3, .35), nm = mat('#dfe8dc', .45); root.add(nuc);
      const N = 24; for (let i = 0; i < N; i++) { const inner = i < 4, n = inner ? 4 : 20, j = inner ? i : i - 4, y = 1 - (j + .5) / n * 2, r = Math.sqrt(1 - y * y), a = j * 2.39996, R = inner ? .26 : .62, m = new T.Mesh(ball, i % 2 ? pm : nm); m.position.set(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R); nuc.add(m); }
      const eg = new T.SphereGeometry(.17, 28, 20), hit = new T.SphereGeometry(.42, 10, 8), hm = new T.MeshBasicMaterial({ visible: false }), tilt = [[.3, .15], [.42, -.95], [.36, .85]];
      const rings: InstanceType<typeof T.Group>[] = [], els: { m: InstanceType<typeof T.Mesh>; ring: number; a: number; r: number }[] = [], hits: InstanceType<typeof T.Mesh>[] = [];
      RING.forEach(([r, n], s) => {
        const g = new T.Group(); g.rotation.set(tilt[s][0], 0, tilt[s][1]); root.add(g); rings.push(g);
        const o = new T.Mesh(new T.TorusGeometry(r, .009, 8, 160), new T.MeshBasicMaterial({ color: '#8fb8a4', transparent: true, opacity: .6 })); o.rotation.x = Math.PI / 2; g.add(o);
        for (let i = 0; i < n; i++) { const m = new T.Mesh(eg, mat('#3f8f75')), h = new T.Mesh(hit, hm); m.add(h); h.userData.k = els.length; hits.push(h); g.add(m); els.push({ m, ring: s, a: i / n * Math.PI * 2, r }); }
      });
      paint.current = () => { els.forEach((x, i) => { const p = data.current[i] || 0, mt = x.m.material as InstanceType<typeof T.MeshStandardMaterial>; mt.color.set(p >= 1 ? '#e2bd68' : p > 0 ? '#8fcdb2' : '#4d8f78'); mt.emissive.set(p >= 1 ? '#a87420' : '#0b3b30'); mt.userData.e = p >= 1 ? .8 : .28; }); draw(); };
      let wob = 0, vw = 0, tide = 1.6; const wp = new T.Vector3();
      let yaw = -.35, vy = 0, t = 0, drag = false, px = 0, py = 0, moved = 0, hover = -1, raf = 0, last = 0, on = true;
      const draw = () => {
        els.forEach((x, i) => { const a = x.a + t * [.5, .2, .12][x.ring]; x.m.position.set(Math.cos(a) * x.r, 0, Math.sin(a) * x.r); });
        nuc.rotation.set(t * .12, t * .2, 0); root.rotation.y = yaw; body.scale.set(1 + wob, 1 - wob, 1 + wob * .5); body.updateMatrixWorld(true);
        // العمق: القريب أكبر وأفتح، والبعيد أصغر وأغمق
        els.forEach((x, i) => { const z = x.m.getWorldPosition(wp).z / 3.65, mt = x.m.material as InstanceType<typeof T.MeshStandardMaterial>; x.m.scale.setScalar((1 + z * .2) * (i === hover ? 1.5 : 1)); mt.emissiveIntensity = mt.userData.e * (1 + z * .55); });
        wet ? wet.render(scene, cam) : gl.render(scene, cam);
      };
      const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; gl.setSize(w, h); wet?.size(w, h); cam.aspect = w / h; const z = cam.position.z = 9 / Math.min(1, cam.aspect); fog.near = z - 1.2; fog.far = z + 6.4; cam.updateProjectionMatrix(); draw(); };
      const loop = (now: number) => { raf = 0; const d = Math.min(.05, (now - last) / 1000 || 0); last = now; if (hover < 0) t += d; if (!drag) { yaw += vy + (hover < 0 ? d * .05 : 0); vy *= .94; }
        if (wet) { wet.step(d); vw += (-wob * 90 - vw * 5) * d; wob += vw * d; tide -= d; if (tide < 0) { tide = 5 + Math.random() * 3; const a = Math.random() * 7; wet.drop(.5 + Math.cos(a) * .36 / Math.max(1, cam.aspect), .5 + Math.sin(a) * .36, -.016); } }
        draw(); if (on && !quiet) raf = requestAnimationFrame(loop); };
      const go = () => { if (on && !quiet && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
      const ray = new T.Raycaster(), v = new T.Vector2();
      const find = (ev: PointerEvent) => { const b = el.getBoundingClientRect(); v.set((ev.clientX - b.left) / b.width * 2 - 1, -(ev.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(v, cam); const h = ray.intersectObjects(hits)[0]; hover = h ? h.object.userData.k : -1; el.style.cursor = h ? 'pointer' : 'grab'; if (h) { const p = els[hover].m.getWorldPosition(new T.Vector3()).project(cam); setTip({ x: (p.x + 1) / 2 * b.width, y: (1 - p.y) / 2 * b.height, k: hover }); } else setTip(null); };
      let rx = 0, ry = 0;
      const splash = (ev: PointerEvent, s: number) => { const b = el.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width, y = (ev.clientY - b.top) / b.height; if (!wet || x < 0 || x > 1 || y < 0 || y > 1) return; rx = ev.clientX; ry = ev.clientY; wet.drop(x, y, s); vw += s * 6; tide = Math.max(tide, 4); };
      const stir = (ev: PointerEvent) => { const q = Math.hypot(ev.clientX - rx, ev.clientY - ry); if (q > 34) splash(ev, Math.min(.046, .016 + q * .0002)); };
      const down = (ev: PointerEvent) => { splash(ev, .06); drag = true; px = ev.clientX; py = ev.clientY; moved = 0; vy = 0; };
      const move = (ev: PointerEvent) => { if (drag || ev.pointerType === 'mouse') stir(ev); if (drag) { const d = ev.clientX - px; moved += Math.abs(d) + Math.abs(ev.clientY - py); px = ev.clientX; py = ev.clientY; yaw += vy = d * .008; if (moved > 6) { hover = -1; setTip(null); } if (quiet) draw(); } else if (ev.pointerType === 'mouse' && !still) find(ev); };
      const upp = (ev: PointerEvent) => { if (!drag) return; drag = false; if (moved < 8 && !still && el.contains(ev.target as Node)) { find(ev); if (hover >= 0) location.hash = secHref(ELEMENTS[hover].n); } };
      const out = () => { if (!drag) { hover = -1; setTip(null); } };
      el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', upp); addEventListener('pointercancel', upp); el.addEventListener('pointerleave', out);
      const ro = new ResizeObserver(size); ro.observe(el); const io = new IntersectionObserver(x => { on = x[0].isIntersecting && !document.hidden; go(); }); io.observe(el);
      const vis = () => { on = !document.hidden; go(); }; document.addEventListener('visibilitychange', vis);
      size(); paint.current(); setLive(true); go();
      end = () => { on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); removeEventListener('pointermove', move); removeEventListener('pointerup', upp); removeEventListener('pointercancel', upp); el.removeEventListener('pointerdown', down); el.removeEventListener('pointerleave', out); paint.current = () => {}; wet?.dispose(); scene.traverse(o => { const m = o as InstanceType<typeof T.Mesh>; m.geometry?.dispose(); (m.material as { dispose?: () => void })?.dispose?.(); }); gl.dispose(); gl.domElement.remove(); };
    }).catch(() => {});
    return () => { dead = true; end(); };
  }, []);
  return <div ref={box} className={'atom' + (live ? ' live' : '')}>{!live && <FlatAtom e={e} links={!still} />}{tip && <span className="tip" style={{ left: tip.x, top: tip.y }}><b>{ELEMENTS[tip.k].sym}</b>{secName(ELEMENTS[tip.k].n)}</span>}</div>;
}
