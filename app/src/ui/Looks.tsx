import { useState } from 'react';
import { ITEMS, type Period, type Section } from '../data/structure';
import { useStore } from '../lib/store';
import { evOf, latest, status, val } from '../lib/calc';
import { Icon, Rating, Spins, Status, rate, teacher } from './kit';

const href = (id: string) => '#i-' + id;
const Ev = ({ id }: { id: string }) => { const n = evOf(id).length; return n ? <span className="evn" title="عدد الشواهد"><Icon n="file" />{n}</span> : null; };
const Foot = ({ id }: { id: string }) => <footer><Status id={id} /><Spins id={id} /><Ev id={id} /></footer>;
type L = (p: { s: Section; ids: string[] }) => React.ReactElement;

/* 02 مندليف: ثمانية عشر بندًا في ثماني عشرة مجموعة */
const Groups: L = ({ ids }) => <ol className="groups">{ids.map((id, i) => <li key={id}><a href={href(id)} className={status(id)}><i className="fill" style={{ height: (latest(id) || 0) * 20 + '%' }} /><span className="z">{i + 1}</span><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol>;
/* 03 باولنغ: سلسلة ذرات مترابطة، وتكبر الذرة مع كل شاهد */
const Chain: L = ({ ids }) => <ol className="chain">{ids.map((id, i) => { const n = evOf(id).length; return <li key={id} className={status(id)}><a href={href(id)}><i style={{ ['--k' as any]: Math.min(1 + n * .15, 1.6) }}>{n || ''}</i><div><h3>{ITEMS[id].t}</h3><Foot id={id} /></div></a>{i < ids.length - 1 && <span className="bond" />}</li>; })}</ol>;
/* 04 لويس: حلقة سداسية تتوسطها الطالبة، وبين كل بندين زوج إلكترونات مشترك */
const Hex: L = ({ ids }) => <div className="hex"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 14L84 32V68L50 86 16 68V32z" vectorEffect="non-scaling-stroke" /></svg><div className="mid"><span>المدرسة</span><b>الطالبة</b><span>الأسرة</span></div><ol>{ids.map(id => <li key={id}><a href={href(id)}><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol></div>;
/* 05 شرودنغر: أفلاك s وp وd وf */
export const ORB = [['s', <circle cx="80" cy="80" r="44" />], ['p', <path d="M80 80C40 62 42 14 80 14s40 48 0 66zM80 80c-40 18-38 66 0 66s40-48 0-66z" />], ['d', <>{[45, 135, 225, 315].map(a => <path key={a} transform={`rotate(${a} 80 80)`} d="M80 80C54 62 58 16 80 16s26 46 0 64z" />)}</>], ['f', <>{[0, 60, 120, 180, 240, 300].map(a => <path key={a} transform={`rotate(${a} 80 80)`} d="M80 80C62 64 64 14 80 14s18 50 0 66z" />)}</>]] as const;
const Orbitals: L = ({ ids }) => <ol className="orbitals">{ids.map((id, i) => <li key={id}><a href={href(id)}><svg viewBox="0 0 160 160" aria-hidden="true" style={{ ['--o' as any]: .25 + (latest(id) || 0) * .15 }}>{ORB[i][1]}</svg><b className="sub-l" aria-hidden="true">{ORB[i][0]}</b><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol>;
/* 06 بور: مستويات طاقة تبدأ من الأسفل، والإلكترون يتقدم على مستواه بقدر التقدير */
const Levels: L = ({ ids }) => <><ol className="levels">{ids.map((id, i) => { const v = latest(id); return <li key={id}><a href={href(id)}><span className="z">n={i + 1}</span><div><h3>{ITEMS[id].t}</h3><i className="ln"><em className={v ? 'on' : ''} style={{ insetInlineStart: (v || 0) * 20 + '%' }}>{v ?? ''}</em></i></div><Status id={id} /></a></li>; })}</ol><p className="sub">يبدأ المسار من المستوى الأول في الأسفل. يتقدم الإلكترون على كل مستوى بقدر آخر تقدير من 5.</p></>;
/* 07 دالتون: رموز ذرية متتابعة من الخطة إلى التنفيذ */
const DAL = [<circle key="c" cx="30" cy="30" r="4" className="g" />, <path key="c" d="M30 6v48" />, <path key="c" d="M6 30h48M30 6v48" />, <path key="c" d="M13 13l34 34M47 13L13 47" />, <circle key="c" cx="30" cy="30" r="12" />, <circle key="c" cx="30" cy="30" r="24" className="f" />];
const Ratios: L = ({ ids }) => <ol className="ratios">{ids.map((id, i) => <li key={id} className={status(id)}><a href={href(id)}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="24" className="o" />{DAL[i]}</svg><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol>;
/* 08 طومسون: حزمة أشعة تنحرف نحو البند الذي تشيرين إليه */
function Tube({ ids }: { s: Section; ids: string[] }) {
  const [k, set] = useState(0), y = (i: number) => 40 + i * 80;
  return <div className="crt"><svg viewBox="0 0 420 480" aria-hidden="true"><path className="glass" d="M412 208H270L66 10q-40-14-40 34v392q0 48 40 34l204-198h142z" /><path className="plate" d="M250 214h64M250 266h64" /><rect className="cat" x="380" y="222" width="16" height="36" /><path className="beam" d={`M380 240H300Q250 240 ${215} ${240 + (y(k) - 240) * .27}L34 ${y(k)}`} />{ids.map((id, i) => <circle key={id} cx="34" cy={y(i)} r={i === k ? 9 : 5} className={i === k ? 'hit' : 'spot'} />)}</svg>
    <ol>{ids.map((id, i) => <li key={id} className={i === k ? 'on' : ''}><a href={href(id)} onPointerEnter={() => set(i)} onFocus={() => set(i)}><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol></div>;
}
/* 09 تشادويك: بروتونان ونيوترونان */
const Nucleus: L = ({ ids }) => <ol className="nucleus">{ids.map((id, i) => <li key={id} className={i === 0 || i === 3 ? 'pr' : 'ne'}><a href={href(id)}><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol>;
/* 10 باولي: صندوق فلك لكل بند، سهم للنصفية وسهم معاكس للنهائية */
const Boxes: L = ({ ids }) => <><ol className="boxes">{ids.map(id => { const a = val(id, 'mid'), b = val(id, 'fin'); return <li key={id}><a href={href(id)}><svg viewBox="0 0 100 110" aria-hidden="true"><rect x="2" y="2" width="96" height="106" /><path className={a ? 'on' : ''} d="M34 88V24m-10 12l10-12 10 12" /><path className={b ? 'on' : ''} d="M66 24v64m-10-12l10 12 10-12" /></svg><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>; })}</ol><p className="sub">يظهر السهم الصاعد بعد رصد المراجعة النصف سنوية، والهابط بعد النهائية.</p></>;
/* 11 رذرفورد: ثلاثة مسارات عبر صفيحة الذهب */
const Foil: L = ({ ids }) => <div className="foil"><svg viewBox="0 0 900 260" preserveAspectRatio="none" aria-hidden="true"><path className="sheet" d="M450 10v240" vectorEffect="non-scaling-stroke" /><path className="ray r0" d="M890 60H10" vectorEffect="non-scaling-stroke" /><path className="ray r1" d="M890 130H450L10 225" vectorEffect="non-scaling-stroke" /><path className="ray r2" d="M890 200H458L700 250" vectorEffect="non-scaling-stroke" /></svg><ol>{ids.map((id, i) => <li key={id}><a href={href(id)}><small>{['مسار نافذ: ما تقوله النتائج عمومًا', 'مسار منحرف: ما يخالف المتوقع', 'مسار مرتد: ما يعود إلى الطالبة'][i]}</small><h3>{ITEMS[id].t}</h3><Foot id={id} /></a></li>)}</ol></div>;
/* 12 جابر: أنابيب اختبار بألوان الكاشف العام، والتقدير مباشرة من هنا */
const IND = ['#c65b4a', '#d98f3d', '#d9bb4e', '#6fa865', '#2f7f68'];
function Tubes({ ids }: { s: Section; ids: string[] }) {
  useStore(); const [p, set] = useState<Period>('mid');
  return <><div className="hd"><div className="seg" role="group" aria-label="الفترة">{([['mid', 'النصف سنوية'], ['fin', 'النهائية']] as const).map(([k, t]) => <button key={k} aria-pressed={p === k} onClick={() => set(k)}>{t}</button>)}</div><p className="sub">{teacher() ? 'قيّمي من هنا مباشرة، ويرتفع المحلول ويتغير لونه مع التقدير.' : 'يرتفع المحلول ويتغير لونه مع التقدير.'}</p></div>
    <ol className="tubes">{ids.map(id => { const v = val(id, p); return <li key={id}><svg viewBox="0 0 60 170" aria-hidden="true"><defs><clipPath id={'t' + id}><path d="M12 8v128a18 18 0 0 0 36 0V8z" /></clipPath></defs><g clipPath={`url(#t${id})`}><rect className="liq" x="0" y="0" width="60" height="170" style={{ transform: `translateY(${160 - (v || 0) * 29}px)`, fill: v ? IND[v - 1] : 'transparent' }} /></g><path className="gls" d="M6 8h48M12 8v128a18 18 0 0 0 36 0V8" /></svg><a href={href(id)}><h3>{ITEMS[id].t}</h3></a><Rating label={ITEMS[id].t} value={v} on={teacher()} set={x => rate(id, p, x)} /><Status id={id} /></li>; })}</ol></>;
}
export const LOOKS: Record<string, L> = { '02': Groups, '03': Chain, '04': Hex, '05': Orbitals, '06': Levels, '07': Ratios, '08': Tube, '09': Nucleus, '10': Boxes, '11': Foil, '12': Tubes };
