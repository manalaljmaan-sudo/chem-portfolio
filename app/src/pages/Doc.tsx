import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ITEMS } from '../data/structure';
import { ORB } from '../ui/Looks';
import { Scholar, Tile } from '../ui/Tile';
import { DOCS, back, type DocInfo } from '../data/docs';
import { PLANS } from '../data/plans';
import { KINDS, WAITS, type Wait } from '../data/standby';
import { DAYS, DUTY, type Duty } from '../data/duty';
import { WC, WK } from '../data/weekly';
import { DIAG, ENR, EXAMS, HON, LV, NPLAT, NBOARD, NSTEP, NTEST, REM, SKILLS, type Exam } from '../data/results';
import { MORE, type Bk, type Need, type Vark } from '../data/more';
import { STRATS, type Strat } from '../data/strategies';
import { useStore, type Evidence } from '../lib/store';
import { ACCEPT, EvidenceForm, Preview, uploadAll } from '../ui/Editors';
import { evCount, evidence, fold } from '../lib/calc';
import { Icon, Modal, Num, Thumb, calm, teacher } from '../ui/kit';

const D = 'files/duties/', SD = '../strat/';
type Row = ReactNode[];
/* ---- لبنات التقرير ---- */
const Sec = ({ t, children }: { t: string; children: ReactNode }) => <section data-t={t}><h2>{t}</h2>{children}</section>;
const Tb = ({ h, r }: { h: string[]; r: Row[] }) => <div className="dtab"><table><thead><tr>{h.map(x => <th key={x}>{x}</th>)}</tr></thead><tbody>{r.map((x, i) => <tr key={i}>{x.map((c, j) => j ? <td key={j} data-l={h[j]}>{c}</td> : <th key={j} scope="row">{c}</th>)}</tr>)}</tbody></table></div>;
const Nums = ({ l }: { l: [string | number, string, string?][] }) => <dl className="dnum">{l.map(([n, t, s]) => <div key={t}><dd><Num v={n} /></dd><dt>{t}{s && <small>{s}</small>}</dt></div>)}</dl>;
const Src = ({ children }: { children: ReactNode }) => <p className="dsrc">{children}</p>;
function Tabs({ l, label }: { l: [string, ReactNode][]; label: string }) {
  const [k, set] = useState(0), box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (!calm()) gsap.fromTo(box.current, { opacity: .2, y: 8 }, { opacity: 1, y: 0, duration: .28, ease: 'power2.out', clearProps: 'all' }); }, [k]);
  return <><div className="dtabs" role="group" aria-label={label}>{l.map(([t], i) => <button key={t} aria-pressed={k === i} onClick={() => set(i)}>{t}</button>)}</div><div ref={box} aria-live="polite">{l[k][1]}</div></>;
}
const Acc = ({ l }: { l: [string, string, ReactNode?][] }) => <div className="dacc">{l.map(([t, s, more], i) => <details key={t} open={!i}><summary><b>{t}</b><span>{s}</span></summary>{more && <div>{more}</div>}</details>)}</div>;
function Flip({ l }: { l: [string, string][] }) {
  const [on, set] = useState<number[]>([]);
  return <><p className="sub">اضغطي على المفردة ليظهر معناها.</p><div className="dflip">{l.map(([a, b], i) => <button key={a} aria-expanded={on.includes(i)} className={on.includes(i) ? 'on' : ''} onClick={() => set(on.includes(i) ? on.filter(x => x !== i) : [...on, i])}><b>{a}</b><span>{on.includes(i) ? b : 'المعنى'}</span></button>)}</div></>;
}
/* موضع القص في المصغرات الطولية */
const POS: Record<string, string> = { 'cls-card': '50% 72%', 'cls-treats': '50% 88%', 'cls-basket': '50% 90%', 'cls-podcast': '0 62%', 'cls-perfume1': '50% 82%', 'cls-perfume2': '50% 68%', 'st-sheet': '50% 35%', 'st-rust': '60% 12%', 'st-plan': '50% 45%', 'st-goals': '50% 55%', 'read-sheet1': '50% 40%', 'read-slide': '50% 70%', 'cls-ions': '50% 45%', 'read-act1': '45% 50%', 'lab-salt': '45% 40%', 'cls-calc': '70% 45%', 'cls-clay': '50% 45%', 'sb5-dir': '50% 60%', 'cls-kwl1': '80% 45%', 'cls-kwl2': '70% 25%', 'cls-atoms': '50% 60%', 'lab-crystal': '40% 95%', 'book-note': '50% 60%', 'cls-word2': '50% 70%', 'book-1': '20% 50%', 'cls-whoami': '50% 40%', 'cls-hive': '50% 50%', 'cls-word': '50% 50%' };
function Shots({ l, full }: { l: [string, string][]; full?: boolean }) {
  const [k, set] = useState<number | null>(null);
  return <><div className={full ? 'dshots full' : 'dshots'}>{l.map(([f, c], i) => <button key={f} onClick={() => set(i)}><img src={D + f + '.jpg'} alt="" loading="lazy" style={POS[f] && !full ? { objectPosition: POS[f] } : undefined} /><span>{c}</span></button>)}</div>
    {k !== null && <Modal wide title={l[k][1]} close={() => set(null)} foot={l.length > 1 ? <><button className="btn line" onClick={() => set((k + l.length - 1) % l.length)}>السابقة</button><button className="btn line" onClick={() => set((k + 1) % l.length)}>التالية</button></> : undefined}><img className="dbig" src={D + l[k][0] + '.jpg'} alt={l[k][1]} /></Modal>}</>;
}
const Vid = ({ v, t }: { v: string; t: string }) => <figure className="dvid"><video src={D + v + '.mp4'} poster={D + v + '2.jpg'} controls muted playsInline preload="none" /><figcaption>{t}</figcaption></figure>;
const Go = ({ k, children }: { k: string; children: ReactNode }) => <a href={'#r-' + k}>{children}</a>;

/* ---- إحصائية المقررين: مجموع أو كل مقرر وحده ---- */
const STAT: [string, number, number][] = [['واجبات الحصص المصححة', 766, 593], ['الدروس غير المتزامنة', 95, 106], ['الإثراءات', 76, 69], ['الأنشطة الصفية', 57, 54], ['الواجبات', 23, 24], ['الاختبارات', 3, 2]];
function Stats({ skip = [] }: { skip?: string[] }) {
  const [k, set] = useState(0), v = (r: typeof STAT[0]) => k === 0 ? r[1] + r[2] : r[k];
  return <><div className="dtabs" role="group" aria-label="المقرر">{['المقرران معًا', 'الكيمياء 1', 'الكيمياء 3'].map((t, i) => <button key={t} aria-pressed={k === i} onClick={() => set(i)}>{t}</button>)}</div>
    <ul className="dstat">{STAT.filter(r => !skip.includes(r[0])).map(r => <li key={r[0]}><span>{r[0]}</span><b><Num v={v(r)} /></b><i aria-hidden="true"><em className={k === 2 ? 'off' : ''} style={{ flexGrow: r[1] }} /><em className={'b' + (k === 1 ? ' off' : '')} style={{ flexGrow: r[2] }} /></i></li>)}</ul>
    <p className="dkey"><span><i />الكيمياء 1</span><span><i className="b" />الكيمياء 3</span></p><Src>المصدر: صفحة «إحصائياتي» في منصة مدرستي، 19 رجب 1448هـ.</Src></>;
}
const Level = () => <><div className="dsplit" role="img" aria-label="73 مستوى ممتاز، و12 يحتاج متابعة"><i style={{ flexGrow: 73 }}><b>73</b> مستوى ممتاز</i><i className="g" style={{ flexGrow: 12 }}><b>12</b> يحتاج متابعة</i></div><Src>المصدر: لوحة متابعة التفاعل في مدرستي حتى 19 رجب، للفصول الستة. لا تشمل الواجبات التي ما زالت قيد التسليم.</Src></>;

/* ---- الجدول الأسبوعي مرتبط بالفصول ---- */
const CLS: [string, string, number][] = [['الأول الثانوي أ', 'الكيمياء 1', 30], ['الأول الثانوي ب', 'الكيمياء 1', 29], ['الثالث الثانوي أ', 'الكيمياء 3', 22], ['الثالث الثانوي ب', 'الكيمياء 3', 21], ['الثالث المتوسط أ', 'العلوم', 15], ['الثالث المتوسط أ', 'التفكير الناقد', 15]];
const WEEK: [string, Record<number, number>][] = [['الأحد', { 1: 2, 3: 1, 7: 3 }], ['الاثنين', { 2: 2, 4: 3, 7: 0 }], ['الثلاثاء', { 1: 3, 3: 1 }]], HR = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة'];
function Week() {
  const [k, set] = useState<number | null>(null), n = k === null ? 8 : WEEK.reduce((a, [, d]) => a + Object.values(d).filter(x => x === k).length, 0);
  return <><Sec t="الفصول المسندة"><p className="sub">اضغطي على فصل لتظهر حصصه في الجدول.</p><div className="dcls">{CLS.map(([a, b, c], i) => <button key={i} aria-pressed={k === i} onClick={() => set(k === i ? null : i)}><b>{c}</b><span>{a}<small>{b}</small></span></button>)}</div><Src>الرقم هو عدد الطالبات في كل فصل. المصدر: برنامج المعلم الذكي.</Src></Sec>
    <Sec t="نموذج من الجدول الأسبوعي"><div className="dweek"><div className="hd1"><span>اليوم</span>{HR.map(h => <span key={h}>{h}</span>)}</div>{WEEK.map(([d, l]) => <div key={d}><b>{d}</b>{HR.map((h, i) => { const c = l[i + 1]; return c === undefined ? <span key={h} className="no" /> : <span key={h} className={'le' + (k === null || k === c ? '' : ' dim')}><small className="hr">الحصة {h}</small><strong>{CLS[c][1]}</strong>{CLS[c][0].replace(/(^| )ال/g, '$1')}</span>; })}</div>)}</div>
      <p className="dsrc" aria-live="polite">{k === null ? 'الحصص الثماني كلها «تم إعداد الدرس» و«تم رصد الحضور».' : n ? `${CLS[k][0]}: ${n === 1 ? 'حصة واحدة' : n === 2 ? 'حصتان' : n + ' حصص'} في الأيام الظاهرة، والدرس معدّ والحضور مرصود.` : `لا حصص ${CLS[k][1]} في الأيام الظاهرة من هذه اللقطة.`} يعرض الجدول الأيام الظاهرة من أسبوع 4 إلى 8 رجب.</p></Sec></>;
}

/* ---- حلقة درجات المتابعة ---- */
const MARK: [string, number, string][] = [['بحوث ومشروعات وتقارير', 10, 'أربعة أعمال مرصودة في الفترة الأولى.'], ['واجبات', 10, 'ستة واجبات مرصودة في الفترة الأولى.'], ['تطبيقات وأنشطة صفية', 10, 'ستة أنشطة مرصودة في الفترة الأولى.'], ['تقويمات شفهية وتحريرية', 20, 'تقويم مرصود من 20 درجة.'], ['المشاركة والتفاعل', 10, 'رصد متكرر خلال الفترة.']], MC = ['#1f6a55', '#4f927a', '#8fb8a4', '#d8b565', '#0b3b30'];
function Ring() {
  const [k, set] = useState(3); let a = 0; const C = 2 * Math.PI * 70;
  return <div className="dring"><svg viewBox="0 0 200 200" role="img" aria-label="توزيع ستين درجة على خمسة أعمال">{MARK.map(([t, n], i) => { const s = a; a += n; return <circle key={t} cx="100" cy="100" r="70" stroke={MC[i]} strokeWidth={k === i ? 38 : 27} strokeDasharray={`${C * n / 60 - 3} ${C}`} strokeDashoffset={-C * s / 60} transform="rotate(-90 100 100)" onClick={() => set(i)} />; })}<text x="100" y="104">{MARK[k][1]}</text><text x="100" y="126" className="s">من 60</text></svg>
    <ul>{MARK.map(([t, n, d], i) => <li key={t}><button aria-pressed={k === i} onClick={() => set(i)}><i style={{ background: MC[i] }} /><b>{t}</b><span>{n}</span></button>{k === i && <p>{d}</p>}</li>)}</ul></div>;
}

