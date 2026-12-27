import { useEffect, useRef, useState } from 'react';
import { SECTIONS } from '../data/structure';
import { store, useStore, type Col } from '../lib/store';
import { dt, latest, profile, report, today } from '../lib/calc';
import { Field, Icon, ask, calm, teacher, toast } from '../ui/kit';
import { A4, Rep, paint } from '../lib/report';

const save = (name: string, data: BlobPart, type: string) => { const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
export default function Reports({ sec }: { sec?: string }) {
  const st = useStore(), [kind, setKind] = useState(sec ? 'section' : 'form'), [s, setS] = useState(sec || '02'), [src, setSrc] = useState('self'), [gal, setGal] = useState(true), [n, setN] = useState(0), [pg, setPg] = useState(1), [msg, setMsg] = useState(''), box = useRef<HTMLDivElement>(null), r = report(), on = teacher();
  const opt = { kind, sec: s, src, gallery: gal };
  useEffect(() => {
    let live = true, io: IntersectionObserver | undefined; const w = setTimeout(async () => {
      const f = await Rep.build(opt).catch((e: unknown) => { console.error(e); return null; }), b = box.current; if (!live || !b) return; if (!f) { b.replaceChildren(); setN(0); return setMsg('تعذر رسم المعاينة. حدّثي الصفحة ثم أعيدي.'); } setN(f.pages.length); setPg(1); b.scrollLeft = 0;
      b.replaceChildren(...f.pages.map((_: unknown, i: number) => { const c = document.createElement('canvas'); c.width = A4.w / 4; c.height = A4.h / 4; c.dataset.i = String(i); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `صفحة ${i + 1} من ${f.pages.length}`); return c; }));
      io = new IntersectionObserver(es => es.forEach(e => { const c = e.target as HTMLCanvasElement; if (e.isIntersecting && !c.dataset.d) { c.dataset.d = '1'; paint(c, f, +c.dataset.i!, Math.min(1.7, Math.max(1, c.clientWidth * devicePixelRatio / A4.w))); } }), { root: b, rootMargin: '0px 900px' }); [...b.children].forEach(c => io!.observe(c));
    }, 350); return () => { live = false; clearTimeout(w); io?.disconnect(); };
  }, [kind, s, src, gal, st.version]);
  const move = (d: number) => { const b = box.current!; b.scrollBy({ left: -d * b.clientWidth, behavior: calm() ? 'auto' : 'smooth' }); };
  const pdf = async () => { setMsg('تُجهّز الصفحات…'); try { const f = await Rep.build(opt), b = await Rep.pdf(f, (i: number, t: number) => setMsg(`تُجهّز الصفحة ${i} من ${t}`)); save(`${kind === 'section' ? 'تقرير ' + SECTIONS.find(x => x.n === s)!.t : Rep.KINDS[kind]}${profile().name ? ' - ' + profile().name : ''}.pdf`, b, 'application/pdf'); setMsg('نُزّل الملف. تجدينه في التنزيلات.'); } catch (e) { console.error(e); setMsg('تعذر إنشاء الملف. أعيدي المحاولة.'); } };
  const backup = () => save(`نسخة ملف الأداء ${today()}.json`, JSON.stringify({ app: 'teacher-portfolio', v: 2, at: Date.now(), data: store.data }), 'application/json');
  const restore = async (f?: File) => {
    if (!f) return; let j: any; try { j = JSON.parse(await f.text()); } catch { return toast('الملف ليس نسخة احتياطية صالحة.'); }
    if (j.app !== 'teacher-portfolio' || !j.data) return toast('الملف ليس نسخة احتياطية من هذه المنصة.');
    let skip = 0; const ops: [Col, string, any][] = [];
    (['info', 'items', 'records', 'evidence', 'timeline', 'courses'] as Col[]).forEach(c => Object.entries<any>(j.data[c] || {}).forEach(([id, d]) => { if (!/^[\w-]{1,64}$/.test(id) || !d || typeof d !== 'object') return; const { updatedAt: _u, asset, photo: _p, ...x } = d; if (c === 'evidence' && asset && !x.path) { skip++; return; } ops.push([c, id, x]); }));
    if (!await ask(`ستُستبدل ${ops.length} من السجلات بما في نسخة ${dt(j.at)}.${skip ? ` ${skip} من الشواهد المرفوعة في المنصة السابقة لا تُنقل ملفاتها، فارفعيها هنا من جديد.` : ''} ما أضفتِه بعدها يبقى كما هو.`, 'استرجاع')) return;
    ops.forEach(([c, id, d], i) => store.save(c, id, d, 50 + i * 60)); toast('استُرجعت النسخة، ويجري حفظها.');
  };
  const set = (k: string) => (v: string) => store.save('info', 'report', { [k]: v });
  return <div className="reps"><header className="hd top"><div><h1>التقارير والطباعة</h1><p>المعاينة هي الصفحة نفسها التي ستُطبع.</p></div></header>
    <div className="rcols"><div className="opts"><fieldset><legend>نوع التقرير</legend>{Object.entries<string>(Rep.KINDS).map(([k, t]) => <label key={k} className="opt"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} /><span>{t}</span></label>)}</fieldset>
      {kind === 'section' && <div className="fld"><label htmlFor="rs">القسم</label><select id="rs" value={s} onChange={e => setS(e.target.value)}>{SECTIONS.map(x => <option key={x.n} value={x.n}>{x.t}</option>)}</select></div>}
      {kind !== 'blank' && kind !== 'evidence' && <div className="fld"><label htmlFor="rc">مصدر التقديرات</label><select id="rc" value={src} onChange={e => setSrc(e.target.value)}><option value="self">التقييم الذاتي</option><option value="lead">تقييم المديرة</option></select></div>}
      {(kind === 'full' || kind === 'section') && <label className="opt"><input type="checkbox" checked={gal} onChange={e => setGal(e.target.checked)} /><span>إرفاق ملحق الشواهد وصورها</span></label>}
      <button className="btn gold" onClick={pdf} disabled={msg.startsWith('تُجهّز')}><Icon n="down" />تنزيل PDF</button><button className="btn line" onClick={() => save('نتائج التقييم.csv', Rep.csv(), 'text/csv;charset=utf-8')}>تصدير النتائج إلى جدول CSV</button><p className="sub" role="status">{msg}</p></div>
      <div className="prev"><div className="pages" ref={box} tabIndex={0} aria-label="معاينة التقرير" onScroll={e => { const b = e.currentTarget; setPg(Math.min(n || 1, Math.round(Math.abs(b.scrollLeft) / (b.clientWidth || 1)) + 1)); }} /><div className="pgn"><button className="btn line" disabled={pg < 2} onClick={() => move(-1)} aria-label="الصفحة السابقة"><Icon n="back" /></button><span>{n ? `${pg} من ${n}` : 'تُرسم المعاينة…'}</span><button className="btn line" disabled={pg >= n} onClick={() => move(1)} aria-label="الصفحة التالية"><Icon n="fwd" /></button></div></div></div>
    <section className="wr"><h2>نصوص التقرير</h2><p className="sub">تظهر في نموذج التقييم وصفحات نقاط القوة والتوصيات. إن تُركت فارغة طُبعت سطور للكتابة باليد.</p>{on && !r.pos && !r.rec && Object.keys(store.data.items).some(i => latest(i)) && <button className="btn line" onClick={() => { const a = Object.keys(store.data.items).filter(i => latest(i)), t = (f: (v: number) => boolean) => SECTIONS.flatMap(x => x.items.map((q, i) => ({ q, id: x.n + '-' + String(i + 1).padStart(2, '0') }))).filter(z => a.includes(z.id) && f(latest(z.id)!)).slice(0, 8).map(z => '• ' + z.q).join('\n'); store.save('info', 'report', { pos: t(v => v >= 4), rec: t(v => v <= 2) ? 'بنود تحتاج إلى خطة تطوير:\n' + t(v => v <= 2) : '' }); }}>اقتراح مسودة من التقديرات</button>}
      <div className="form"><Field label="تاريخ المراجعة النصف سنوية" type="date" value={r.midDate} on={on} set={set('midDate')} hint={dt(r.midDate)} /><Field label="تاريخ المراجعة النهائية" type="date" value={r.finDate} on={on} set={set('finDate')} hint={dt(r.finDate)} /><Field label="الإيجابيات ونقاط القوة" type="area" value={r.pos} on={on} set={set('pos')} /><Field label="التوصيات" type="area" value={r.rec} on={on} set={set('rec')} /><Field label="إضافات المعلمة" type="area" value={r.add} on={on} set={set('add')} /></div></section>
    {on && <section className="wr"><h2>النسخ الاحتياطي والاسترجاع</h2><p className="sub">نسخة من كل النصوص والتقديرات والسجلات. تقبل أيضًا النسخة المنزّلة من منصتك السابقة.</p><div className="acts"><button className="btn line" onClick={backup}><Icon n="down" />تنزيل نسخة احتياطية</button><label className="btn line"><Icon n="undo" />استرجاع من نسخة<input type="file" accept="application/json,.json" hidden onChange={e => { restore(e.target.files?.[0]); e.target.value = ''; }} /></label></div></section>}</div>;
}
