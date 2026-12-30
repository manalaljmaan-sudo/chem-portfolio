import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ITEMS, ORDER, SECTIONS, secIds } from '../data/structure';
import { done, evCount, evidence, profile, progress, secEv, status } from '../lib/calc';
import { calm, teacher } from './kit';

/* الواجهة السينمائية: لقطات مصورة بمحرك Cycles، كل حجرة زجاجية قسم من الملف. تتحرك الكاميرا مع التمرير. */
const D = './files/cine/', N = SECTIONS.length;
export const TINT = ['#F2B24A', '#3DB6D8', '#F582AC', '#F0585D', '#35CFAA', '#6C8DFF', '#4CCBF5', '#67CB62', '#FF9A48', '#A276F5', '#CDA8FF'];
const SCENE = [['معايرة بالسحاحة', 'قطرة بعد قطرة حتى نقطة التكافؤ.'], ['جزيء مترابط', 'قوة الجزيء في روابطه.'], ['وعاءان متصلان', 'ما يجري في أحدهما يصل إلى الآخر.'], ['أنابيب اختبار', 'تتعدد الألوان، والسؤال واحد.'], ['مخابير مدرجة', 'كل مستوى أعلى مما قبله.'], ['شبكة بلورية', 'ترتيب يتكرر بانتظام في كل اتجاه.'], ['فولتامتر هوفمان', 'التيار يحلل الماء إلى غازيه.'], ['بلورات تنمو', 'تكبر البلورة حين يهدأ محلولها.'], ['مستويات الذرة', 'لكل إلكترون مستواه.'], ['قمع الفصل', 'تنفصل الطبقات، فتتضح كل واحدة.'], ['ميزان بكفتين', 'القياس قبل الحكم.']];
const ez = (t: number) => t * t * (3 - 2 * t), cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pad = (n: number) => String(n).padStart(2, '0');
const FR: [number, string][] = [[-1, 'w1'], ...Array.from({ length: 18 }, (_, i): [number, string] => [-1 + ez((i + 1) / 19), 'p' + pad(i)]), ...SECTIONS.flatMap((_, k): [number, string][] => [[k, 's' + pad(k)], ...(k < N - 1 ? Array.from({ length: 13 }, (_, i): [number, string] => [k + (i + 1) / 14, `m${pad(k)}_${pad(i + 1)}`]) : [])])];
const INTRO = 1.05, STEP = .62;
/* موضع التمرير بوحدة ارتفاع الشاشة، ثم لقطة الكاميرا. تستقر الكاميرا عند كل حجرة */
const atU = (y: number) => y < INTRO ? -1 + ez(cl((y / INTRO - .1) / .72)) : (() => { const v = (y - INTRO) / STEP, k = Math.floor(v); return Math.min(N - 1, k + ez(cl((v - k - .24) / .52))); })();
const yOf = (k: number) => k < 0 ? 0 : INTRO + STEP * k;
let last = -1, seen = false;
/* الواجهة السابقة محفوظة كاملة: غيّر CINE إلى false لتعود للجميع. الزر في الواجهة يعيدها على جهاز المعلمة وحده. */
export const CINE = true;
export const cineOn = () => { try { return CINE && localStorage.getItem('chem-face') !== 'old'; } catch { return CINE; } };