/* ---- خطط التوزيع ---- */
const kind = (l: [string, string][]) => l.length && l.every(x => x[1].startsWith('اختبارات')) ? 'x' : l.length && l.every(x => x[1].includes('مراجعة')) ? 'r' : l.some(x => x[1].startsWith('إجازة')) ? 'h' : '';
function Plans() {
  const [c, setC] = useState(0), [q, setQ] = useState(''), [f, setF] = useState(''), p = PLANS[c], fq = fold(q.trim());
  const l = p.w.map((w, i) => ({ i, d: w[0], l: w[1], k: kind(w[1]) })).filter(w => (!f || (f === 'r' ? w.l.some(x => x[1].includes('مراجعة')) : w.k === f)) && (!fq || w.l.some(x => fold(x[1]).includes(fq))));
  return <Sec t="الخطة الأسبوعية"><div className="dtabs" role="group" aria-label="المقرر">{PLANS.map((x, i) => <button key={x.t} aria-pressed={c === i} onClick={() => setC(i)}>{x.t}</button>)}</div>
    <p className="dplan"><b>{p.t}</b>، {p.g}، {p.n === 2 ? 'حصتان' : p.n + ' حصص'} في الأسبوع</p>
    <div className="dtool"><div className="srch"><Icon n="search" /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="ابحثي عن موضوع" aria-label="بحث في الموضوعات" /></div><div className="chips">{[['', 'الكل'], ['r', 'المراجعة'], ['h', 'الإجازة'], ['x', 'الاختبارات']].map(([v, t]) => <button key={v} aria-pressed={f === v} onClick={() => setF(v)}>{t}</button>)}</div></div>
    {l.length ? <ol className="dwk">{l.map(w => <li key={w.i} className={w.k}><header><b>{w.i + 1}</b><small>{w.d}</small></header>{w.l.length ? <ul>{w.l.map(([n, t], j) => <li key={j} className={fq && fold(t).includes(fq) ? 'hit' : ''}>{n && <b dir="ltr">{n}</b>}<span>{t}</span></li>)}</ul> : <p>لا موضوع مسجل في الخطة.</p>}</li>)}</ol> : <p className="sub">لا موضوع بهذا البحث في مقرر {p.t}. <button className="mini" onClick={() => { setQ(''); setF(''); }}>إظهار الكل</button></p>}
    <Src>الرقم بجانب الموضوع هو رقم الحصة في الأسبوع.</Src></Sec>;
}

/* ---- مقارنة نافس ---- */
const NF: [string, number, number, number, number][] = [['علوم الحياة', 52.9, 88.9, 77.4, 71.5], ['العلوم الفيزيائية والكيميائية', 35.3, 61.1, 42.2, 38.3], ['علم الأرض والفضاء', 58.8, 66.7, 59, 55.9]];
function Nafis() {
  const [k, set] = useState(0), box = useRef<HTMLDivElement>(null), S = [['المدرسة 2024', 1], ['الإدارة 2026', 3], ['المملكة 2026', 4]] as [string, number][];
  useEffect(() => { if (!calm()) { const t = gsap.fromTo(box.current!.querySelectorAll('em'), { scaleX: 0 }, { scaleX: 1, duration: .7, stagger: .05, ease: 'power3.out' }); return () => { t.kill(); }; } }, [k]);
  return <><p className="sub">قارني نتيجة المدرسة في 2026 مع:</p><div className="dtabs" role="group" aria-label="المقارنة مع">{S.map(([t], i) => <button key={t} aria-pressed={k === i} onClick={() => set(i)}>{t}</button>)}</div>
    <div className="dbars" ref={box}>{NF.map(r => { const o = r[S[k][1]] as number; return <div key={r[0]}><h3>{r[0]}</h3>{([['المدرسة 2026', r[2], ''], [S[k][0], o, 'o']] as [string, number, string][]).map(([t, v, c]) => <p key={t}><span>{t}</span><i><em className={c} style={{ width: v + '%' }} /></i><b dir="ltr">{v.toFixed(1)}%</b></p>)}<small>أعلى بـ {(r[2] - o).toFixed(1)} نقطة مئوية</small></div>; })}</div><Src>نسبة الطالبات المجتازات للحد الأدنى للإتقان. المصدر: بطاقتا نافس 2024 و2026.</Src></>;
}

/* ---- حصص الانتظار: الفهرس ثم تقرير لكل حصة ---- */
const docEv = (k: string) => evidence().filter(e => e.doc === k), waitEv = (n: number) => docEv('standby-' + n);
function Extra({ k, item, empty }: { k: string; item: string; empty?: string }) {
  useStore(); const on = teacher(), l = docEv(k), [look, setLook] = useState<Evidence | null>(null), [ed, setEd] = useState('');
  return <>{l.length > 0 ? <ul className="dev">{l.map(e => <li key={e.id}><button onClick={() => setLook(e)}><Thumb e={e} /><span>{e.title}</span></button></li>)}</ul> : !on && empty && <p className="sub">{empty}</p>}
    {on && <div className="dadd"><label className="btn"><Icon n="plus" />إضافة شواهد كاملة<input type="file" multiple accept={ACCEPT} hidden onChange={e => { const f = [...e.target.files || []]; if (f.length) uploadAll(f, item, k); e.target.value = ''; }} /></label><p className="sub">لا حاجة إلى حجب الأسماء هنا. تُحفظ الصور خاصةً، ولا يراها إلا أنتِ ومن ترسلين له الرابط الخاص.</p></div>}
    {look && <Preview e={look} close={() => setLook(null)} edit={on ? () => { setEd(look.id); setLook(null); } : undefined} />}{ed && <EvidenceForm key={ed} id={ed} close={() => setEd('')} />}</>;
}
function Waits() {
  useStore(); const [k, set] = useState(''), l = WAITS.filter(w => !k || w.k === k);
  return <><Sec t="ملخص التقرير"><p>يعرض هذا التقرير بعضًا من حصص الانتظار المسندة إليّ، ولا يشملها كلها. أستثمر هذه الحصص في برامج قصيرة تنفع الطالبات: تدريب على نافس، وتطبيقات في الكيمياء، وبرامج وطنية وثقافية وقيمية.</p><Nums l={[[WAITS.length, 'حصة موثقة هنا', 'من الحصص المسندة'], [new Set(WAITS.map(w => w.c)).size, 'فصول'], [WAITS.reduce((a, w) => a + w.a, 0), 'مجموع الحضور', 'في الحصص الموثقة']]} /></Sec>
    <Sec t="نماذج من الحصص المسندة"><div className="dtabs" role="group" aria-label="نوع البرنامج">{['', ...KINDS].map(x => <button key={x} aria-pressed={k === x} onClick={() => set(x)}>{x || 'الكل'} <small>{x ? WAITS.filter(w => w.k === x).length : WAITS.length}</small></button>)}</div>
      <ol className="groups dgr">{l.map(w => { const e = waitEv(w.n).length; return <li key={w.n}><a href={'#r-standby-' + w.n}>{w.size && <i className="fill" style={{ height: w.a / w.size * 34 + '%' }} />}<span className="z">{w.n}</span><h3>{w.t}</h3><p>{w.c}</p><footer><span>{w.h.replace(' 1448هـ', '')}</span><b>{w.a}{w.size ? ` من ${w.size}` : ' طالبة'}</b>{e > 0 && <span>{evCount(e)}</span>}</footer></a></li>; })}</ol><Src>يرتفع اللون في الخانة بقدر نسبة الحضور، حين يكون عدد طالبات الفصل معروفًا. المصدر: استمارات تفعيل حصص الاحتياط الموقّعة من الطالبات، وهي محفوظة لدى المعلمة.</Src></Sec></>;
}
const WaitBody = ({ w }: { w: Wait }) => <><Sec t="هدف البرنامج"><p>{w.goal}</p>{w.link && <p>{w.link} {w.doc && <Go k={w.doc}>{DOCS.find(d => d.k === w.doc)!.t}</Go>}</p>}</Sec>
  <Sec t="الحضور">{w.size ? <><div className="datt" role="img" aria-label={`${w.a} حاضرة من ${w.size}`}>{Array.from({ length: w.size }, (_, i) => <i key={i} className={i < w.a ? 'on' : ''} />)}</div><p><b>{w.a} من {w.size} طالبة</b>، أي {Math.round(w.a / w.size * 100)}% من الفصل.</p></> : <Nums l={[[w.a, 'طالبة حاضرة']]} />}</Sec>
  <Sec t="شواهد الحصة">{w.ph && <Shots l={w.ph} />}{w.vid && <div className="dvids">{w.vid.map(([v, t]) => <Vid key={v} v={v} t={t} />)}</div>}<Extra k={'standby-' + w.n} item="02-04" empty={w.ph || w.vid ? undefined : 'لم تُضف شواهد لهذه الحصة بعد.'} /></Sec>
  <Sec t="استمارة التفعيل"><Shots l={[['standby-' + w.n, 'بيانات الاستمارة، دون كشف الأسماء']]} /></Sec></>;

/* ---- المناوبة: عشرة إلكترونات على غلافين (2، 8)، ثم تقرير لكل مناوبة ---- */
function Duties() {
  useStore(); const [k, set] = useState(''), l = DUTY.filter(x => !k || x.day === k);
  return <><Sec t="ملخص التقرير"><p>أشارك زميلاتي في المناوبة اليومية بالمدرسة وفق جدولها، بمعلمتين في كل يوم. نرصد في نموذج المناوبة الطالبات المتأخرات والمخالفات، ثم يُسلَّم النموذج إلى الشؤون التعليمية في اليوم التالي.</p><Nums l={[[DUTY.length, 'أيام مناوبة', 'من 14 ربيع الأول إلى 11 رجب'], [0, 'طالبات متأخرات', 'في المناوبات العشر'], [0, 'طالبات مخالفات', 'في المناوبات العشر']]} /></Sec>
    <Sec t="توزيع المناوبات"><div className="datom"><ol aria-label="المناوبات بترتيب تاريخها"><li className="nuc" aria-hidden="true"><b>{l.length}</b><span>{k || 'مناوبات'}</span></li>{DUTY.map(x => { const o = x.n > 2, a = (o ? (x.n - 3) / 8 : (x.n - 1) / 2) * 2 * Math.PI - Math.PI / 2, R = o ? 45 : 27; return <li key={x.n} style={{ left: 50 - R * Math.cos(a) + '%', top: 50 + R * Math.sin(a) + '%' }}><a href={'#r-duty-' + x.n} className={k && k !== x.day ? 'off' : ''} aria-label={`مناوبة ${x.day} ${x.h}`}>{x.n}</a></li>; })}</ol>
      <div><p>كل إلكترون مناوبة، مرتبة بتاريخها على غلافين. اختاري يومًا لتظهر مناوباته، أو اضغطي على الإلكترون لفتح تقريره.</p><div className="ddays" role="group" aria-label="يوم المناوبة">{['', ...DAYS].map(d => { const c = d ? DUTY.filter(x => x.day === d).length : DUTY.length; return <button key={d} aria-pressed={k === d} onClick={() => set(d)}><span>{d || 'كل الأيام'}</span><i aria-hidden="true">{Array.from({ length: c }, (_, i) => <u key={i} />)}</i><b>{c}</b></button>; })}</div></div></div></Sec>
    <Sec t="تقارير المناوبة"><ol className="groups dgr">{l.map(x => { const e = docEv('duty-' + x.n).length; return <li key={x.n}><a href={'#r-duty-' + x.n}><span className="z">{x.n}</span><h3>{x.day}</h3><p>{x.h}</p><footer><span>لا متأخرات ولا مخالفات</span>{e > 0 && <span>{evCount(e)}</span>}</footer></a></li>; })}</ol><Src>المصدر: نماذج «تقرير المناوبة اليومي» الموقّعة والمختومة، وأصولها محفوظة في ملف المناوبة بالمدرسة.</Src></Sec></>;
}
const DutyBody = ({ x }: { x: Duty }) => { const v = 'لا يوجد'; return <><Sec t="ملخص المناوبة"><p>ناوبتُ يوم {x.day} {x.h} 1448هـ مع زميلة من المعلمات، ووقّعنا نموذج المناوبة اليومي. لم تُرصد في هذا اليوم طالبات متأخرات ولا مخالفات.</p></Sec>
  <Sec t="نتيجة الرصد"><ul className="dev2"><li><span>الطالبات المتأخرات</span><b>{v}</b></li><li><span>الطالبات المخالفات</span><b>{v}</b></li></ul></Sec>
  <Sec t="نموذج المناوبة"><Shots l={[['duty-' + x.n, 'تقرير المناوبة اليومي، ' + x.day + ' ' + x.h]]} /><Src>حُجب اسم الزميلة والتوقيعان في الصورة المنشورة.</Src><Extra k={'duty-' + x.n} item="02-06" /></Sec></>; };

