import { useMemo, useState } from 'react';
import { CATS, ITEMS, SECTIONS, secIds } from '../data/structure';
import { RECORDS } from '../data/records';
import { store, newId, type Evidence, type Rec } from '../lib/store';
import { dt, evCount, evidence, fold, records, today } from '../lib/calc';
import { Field, Icon, Modal, Thumb, ask, kindOf, pageImgs, safeUrl, teacher, toast, touch, useFile } from './kit';

/* ---- رفع الملفات ---- */
export const ACCEPT = 'image/*,.pdf,.mp4,.doc,.docx,.ppt,.pptx,.xls,.xlsx';
const MIME: Record<string, string> = { pdf: 'application/pdf', mp4: 'video/mp4', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const MAX = 25 * 1048576;
export async function shrink(f: File, max = 2000): Promise<File> {
  const ext = f.name.split('.').pop()!.toLowerCase();
  if (!f.type.startsWith('image/')) return f.type === MIME[ext] || !MIME[ext] ? f : new File([f], f.name, { type: MIME[ext] });
  if (f.type === 'image/gif') return f;
  const b = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => null);
  if (!b) throw new Error('image');
  const k = Math.min(1, max / Math.max(b.width, b.height));
  if (k === 1 && f.size < 15e5 && /jpeg|png|webp/.test(f.type)) return f;
  const c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
  const o = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', .86)); return new File([o!], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}
export async function uploadAll(files: File[], itemId?: string, doc?: string, tag?: string) {
  let last = '', ok = 0; const bad: string[] = [];
  for (const [i, raw] of files.entries()) {
    toast(`يُرفع ${i + 1} من ${files.length}: ${raw.name}`);
    try {
      const f = await shrink(raw);
      if (f.size > MAX) { bad.push(`${raw.name} أكبر من 25 ميجابايت`); continue; }
      if (!f.type.startsWith('image/') && !Object.values(MIME).includes(f.type)) { bad.push(`${raw.name} نوعه غير مدعوم`); continue; }
      const path = await store.upload(f); last = newId(); ok++;
      const cat = f.type.startsWith('image/') ? 'صور وتوثيق' : /presentation|powerpoint/.test(f.type) ? 'عروض الدروس' : 'ملفات الإنجاز';
      store.save('evidence', last, { title: raw.name.replace(/\.[^.]+$/, ''), path, type: f.type, size: f.size, cat, tags: tag ? [tag] : [], date: today(), items: itemId ? [itemId] : [], ...(doc ? { doc, priv: true } : {}), createdAt: Date.now() }, 20);
      if (itemId) touch(itemId);
    } catch { bad.push(`تعذر رفع ${raw.name}`); }
  }
  toast(bad.length ? bad.join('، ') : ok === 1 ? 'رُفع الملف. أكملي بياناته.' : `رُفعت ${ok} ملفات.`);
  return ok === 1 && !bad.length ? last : '';
}

/* ---- الشاهد: إضافة رابط أو تعديل ---- */
export function EvidenceForm({ id, preset, tag, close }: { id?: string; preset?: string; tag?: string; close: () => void }) {
  const old = id ? store.data.evidence[id] as Evidence : undefined, link = !old?.path;
  const [o, set] = useState({ title: old?.title || '', url: old?.url || '', cat: old?.cat || CATS[0], tags: (old?.tags || (tag ? [tag] : [])).join('، '), date: old?.date || today(), desc: old?.desc || '' });
  const [sel, setSel] = useState<string[]>(old?.items || (preset ? [preset] : [])), [q, setQ] = useState('');
  const up = (k: string) => (v: string) => set({ ...o, [k]: v });
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); const { tags, url, ...r } = o;
    store.save('evidence', id || newId(), { ...r, title: o.title.trim(), ...(link ? { url: url.trim() } : {}), tags: [...new Set(tags.split(/[،,]/).map(t => t.trim()).filter(Boolean))], items: sel, ...(id ? {} : { createdAt: Date.now() }) }, 30);
    sel.forEach(touch); toast('حُفظ الشاهد.'); close();
  };
  return <Modal title={old ? 'بيانات الشاهد' : 'رابط جديد'} close={close} foot={<button className="btn" form="evf">حفظ الشاهد</button>}>
    <form id="evf" onSubmit={submit}><Field label="العنوان" value={o.title} set={up('title')} required />{link && <Field label="الرابط" type="url" value={o.url} set={up('url')} required />}
      <div className="g2"><div className="fld"><label htmlFor="ec">التصنيف</label><select id="ec" value={o.cat} onChange={e => up('cat')(e.target.value)}>{CATS.map(c => <option key={c}>{c}</option>)}</select></div><Field label="التاريخ" type="date" value={o.date} set={up('date')} hint={dt(o.date)} /></div>
      <Field label="الوسوم" value={o.tags} set={up('tags')} hint="افصلي بينها بفاصلة، مثل: الفصل الأول، نافس" /><Field label="وصف الشاهد" type="area" value={o.desc} set={up('desc')} />
      <fieldset className="linker"><legend>البنود التي يثبتها هذا الشاهد{sel.length ? ` (${sel.length})` : ''}</legend><input type="search" placeholder="ابحثي عن بند" aria-label="بحث عن بند" value={q} onChange={e => setQ(e.target.value)} />
        <div className="lst">{SECTIONS.map(s => { const ids = secIds(s).filter(i => !q || fold(ITEMS[i].t + ' ' + s.t).includes(fold(q))); return ids.length > 0 && <div key={s.n}><p>{s.t}</p>{ids.map(i => <label key={i}><input type="checkbox" checked={sel.includes(i)} onChange={() => setSel(sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i])} /><span>{ITEMS[i].t}</span></label>)}</div>; })}</div></fieldset></form></Modal>;
}