export const setLast = (k: number) => { last = k; };
export function Cine({ old }: { old: () => void }) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), [idx, setIdx] = useState(last), [load, setLoad] = useState(seen ? 1 : 0), api = useRef<{ go: (k: number) => void; enter: (k: number) => void }>({ go: () => {}, enter: () => {} });
  const p = profile(), on = teacher(), s = SECTIONS[Math.max(0, idx)], ids = secIds(s), n = Math.max(0, idx), next = ORDER.find(i => status(i) === 'doing') || ORDER.find(i => status(i) === 'none');
  useEffect(() => {
    const root = document.documentElement, el = box.current!, c = cv.current!, g = c.getContext('2d')!, still = calm(), im = new Map<string, HTMLImageElement>(), buf = document.createElement('canvas'), bg = buf.getContext('2d')!, a1 = document.createElement('canvas'), a2 = document.createElement('canvas');
    root.classList.add('cine'); a1.width = 14; a1.height = 16; a2.width = 90; a2.height = 100;
    let W = 0, H = 0, Q = 1, raf = 0, cur = last, light = seen ? 1 : 0, z = 0, px = 0, py = 0, mx = 0, my = 0, was = -9, t0 = 0, dead = false, tw: gsap.core.Tween | undefined, busy = false;
    const get = (f: string) => { let i = im.get(f); if (!i) { i = new Image(); i.decoding = 'async'; i.src = D + f + '.webp'; im.set(f, i); } return i; }, ok = (f: string) => { const i = im.get(f); return !!i && i.complete && i.naturalWidth > 0; };
    const size = () => { W = c.clientWidth; H = c.clientHeight; Q = Math.min(devicePixelRatio || 1, 2); c.width = W * Q; c.height = H * Q; };
    /* تُحمّل اللقطات القريبة من الكاميرا أولًا، ويُستغنى عن البعيدة لتخفيف الذاكرة */
    const near = (u: number) => { FR.forEach(([v, f]) => { const d = Math.abs(v - u); if (d < 1.25) get(f); else if (d > 2.6 && f[0] !== 'w') im.delete(f); }); get('s' + pad(cl(Math.round(u) + 1, 0, N - 1))); };
    const puffs = Array.from({ length: 13 }, (_, i) => ({ x: (i * .37) % 1, y: .72 + ((i * .61) % 1) * .4, r: .22 + ((i * .29) % 1) * .3, v: .006 + ((i * .43) % 1) * .012, a: .03 + ((i * .17) % 1) * .05 }));
    const puff = document.createElement('canvas'); puff.width = puff.height = 128; { const q = puff.getContext('2d')!, r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#cdd6eaff'); r.addColorStop(.45, '#aab6d050'); r.addColorStop(1, '#aab6d000'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }
    const draw = (now: number) => {
      const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now; const r = el.getBoundingClientRect(), y = -r.top / H, u = atU(Math.max(0, y));
      cur = still ? (u < -.5 ? -1 : Math.round(u)) : Math.abs(u - cur) < .0004 ? u : cur + (u - cur) * (1 - Math.exp(-dt * 5.2)); px += (mx - px) * dt * 2.4; py += (my - py) * dt * 2.4;
      const k = cur < -.45 ? -1 : Math.round(cur); if (k !== was) { was = k; last = k; setIdx(k); } el.style.setProperty('--near', String(cl(1 - Math.abs(cur - (k < 0 ? -1 : k)) * 2.6))); near(cur);
      if (r.bottom > 0) {
        /* اللقطتان المجاورتان لموضع الكاميرا */
        let i = 0; while (i < FR.length - 2 && FR[i + 1][0] <= cur) i++; let a = i, b = i + 1; while (a > 0 && !ok(FR[a][1])) a--; while (b < FR.length - 1 && !ok(FR[b][1])) b++;
        const A = ok(FR[a][1]) ? im.get(FR[a][1])! : null, B = ok(FR[b][1]) ? im.get(FR[b][1])! : null, m = cl((cur - FR[a][0]) / (FR[b][0] - FR[a][0] || 1)), wide = W >= 900, sc = 1 + z * z * 3.6;
        const bh = Math.round(Math.min(1200, H * Q * (wide ? 1.02 : .84))), bw = Math.round(bh * .9); if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
        bg.globalCompositeOperation = 'source-over'; bg.globalAlpha = 1; bg.fillStyle = '#07080f'; bg.fillRect(0, 0, bw, bh);
        if (cur < -.985 && light < 1 && ok('w0')) { bg.drawImage(im.get('w0')!, 0, 0, bw, bh); if (ok('w1')) { const q = ez(light), top = bh * (1 - q * 1.15); bg.save(); for (let j = 0; j < 9; j++) { bg.globalAlpha = 1 - j / 9 * .9; const h0 = top - j * bh * .02; bg.beginPath(); bg.rect(0, j ? h0 : top, bw, j ? bh * .02 : bh); bg.clip(); bg.drawImage(im.get('w1')!, 0, 0, bw, bh); bg.restore(); bg.save(); } bg.restore(); } }
        else { if (A) bg.drawImage(A, 0, 0, bw, bh); if (B && m > 0) { bg.globalAlpha = m; bg.drawImage(B, 0, 0, bw, bh); bg.globalAlpha = 1; } }
        const s1 = a1.getContext('2d')!, s2 = a2.getContext('2d')!; s1.drawImage(buf, 0, 0, 14, 16); s2.imageSmoothingQuality = 'high'; s2.drawImage(a1, 0, 0, 90, 100);
        bg.globalCompositeOperation = 'destination-in'; let q = bg.createLinearGradient(0, 0, bw, 0); q.addColorStop(0, '#0000'); q.addColorStop(wide ? .2 : .04, '#000'); q.addColorStop(wide ? .8 : .96, '#000'); q.addColorStop(1, '#0000'); bg.fillStyle = q; bg.fillRect(0, 0, bw, bh);
        if (!wide) { q = bg.createLinearGradient(0, 0, 0, bh); q.addColorStop(.72, '#000'); q.addColorStop(1, '#0000'); bg.fillStyle = q; bg.fillRect(0, 0, bw, bh); }
        g.setTransform(Q, 0, 0, Q, 0, 0); g.globalAlpha = 1; g.fillStyle = '#07080f'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.globalAlpha = .5; g.drawImage(a2, -W * .1, -H * .1, W * 1.2, H * 1.2); g.globalAlpha = 1;
        const fh = H * (wide ? 1.02 : .84), fw = fh * .9, cx = W * (wide ? .335 : .5), cy = fh * .5 + (wide ? -H * .01 : 0);
        g.save(); g.translate(cx + px * 10, cy + py * 6); g.scale(sc, sc); g.drawImage(buf, -fw / 2, -fh / 2 - z * fh * .02, fw, fh); g.restore();
        if (!still) { g.globalCompositeOperation = 'screen'; puffs.forEach(f => { f.x += f.v * dt; if (f.x > 1.3) f.x = -.3; const R = f.r * Math.max(W, 700) * 1.3; g.globalAlpha = f.a * (.6 + .4 * Math.sin(now / 4000 + f.r * 30)); g.drawImage(puff, f.x * W - R / 2, f.y * H - R / 4, R, R / 2); }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      }
      raf = requestAnimationFrame(draw);
    };
    const go = (k: number, d = 1.5) => { tw?.kill(); const to = el.getBoundingClientRect().top + scrollY + yOf(k) * H + (k >= 0 ? 2 : 0), o = { y: scrollY }; if (still || !d) { scrollTo(0, to); return; } tw = gsap.to(o, { y: to, duration: cl(Math.abs(to - scrollY) / H * .9, 1, 3.6), ease: 'power2.inOut', onUpdate: () => scrollTo(0, o.y) }); };
    const enter = (k: number) => { if (busy) return; const h = '#s-' + SECTIONS[k].n; last = k; if (still) { location.hash = h; return; } busy = true; el.classList.add('fly'); const o = { v: 0 }; gsap.to(o, { v: 1, duration: 1.5, ease: 'power2.in', onUpdate: () => { z = o.v; el.style.setProperty('--fly', String(o.v)); }, onComplete: () => { if (!dead) location.hash = h; } }); };
    api.current = { go, enter };
    const stop = () => tw?.kill(), move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mx = e.clientX / W - .5; my = e.clientY / H - .5; } };
    /* السحب أفقيًا ينقل بين الحجرات، والعمودي يبقى لتمرير الصفحة */
    let sx = 0, sy = 0, dn = false; const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; dn = true; }, up = (e: PointerEvent) => { if (!dn) return; dn = false; const d = e.clientX - sx; if (Math.abs(d) > 46 && Math.abs(d) > Math.abs(e.clientY - sy) * 1.4) go(cl(was + (d > 0 ? 1 : -1), -1, N - 1)); };
    size(); addEventListener('resize', size); addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true }); addEventListener('pointermove', move); c.addEventListener('pointerdown', down); addEventListener('pointerup', up); 
    const ret = last, need = seen ? [] : ['w0', 'w1', 's00', ...FR.slice(1, 19).map(x => x[1])]; let got = 0;
    const open = () => { if (dead || (seen && !need.length)) return; need.length = 0; seen = true; setLoad(1); if (still) { light = 1; return; } const o = { v: 0 }; gsap.to(o, { v: 1, duration: 3.4, delay: .7, ease: 'none', onUpdate: () => { light = o.v; } }); };
    if (need.length) { const total = need.length; need.slice().forEach(f => { const i = get(f), d = () => { got++; setLoad(Math.min(.99, got / total)); if (got === total) open(); }; if (i.complete && i.naturalWidth) d(); else { i.onload = d; i.onerror = d; } }); } const cap = setTimeout(open, 9000);
    if (ret >= 0) { const o = { v: still ? 0 : 1 }; z = o.v; setTimeout(() => { if (dead) return; go(ret, 0); cur = ret; gsap.to(o, { v: 0, duration: 1.6, ease: 'power2.out', onUpdate: () => { z = o.v; el.style.setProperty('--fly', String(o.v)); } }); }, 100); }
    raf = requestAnimationFrame(draw);
    return () => { dead = true; root.classList.remove('cine'); cancelAnimationFrame(raf); clearTimeout(cap); tw?.kill(); im.clear(); removeEventListener('resize', size); removeEventListener('wheel', stop); removeEventListener('touchstart', stop); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  }, []);
  const key = (e: React.KeyboardEvent) => { const d = ({ ArrowDown: 1, ArrowUp: -1, ArrowLeft: 1, ArrowRight: -1 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); const k = cl(idx + d, -1, N - 1); api.current.go(k); (e.currentTarget.children[k + 1] as HTMLElement)?.focus({ preventScroll: true }); } };
  return <section className={'cin' + (idx < 0 ? ' intro' : '') + (load < 1 ? ' wait1' : '')} ref={box} style={{ height: `calc(${100 + (INTRO + STEP * (N - 1) + .3) * 100} * 1svh)`, ['--c' as any]: TINT[n] }}>
    <div className="cstage"><canvas ref={cv} aria-hidden="true" /><i className="veil" />
      <div className="copen" inert={idx >= 0}><h1>ملف الأداء <em>المهني</em></h1><p>{[p.name, p.title, p.school].filter(Boolean).join('، ') || 'أحد عشر قسمًا، ولكل قسم حجرته.'}</p><dl><div><dt>البنود المكتملة</dt><dd>{done()} من {ORDER.length}</dd></div><div><dt>الإنجاز</dt><dd dir="ltr">{Math.round(progress() * 100)}%</dd></div><div><dt>الشواهد</dt><dd>{evidence().length}</dd></div></dl>
        <div className="cbt"><button className="wb" onClick={() => api.current.go(0)}>ابدئي الجولة</button>{on && next ? <a href={'#i-' + next} title={ITEMS[next].t}>أكملي من حيث توقفتِ</a> : <button onClick={() => document.querySelector('.tablew')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}>الأقسام في جدول</button>}</div></div>
      <article className="ccard" inert={idx < 0} aria-live="polite" key={n}><p className="scn"><b>{SCENE[n][0]}</b>{SCENE[n][1]}</p><h2>{s.t}</h2><p className="ds">{s.d}</p><div className="lvl" role="img" aria-label={`اكتمل ${done(ids)} من ${ids.length} بنود`}>{ids.map(i => <i key={i} className={status(i)} />)}</div><p className="ct">{done(ids)} من {ids.length} بنود مكتملة، {evCount(secEv(ids))}</p><button className="wb" onClick={() => api.current.enter(n)}>دخول القسم</button></article>
      <div className="crail" role="group" aria-label="حجرات العمود، استخدمي الأسهم للتنقل" onKeyDown={key}><button aria-label="اللقطة العامة" aria-current={idx < 0 || undefined} onClick={() => api.current.go(-1)}><i /></button>{SECTIONS.map((q, i) => <button key={q.n} aria-label={q.t} aria-current={idx === i || undefined} style={{ ['--t' as any]: TINT[i] }} onClick={() => api.current.go(i)}><i /><span>{q.t}</span></button>)}</div>
      {idx < 0 && load >= 1 && <p className="chint">مرّري للصعود مع العمود</p>}
      {on && <button className="cold" onClick={old}>الواجهة السابقة</button>}
      <div className="cload" aria-hidden={load >= 1} role="status"><svg viewBox="0 0 120 150" style={{ ['--l' as any]: load }}><defs><clipPath id="fk"><path d="M50 12v44L18 122q-6 16 12 16h60q18 0 12-16L70 56V12z" /></clipPath></defs><g clipPath="url(#fk)"><rect className="lq" x="0" y="0" width="120" height="150" /></g>{[0, 1, 2, 3].map(i => <path key={i} pathLength="1" d={`M${50 - i * 1.6} ${12 - i}v${44 + i}L${18 - i * 2} ${122}q-6 ${16 + i * 1.6} 12 ${16 + i * 1.6}h60q18 0 ${12 + i * 1.2}-${16 + i * 1.6}L${70 + i * 1.6} 56V${12 - i}`} style={{ animationDelay: i * .18 + 's' }} />)}<path pathLength="1" d="M42 9h36" /></svg><p>يُضاء المختبر…</p></div>
    </div></section>;
}