/* ---- تحسين النتائج: مستويات طاقة، وكل طالبة إلكترون ينتقل بين الفترتين ---- */
function Levels({ x }: { x: Exam }) {
  const [k, set] = useState(0), box = useRef<HTMLDivElement>(null), [w, setW] = useState(600);
  useLayoutEffect(() => { const e = box.current!, f = () => setW(e.clientWidth), o = new ResizeObserver(f); f(); o.observe(e); return () => o.disconnect(); }, []);
  const use = LV.map((_, i) => i).filter(i => x.p.some(p => p.lv[i]) || i < 2), lab = w < 480 ? 92 : 128, s = 17, per = Math.max(6, Math.floor((w - lab - 46) / s));
  let y = 0; const rows = use.map(i => { const h = Math.max(1, ...x.p.map(p => Math.ceil(p.lv[i] / per))) * s + 20, r = { i, y, h }; y += h; return r; });
  const at = (p: number) => rows.flatMap(r => Array.from({ length: x.p[p].lv[r.i] }, (_, j) => ({ i: r.i, x: lab + (j % per) * s, y: r.y + r.h - 8 - s * (Math.floor(j / per) + 1) }))), pos = x.p.map((_, p) => at(p)), N = Math.max(...pos.map(p => p.length)), off = x.p.map((_, p) => N - pos[p].length);
  return <>{x.p.length > 1 && <div className="dtabs" role="group" aria-label="الفترة">{['الفترة الأولى', 'الفترة الثانية'].map((t, i) => <button key={t} aria-pressed={k === i} onClick={() => set(i)}>{t}</button>)}</div>}
    <div className="dlev" ref={box} style={{ height: y }} role="img" aria-label={use.map(i => `${LV[i]}: ${x.p[k].lv[i]}`).join('، ')}>{rows.map(r => <div key={r.i} className="ln" style={{ top: r.y, height: r.h }}><span>{LV[r.i]}</span><b>{x.p[k].lv[r.i]}</b></div>)}
      {Array.from({ length: N }, (_, j) => { const q = pos[k][j - off[k]], z = q || pos[k][0]; return <i key={j} className={q?.i === 0 ? 'top' : ''} style={{ transform: `translate(${-z.x}px,${z.y}px)`, opacity: q ? 1 : 0, transitionDelay: (N - j) * 7 + 'ms' }} />; })}</div>
    <Src>كل إلكترون طالبة. {x.p.length > 1 ? 'بدّلي الفترة لترَي الانتقال بين المستويات. الحركة توضيحية لأعداد المستويات، لا لطالبة بعينها. ' : ''}{x.range}</Src></>;
}
function ExamView({ x }: { x: Exam }) {
  const [a, b] = x.p;
  return <><p>{x.c}، والدرجة من {x.max}.</p><Levels key={x.k} x={x} /><h3 className="dh3">{b ? 'المؤشرات بين الفترتين' : 'المؤشرات'}</h3>
    <Tb h={b ? ['المؤشر', 'الفترة الأولى', 'الفترة الثانية'] : ['المؤشر', 'القيمة']} r={([['المتوسط', (p: typeof a) => `${p.avg} من ${x.max}`], ['نسبة المتوسط', (p: typeof a) => p.pct + '%'], ...(a.mastery ? [['نسبة الإتقان', (p: typeof a) => p.mastery + '%']] : []), ['الدرجة الكاملة', (p: typeof a) => p.full + ' طالبة'], ['أدنى درجة', (p: typeof a) => p.low], ['الانحراف المعياري', (p: typeof a) => p.sd]] as [string, (p: typeof a) => string][]).map(([t, f]) => b ? [t, f(a), f(b)] : [t, f(a)])} />
    {x.sec && <><h3 className="dh3">المقارنة بين الفصلين</h3><Tb h={['الفصل', 'متوسط الفترة 1', 'متوسط الفترة 2', 'إتقان الفترة 1', 'إتقان الفترة 2']} r={x.sec} /></>}
    <h3 className="dh3">قراءة النتائج</h3><ul className="dul one">{x.read.map(r => <li key={r}>{r}</li>)}</ul></>;
}
const Split = ({ l }: { l: [string, number][] }) => <ul className="dlv">{l.map(([t, n]) => <li key={t}><span>{t}</span><i aria-hidden="true">{Array.from({ length: n }, (_, i) => <u key={i} />)}</i><b>{n}</b></li>)}</ul>;
const Jump = ({ l }: { l: [string, number, number][] }) => <div className="djump">{l.map(([t, a, b]) => { const m = b > 20 ? 100 : 20; return <div key={t}><h3>{t}</h3>{([['الفترة الأولى', a, 'o'], ['الفترة الثانية', b, '']] as [string, number, string][]).map(([p, v, c]) => <p key={p}><span>{p}</span><i><em className={c} style={{ width: v / m * 100 + '%' }} /></i><b>{v}</b></p>)}</div>; })}</div>;

/* ---- الاستراتيجيات: الفهرس ثم تقرير لكل استراتيجية ---- */
/* أربع عائلات بأربعة أفلاك، كما في قسم الاستراتيجيات */
const FAM: [string, string, number[]][] = [['تنظيم المعرفة', 'خرائط وجداول ونماذج بصرية', [1, 9, 12, 13]], ['العمل المشترك', 'حوار وتعاون وتعليم بين الطالبات', [2, 4, 11]], ['التعلم بالتطبيق', 'مشاريع واكتشاف ولعب ونمذجة', [3, 7, 8, 10]], ['التعلم الرقمي', 'مشاهدة وتعلم قبل الحصة', [5, 6]]];
const famOf = (n: number) => FAM.findIndex(f => f[2].includes(n));
const Orb = ({ i }: { i: number }) => <svg className="orb" viewBox="0 0 160 160" aria-hidden="true">{ORB[i][1]}</svg>;
function Strats() {
  const [k, set] = useState(-1), l = STRATS.filter(x => k < 0 || FAM[k][2].includes(x.n)), n = (c: number) => c === 2 ? 'تقريران' : c + ' تقارير';
  return <><Sec t="ملخص التقرير"><p>نوّعتُ استراتيجيات التدريس في الفصل الدراسي الأول بحسب الدرس وحاجات الطالبات. لكل تنفيذ تقرير يعرض خطواته وتقييمه وشواهده.</p><Nums l={[[STRATS.length, 'تقرير تنفيذ'], [new Set(STRATS.map(x => x.t)).size, 'استراتيجية مختلفة'], [new Set(STRATS.map(x => x.s)).size, 'مواد']]} /></Sec>
    <Sec t="عائلات الاستراتيجيات"><p className="sub">أربع عائلات بأربعة أفلاك. اضغطي على فلك لتظهر تقاريره.</p><div className="dorb">{FAM.map(([t, d, ids], i) => <button key={t} aria-pressed={k === i} onClick={() => set(k === i ? -1 : i)}><Orb i={i} /><b dir="ltr">{ORB[i][0]}</b><strong>{t}</strong><span>{d}</span><small>{n(ids.length)}</small></button>)}</div></Sec>
    <Sec t="تقارير التنفيذ">{k >= 0 && <p className="dplan"><b>{FAM[k][0]}</b>، {n(l.length)} <button className="mini" onClick={() => set(-1)}>إظهار الكل</button></p>}
      <ul className="dstr">{l.map(x => <li key={x.n}><a href={'#r-strategies-' + x.n}>{x.ph.length ? <img src={`${D}${SD}${x.n}-${x.n === 3 ? 5 : x.ph.length > 2 ? 2 : 1}.jpg`} alt="" loading="lazy" /> : <span className="ns"><Orb i={famOf(x.n)} /></span>}<i className="ltr" aria-hidden="true">{ORB[famOf(x.n)][0]}</i><span><strong>{x.t}</strong>{x.les}<small>{x.sub}، {x.c}</small><small>{x.h}</small></span></a></li>)}</ul></Sec></>;
}
/* الخطوات إلكترونات على غلاف، والخطوة الحالية في النواة */
function Steps({ l }: { l: [string, string][] }) {
  const [k, set] = useState(0), box = useRef<HTMLDivElement>(null), N = l.length;
  useLayoutEffect(() => { if (!calm()) gsap.fromTo(box.current, { opacity: .2, x: 10 }, { opacity: 1, x: 0, duration: .28, ease: 'power2.out', clearProps: 'all' }); }, [k]);
  return <div className="dshell"><ol>{l.map(([t], i) => { const a = -Math.PI / 2 - i / N * 2 * Math.PI; return <li key={t} style={{ left: 50 + 42 * Math.cos(a) + '%', top: 50 + 42 * Math.sin(a) + '%' }}><button aria-current={k === i ? 'step' : undefined} className={i < k ? 'past' : ''} onClick={() => set(i)} aria-label={`الخطوة ${i + 1}: ${t}`}>{i + 1}</button></li>; })}<li className="nuc" aria-hidden="true"><b>{k + 1}</b><span>من {N}</span></li></ol>
    <div className="dstx"><div ref={box} aria-live="polite"><h3>{l[k][0]}</h3><p>{l[k][1]}</p></div><div className="acts"><button className="btn line" disabled={!k} onClick={() => set(k - 1)}>السابقة</button><button className="btn" disabled={k === N - 1} onClick={() => set(k + 1)}>الخطوة التالية</button></div></div></div>;
}
const StratBody = ({ x }: { x: Strat }) => <><Sec t="فكرة الاستراتيجية"><p>{x.idea}</p></Sec>
  <Sec t="الأهداف"><ul className="dul">{x.goals.map(g => <li key={g}>{g}</li>)}</ul></Sec>
  <Sec t="خطوات التنفيذ"><Steps l={x.steps} /></Sec>
  <Sec t="المجموعات والوسائل"><div className="dgrp"><div><h3>أدوار المجموعة</h3><p className="tags">{x.roles.map(r => <span key={r} className="on">{r}</span>)}</p></div><div><h3>الوسائل</h3><p className="tags">{x.tools.map(r => <span key={r} className="on">{r}</span>)}</p></div><div><h3>توزيع الطالبات</h3><p>{x.mix}{x.a ? `، ${x.a} طالبة` : ''}</p></div></div></Sec>
  <Sec t="تقييم التنفيذ"><ul className="dev2">{x.ev.map(([a, b]) => <li key={a}><span>{a}</span><b>{b}</b></li>)}</ul></Sec>
  <Sec t="التحسين"><Tabs label="التحسين" l={[['الصعوبات', <ul className="dul">{x.dif.map(g => <li key={g}>{g}</li>)}</ul>], ['التعديلات المقترحة', <ul className="dul">{x.fix.map(g => <li key={g}>{g}</li>)}</ul>], ['التوصيات', <ul className="dul">{x.rec.map(g => <li key={g}>{g}</li>)}</ul>]]} /></Sec>
  <Sec t="صور التنفيذ">{x.ph.length > 0 && <Shots l={x.ph.map((c, i) => [`${SD}${x.n}-${i + 1}`, c])} />}{x.vid && <Vid v={x.vid[0]} t={x.vid[1]} />}{x.note && <Src>{x.note}</Src>}<Extra k={'strategies-' + x.n} item="05-02" /></Sec></>;

/* ---- التقارير الفرعية ---- */
interface Sub { side?: ReactNode; n: number; t: string; sub: string; m: [string, string][]; b: ReactNode; all: string; one: [string, string, string]; pdf: string }
const SUBS: Record<string, Sub[]> = {
  standby: WAITS.map(w => ({ n: w.n, t: w.t, sub: `حصة انتظار مسندة إليّ، نموذج ${w.n} من ${WAITS.length}`, m: [['الصف', w.c], ['اليوم والتاريخ', w.day + '، ' + w.h], ['المكان', 'الفصل']], b: <WaitBody w={w} />, all: 'نماذج حصص الانتظار', one: ['الحصة', 'السابقة', 'التالية'], pdf: 'نماذج الحصص في ملف PDF' })),
  duty: DUTY.map(x => ({ n: x.n, t: `مناوبة ${x.day} ${x.h}`, sub: `المناوبة ${x.n} من ${DUTY.length}، الفصل الدراسي الأول 1448هـ`, m: [['اليوم', x.day], ['التاريخ', x.h + ' 1448هـ'], ['فريق المناوبة', 'معلمتان']], b: <DutyBody x={x} />, all: 'كل المناوبات', one: ['المناوبة', 'السابقة', 'التالية'], pdf: 'كل المناوبات في ملف PDF' })),
  strategies: STRATS.map(x => ({ side: <aside className="dfam"><Orb i={famOf(x.n)} /><p><b dir="ltr">{ORB[famOf(x.n)][0]}</b><strong>{FAM[famOf(x.n)][0]}</strong>{FAM[famOf(x.n)][1]}</p></aside>, n: x.n, t: x.t, sub: `${x.sub}، ${x.les}`, m: [['المادة', x.sub], ['الصف', x.c], ['تاريخ التنفيذ', x.h]], b: <StratBody x={x} />, all: 'كل الاستراتيجيات', one: ['التقرير', 'السابق', 'التالي'], pdf: 'كل الاستراتيجيات في ملف PDF' }))
};