/* ---- المعاينة ---- */
export function Preview({ e, close, edit }: { e: Evidence; close: () => void; edit?: () => void }) {
  const k = kindOf(e), pgs = pageImgs(e), { url, bad } = useFile(e.path || (k === 'صورة' ? safeUrl(e.url) : undefined)), href = e.path ? url : safeUrl(e.url);
  return <Modal wide title={e.title} close={close} foot={<>{href && <a className="btn" href={href} target="_blank" rel="noopener noreferrer">{e.path || k === 'صورة' || k === 'PDF' ? 'فتح الملف كاملًا' : k === 'مستند' ? 'تنزيل ملف الوورد' : 'فتح الرابط'}</a>}{edit && <button className="btn line" onClick={edit}>تعديل وربط</button>}</>}>
    <div className={pgs.length ? 'pv pgs' : 'pv'}>{pgs.length ? pgs.map((p, i) => <img key={p} src={p} alt={`${e.title}، صفحة ${i + 1}`} loading={i ? 'lazy' : undefined} />) : bad ? <p className="sub">تعذر الوصول إلى الملف. تحققي من الاتصال ثم أعيدي الفتح.</p> : e.path && !url ? <p className="sub">يُفتح الملف…</p> : k === 'صورة' ? <img src={url} alt={e.title} /> : k === 'فيديو' ? <video src={url} controls playsInline /> : k === 'PDF' ? <iframe src={url} title={e.title} /> : <Thumb e={e} />}</div>
    {k === 'PDF' && !pgs.length && <p className="sub">على الآيباد تظهر الصفحة الأولى هنا، وبقية الصفحات عند فتح الملف كاملًا.</p>}
    {e.url && k === 'رابط' && <p className="sub" dir="ltr">{e.url}</p>}{e.desc && <p>{e.desc}</p>}
    <p className="sub">{[e.cat, dt(e.date), ...(e.tags || []).map(t => '#' + t)].filter(Boolean).join('، ')}</p>
    {!!e.items?.length && <ul className="plain">{e.items.filter(i => ITEMS[i]).map(i => <li key={i}><a href={'#i-' + i} onClick={close}>{ITEMS[i].t}</a></li>)}</ul>}</Modal>;
}

/* ---- ربط شواهد موجودة ببند ---- */
export function PickEvidence({ item, tag, close }: { item: string; tag?: string; close: () => void }) {
  const l = evidence().filter(e => !e.items?.includes(item)), [sel, setSel] = useState<string[]>([]);
  return <Modal title="ربط شواهد من المكتبة" close={close} foot={l.length ? <button className="btn" disabled={!sel.length} onClick={() => { sel.forEach(id => store.save('evidence', id, { items: [...(store.data.evidence[id].items || []), item], ...(tag ? { tags: [...new Set([...(store.data.evidence[id].tags || []), tag])] } : {}) }, 30)); touch(item); toast(`رُبط ${evCount(sel.length)}.`); close(); }}>ربط المحدد</button> : undefined}>
    {l.length ? <div className="linker"><div className="lst">{l.map(e => <label key={e.id}><input type="checkbox" checked={sel.includes(e.id)} onChange={() => setSel(sel.includes(e.id) ? sel.filter(x => x !== e.id) : [...sel, e.id])} /><span>{e.title}<small>{e.cat}</small></span></label>)}</div></div> : <p className="sub">لا شواهد أخرى في المكتبة. ارفعي ملفًا جديدًا من صفحة البند.</p>}</Modal>;
}

