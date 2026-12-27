import { useLayoutEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { el } from '../data/chem';
import { calm } from './kit';

/* بطاقة العنصر في رأس القسم. إن جاءت النقرة من الجدول الدوري، تنتقل الخلية نفسها إلى مكانها هنا. */
export function Tile({ n, mass }: { n: string; mass?: string }) {
  const x = el(n), r = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const from = (window as any).__from as DOMRect | undefined; delete (window as any).__from; if (!from || calm()) return;
    const b = r.current!.getBoundingClientRect(); const t = gsap.from(r.current, { x: from.left - b.left, y: from.top - b.top, scaleX: from.width / b.width, scaleY: from.height / b.height, transformOrigin: '0 0', duration: .55, ease: 'power3.inOut', clearProps: 'all' });
    return () => { t.kill(); gsap.set(r.current, { clearProps: 'all' }); };
  }, [n]);
  return <div ref={r} className={'tile sh' + x.shell} dir="ltr" aria-hidden="true"><span className="z">{x.z}</span><span className="m">{mass}</span><b>{x.sym}</b><span className="nm">{x.ar}</span></div>;
}
const ring = (r: number, n: number, o = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + o; return <circle key={r + '-' + i} cx={60 + Math.cos(a) * r} cy={60 + Math.sin(a) * r} r="3.4" className="g" />; });
/* رسم مبسط لفكرة كل عالِم */
const MODEL: Record<string, ReactNode> = {
  '01': <><path d="M14 104V14M14 104h92" /><path d="M20 98L100 24" className="d" />{[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={24 + i * 15} cy={94.4 - i * 13.9} r="3.6" className="g" />)}</>,
  '02': <>{[[0, 0], [7, 0], ...Array.from({ length: 8 }, (_, i) => [i, 1]), ...Array.from({ length: 8 }, (_, i) => [i, 2]), ...Array.from({ length: 8 }, (_, i) => [i, 3])].map(([x, y]) => <rect key={x + '-' + y} x={10 + x * 12.8} y={32 + y * 15} width="10.4" height="12.4" className={y === 0 || (x + y) % 5 === 0 ? 'f' : ''} />)}</>,
  '03': <><path d="M20 78l27-34 27 34 27-34" />{[[20, 78], [47, 44], [74, 78], [101, 44]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="11" className={i % 2 ? 'gf' : 'f'} />)}</>,
  '04': <><circle cx="42" cy="60" r="30" /><circle cx="78" cy="60" r="30" /><circle cx="60" cy="53" r="3.6" className="g" /><circle cx="60" cy="67" r="3.6" className="g" /></>,
  '05': <><path d="M60 60C30 46 32 14 60 14s30 32 0 46zM60 60c-30 14-28 46 0 46s30-32 0-46z" className="f" /><path d="M10 60h100" className="d" /></>,
  '06': <><circle cx="60" cy="60" r="7" className="gf" /><circle cx="60" cy="60" r="20" /><circle cx="60" cy="60" r="34" /><circle cx="60" cy="60" r="49" />{ring(20, 2)}{ring(34, 4, .6)}<path d="M86 38l10-10m0 7v-7h-7" /></>,
  '07': <><circle cx="38" cy="42" r="19" /><circle cx="38" cy="42" r="3.4" className="g" /><circle cx="82" cy="42" r="19" className="f" /><circle cx="38" cy="88" r="19" /><path d="M38 69v38M19 88h38" /><circle cx="82" cy="88" r="19" /></>,
  '08': <><path d="M10 48h40l34-22v68L50 72H10z" /><path d="M10 60h50q18 0 24-12" className="gl" /><path d="M44 42h18M44 78h18" /><path d="M92 26v68" /></>,
  '09': <><circle cx="46" cy="48" r="20" className="f" /><circle cx="76" cy="50" r="20" className="gf" /><circle cx="48" cy="76" r="20" className="gf" /><circle cx="76" cy="78" r="20" className="f" /></>,
  '10': <>{[0, 1, 2].map(i => <rect key={i} x={12 + i * 33} y="38" width="30" height="44" />)}{[0, 1, 2].map(i => <path key={i} d={`M${22 + i * 33} 74V46m-4 5l4-5 4 5${i < 2 ? `M${32 + i * 33} 46v28m-4-5l4 5 4-5` : ''}`} className="gl" />)}</>,
  '11': <><path d="M62 12v96" className="gl" /><path d="M8 44h104M8 60h54l44 34M8 76h50L20 104" /><circle cx="62" cy="60" r="4" className="g" /></>,
  '12': <><path d="M34 40a22 22 0 1 0 22 0V26H34z" /><path d="M24 64h42q-2 18-21 18T24 64z" className="f" /><path d="M45 26c0-14 18-14 28 0l28 44" /><path d="M94 78h14v24H94z" /></>
};
export function Scholar({ n }: { n: string }) { const x = el(n); return <aside className="scholar"><svg viewBox="0 0 120 120" aria-hidden="true">{MODEL[n]}</svg><p><b>{x.who}، {x.year}</b>{x.idea} {x.link}</p></aside>; }