/* ---- محتوى التقارير ---- */
const BODY: Record<string, { m: [string, string][]; b: ReactNode }> = {
  lessons: { m: [['الأدوات', 'منصة مدرستي، المعلم الذكي'], ['المواد', 'الكيمياء 1 و3، العلوم، التفكير الناقد'], ['الأسبوع المعروض', '4 إلى 8 رجب 1448هـ']], b: <>
    <Sec t="ملخص التقرير"><p>أُعدّ دروسي في منصة مدرستي قبل تنفيذها، وأرصد الحضور فيها. يعرض التقرير الفصول المسندة إليّ، ونموذجًا من الجدول الأسبوعي، والعناصر التي أكتبها في إعداد الدرس.</p></Sec><Week />
    <Sec t="عناصر إعداد الدرس"><p className="sub">افتحي كل عنصر لتري مثاله من درس البطاريات.</p><Acc l={[['التهيئة', 'مدخل يربط الدرس بحياة الطالبة ويطرح سؤالًا', 'تأملي الأجهزة من حولك، من جهاز التحكم عن بعد إلى هاتفك المحمول. ما الذي يمنحها الطاقة لتعمل؟'], ['الأهداف والمفردات', 'ما ستتقنه الطالبة، ومعاني المصطلحات الجديدة', 'أن تميز الطالبة بين البطاريات الأولية والثانوية، مع مثال لكل نوع.'], ['الاستراتيجيات والوسائل', 'طرائق التدريس المناسبة، والوسائل المستخدمة', 'التعلم التعاوني، والتعلم بالاكتشاف، والعصف الذهني، مع الصور التوضيحية والعروض التقديمية.'], ['مهارات التفكير', 'مهام في المقارنة والتحليل والتمييز', 'قارني بين البطارية القلوية وبطارية الليثيوم من حيث الجهد والكفاءة والاستخدام.'], ['إغلاق الدرس', 'أسئلة تتحقق من تحقق الأهداف', 'اذكري طريقتين لحماية الحديد من التآكل.'], ['تكليفات الحصة', 'إثراء وواجب ونشاط، بمدة محددة', 'واجب (البطاريات): صفحة 153، سؤال 19، من 4 إلى 18 رجب.'], ['تعليمات المعلمة', 'توجيهات تظهر للطالبة في حسابها', 'اربطي مفهوم التآكل بتطبيقات حمايته في حياتك اليومية، مثل هياكل السيارات والجسور.']]} /><p className="dlink"><Go k="batteries">تقرير درس البطاريات كاملًا</Go></p></Sec>
    <Sec t="الشواهد"><Shots l={[['lessons-week', 'الجدول الأسبوعي في منصة مدرستي، 4 إلى 8 رجب'], ['classes', 'الفصول المسندة في برنامج المعلم الذكي']]} /></Sec></> },
  batteries: { m: [['المقرر والوحدة', 'الكيمياء 3، الكيمياء الكهربائية'], ['تاريخ الحصة', '4 رجب 1448هـ'], ['نوع الدرس', 'افتراضي غير متزامن']], b: <>
    <Sec t="ملخص التقرير"><p>يوثّق هذا التقرير إعداد درس البطاريات في مقرر الكيمياء 3 على منصة مدرستي. ينطلق الدرس من أجهزة تستعملها الطالبات كل يوم، ثم يتتبع كيف يولّد التفاعل الكيميائي تيارًا كهربائيًا في البطاريات الأولية والثانوية وخلايا الوقود، وينتهي بتآكل الحديد وطرائق حمايته.</p><Nums l={[[4, 'أهداف'], [5, 'استراتيجيات تدريس'], [7, 'أسئلة لإغلاق الدرس']]} /></Sec>
    <Sec t="أهداف الدرس"><ol className="dol"><li>أن تصف الطالبة تركيب بطارية الخارصين والكربون الجافة وآلية عملها.</li><li>أن تميز الطالبة بين البطاريات الأولية والثانوية، مع مثال لكل نوع.</li><li>أن تشرح الطالبة تركيب خلية الوقود وعملها.</li><li>أن تصف الطالبة عملية تآكل الحديد وطرائق حمايته منه.</li></ol></Sec>
    <Sec t="التهيئة"><blockquote>تأملي الأجهزة من حولك، من جهاز التحكم عن بعد إلى هاتفك المحمول. ما الذي يمنحها الطاقة لتعمل؟ كيف يمكن لتفاعل كيميائي بسيط أن يولد تيارا كهربائيا؟ في هذا الدرس، سنكشف أسرار البطاريات، من أبسط أنواعها إلى أكثرها تطورا، ونفهم كيف تحول الكيمياء إلى كهرباء نستعملها يوميا.</blockquote></Sec>
    <Sec t="مفردات الدرس"><Flip l={[['البطارية', 'خلية جلفانية أو أكثر تحول الطاقة الكيميائية إلى كهربائية.'], ['البطارية الأولية', 'لا يمكن إعادة شحنها، مثل الخلية الجافة.'], ['البطارية الثانوية', 'يمكن إعادة شحنها، مثل بطارية السيارة.'], ['التآكل', 'تلف الفلز نتيجة تفاعل أكسدة واختزال مع بيئته.'], ['خلية الوقود', 'تنتج الكهرباء باستمرار من خلال تزويدها بالوقود من مصدر خارجي.']]} /></Sec>
    <Sec t="خطة التدريس"><Tabs label="خطة التدريس" l={[['الاستراتيجيات', <ul className="dul"><li>التعلم التعاوني</li><li>التعلم الذاتي</li><li>التعلم بالاكتشاف</li><li>العصف الذهني</li><li>الفهم القرائي</li></ul>], ['الوسائل', <ul className="dul"><li>الكتاب والكتب الإلكترونية</li><li>السبورة التقليدية والأقلام</li><li>جهاز الحاسب والعروض التقديمية</li><li>الصور التوضيحية</li><li>الوسائط المتعددة (سمعية - بصرية)</li></ul>], ['مهارات التفكير', <Tb h={['المهارة', 'المهمة']} r={[['المقارنة', 'قارني بين البطارية القلوية وبطارية الليثيوم من حيث الجهد والكفاءة والاستخدام.'], ['التحليل', 'حللي تفاعلات الأكسدة والاختزال التي تحدث عند كل من الأنود والكاثود في بطارية المركم الرصاصي أثناء عملية الشحن والتفريغ.'], ['التمييز', 'ميزي بين مفهوم القطب المضحي والجلفنة كوسيلتين لحماية الحديد من التآكل.']]} />], ['إغلاق الدرس', <><ol className="dol"><li>ما هي المكونات الرئيسية لبطارية الخارصين والكربون الجافة؟</li><li>ما الفرق الجوهري بين البطارية الأولية والبطارية الثانوية؟ أعطي مثالا لكل نوع.</li><li>صفي باختصار كيف تحدث عملية صدأ الحديد.</li><li>ما الذي يميز خلية الوقود عن البطاريات التقليدية؟</li><li>اذكري طريقتين لحماية الحديد من التآكل.</li><li>لماذا تعد بطاريات الليثيوم خيارا ممتازا للأجهزة المحمولة؟</li><li>حددي الأنود والكاثود في بطارية المركم الرصاصي.</li></ol><p><b>تذكرة الخروج:</b> ماذا أتقنت اليوم؟</p></>]]} /></Sec>
    <Sec t="التكليفات"><Tb h={['البيان', 'الواجب', 'النشاط']} r={[['الاسم', 'واجب (البطاريات)', 'نشاط تفاعلي (البطاريات)'], ['المصدر', 'كتاب الطالب', 'ملف خارجي أو رابط'], ['المطلوب', 'صفحة 153، سؤال 19', 'صفحة 153، سؤال 21'], ['المدة', '4 إلى 18 رجب 1448هـ', '4 إلى 18 رجب 1448هـ'], ['التسليم', 'آلي', 'خارج النظام'], ['الدرجة', '1، تُضاف إلى سجل الدرجات', '3، تُضاف إلى سجل الدرجات']]} /><Src>أُضيف إلى الدرس أيضًا «إثراء: البطاريات»، وهو رابط في منصة مدرستي.</Src></Sec>
    <Sec t="تعليمات المعلمة للطالبات"><p>ركزي على فهم المكونات الأساسية لأي خلية جلفانية (الأنود، الكاثود، المحلول الموصل) وكيف تنطبق هذه المكونات على الأنواع المختلفة من البطاريات. قارني بين البطاريات الأولية والثانوية من حيث إمكانية إعادة الشحن. اربطي مفهوم التآكل بتطبيقات حمايته في حياتك اليومية، مثل هياكل السيارات والجسور.</p></Sec>
    <Sec t="ارتباط الدرس بعناصر التقييم"><Tb h={['البند', 'ما يثبته هذا الدرس']} r={[['إعداد ومتابعة الدروس والواجبات', 'درس مكتمل الإعداد، وواجب ونشاط بمدة ودرجة محددتين.'], ['تفعيل استراتيجيات تدريس مناسبة', 'خمس استراتيجيات، منها التعلم بالاكتشاف والفهم القرائي.'], ['دمج مهارات التفكير في التدريس', 'مهام في المقارنة والتحليل والتمييز.'], ['ربط الدرس بالواقع والخبرات الحياتية', 'تهيئة من أجهزة الطالبات، وربط التآكل بهياكل السيارات والجسور.']]} /></Sec>
    <Sec t="الشواهد"><Shots l={[['lesson-plan-1', 'التهيئة ومفردات الدرس'], ['lesson-plan-2', 'الاستراتيجيات والوسائل'], ['lesson-closing', 'مهارات التفكير وإغلاق الدرس'], ['homework', 'الإثراء والواجب'], ['lesson-activity', 'النشاط التفاعلي وتعليمات المعلمة']]} /></Sec></> },
  homework: { m: [['الأداة', 'منصة مدرستي'], ['المقرران', 'الكيمياء 1، الكيمياء 3'], ['تاريخ الإحصائية', '19 رجب 1448هـ']], b: <>
    <Sec t="ملخص التقرير"><p>أضيف الواجبات والأنشطة إلى الدروس في منصة مدرستي بمدة محددة، ثم أصححها وأتابع من لم تسلّم. صُحح خلال الفصل 1359 من واجبات الحصص في مقرري الكيمياء.</p></Sec>
    <Sec t="الإحصائية حسب المقرر"><Stats skip={['الدروس غير المتزامنة']} /></Sec><Sec t="تفاعل الطالبات مع الواجبات في رجب"><Level /></Sec>
    <Sec t="نموذج: تكليفات درس البطاريات"><Tb h={['البيان', 'الواجب', 'النشاط']} r={[['المطلوب', 'صفحة 153، سؤال 19', 'صفحة 153، سؤال 21'], ['المدة', '4 إلى 18 رجب 1448هـ', '4 إلى 18 رجب 1448هـ'], ['الدرجة', '1، تُضاف إلى سجل الدرجات', '3، تُضاف إلى سجل الدرجات']]} /></Sec>
    <Sec t="إجراءات المتابعة"><ol className="dol"><li>أراجع لوحة التفاعل لمعرفة الواجبات المحلولة من المنشورة.</li><li>أتابع الطالبات اللاتي يظهرن في مستوى «يحتاج متابعة».</li><li>أرصد الواجبات في <Go k="registers">سجل المتابعة</Go> ضمن درجات الفترة.</li></ol></Sec>
    <Sec t="الشواهد"><Shots l={[['madrasati-stats', 'إحصائية المقررين في منصة مدرستي'], ['homework', 'إثراء وواجب درس البطاريات'], ['lesson-activity', 'النشاط التفاعلي']]} /></Sec></> },
  registers: { m: [['الأداة', 'برنامج المعلم الذكي'], ['السجلان المعروضان', 'الكيمياء 3، العلوم'], ['الخصوصية', 'دون أسماء أو درجات فردية']], b: <>
    <Sec t="ملخص التقرير"><p>أتابع أداء الطالبات في سجل رقمي لكل فصل، مقسم إلى فترتين. يجمع السجل أعمال الطالبة ومشاركتها وحضورها، فتظهر لي جوانب الضعف مبكرًا.</p></Sec>
    <Sec t="توزيع درجات المتابعة في الكيمياء 3"><p className="sub">اضغطي على أي جزء لتظهر درجته وما رُصد فيه.</p><Ring /><Src>من سجل الثالث الثانوي ب.</Src></Sec>
    <Sec t="ما أرصده في السجلات"><Acc l={[['الكيمياء 3، الفترة الأولى', 'آخر تحديث 28/12/2026م', 'المشروعات والواجبات والأنشطة والتقويمات والمشاركة.'], ['الكيمياء 3، الفترة الثانية', 'آخر تحديث 7/12/2026م', 'تصحيح الكتاب والملاحظات السلوكية ونسبة الحضور والدرجة الكلية.'], ['العلوم، الفترة الأولى', 'آخر تحديث 15/10/2026م', 'المشروعات والتقارير والمشاركة والتفاعل.'], ['تصنيف الطالبات', 'الأسبوع 18', 'نجمات الأسبوع والشهر والفصل حسب مجموع الدرجات.']]} /><Src>السجلات الأصلية بأسماء الطالبات محفوظة في البرنامج.</Src></Sec></> },
  madrasati: { m: [['المواد', 'الكيمياء 1 و3، العلوم، التفكير الناقد'], ['الفصول', 'ستة فصول'], ['تاريخ التقرير', '19 رجب 1448هـ']], b: <>
    <Sec t="ملخص التقرير"><p>يعرض التقرير كيف أفعّل منصة مدرستي في عملي اليومي: إعداد الدروس في الجدول الأسبوعي ورصد الحضور، وإضافة الإثراءات والواجبات والأنشطة إلى الدروس، ثم متابعة تفاعل الطالبات معها، ونشر الخطط الأسبوعية.</p></Sec>
    <Sec t="إحصائية الفصل الدراسي الأول"><Stats /></Sec>
    <Sec t="مجالات التفعيل"><Acc l={[['إعداد الدروس', 'صفحة إدارة الحصص', 'أهداف الدرس وتهيئته ومفرداته واستراتيجياته ووسائله ومهارات التفكير وأسئلة الإغلاق.'], ['رصد الحضور', 'الجدول الأسبوعي', 'حضور حصص الكيمياء 1 والكيمياء 3 مرصود في الأيام الظاهرة من أسبوع 4 إلى 8 رجب.'], ['الإثراءات', 'إثراءات المعلم', 'إثراء مرتبط بموضوع الدرس، مثل «إثراء: البطاريات».'], ['الواجبات', 'واجب (البطاريات)', 'واجب بمدة محددة تظهر للطالبة في حسابها.'], ['الأنشطة المدرسية', 'نشاط تفاعلي (البطاريات)', 'نشاط تفاعلي بمدة محددة، مع تعليمات للطالبات.'], ['التواصل مع الأسرة', 'الرسائل والإشعارات', 'رسائل وإشعارات عن المستوى التحصيلي، وشهادات تفوق.'], ['التكريم', 'منصة التتويج', 'لوحة تصدر للمتفوقات في الواجبات والاختبارات.'], ['الاختبارات', 'إحصائياتي', 'خمسة اختبارات في مقرري الكيمياء خلال الفصل.'], ['لوحات النقاش', '«ناقشي ذلك»', 'لوحة في مقرر العلوم للصف الثالث المتوسط، موضوعها علماء الجدول الدوري، وتقوم على التحدي والتنافس بين الطالبات.'], ['متابعة التفاعل', 'لوحة تفاعل الطالبات', 'متابعة الواجبات المحلولة من المنشورة لكل طالبة في الفصول الستة.']]} /></Sec>
    <Sec t="تفاعل الطالبات مع الواجبات في رجب"><Level /></Sec>
    <Sec t="الخطط الأسبوعية"><p>تُنشر الخطة الأسبوعية إعلانًا على مستوى الفصل. يعرض الجدول آخر ستة أسابيع لفصلي الأول ثانوي أ والثالث ثانوي أ.</p><Tb h={['الأسبوع', 'بداية النشر', 'الحالة']} r={[['18', '20 رجب، 6:15 ص', 'مجدولة'], ['17', '9 رجب، 6:15 ص', 'منشورة'], ['16', '2 رجب، 6:15 ص', 'منشورة'], ['15', '24 جمادى الآخرة، 6:15 ص', 'منشورة'], ['14', '20 جمادى الآخرة، 6:15 ص', 'منشورة'], ['13', '3 جمادى الآخرة، 6:15 ص', 'منشورة']]} /></Sec>
    <Sec t="لوحات النقاش"><p>تأتي لوحة «ناقشي ذلك» امتدادًا لمبادرتي «لوحات النقاش الرقمية لتعزيز الاستيعاب المفاهيمي في العلوم»، التي بدأت من ورقة عمل قدّمتها عام 1445هـ. تناقش الطالبة المفهوم وتحلله، ثم تتلقى تغذية راجعة تصحح فهمها.</p></Sec>
    <Sec t="الخطوات القادمة"><ol className="dol"><li>متابعة الطالبات الاثنتي عشرة اللاتي يحتجن إلى متابعة في الواجبات.</li><li>إشعار أولياء أمورهن عبر المنصة عند تكرار عدم التسليم.</li></ol></Sec>
    <Sec t="الشواهد"><Shots l={[['madrasati-stats', 'إحصائية المقررات في الفصل الأول'], ['lessons-week', 'الجدول الأسبوعي للدروس، 4 إلى 8 رجب'], ['lesson-closing', 'الاستراتيجيات ومهارات التفكير والإغلاق'], ['homework', 'الإثراء والواجب'], ['lesson-activity', 'النشاط التفاعلي وتعليمات المعلمة']]} /></Sec></> },
  standby: { m: [['البند', 'حصص الانتظار'], ['مكان التنفيذ', 'الفصول الدراسية'], ['المدة', '21 ربيع الأول إلى 5 جمادى الآخرة']], b: <Waits /> },
  duty: { m: [['البند', 'المناوبة المدرسية'], ['النموذج', 'تقرير المناوبة اليومي'], ['المدة', '14 ربيع الأول إلى 11 رجب']], b: <Duties /> },
  activity: { m: [['الصف', 'الثالث الثانوي أ'], ['يوم التنفيذ', 'الاثنين'], ['المدة', 'الأسبوع 2 إلى 16']], b: <>
    <Sec t="ملخص التقرير"><p>نفّذتُ مع طالبات الثالث الثانوي أ ثلاثة برامج نشاط في مجالي المواطنة والحياة والنشاط الكشفي، بمجموع 17 حصة.</p><Nums l={[[3, 'برامج منفذة'], [17, 'حصة نشاط'], [22, 'طالبة مشاركة']]} /></Sec>
    <Sec t="البرامج المنفذة"><Tabs label="البرنامج" l={[['نموذج الأمم المتحدة (MUN)', <><p className="dplan"><b>المواطنة والحياة</b>، 10 حصص، من 3 ربيع الآخر إلى 5 رجب</p><p>حاكت الطالبات عمل الجمعية العامة للأمم المتحدة، ومثّلت كل طالبة دولة تناقش باسمها قضية «الاستخدام المسؤول للذكاء الاصطناعي في التعليم والتنمية المستدامة». أعددتُ للبرنامج جوازًا دبلوماسيًا وأوراق عمل لكل مرحلة.</p><ol className="dsteps"><li>التعريف بالأمم المتحدة واللجنة ودور المندوبة</li><li>البحث وإعداد ملف الدولة وموجز سياستها</li><li>كتابة ورقة الموقف وإلقاء الخطاب الافتتاحي</li><li>التدرب على الإجراءات البرلمانية وبناء التحالفات</li><li>صياغة مشروع القرار والمؤتمر التجريبي، ثم المؤتمر الختامي</li></ol></>],
      ['اليوم العالمي للتسامح', <><p className="dplan"><b>المواطنة والحياة</b>، حصة واحدة، 6 جمادى الآخرة</p><p>أنتجت الطالبات حلقة بودكاست بعنوان «حين نختلف… كيف نبقي على الود؟» في ثلاثة محاور: مفهوم التسامح وحدوده، وفن الاختلاف وحفظ الود، والتسامح في وسائل التواصل الاجتماعي. توزعت الطالبات على ثلاثة فرق، لكل محور فريق.</p><Tb h={['العنصر', 'التفاصيل']} r={[['القيم المعززة', 'الانتماء الوطني، والتسامح، والانضباط، والعزيمة، والتعاون، والأمانة'], ['التقويم', 'بطاقة تقييم الحلقة وبطاقة ملاحظة المشاركة، وعُبئت 12 بطاقة'], ['النتيجة', '33 من 33 في بطاقة تقييم الحلقة'], ['نقطة القوة', 'حوار منظم بلغة بسيطة وأمثلة قريبة من حياة الطالبات']]} /></>],
      ['مجتمعي وبيئتي مسؤوليتي', <p className="dplan"><b>النشاط الكشفي</b>، 6 حصص، من 17 ربيع الأول إلى 14 جمادى الأولى</p>]]} /></Sec>
    <Sec t="التحديات والمقترحات"><Tb h={['التحدي', 'المقترح']} r={[['ضيق وقت النشاط مقارنة بالإعداد والتنفيذ والتقييم', 'تدريب الفريق مسبقًا وتجربة أدوات التسجيل قبل يوم التنفيذ'], ['تفاوت ثقة الطالبات أمام الميكروفون', 'تكرار النشاط بفرق جديدة لتوسيع المشاركة'], ['الضوضاء وصدى المكان أثناء التسجيل', 'اختيار مكان هادئ قليل الصدى']]} /><Src>المصدر: تقرير تنفيذ النشاط ودفتر برنامج MUN في ملفات المعلمة.</Src></Sec></> },
  curriculum: { m: [['عدد المقررات', 'أربعة مقررات'], ['الصفوف', 'الثالث المتوسط، الأول والثالث الثانوي'], ['المدة', '19 أسبوعًا']], b: <>
    <Sec t="ملخص التقرير"><p>أعددتُ خطة توزيع لكل مقرر أدرّسه في الفصل الدراسي الأول. تربط الخطة كل حصة بموضوعها وتاريخها، من 10 ربيع الأول إلى اختبارات نهاية الفترة في الأسبوع التاسع عشر، وتراعي إجازة اليوم الوطني وحصص المراجعة.</p></Sec><Plans /></> },
  parents: { m: [['قناة التواصل', 'منصة مدرستي'], ['الفئة المستهدفة', 'أولياء أمور طالباتي'], ['المدة', '7 جمادى الأولى إلى 14 رجب']], b: <>
    <Sec t="ملخص التقرير"><p>أراسل أولياء الأمور عبر صفحة «التواصل المجتمعي» في منصة مدرستي. أرسل تنبيهًا حين يحتاج مستوى الطالبة إلى دعم، وشهادة تفوق حين تتميز، وأتابع ردود الأسر.</p><Nums l={[[4, 'رسائل تنبيه في الكيمياء', 'إلى ستة مستلمين'], [32, 'طالبة لشهادات التفوق', '18 من الأول الثانوي أ، و14 من الثالث الثانوي أ'], [3, 'مواد', 'الكيمياء 1 و3، والعلوم']]} /></Sec>
    <Sec t="خطوات التواصل عند انخفاض المستوى"><Steps l={[['رصد المستوى', 'أراجع درجة الطالبة في اختبار الفترة، وأحدد من تحتاج إلى دعم.'], ['مراسلة ولي الأمر', 'أرسل رسالة توضح أن الطالبة لم تحقق المستوى المأمول في المادة.'], ['دعوة الأسرة إلى الدعم', 'أدعو الأسرة إلى متابعة المستوى، والحث على مراجعة الدروس والاستعداد للاختبارات القادمة.'], ['متابعة الردود', 'أتابع الرسائل الواردة من أولياء الأمور في المنصة.']]} /></Sec>
    <Sec t="الرسائل المرسلة"><Tabs label="نوع الرسالة" l={[['تنبيه بالمستوى', <><p>أرسلتُ رسائل «تنبيه بشأن المستوى التحصيلي» في 7 جمادى الأولى 1448هـ: أربع رسائل في الكيمياء إلى ستة مستلمين، ورسالة في العلوم إلى مستلمين اثنين.</p><Shots full l={[['msg-chem', 'الرسائل الصادرة في مادة الكيمياء'], ['msg-science', 'نص رسالة التنبيه في مادة العلوم']]} /></>],
      ['شهادات التفوق', <><p>أرسلتُ شهادات التفوق في اليوم نفسه لطالبات المتوسطة والثانوية، ومنها 18 شهادة للأول الثانوي أ و14 شهادة للثالث الثانوي أ.</p><Shots full l={[['msg-cert', 'رسائل «شهادة تفوق» الصادرة، المرحلة المتوسطة'], ['msg-certform', 'إرسال الشهادات للفصل']]} /></>],
      ['ردود الأسر', <><p>وصلت ردود شكر من أولياء أمور في 17 جمادى الأولى و14 رجب.</p><Shots full l={[['msg-reply', 'رد ولي أمر على شهادة التفوق، 17 جمادى الأولى']]} /></>]]} /></Sec>
    <Sec t="الشواهد الكاملة"><p className="sub">إشعارات المستوى في <Go k="levels">تقرير إشعارات مستويات الطالبات</Go>، والخطط في <Go k="weekly">تقرير الخطة الأسبوعية</Go>.</p><Extra k="parents" item="04-01" /></Sec></> },
  levels: { m: [['الأداة', 'سجلات المتابعة اليومية، منصة مدرستي'], ['المواد', 'الكيمياء 1، الكيمياء 3، العلوم'], ['تاريخ الإرسال', '7 جمادى الأولى 1448هـ']], b: <>
    <Sec t="ملخص التقرير"><p>بعد اختبار الفترة أرسلتُ إشعارات من سجل المتابعة اليومية بحسب مستوى الطالبة: تهنئة لمن حصلت على الدرجة الكاملة، وإشعار لولي الأمر حين يحتاج المستوى إلى متابعة.</p><Nums l={[[3, 'مواد'], [2, 'من أنواع الإشعارات', 'تهنئة، ومتابعة'], ['20/20', 'درجة إشعارات التهنئة', 'في الكيمياء 1 و3']]} /></Sec>
    <Sec t="الإشعارات المرسلة"><Tabs label="نوع الإشعار" l={[['تهنئة بالتفوق', <><p>تهنئة لكل طالبة حصلت على الدرجة الكاملة في اختبار الفترة، تقديرًا لاجتهادها.</p><blockquote>أبارك لطالباتي المتميزات حصولهن على الدرجة الكاملة 20/20 في اختبار الفترة، تقديرًا لاجتهادكنّ وحرصكنّ على التفوق والتميز. فخورون بإنجازكنّ، ومزيدًا من التألق والنجاح في مسيرتكنّ العلمية.</blockquote><Shots full l={[['note-chem1', 'نص إشعار التهنئة، الكيمياء 1'], ['note-chem3', 'نص إشعار التهنئة، الكيمياء 3']]} /></>],
      ['متابعة المستوى', <><p>إشعار لولي الأمر بأن ابنته لم تحقق المستوى المأمول، ودعوة إلى متابعتها وحثها على المراجعة. وفي الكيمياء 1 يذكر الإشعار الفردي درجة الطالبة لأسرتها.</p><blockquote>نود إشعاركم بأن ابنتكم لم تحقق المستوى المأمول في اختبار الفترة لمادة العلوم. نأمل منكم متابعة مستواها الدراسي، وحثّها على مراجعة الدروس والاستعداد للاختبارات القادمة، مع التأكيد على أهمية التعاون بين المنزل والمدرسة لتحقيق التحسن المنشود.</blockquote><Shots full l={[['note-science', 'نص إشعار ولي الأمر، العلوم'], ['note-sent', 'تأكيد المنصة نجاح الإرسال']]} /></>]]} /></Sec>
    <Sec t="من الاختبار إلى الأسرة"><Steps l={[['اختبار الفترة', 'تصحيح الاختبار ورصد الدرجات.'], ['تصنيف المستويات', 'تحديد الطالبات المتفوقات، ومن يحتجن إلى متابعة.'], ['إرسال الإشعار', 'اختيار النص المناسب للمستوى، وإرساله من سجل المتابعة اليومية.'], ['المتابعة مع الأسرة', 'مراسلة أولياء الأمور، ومتابعة المستوى قبل الاختبارات القادمة.']]} /></Sec>
    <Sec t="الشواهد الكاملة"><Src>تعرض الصور نص الإشعارات، وأسماء الطالبات محفوظة في سجل المنصة لدى المعلمة.</Src><Extra k="levels" item="04-02" /></Sec></> },
  meeting: { m: [['مقدمة اللقاء', 'منال جمعان الزهراني'], ['الموعد', 'الأحد 16 شعبان 1448هـ، 5:15 مساءً'], ['المنصة', 'لقاءات منصة مدرستي']], b: <>
    <Sec t="عن اللقاء"><p>جدولتُ في منصة مدرستي لقاءً لأولياء الأمور بعنوان «شراكة الأسرة والمدرسة.. نحو استعداد متميز لاختبارات نافس». يهدف اللقاء إلى تعريف الأسرة بالاختبار ودورها في استعداد ابنتها له.</p><p>يُعقد اللقاء يوم الأحد 16 شعبان 1448هـ، الموافق 24 يناير 2027م، الساعة 5:15 مساءً.</p></Sec>
    <Sec t="محاور مقترحة"><Acc l={[['ما اختبار نافس؟', 'تعريف مختصر بالاختبار وأهميته', 'اختبارات وطنية تقيس نواتج تعلم الطالبات، ومنها العلوم في الصف الثالث المتوسط.'], ['أين وصلنا؟', 'نتائج المدرسة في العلوم', <>عرض نتائج نافس السابقة في العلوم، وتفصيلها في <Go k="initiative">تقرير المبادرات المدرسية</Go>.</>], ['كيف نستعد في المدرسة؟', 'التدريب والمتابعة', 'التدريب في أول الحصة، واختبارات محاكية، ومنصة نافس العلوم للتدريب.'], ['ما دور الأسرة؟', 'متابعة في المنزل', 'تنظيم وقت المذاكرة، والتشجيع على التدريب، ومتابعة إشعارات المعلمة في منصة مدرستي.'], ['أسئلة أولياء الأمور', 'حوار مفتوح', 'الاستماع إلى ملاحظات الأسر والإجابة عن أسئلتها.']]} /></Sec>
    <Sec t="نتائج اللقاء"><p>يُستكمل هذا الجزء بعد عقد اللقاء: عدد الحضور، وأبرز الأسئلة، والتوصيات.</p></Sec>
    <Sec t="الشواهد"><Shots full l={[['meeting-nafis', 'اللقاء المجدول في منصة مدرستي']]} /><Extra k="meeting" item="04-03" /></Sec></> },
  weekly: { m: [['طريقة النشر', 'إعلان على مستوى الفصل، منصة مدرستي'], ['الفصول', 'الثالث المتوسط، الأول الثانوي أ، الثالث الثانوي أ'], ['المدة', 'الأسبوع 1 إلى 17']], b: <>
    <Sec t="ملخص التقرير"><p>أنشر الخطة الأسبوعية لكل فصل في منصة مدرستي، لتعرف الطالبة وأسرتها ما سيُدرس في الأسبوع، وتتابع الأسرة المذاكرة في المنزل. تُنشر الخطة الساعة 6:15 صباحًا.</p><Nums l={[[WC.reduce((a, [k]) => a + WK.filter(w => w[k]).length, 0), 'خطة أسبوعية موثقة'], [WC.length, 'فصول'], [WK.length, 'أسبوعًا دراسيًا']]} /></Sec>
    <Sec t="مواعيد النشر"><Tabs label="الفصل" l={WC.map(([k, t]) => [t, <ol className="dwks">{WK.filter(w => w[k]).map(w => <li key={w.n}><b>{w.n}</b><span>{w[k]}</span></li>)}</ol>])} /><Src>الرقم الكبير هو رقم الأسبوع الدراسي، وتحته تاريخ بداية النشر عام 1448هـ.</Src></Sec>
    <Sec t="إعلانات المنصة"><Tabs label="شواهد الفصل" l={[['الثالث المتوسط', <Shots l={[['wk-m3-a', 'الأسابيع 1 إلى 7'], ['wk-m3-b', 'الأسابيع 8 إلى 13']]} />], ['الأول الثانوي أ', <Shots l={[['wk-s1-a', 'الأسابيع 2 إلى 8'], ['wk-s1-b', 'الأسابيع 7 إلى 13'], ['weekly-plans', 'الأسبوعان 17 و18']]} />], ['الثالث الثانوي أ', <Shots l={[['wk-s3-a', 'الأسابيع 2 إلى 6'], ['wk-s3-b', 'الأسابيع 7 إلى 13']]} />]]} /></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="weekly" item="04-05" empty="لا توجد شواهد إضافية." /></Sec></> },
  cards: { m: [['الأداة', 'بوابة الطالب في برنامج المعلم الذكي'], ['الفصول', 'الثالث المتوسط أ، والأول الثانوي ب'], ['المواد', 'العلوم، والكيمياء 1']], b: <>
    <Sec t="ملخص التقرير"><p>أعددتُ لطالباتي بطاقة متابعة تُلصق على غلاف الكتاب المدرسي. تحمل البطاقة باركودًا ورمز دخول خاصًا بالطالبة، يفتحان صفحتها في بوابة الطالب. وبوجودها على الكتاب تصل الأسرة إلى متابعة ابنتها من المنزل في أي وقت.</p></Sec>
    <Sec t="كيف تُستخدم البطاقة"><Steps l={[['البطاقة على الكتاب', 'تُلصق البطاقة على غلاف كتاب المادة، فتبقى مع الطالبة في المدرسة والمنزل.'], ['مسح الباركود', 'تمسح الطالبة أو ولي أمرها الباركود بكاميرا الجوال.'], ['إدخال رمز الدخول', 'يُدخل رمز الطالبة مرة واحدة فقط.'], ['الاطلاع على المتابعة', 'تُفتح صفحة الطالبة في بوابة الطالب.']]} /></Sec>
    <Sec t="محتوى البطاقة"><Tb h={['العنصر', 'فائدته']} r={[['اسم الطالبة وصفها', 'بطاقة مستقلة لكل طالبة'], ['المدرسة والمعلمة', 'تعرف الأسرة مصدر البطاقة'], ['الباركود', 'وصول مباشر دون كتابة رابط'], ['رمز الدخول', 'يفتح صفحة الطالبة وحدها، فتبقى بياناتها خاصة بها']]} /></Sec>
    <Sec t="بطاقة «طالبة متميزة»"><p>أضع على كتاب الطالبة المتميزة بطاقة تشجيع بجانب بطاقة المتابعة، عبارتها «كل يوم إنجاز جديد». فترى الأسرة تميز ابنتها على كتابها.</p></Sec>
    <Sec t="الشواهد"><Shots l={[['card-science', 'بطاقات المتابعة على كتب العلوم، الثالث المتوسط أ'], ['card-chem1', 'بطاقة المتابعة على كتاب الكيمياء 1، الأول الثانوي ب'], ['card-star', 'بطاقة «طالبة متميزة» مع بطاقة المتابعة']]} /><Src>حُجبت أسماء الطالبات والباركود ورموز الدخول في الصور المنشورة. ترتبط البطاقات بسجلات المتابعة، وتفصيلها في <Go k="registers">تقرير سجلات المتابعة</Go>.</Src><Extra k="cards" item="04-06" /></Sec></> },
  diagnostic: { m: [['التوقيت', 'قبل تدريس المقررات'], ['الاختبارات', 'أربعة'], ['المواد', 'العلوم، الكيمياء 1 و3، التفكير الناقد']], b: <>
    <Sec t="ملخص التقرير"><p>بدأتُ الفصل باختبارات تشخيصية تقيس ما لدى الطالبات من معرفة سابقة قبل تدريس المقرر. كشفت الاختبارات الموضوعات التي تحتاج إلى مراجعة، والطالبات اللاتي يحتجن إلى متابعة من البداية.</p><Nums l={DIAG.map(d => [d.pct + '%', 'متوسط ' + d.t, d.c] as [string, string, string])} /></Sec>
    <Sec t="نتائج كل اختبار"><Tabs label="الاختبار" l={DIAG.map(d => [d.t, <><p>{d.about}</p><p className="dplan"><b>{d.avg}</b>، {d.n}</p><h3 className="dh3">توزيع المستويات</h3><Split l={d.lv} />{d.q.length > 0 && <><h3 className="dh3">أضعف الموضوعات</h3><div className="dqs">{d.q.map(([t, v]) => <p key={t}><span>{t}</span><i><em style={{ width: v + '%' }} /></i><b dir="ltr">{v}%</b></p>)}</div><Src>النسبة هي نسبة الإجابات الصحيحة عن السؤال.</Src></>}{d.strong && <><h3 className="dh3">نقاط القوة</h3><ul className="dul">{d.strong.map(s => <li key={s}>{s}</li>)}</ul></>}<p className="dsrc">{d.note}</p></>])} /></Sec>
    <Sec t="التوصيات"><ul className="dul one"><li>حصة مراجعة مركزة لأضعف الموضوعات قبل البدء بالوحدة.</li><li>متابعة فردية للطالبات في المستويات الدنيا بخطة دعم قصيرة.</li><li>الانتقال السريع في الموضوعات التي أظهرت الطالبات تمكنًا منها.</li><li>اختبار تشخيصي مصغر بعد الوحدة للتأكد من معالجة الفجوات.</li></ul><p className="sub">نتائج الطالبات بعد التدريس في <Go k="results">تقرير تحليل النتائج</Go>.</p></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="diagnostic" item="06-01" empty="لا توجد شواهد إضافية." /></Sec></> },
  skills: { m: [['مصدر التحديد', 'تحليل الاختبارات سؤالًا سؤالًا'], ['المواد', 'أربع'], ['ما يليه', 'الخطة العلاجية']], b: <>
    <Sec t="ملخص التقرير"><p>أحلل إجابات الطالبات بحسب المهارة التي يقيسها كل سؤال، فأعرف ما أُتقن وما لم يُتقن. ثم أختار لكل مهارة نشاطًا علاجيًا يناسبها.</p></Sec>
    <Sec t="المهارات في كل مادة"><Tabs label="المادة" l={SKILLS.map(([t, s, l]) => [t, <><p>{s}</p><Tb h={['المهارة', 'مستوى الإتقان عند التشخيص', 'النشاط العلاجي']} r={l} /></>])} /></Sec>
    <Sec t="من المهارة إلى العلاج"><Steps l={[['تحليل الأسئلة', 'ربط كل سؤال بالمهارة التي يقيسها، وحساب نسبة إتقانها.'], ['حصر المهارات', 'تحديد المهارات غير المتقنة، ومن تحتاج إليها من الطالبات.'], ['اختيار النشاط', 'نشاط علاجي وأداة تقويم لكل مهارة.'], ['إعادة القياس', 'اختبار قصير بعد العلاج، ثم مقارنة نتائج الفترتين.']]} /><p className="sub">خطوات العلاج ونتائجه في <Go k="remedial">تقرير الخطط العلاجية</Go>.</p></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="skills" item="06-02" empty="لا توجد شواهد إضافية." /></Sec></> },
  remedial: { m: [['المواد', 'الكيمياء 1، الكيمياء 3، العلوم'], ['الأساس', 'نتائج اختبار الفترة الأولى'], ['القياس', 'اختبار الفترة الثانية']], b: <>
    <Sec t="ملخص التقرير"><p>وضعتُ بعد اختبار الفترة الأولى خطة علاجية في كل مادة ظهر فيها احتياج، وصنّفتُ الطالبات بحسب درجة الدعم الذي يحتجن إليه. ثم قستُ أثر الخطط باختبار الفترة الثانية.</p><Nums l={[[27, 'طالبة في الخطط العلاجية', '13 في الكيمياء 1، و12 في الكيمياء 3، و2 في العلوم'], [26, 'عند حد الإتقان أو فوقه', 'في اختبار الفترة الثانية'], ['18.54', 'متوسط طالبات الكيمياء 1', 'من 20، وكان 12.54 في الفترة الأولى']]} /></Sec>
    <Sec t="الخطط وأثرها"><Tabs label="المادة" l={REM.map(r => [r.t, <><p className="dplan"><b>{r.who}</b>، {r.time}</p><Jump l={r.jump} /><p>{r.res}</p><h3 className="dh3">مراحل الخطة</h3><Steps key={r.t} l={r.steps} /><h3 className="dh3">أساليب العلاج</h3><ul className="dul one">{r.act.map(a => <li key={a}>{a}</li>)}</ul><Src>{r.next}</Src></>])} /></Sec>
    <Sec t="المتابعة مع الأسرة"><p>أشعرتُ أولياء أمور الطالبات المستهدفات عبر منصة مدرستي في 7 جمادى الأولى. <Go k="levels">تقرير إشعارات مستويات الطالبات</Go></p></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="remedial" item="06-03" empty="لا توجد شواهد إضافية." /></Sec></> },
  enrich: { m: [['المواد', 'أربع'], ['الأساس', 'نتائج اختبارات الفترات'], ['الفئة', 'الطالبات المتفوقات']], b: <>
    <Sec t="ملخص التقرير"><p>حين تتقن الطالبة المحتوى تحتاج إلى تحدٍّ أعلى منه. تنقل الخطط الإثرائية المتفوقات إلى حل مسائل مركبة، وتصميم تجارب، وبحوث قصيرة، وقيادة مجموعات من زميلاتهن.</p></Sec>
    <Sec t="خطة كل مادة"><Tabs label="المادة" l={ENR.map(e => [e.t, <><p className="dplan"><b>{e.who}</b></p><p>{e.goal}</p><h3 className="dh3">الأنشطة</h3><Tb h={['النشاط', 'وصفه']} r={e.act} /><p className="dsrc">أدوات التقويم: {e.test}</p></>])} /></Sec>
    <Sec t="تعلم الأقران"><p>تجمع الخطتان الإثرائية والعلاجية بين الطالبات: تقود المتفوقة مجموعة صغيرة من زميلاتها في حل المسائل، فتتعمق معرفتها وتستفيد زميلاتها. <Go k="remedial">تقرير الخطط العلاجية</Go></p></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="enrich" item="06-04" empty="لا توجد شواهد إضافية." /></Sec></> },
  results: { m: [['الاختبارات', 'الفترة الأولى والثانية'], ['المواد', 'أربع'], ['الطالبات', '115 طالبة']], b: <>
    <Sec t="ملخص التقرير"><p>يحلل هذا التقرير نتائج اختبارات الفترات في موادي الأربع، ويقارن بين الفترتين لقياس أثر الخطط العلاجية والإثرائية. ارتفع المتوسط ونسبة الإتقان في المواد الثلاث التي اختُبرت في الفترتين.</p><Nums l={EXAMS.filter(x => x.p[1]).map(x => [x.p[1].mastery + '%', 'إتقان ' + x.t, 'الفترة الثانية، وكانت ' + x.p[0].mastery + '% في الأولى'] as [string, string, string])} /></Sec>
    <Sec t="نتائج كل مادة"><Tabs label="المادة" l={EXAMS.map(x => [x.t, <ExamView key={x.k} x={x} />])} /></Sec>
    <Sec t="القرارات المبنية على النتائج"><Tb h={['ما أظهرته النتائج', 'القرار', 'التفصيل']} r={[['طالبات دون حد الإتقان', 'خطة علاجية بمجموعات بحسب الاحتياج', <Go k="remedial">الخطط العلاجية</Go>], ['مهارات لم تُتقن', 'نشاط علاجي وأداة تقويم لكل مهارة', <Go k="skills">المهارات المفقودة</Go>], ['نسبة عالية من الدرجات الكاملة', 'إثراء ورفع مستوى التحدي في الاختبارات القادمة', <Go k="enrich">الخطط الإثرائية</Go>], ['تقدم ملحوظ وتميز مستمر', 'تكريم وإشعار للأسرة', <Go k="honor">التحفيز والتكريم</Go>]]} /></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="results" item="06-07" empty="لا توجد شواهد إضافية." /></Sec></> },
  honor: { m: [['المادة', 'الكيمياء 3، والكيمياء 1'], ['الأساس', 'نتائج الفترتين'], ['الأسلوب', 'شهادات وإشعارات وتعزيز يومي']], b: <>
    <Sec t="ملخص التقرير"><p>أكرّم المتفوقة ومن تقدمت على حد سواء، لتثق كل طالبة بأن جهدها ملحوظ. تجمع خطة التحفيز بين الشهادات، وإشعار الأسرة، والتعزيز اليومي في سجل المتابعة.</p><Nums l={[[32, 'طالبة لشهادات التفوق', 'أُرسلت عبر مدرستي في 7 جمادى الأولى'], [22, 'تميز مستمر', 'الدرجة الكاملة في الفترتين، الكيمياء 3'], [12, 'تقدم ملحوظ', 'انتقلن إلى الإتقان، الكيمياء 3']]} /></Sec>
    <Sec t="فئات التكريم في الكيمياء 3"><Acc l={HON} /><Src>فئات خطة التكريم للفترة الثانية.</Src></Sec>
    <Sec t="أساليب التحفيز"><Tabs label="الأسلوب" l={[['شهادات الشكر', <ul className="dul one"><li>شهادات للحاصلات على الدرجة الكاملة.</li><li>تكريم المتميزات في المشاركة والانضباط.</li><li>إبراز أسماء المتميزات داخل الصف.</li></ul>], ['إشعار الأسرة', <><ul className="dul one"><li>رسالة إيجابية لولي الأمر عند تميز الطالبة.</li><li>إشعار عند تحسن مستواها تحسنًا ملحوظًا.</li></ul><p><Go k="levels">تقرير إشعارات مستويات الطالبات</Go></p></>], ['التعزيز اليومي', <ul className="dul one"><li>أيقونات تحفيزية في خانة المشاركة والتفاعل.</li><li>رموز مميزة للأكثر تفاعلًا.</li><li>بطاقة «طالبة متميزة» على غلاف الكتاب.</li></ul>]]} /></Sec>
    <Sec t="الشواهد"><Shots l={[['card-star', 'بطاقة «طالبة متميزة» على غلاف الكتاب'], ['msg-cert', 'رسائل شهادات التفوق في مدرستي']]} /><Extra k="honor" item="06-08" /></Sec></> },
  nafis: { m: [['المادة', 'العلوم'], ['الصف', 'الثالث المتوسط'], ['المدة', 'من الفصل الأول 1446هـ، ومستمرة']], b: <>
    <Sec t="ملخص التقرير"><p>انخفضت نتيجة العلوم في نافس 2024، فبنيتُ خطة تحسين على تحليل بطاقة المدرسة. في نافس 2026 ارتفعت نسبة الإتقان في مجالات العلوم الثلاثة، وتجاوزت كلها متوسط الإدارة والمملكة. وتستمر الخطة هذا العام في دورتها الثالثة.</p><Nums l={[['88.9%', 'علوم الحياة', 'نافس 2026، وكانت 52.9% في 2024'], ['61.1%', 'الفيزيائية والكيميائية', 'وكانت 35.3%'], ['66.7%', 'الأرض والفضاء', 'وكانت 58.8%']]} /></Sec>
    <Sec t="نتائج نافس"><Nafis /><p className="sub">أدت الاختبار في 2026 ثماني عشرة طالبة، وبلغت نسبة الإتقان العامة في العلوم 66.7%. نتائج 2025 محجوبة.</p></Sec>
    <Sec t="خطة التحسين"><Steps l={NSTEP} /></Sec>
    <Sec t="التدريب في الصف"><Tabs label="نوع التدريب" l={[['أسئلة على السبورة', <><p>أعرض أسئلة نافس على السبورة، ومع كل سؤال ناتج التعلم الذي يقيسه، ثم نناقش الإجابات وسبب اختيارها.</p><Tb h={['المجال', 'موضوعات التدريب']} r={NBOARD} /><Shots l={[['nafis-plates-1', 'مكونات الصفائح الأرضية، 2 ربيع الآخر'], ['nafis-plates-2', 'القوى وحركة الصفائح'], ['nafis-volcano', 'أنواع البراكين'], ['nafis-board-1', 'الغدد وخلايا الدم'], ['nafis-board-2', 'الجهاز البولي والبنكرياس'], ['nafis-board-3', 'معادلة البناء الضوئي']]} /></>],
      ['منافسة المجموعات', <><p>تتنافس الطالبات في ثلاث مجموعات: الأميرات، والملكات، والنحلات. تجيب المجموعات عن أسئلة نافس، وتُسجَّل نقاط كل مجموعة على السبورة وتُجمع من حصة إلى أخرى.</p><Shots full l={[['nafis-points', 'جدول نقاط المجموعات']]} /><Shots l={[['nafis-bees', 'مجموعة النحلات'], ['nafis-team', 'مجموعة الملكات']]} /></>],
      ['تذكرة الخروج', <><p>أستخدم تذكرة خروج لمهارات نافس تجيب عنها الطالبة في نهاية التدريب. تكتب أبرز مهارة تعلمتها، ثم تحدد مدى استفادتها: ممتاز، أو جيد جدًا، أو جيد، أو أحتاج إلى مزيد من التدريب. تساعدني الإجابات على معرفة من تحتاج إلى دعم في الحصة التالية.</p><Shots full l={[['nafis-ticket', 'تذكرة الخروج لمهارات نافس']]} /></>],
      ['اختبار تشخيصي قصير', <><p>اختبار ورقي من 10 أسئلة في 15 دقيقة، يُكتب قبل كل سؤال المجال الذي يقيسه. بهذا أعرف من ورقة الطالبة المجال الذي تحتاج إلى دعم فيه.</p><Tb h={['المجال', 'عدد الأسئلة', 'الموضوعات']} r={NTEST} /><Shots l={[['nafis-test-1', 'أسئلة علوم الحياة'], ['nafis-test-2', 'أسئلة الفيزياء والكيمياء والأرض والفضاء']]} /></>],
      ['اختبار نافس 3', <><p>اختبار تدريبي على مؤشرات الصفائح الأرضية، نُفذ يوم الاثنين 24 ربيع الآخر 1448هـ. يقيس مكونات الصفائح، وأنواع حدودها، وسبب حركتها.</p><Shots full l={[['nafis-test-3', 'أسئلة الصفائح الأرضية وحدودها']]} /></>]]} /></Sec>
    <Sec t="دورة 1448هـ"><Tabs label="محور الدورة" l={[['التشخيص', <><p>طبّقتُ اختبارًا قبليًا على الطالبات الـ15 يوم الخميس 14 ربيع الأول، قبل تدريس الموضوعات. كان المتوسط 11.3 من 25، أي 45.3%.</p><Split l={DIAG[0].lv} /><p><Go k="diagnostic">تقرير الاختبارات التشخيصية</Go></p></>],
      ['منصة نافس العلوم', <><p>أنشأتُ منصة تدريب فيها {NPLAT.bank} سؤالًا موزعة على المجالات الثلاثة، ولوحة متابعة للمعلمة.</p><Nums l={[[NPLAT.st, 'طالبة تدربت', 'من 15'], [NPLAT.act, 'نشاط تدريبي'], [NPLAT.q, 'إجابة مسجلة']]} /><h3 className="dh3">الإجابات الصحيحة في كل مجال</h3><div className="dqs">{NPLAT.dom.map(([t, v]) => <p key={t}><span>{t}</span><i><em style={{ width: v + '%' }} /></i><b dir="ltr">{v}%</b></p>)}</div><Src>المصدر: سجل المنصة من 21 جمادى الأولى إلى 17 رجب 1448هـ.</Src><Shots full l={[['nafis-platform', 'واجهة منصة نافس العلوم']]} /></>],
      ['الأولويات القادمة', <ul className="dul one"><li>تكثيف التدريب على العلوم الفيزيائية والكيميائية، فهي الأقل في سجل المنصة.</li><li>رفع انتظام الطالبات في التدريب، لأن مشاركتهن متفاوتة.</li><li>اختبار محاكٍ شامل لقياس التحسن عن الاختبار القبلي.</li><li>لقاء أولياء الأمور للاستعداد لنافس، 16 شعبان. <Go k="meeting">تفاصيل اللقاء</Go></li></ul>]]} /></Sec>
    <Sec t="رأي الطالبات"><p>أجابت 31 طالبة عن استبانة بلا أسماء: 20 من دفعة 1447هـ، و11 من الثالث المتوسط هذا العام. وافقن جميعًا بشدة على عباراتها الست.</p><ul className="dul">{['صار الاختبار سهل', 'ربط العلوم بالحياة', 'زادت ثقتي بنفسي', 'اكتشاف نقاط القوة عندي'].map(q => <li key={q}>«{q}»</li>)}</ul><Src>المصادر: بطاقتا نافس 2024 و2026، وتقرير مبادرة «من العلاج إلى التميز». <Go k="initiative">المبادرات المدرسية</Go></Src></Sec>
    <Sec t="الشواهد الكاملة"><Extra k="nafis" item="06-09" empty="لا توجد شواهد إضافية." /></Sec></> },
  strategies: { m: [['المواد', 'الكيمياء، العلوم، التفكير الناقد'], ['المدة', '2 ربيع الآخر إلى 4 رجب'], ['المدرسة', 'متوسطة وثانوية الغبشة']], b: <Strats /> },
  initiative: { m: [['البعد', 'تحسين نواتج التعلم'], ['المدرسة', 'متوسطة وثانوية الغبشة'], ['تاريخ التقرير', '19 رجب 1448هـ']], b: <>
    <Sec t="ملخص التقرير"><p>قدّمتُ للمدرسة مبادرتين لتحسين نواتج التعلم. الأولى «من العلاج إلى التميز» في نافس العلوم، وهي مستمرة هذا العام في دورتها الثالثة. والثانية «نحو التميز في القدرات» لطالبات الثانوية، ونُفّذت في العام 1447هـ.</p></Sec>
    <Sec t="المبادرتان"><Tabs label="المبادرة" l={[['نافس العلوم', <><Tb h={['العنصر', 'التفاصيل']} r={[['الفئة', 'طالبات الثالث المتوسط، و15 طالبة في دورة 1448هـ'], ['المدة', 'من الفصل الأول 1446هـ، ومستمرة'], ['الدافع', 'انخفاض نتيجة العلوم في نافس 2024'], ['التنفيذ', 'ربط نواتج التعلم بدروس المنهج، وتدريب على المهارات في أول عشر دقائق من الحصة، واختبارات تشخيصية ومحاكية، وتعلم بالأقران'], ['جديد 1448هـ', 'منصة نافس العلوم للتدريب، مع لوحة متابعة للمعلمة']]} /><h3 className="dh3">نتائج نافس في العلوم</h3><Nafis /></>],
      ['القدرات', <><Tb h={['العنصر', 'التفاصيل']} r={[['الفئة', '90 طالبة من الثاني والثالث الثانوي'], ['المدة', 'تسعة أسابيع تدريبية، بين 6 ربيع الآخر و15 رجب 1447هـ'], ['الهدف', 'رفع جاهزية الطالبات لاختبار القدرات العامة بالتدريب الذاتي المنظم'], ['التنفيذ', 'أوراق عمل أسبوعية، وملف متابعة لكل طالبة، وتدريب تفاعلي في حصص الانتظار، وثلاثة اختبارات محاكية']]} /><Nums l={[['28%', 'تحسن المتوسط عن الاختبار التشخيصي'], ['95%', 'الالتزام بالخطة', 'بعد أن كان 60%'], [52, 'طالبة أجابت عن استبانة الرضا']]} /></>]]} /></Sec>
    <Sec t="ما تعلمته من المبادرتين"><ol className="dol"><li>الاختبار التشخيصي المبكر يوجّه الخطة منذ البداية.</li><li>التدريب القصير المنتظم أكثر أثرًا من الأنشطة المتفرقة.</li><li>حصص الانتظار وقت تدريبي فعّال إذا جُهّزت لها أنشطة قصيرة.</li><li>تعلم الأقران يرفع الدافعية ويخفف العبء عن المعلمة.</li></ol><Src>المصدر: تقريرا المبادرتين في ملفات المعلمة، وبطاقتا نافس 2024 و2026.</Src></Sec></> }
};