/* ---- إنجاز أو دورة ---- */
export function EntryForm({ col, id, close }: { col: 'timeline' | 'courses'; id?: string; close: () => void }) {
  const old = id ? store.data[col][id] : {}, [o, set] = useState<Record<string, string>>({ title: '', date: today(), desc: '', org: '', hours: '', ...old }), up = (k: string) => (v: string) => set({ ...o, [k]: v }), c = col === 'courses';
  const rm = async () => { if (!await ask(`يُحذف «${old.title}» نهائيًا.`, 'حذف')) return; try { await store.remove(col, id!); toast('حُذف.', 'تراجع', () => store.save(col, id!, old, 20)); close(); } catch { toast('تعذر الحذف. أعيدي المحاولة.'); } };
  return <Modal title={(id ? 'تعديل ' : 'إضافة ') + (c ? 'دورة أو شهادة' : 'إنجاز')} close={close} foot={<><button className="btn" form="enf">{c ? 'حفظ الدورة' : 'حفظ الإنجاز'}</button>{id && <button className="btn line red" onClick={rm}>حذف</button>}</>}>
    <form id="enf" onSubmit={e => { e.preventDefault(); store.save(col, id || newId(), c ? { title: o.title, org: o.org, hours: o.hours, date: o.date } : { title: o.title, date: o.date, desc: o.desc }, 20); toast('حُفظ.'); close(); }}>
      <Field label={c ? 'اسم الدورة أو الشهادة' : 'الإنجاز'} value={o.title} set={up('title')} required />{c && <div className="g2"><Field label="الجهة المقدمة" value={o.org} set={up('org')} /><Field label="عدد الساعات" type="number" value={o.hours} set={up('hours')} /></div>}
      <Field label="التاريخ" type="date" value={o.date} set={up('date')} required={!c} hint={dt(o.date)} />{!c && <Field label="تفاصيل" type="area" value={o.desc} set={up('desc')} />}</form></Modal>;
}

/* ---- سجل التنفيذ الخاص بكل بند ---- */
export function Records({ id }: { id: string }) {
  const form = RECORDS[id], rs = records(id), on = teacher(), [ed, setEd] = useState<Rec | null>(null);
  const sums = useMemo(() => form.f.filter(f => f.type === 'n' && /ساعات|حصص|الواجبات|الأنشطة|الاختبارات|مرات|أيام/.test(f.t)).map(f => ({ t: f.t, n: rs.reduce((a, r) => a + (+r.v[f.k] || 0), 0) })).filter(x => x.n), [rs, form]);
  const show = (f: typeof form.f[0], v?: string) => !v ? '–' : f.type === 'd' ? dt(v) : f.type === 'u' && safeUrl(v) ? <a href={safeUrl(v)} target="_blank" rel="noopener noreferrer">فتح الرابط</a> : v;
  return <section className="recs"><div className="hd"><div><h2>{form.t}</h2><p className="sub">{rs.length ? `${rs.length} مدوّن${sums.map(s => `، مجموع ${s.t} ${s.n}`).join('')}` : on ? 'دوّني كل تنفيذ في وقته، فيُضاف جدوله إلى تقرير القسم.' : 'لا تدوين بعد.'}</p></div>{on && <button className="btn line" onClick={() => setEd({ id: '', item: id, v: form.f[0].type === 'd' ? { f0: today() } : {} })}><Icon n="plus" />تدوين جديد</button>}</div>
    {rs.length > 0 && <div className="rtab"><table><thead><tr>{form.f.map(f => <th key={f.k}>{f.t}</th>)}{on && <th><span className="vh">تعديل</span></th>}</tr></thead><tbody>{rs.map(r => <tr key={r.id}>{form.f.map(f => <td key={f.k} data-l={f.t}>{show(f, r.v[f.k])}</td>)}{on && <td className="ac"><button className="mini" onClick={() => setEd(r)}>تعديل</button></td>}</tr>)}</tbody></table></div>}
    {ed && <RecForm id={id} r={ed} close={() => setEd(null)} />}</section>;
}
function RecForm({ id, r, close }: { id: string; r: Rec; close: () => void }) {
  const form = RECORDS[id], [v, set] = useState(r.v), up = (k: string) => (x: string) => set({ ...v, [k]: x });
  const rm = async () => { try { await store.remove('records', r.id); toast('حُذف التدوين.', 'تراجع', () => store.save('records', r.id, { item: id, v: r.v, createdAt: r.createdAt }, 20)); close(); } catch { toast('تعذر الحذف. أعيدي المحاولة.'); } };
  return <Modal title={form.t} close={close} foot={<><button className="btn" form="rcf">حفظ التدوين</button>{r.id && <button className="btn line red" onClick={rm}>حذف</button>}</>}><form id="rcf" className="form" onSubmit={e => { e.preventDefault(); if (!Object.entries(v).some(([k, x]) => x?.trim() && !(k === 'f0' && form.f[0].type === 'd'))) return toast('اكتبي حقلًا واحدًا على الأقل غير التاريخ.'); store.save('records', r.id || newId(), { item: id, v, ...(r.id ? {} : { createdAt: Date.now() }) }, 20); touch(id); toast('حُفظ التدوين.'); close(); }}>
    {form.f.map(f => <Field key={f.k} label={f.t} value={v[f.k]} set={up(f.k)} type={{ d: 'date', n: 'number', a: 'area', s: 'pick', u: 'url' }[f.type] || 'text'} opts={f.opts} hint={f.type === 'd' ? dt(v[f.k]) : undefined} />)}</form></Modal>;
}
