import { useState } from 'react';
import { AXES, ITEMS, ORDER, STATUS, axisOf } from '../data/structure';
import { el } from '../data/chem';
import { store, useStore, type Evidence } from '../lib/store';
import { dt, evOf, item, status } from '../lib/calc';
import { docOf, openDoc } from '../data/docs';
import { ACCEPT, EvidenceForm, PickEvidence, Preview, Records, uploadAll } from '../ui/Editors';
import { Area, Empty, Icon, Thumb, teacher, toast, touch } from '../ui/kit';

export default function ItemPage({ id }: { id: string }) {
  useStore(); const x = ITEMS[id], it = item(id), ev = evOf(id).filter(e => !e.doc), on = teacher(), k = ORDER.indexOf(id), pv = ORDER[k - 1], nx = ORDER[k + 1];
  const ax = AXES[id], [a, setA] = useState(0), tag = ax?.[a][1][0], shown = ax ? ev.filter(e => axisOf(id, e.tags) === a).sort((p, q) => +!!docOf(q) - +!!docOf(p)) : ev;
  const [form, setForm] = useState<string | null>(null), [pick, setPick] = useState(false), [look, setLook] = useState<Evidence | null>(null);
  const text = (f: 'desc' | 'note') => (v: string) => { if (v.trim()) touch(id); store.save('items', id, { [f]: v }); };
  const up = async (fs: FileList | null) => { if (fs?.length) { const n = await uploadAll([...fs], id, undefined, tag); if (n) setForm(n); } };
  const unlink = (e: Evidence) => { const old = e.items!; store.save('evidence', e.id, { items: old.filter(i => i !== id) }, 30); toast('فُك الربط، والشاهد باقٍ في المكتبة.', 'تراجع', () => store.save('evidence', e.id, { items: old }, 30)); };
  return <article className="item"><nav className="crumb"><a href={'#s-' + x.s.n}><b className={'chip sh' + el(x.s.n).shell} dir="ltr">{el(x.s.n).sym}</b>{x.s.t}</a><span>بند {x.i + 1} من {x.s.items.length}</span></nav>
    <h1>{x.t}</h1><div className="cols"><div className="main">
      <div className="fld area"><label htmlFor="desc">الوصف: ما الذي نفّذتِه، ومتى، وبأي أثر؟</label><Area id="desc" rows={5} value={it.desc || ''} onChange={text('desc')} disabled={!on} /></div>
      <Records id={id} />
      <section className="evs" onDragOver={e => on && e.preventDefault()} onDrop={e => { if (on && e.dataTransfer.files.length) { e.preventDefault(); up(e.dataTransfer.files); } }}><div className="hd"><h2>الشواهد</h2>{on && <div className="acts"><label className="btn line"><Icon n="file" />رفع ملف<input type="file" multiple accept={ACCEPT} hidden onChange={e => { up(e.target.files).then(() => { }); setTimeout(() => { e.target.value = ''; }); }} /></label><button className="btn line" onClick={() => setForm('')}><Icon n="link" />رابط</button><button className="btn line" onClick={() => setPick(true)}><Icon n="box" />من المكتبة</button></div>}</div>
        {ax && <div className="dtabs axes" role="group" aria-label="محاور البند">{ax.map(([t], i) => <button key={t} aria-pressed={i === a} onClick={() => setA(i)}>{t} <small>{ev.filter(e => axisOf(id, e.tags) === i).length}</small></button>)}</div>}
        {id === '02-07' && a === 2 && <a className="natb" href="#r-national"><img src="files/duties/nat-cine-w.jpg" alt="بطاقات مناطق المملكة على نسيج السدو" /><span><b>عزّنا في أصالتنا</b><small>اليوم الوطني السعودي 96، افتحي التقرير</small></span></a>}
        {shown.length ? <ul className="evl">{shown.map(e => <li key={e.id}><button className="open" onClick={() => { const d = docOf(e); d ? openDoc(d) : setLook(e); }}><Thumb e={e} /><span><b>{e.title}</b><small>{docOf(e) ? <span className="rd">تقرير تفاعلي، </span> : null}{[e.cat, dt(e.date)].filter(Boolean).join('، ')}</small></span></button>{on && <><button className="mini" onClick={() => setForm(e.id)}>تعديل</button><button className="mini" onClick={() => unlink(e)}>فك الربط</button></>}</li>)}</ul> : <Empty>{on ? 'لا شواهد لهذا البند بعد. ارفعي صورة أو ملفًا، أو اربطي شاهدًا موجودًا في المكتبة.' : 'لا شواهد لهذا البند بعد.'}</Empty>}</section>
      <div className="fld area"><label htmlFor="note">ملاحظات المعلمة</label><Area id="note" rows={3} value={it.note || ''} onChange={text('note')} disabled={!on} /></div></div>
      <aside><div className="status"><h2>حالة الإنجاز</h2><div className="seg v">{Object.entries(STATUS).map(([v, t]) => <button key={v} disabled={!on} aria-pressed={status(id) === v} onClick={() => { store.save('items', id, { status: v }, 100); if (v === 'done') toast('اكتمل البند.'); }}>{t}</button>)}</div></div>
        <p className="sub">{it.updatedAt ? 'آخر تحديث: ' + dt(it.updatedAt) : 'لم يُعدّل بعد'}</p></aside></div>
    <nav className="pn">{pv ? <a href={'#i-' + pv}><Icon n="back" /><span><small>السابق</small>{ITEMS[pv].t}</span></a> : <span />}{nx && <a className="n" href={'#i-' + nx}><span><small>التالي</small>{ITEMS[nx].t}</span><Icon n="fwd" /></a>}</nav>
    {form !== null && <EvidenceForm key={form} id={form || undefined} preset={id} tag={tag} close={() => setForm(null)} />}{pick && <PickEvidence item={id} tag={tag} close={() => setPick(false)} />}{look && <Preview e={look} close={() => setLook(null)} edit={on ? () => { setForm(look.id); setLook(null); } : undefined} />}</article>;
}