/* ---- تقارير الأقسام 05 و07 إلى 12: المحتوى في data/more.ts ---- */
const rich = (x: string): ReactNode => x.split(/(\[\[[^\]]+\]\])/).map((p, i) => { const m = /^\[\[([^|]+)\|(.+)\]\]$/.exec(p); return !m ? p : m[1].startsWith('https://') ? <a key={i} className="dext" href={m[1]} target="_blank" rel="noopener noreferrer">{m[2]}</a> : <Go key={i} k={m[1]}>{m[2]}</Go>; });
function Pair({ l, a, b }: { l: [string, number, number][]; a: string; b: string }) {
  const [k, set] = useState(1), w = [a, b];
  return <><div className="dtabs" role="group" aria-label="القياس">{w.map((t, i) => <button key={t} aria-pressed={k === i} onClick={() => set(i)}>{t}</button>)}</div>
    <div className="dqs dpair" aria-live="polite">{l.map(r => <p key={r[0]}><span>{r[0]}</span><i><em style={{ width: r[k + 1] + '%' }} /><u style={{ insetInlineStart: r[1] + '%' }} /></i><b>{r[k + 1]}%{k > 0 && <small>+{r[2] - r[1]}</small>}</b></p>)}</div></>;
}
/* أنماط التعلم أغلفةً حول النواة: غلاف لكل نمط، وإلكترون لكل طالبة */
const VN = ['بصري', 'سمعي', 'قراءة وكتابة', 'حركي'], VC = ['#0b3b30', '#d8b565', '#4f927a', '#9d3a2c'];
function Shells({ l }: { l: Vark[] }) {
  const [k, set] = useState(0), [f, setF] = useState(0), x = l[k];
  return <><div className="dtabs" role="group" aria-label="الفصل">{l.map((c, i) => <button key={c.t} aria-pressed={k === i} onClick={() => set(i)}>{c.t}</button>)}</div>
    <div className="dvark"><svg viewBox="0 0 320 320" role="img" aria-label={VN.map((n, i) => `${n}: ${x.v[i]}`).join('، ')}>{VN.map((n, i) => { const r = 58 + i * 30; return <g key={n} className={f === i ? 'on' : ''} style={{ color: VC[i] }}><circle cx="160" cy="160" r={r} className="o" />{Array.from({ length: x.v[i] }, (_, j) => { const a = j / x.v[i] * 2 * Math.PI - Math.PI / 2 + i * .4; return <circle key={j} className="e" cx={160 + r * Math.cos(a)} cy={160 + r * Math.sin(a)} r={f === i ? 7.5 : 5.5} />; })}</g>; })}<circle cx="160" cy="160" r="34" className="nu" /><text x="160" y="168">{x.v[f]}</text></svg>
      <div><ul>{VN.map((n, i) => <li key={n}><button aria-pressed={f === i} onClick={() => setF(i)}><i style={{ background: VC[i] }} /><b>{n}</b><span>{x.v[i]}</span></button></li>)}</ul><p className="sub" aria-live="polite">{x.t}: {x.n} طالبة، منهن {x.two} لديهن أكثر من نمط، فمجموع الأنماط {x.v.reduce((a, b) => a + b, 0)}.</p></div></div><Src>كل غلاف نمط، وكل إلكترون طالبة. اضغطي على النمط لإبرازه. المصدر: حصر أساليب التعلم وأنماطه، مقياس فارك.</Src></>;
}
/* المهارات خلايا كخلايا الجدول الدوري، يرتفع اللون فيها بنسبة من أتقنها */
function Cells({ l }: { l: Need[] }) {
  const [k, set] = useState(0), [o, setO] = useState(false), x = l[k], a = x.s.map(([t, n], i) => ({ t, n, i, p: Math.round(n / x.n * 100) })), low = Math.min(...a.map(y => y.p)), [q, setQ] = useState(-1), y = a[q] || a.find(z => z.p === low)!;
  const v = o ? [...a].sort((b, c) => b.p - c.p || b.i - c.i) : a;
  return <><div className="dtabs" role="group" aria-label="الفصل">{l.map((c, i) => <button key={c.t} aria-pressed={k === i} onClick={() => { set(i); setQ(-1); }}>{c.t}</button>)}</div>
    <p>متوسط الإتقان <b>{x.avg}%</b>. {x.lv[0]} طالبة في الإثرائي، و{x.lv[1]} في المتابعة، و{x.lv[2]} في العلاجي.</p>
    <div className="dtabs dord" role="group" aria-label="الترتيب">{['بترتيب الدروس', 'الأقل إتقانًا أولًا'].map((t, i) => <button key={t} aria-pressed={o === !!i} onClick={() => setO(!!i)}>{t}</button>)}</div>
    <div className="dsel" aria-live="polite"><b>{y.p}%</b><span>{y.t}<small>{y.n === x.n ? `أتقنتها طالبات الفصل كلهن` : `أتقنتها ${y.n} من ${x.n}`}</small></span></div>
    <ol className="dcell">{v.map(z => <li key={z.i}><button aria-pressed={z.i === y.i} className={z.p < 85 ? 'low' : ''} aria-label={`${z.t}: ${z.p}%`} onClick={() => setQ(z.i)}><i style={{ height: z.p + '%' }} /><small>{z.i + 1}</small><b>{z.p}</b></button></li>)}</ol><Src>كل خلية مهارة، والرقم الكبير نسبة من أتقنها. اضغطي على الخلية ليظهر اسمها. الخلية الذهبية دون 85%. المصدر: استمارة حصر الاحتياجات المعرفية 1448هـ.</Src></>;
}
function Blocks({ l }: { l: Bk[] }) {
  return <>{l.map((x, i) => 'p' in x ? <p key={i}>{rich(x.p)}</p> : 'sub' in x ? <p key={i} className="sub">{rich(x.sub)}</p> : 'src' in x ? <Src key={i}>{rich(x.src)}</Src> : 'h' in x ? <h3 key={i} className="dh3">{x.h}</h3>
    : 'ul' in x ? <ul key={i} className="dul one">{x.ul.map(t => <li key={t}><span>{rich(t)}</span></li>)}</ul> : 'nums' in x ? <Nums key={i} l={x.nums} /> : 'tb' in x ? <Tb key={i} h={x.tb} r={x.r.map(r => r.map(rich))} /> : 'steps' in x ? <Steps key={i} l={x.steps} />
    : 'acc' in x ? <Acc key={i} l={x.acc.map(([a, b, c]) => [a, b, c && <p>{rich(c)}</p>])} /> : 'tabs' in x ? <Tabs key={i} label={x.tabs} l={x.l.map(([t, b]) => [t, <Blocks key={t} l={b} />])} /> : 'shots' in x ? <Shots key={i} l={x.shots} full={x.full} />
    : 'pair' in x ? <Pair key={i} l={x.pair} a={x.a} b={x.b} /> : 'shells' in x ? <Shells key={i} l={x.shells} /> : 'cells' in x ? <Cells key={i} l={x.cells} /> : 'video' in x ? <Vid key={i} v={x.video} t={x.t} /> : <Split key={i} l={x.split} />)}</>;
}
MORE.forEach(d => { BODY[d.k] = { m: d.m, b: <>{d.b.map(([t, l]) => <Sec key={t} t={t}><Blocks l={l} /></Sec>)}<Sec t="الشواهد الكاملة"><Extra k={d.k} item={d.item} empty="لا توجد شواهد إضافية." /></Sec></> }; });

