import { createContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { el } from '../data/chem';
import { DOCS } from '../data/docs';
import { ORB } from './Looks';
import { Icon, calm } from './kit';

/* رقم القسم، لتختار اللبنات شكلها بحسبه */
export const Sn = createContext('02');
const D = 'files/duties/';
/* صورة الغلاف من شواهد التقرير نفسه، وموضع قصها */
const COV: Record<string, [string, string, string, string?]> = {
  national: ['nat-cine', '50% 35%', 'بطاقات مناطق المملكة الخمس', 'nat-cine'], hero: ['hero-box', '60% 50%', 'صندوق رسائل «إلى بطل الوطن»'], stations: ['st-read', '40% 50%', 'قراءة درس البطاريات في إحدى المحطات'],
  attend: ['att-cine', '50% 30%', 'شهادة الشكر وهدية إدارة المدرسة', 'att-cine'], tday: ['tday-cine', '40% 60%', 'شهادة يوم المعلم في قاعة الاحتفال', 'tday-cine'], radio: ['rad-mic', '40% 55%', 'ركن الإذاعة في ساحة المدرسة'], honor: ['card-star', '50% 50%', 'بطاقة «طالبة متميزة» على غلاف الكتاب'], folders: ['cls-atoms', '50% 62%', 'نماذج الذرة من أعمال الطالبات'], books: ['cls-hive', '50% 60%', 'خلية النحل، نشاط مصحح'],
  inquiry: ['lab-indicator', '50% 60%', 'ألوان الكاشف في مختبر المدرسة'], ai: ['cls-punnett', '50% 14%', 'طالبة تستعمل مختبر مربع بانيت'], grouping: ['cls-timer', '50% 12%', 'مؤقت العمل على السبورة'], formative: ['cls-calc', '60% 40%', 'حل مسائل النسبة المئوية بالكتلة']
};
const SHORT: Record<string, string> = { lessons: 'إعداد الدروس', batteries: 'البطاريات', moles: 'مولات المركبات', homework: 'الواجبات', registers: 'السجلات', madrasati: 'مدرستي', attend: 'الدوام', tday: 'يوم المعلم', standby: 'الانتظار', duty: 'المناوبة', activity: 'النشاط', national: 'اليوم الوطني', hero: 'رسالة إلى بطل', radio: 'الإذاعة', initiative: 'المبادرات', curriculum: 'توزيع المنهج', diagnostic: 'التشخيص', skills: 'المهارات', remedial: 'العلاج', enrich: 'الإثراء', folders: 'ملفات الإنجاز', books: 'التصحيح', results: 'النتائج', honor: 'التكريم', nafis: 'نافس' };
const sib = (n: string) => DOCS.filter(d => d.item.startsWith(n + '-'));

/* 02: تقارير القسم خلايا في جدول، والتقرير المفتوح هو الخلية المضيئة */
const CELL = [[1, 1], [2, 1], [5, 1], [6, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3]];
const Table = ({ k }: { k: string }) => <nav className="mtab" aria-label="تقارير القسم">{sib('02').map((d, i) => <a key={d.k} href={'#r-' + d.k} aria-current={d.k === k ? 'page' : undefined} style={CELL[i] ? { gridColumn: CELL[i][0], gridRow: CELL[i][1] } : undefined}><small>{i + 1}</small><span>{SHORT[d.k] || d.t}</span></a>)}</nav>;
/* 06: تقارير القسم مستويات طاقة، والإلكترون على المستوى المفتوح */
const Rungs = ({ k }: { k: string }) => <nav className="mlev" aria-label="تقارير القسم">{sib('06').map(d => <a key={d.k} href={'#r-' + d.k} aria-current={d.k === k ? 'page' : undefined}><span>{SHORT[d.k] || d.t}</span></a>).reverse()}</nav>;
const TUBE = [['#c65b4a', 44], ['#d98f3d', 74], ['#d9bb4e', 102], ['#6fa865', 134], ['#2f7f68', 168]] as [string, number][];
function Art({ n, k }: { n: string; k: string }): ReactNode {
  if (n === '02') return <Table k={k} />;
  if (n === '06') return <Rungs k={k} />;
  if (n === '04') return <div className="mbond" aria-hidden="true"><i>المدرسة</i><i>الأسرة</i><u /><u /></div>;
  if (n === '05') return <svg className="morb" viewBox="0 0 160 160" aria-hidden="true">{ORB[{ thinking: 3, strategies: 2, stations: 2, reading: 1 }[k] ?? 0][1]}<circle cx="80" cy="80" r="2.4" className="c" /></svg>;
  if (n === '07') return <svg className="mrule" viewBox="0 0 380 96" aria-hidden="true">{Array.from({ length: 19 }, (_, i) => <g key={i} transform={`translate(${370 - i * 20} 0)`}><path d={`M0 0V${(i + 1) % 5 ? 26 : 52}`} />{(!i || !((i + 1) % 5) || i === 18) && <text y="74">{i + 1}</text>}</g>)}</svg>;
  if (n === '08') return <svg className="mscope" viewBox="0 0 300 240" aria-hidden="true"><path d="M150 14C250 14 288 40 288 120S250 226 150 226 12 200 12 120 50 14 150 14z" className="gl" /><path d="M20 70H280M14 120H286M20 170H280M75 24V216M150 14V226M225 24V216" className="gr" /><path d="M16 120H70C88 120 88 52 106 52S126 190 144 190 164 84 180 84 198 138 212 138 226 120 240 120H284" className="tr" /></svg>;
  if (n === '09') return <div className="mnuc" aria-hidden="true">{[['cls-ions', '50% 40%'], ['cls-whoami', '50% 50%'], ['cls-clay2', '40% 70%'], ['cls-card', '50% 60%']].map(([f, p]) => <img key={f} src={D + f + '.jpg'} alt="" style={{ objectPosition: p }} />)}</div>;
  if (n === '10') return <svg className="mspin" viewBox="0 0 200 200" aria-hidden="true"><path d="M62 180V24M20 66l42-42 42 42M138 20v156M96 134l42 42 42-42" /></svg>;
  if (n === '11') return <svg className="mfoil" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">{[22, 42, 62].map(y => <path key={y} d={`M1000 ${y}H0`} vectorEffect="non-scaling-stroke" />)}<path d="M1000 82H400L0 176" vectorEffect="non-scaling-stroke" /><path d="M1000 102H400L0 300" vectorEffect="non-scaling-stroke" /><path d="M1000 92H404L560 0" className="b" vectorEffect="non-scaling-stroke" /><path d="M400 0V300" className="s" vectorEffect="non-scaling-stroke" /></svg>;
  return <svg className="mtube" viewBox="0 0 330 220" aria-hidden="true">{TUBE.map(([c, h], i) => <g key={c} transform={`translate(${272 - i * 66} 0)`}><path d={`M4 ${200 - h}h40v${h - 20}a20 20 0 0 1-40 0z`} fill={c} /><path d="M-2 8h52M4 8v172a20 20 0 0 0 40 0V8" className="g" /></g>)}</svg>;
}

export function Mast({ n, k, t, sub, meta, side, home, back }: { n: string; k: string; t: string; sub: string; meta: [string, string][]; side?: ReactNode; home: string; back: string }) {
  const c = side ? undefined : COV[k], r = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (calm()) return; const e = r.current!, q = gsap.timeline({ defaults: { ease: 'power3.out' } });
    q.from(e.querySelector('.mfig'), { opacity: 0, duration: .7 }); const im = e.querySelector('.mcov img'); if (im) q.from(im, { scale: 1.12, duration: 1.1 }, 0);
    return () => { q.kill(); gsap.set(e.querySelectorAll('.mfig,.mcov img'), { clearProps: 'all' }); };
  }, []);
  return <header className={'mast' + (c ? ' has' : '') + (side ? ' sb' : '')} ref={r}>
    <a className="dback" href={'#' + home}><Icon n="back" />{back}</a>
    <div className="mtx"><b className="msym" aria-hidden="true">{el(n).sym}</b><h1>{t}</h1><p>{sub}</p></div>
    <div className="mfig">{side ? <div className="mside">{side}</div> : <Art n={n} k={k} />}</div>
    {c && <figure className="mcov"><picture>{c[3] && <><source media="(max-width: 760px)" srcSet={D + c[3] + '-w.jpg'} /><source media="(min-width: 1500px)" srcSet={D + c[3] + '-s.jpg'} /></>}<img src={D + c[0] + '.jpg'} alt={c[2]} style={{ objectPosition: c[1] }} /></picture><figcaption>{c[2]}</figcaption></figure>}
    <dl className="mspec">{[['المعلمة', 'منال جمعان الزهراني'] as [string, string], ...meta].map(([a, v]) => <div key={a}><dt>{a}</dt><dd>{v}</dd></div>)}</dl></header>;
}
