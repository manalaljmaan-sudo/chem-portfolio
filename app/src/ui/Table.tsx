import { ELEMENTS } from '../data/chem';
import { SECTIONS, secIds } from '../data/structure';
import { done, electrons, f1, pageFilled, secAvg } from '../lib/calc';
import { secHref, secName } from './Atom';
import type { ReactNode } from 'react';

/* الجدول الدوري للملف: الدورات الثلاث الأولى في صورتها المختصرة ذات المجموعات الثماني.
   الاتجاه من اليسار إلى اليمين كما في الجدول الدوري المعتمد، والنص داخل الخلايا عربي. */
export const markFrom = (e: { currentTarget: HTMLElement }) => { (window as any).__from = e.currentTarget.getBoundingClientRect(); };
export function PeriodicTable({ gap, tail }: { gap?: ReactNode; tail?: ReactNode }) {
  const e = electrons();
  return <div className="pt" dir="ltr">
    {ELEMENTS.map((x, i) => {
      const s = SECTIONS.find(q => q.n === x.n), a = s && secAvg(s, 'latest').avg, ids = s && secIds(s);
      return <a key={x.n} href={secHref(x.n)} onClick={markFrom} className={`cell sh${x.shell}` + (e[i] >= 1 ? ' full' : '')} style={{ gridColumn: x.col, gridRow: x.shell, ['--p' as any]: e[i] }}>
        <i className="fill" /><span className="z">{x.z}</span><span className="m">{s ? f1(a) : ''}</span><b className="sy">{x.sym}</b>
        <span className="nm" dir="rtl">{secName(x.n)}</span><small dir="rtl">{ids ? `${done(ids)} من ${ids.length}` : `${[0, 1, 2, 3, 4, 5, 6].filter(pageFilled).length} من 7`}</small></a>;
    })}
    {gap && <div className="gap" dir="rtl">{gap}</div>}{tail && <div className="tail" dir="rtl">{tail}</div>}
  </div>;
}