export default function DocPage({ d, n }: { d: DocInfo; n?: number }) {
  const box = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement>(null), [toc, setToc] = useState<string[]>([]), [at, setAt] = useState(0);
  const x = ITEMS[d.item], i = DOCS.indexOf(d), L = SUBS[d.k] || [], w = L[(n || 0) - 1],
    P = (y?: DocInfo) => y && { h: '#r-' + y.k, t: y.t }, Q = (y?: Sub) => y && { h: `#r-${d.k}-${y.n}`, t: y.t },
    pv = w ? Q(L[w.n - 2]) : P(DOCS[i - 1]), nx = w ? Q(L[w.n]) : P(DOCS[i + 1]), one = w ? w.one : ['التقرير', 'السابق', 'التالي'],
    { m, b } = w ? w : BODY[d.k], [home] = useState(() => w ? 'r-' + d.k : back.h && !back.h.startsWith('r-') ? back.h : 'i-' + d.item);
  useEffect(() => {
    const s = [...box.current!.querySelectorAll<HTMLElement>('section[data-t]')]; setToc(s.map(e => e.dataset.t!));
    const f = () => { const h = document.documentElement; bar.current!.style.transform = `scaleX(${Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - innerHeight))})`; let k = 0; s.forEach((e, j) => { if (e.getBoundingClientRect().top < 190) k = j; }); setAt(k); };
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, []);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => { const n = nav.current, e = n?.children[at] as HTMLElement | undefined; if (n && e) n.scrollBy({ left: e.getBoundingClientRect().left + e.offsetWidth / 2 - n.getBoundingClientRect().left - n.offsetWidth / 2, behavior: calm() ? 'auto' : 'smooth' }); }, [at, toc]);
  const jump = (k: number) => box.current!.querySelectorAll('section[data-t]')[k].scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
  return <article className="doc"><i className="dbar" ref={bar} aria-hidden="true" />
    <a className="dback" href={'#' + home}><Icon n="back" />{w ? w.all : home.startsWith('i-') ? 'العودة إلى البند' : 'العودة'}</a>
    <header className="shead"><Tile n={x.s.n} /><div><h1>{w ? w.t : d.t}</h1><p>{w ? w.sub : d.sub}</p><p className="dsch">متوسطة وثانوية الغبشة، الإدارة العامة للتعليم بمنطقة الباحة</p></div>{w ? w.side : <Scholar n={x.s.n} />}</header>
    <dl className="dmeta"><div><dt>المعلمة</dt><dd>منال جمعان الزهراني</dd></div>{m.map(([a, v]) => <div key={a}><dt>{a}</dt><dd>{v}</dd></div>)}</dl>
    {toc.length > 2 && <nav className="dtoc" ref={nav} aria-label="محتويات التقرير">{toc.map((t, k) => <button key={t} aria-current={at === k ? 'true' : undefined} onClick={() => jump(k)}>{t}</button>)}</nav>}
    <div className="dbody" ref={box}>{b}</div>
    <div className="dsign"><p>معلمة المادة<b>منال جمعان الزهراني</b></p><p>مديرة المدرسة<b>وفاء سعيد الزهراني</b></p></div>
    <div className="acts dget"><a className="btn line" href={D + d.f + '.pdf'} target="_blank" rel="noopener noreferrer"><Icon n="file" />{w ? w.pdf : 'نسخة PDF للطباعة'}</a>{d.word && <a className="btn line" href={D + d.f + '.docx'} download>نسخة وورد</a>}</div>
    <nav className="pn">{pv ? <a href={pv.h}><Icon n="back" /><span><small>{one[0]} {one[1]}</small>{pv.t}</span></a> : <span />}{nx && <a className="n" href={nx.h}><span><small>{one[0]} {one[2]}</small>{nx.t}</span><Icon n="fwd" /></a>}</nav></article>;
}
