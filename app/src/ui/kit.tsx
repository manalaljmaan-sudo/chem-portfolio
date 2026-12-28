import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { I } from './icons';
import { SCALE, STATUS, RUBRIC, type Period } from '../data/structure';
import { store, fileUrl, type Evidence } from '../lib/store';
import { status, val } from '../lib/calc';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const Icon = ({ n }: { n: string }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={I[n] || ''} /></svg>;
export const teacher = () => store.role === 'teacher';

/* خمسة إلكترونات في غلاف التكافؤ: كل نقرة تملأ الغلاف حتى التقدير المختار */
export function Rating({ label, value, on, set }: { label: string; value: number | null; on: boolean; set: (v: number | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const pick = (k: number) => {
    const v = value === k ? null : k; set(v);
    if (v && box.current && !calm()) gsap.fromTo([...box.current.children].slice(0, v), { scale: .7 }, { scale: 1, duration: .45, stagger: .035, ease: 'back.out(2.4)', clearProps: 'scale' });
  };
  return <div className="rating"><div ref={box} role="radiogroup" aria-label={label} onKeyDown={e => {
    const d = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault();
    const b = [...box.current!.children] as HTMLElement[]; b[(b.indexOf(document.activeElement as HTMLElement) + d + 5) % 5].focus();
  }}>{[1, 2, 3, 4, 5].map(k => <button key={k} type="button" role="radio" aria-checked={value === k} aria-label={`${k}: ${SCALE[k]}`} disabled={!on} className={value && value >= k ? 'on' : ''} onClick={() => pick(k)}>{k}</button>)}</div>
    <span>{value ? SCALE[value] : 'لم يُقيّم بعد'}</span></div>;
}
export const rate = (id: string, p: Period, v: number | null) => store.save('items', id, { [p]: v, ...(v && status(id) === 'none' ? { status: 'doing' } : {}) }, 300);
export const touch = (id: string) => { if (status(id) === 'none') store.save('items', id, { status: 'doing' }); };

export const Status = ({ id }: { id: string }) => { const s = status(id); return <span className={'st ' + s}><i />{STATUS[s]}</span>; };
/* فلك ذرّي صغير: سهم لأعلى للنصفية وسهم لأسفل للنهائية */
export const Spins = ({ id }: { id: string }) => { const a = val(id, 'mid'), b = val(id, 'fin'); return <span className="spins" title="النصف سنوية ثم النهائية"><span className={a ? 'on' : ''}><small>نصفي</small>{a ?? '–'}</span><span className={b ? 'on' : ''}><small>نهائي</small>{b ?? '–'}</span></span>; };
export const Rubric = ({ n, marks = [], open }: { n: string; marks?: (number | null)[]; open?: boolean }) => <details className="rubric" open={open}><summary>معنى كل تقدير في هذا القسم</summary><ol>{[5, 4, 3, 2, 1].map(k => <li key={k} className={marks.includes(k) ? 'on' : ''}><b>{k}</b><div><strong>{SCALE[k]}</strong><p>{RUBRIC[n][k - 1]}</p></div></li>)}</ol><p className="sub">ملخص من الدليل الإرشادي لوزارة التعليم.</p></details>;

export function Area({ value, onChange, rows = 3, ...p }: { value: string; onChange: (v: string) => void; rows?: number; id?: string; disabled?: boolean; name?: string; placeholder?: string }) {
  const r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = r.current!; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }, [value]);
  return <textarea ref={r} rows={rows} value={value} onChange={e => onChange(e.target.value)} {...p} />;
}
export function Field({ label, type = 'text', value, set, opts, on = true, required, hint }: { label: string; type?: string; value?: string; set: (v: string) => void; opts?: string[]; on?: boolean; required?: boolean; hint?: string }) {
  const id = useId(), v = value ?? '';
  return <div className={'fld ' + type}><label htmlFor={id}>{label}</label>
    {type === 'area' ? <Area id={id} value={v} onChange={set} disabled={!on} /> :
      type === 'pick' ? <select id={id} value={v} disabled={!on} onChange={e => set(e.target.value)}><option value="">اختاري</option>{opts!.map(o => <option key={o}>{o}</option>)}</select> :
        <input id={id} type={type} value={v} disabled={!on} required={required} onChange={e => set(e.target.value)} {...(type === 'number' ? { min: 0, step: 'any', inputMode: 'decimal' as const } : {})} {...(['url', 'email', 'tel'].includes(type) ? { dir: 'ltr' } : {})} {...(type === 'url' ? { pattern: 'https?://.+', placeholder: 'https://' } : {})} />}
    {hint && <small>{hint}</small>}</div>;
}
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty"><svg viewBox="0 0 80 80" aria-hidden="true"><ellipse cx="40" cy="40" rx="34" ry="13" /><ellipse cx="40" cy="40" rx="34" ry="13" transform="rotate(60 40 40)" /><ellipse cx="40" cy="40" rx="34" ry="13" transform="rotate(-60 40 40)" /><circle cx="40" cy="40" r="4" /></svg><p>{children}</p></div>;

export function Modal({ title, close, children, foot, wide }: { title: string; close: () => void; children: ReactNode; foot?: ReactNode; wide?: boolean }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = r.current!; d.showModal(); if (!calm()) gsap.fromTo(d, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .28, ease: 'power3.out', clearProps: 'all' }); return () => d.close(); }, []);
  return <dialog ref={r} className={wide ? 'wide' : ''} aria-label={title} onCancel={e => { e.preventDefault(); close(); }} onMouseDown={e => { if (e.target === r.current) close(); }}>
    <div className="dlg"><header><h2>{title}</h2><button type="button" className="ib" aria-label="إغلاق" onClick={close}><Icon n="x" /></button></header><div className="bd">{children}</div>{foot && <footer>{foot}</footer>}</div></dialog>;
}

/* تنبيهات وتأكيد */
type T = { t: string; act?: string; fn?: () => void }; let push: (t: T | null) => void = () => {}; let askFn: (q: { q: string; yes: string; r: (b: boolean) => void }) => void = () => {};
export const toast = (t: string, act?: string, fn?: () => void) => push({ t, act, fn });
export const ask = (q: string, yes: string) => new Promise<boolean>(r => askFn({ q, yes, r }));
export function Notices() {
  const [t, setT] = useState<T | null>(null), [q, setQ] = useState<{ q: string; yes: string; r: (b: boolean) => void } | null>(null);
  push = setT; askFn = setQ;
  useEffect(() => { if (!t) return; const w = setTimeout(() => setT(null), t.act ? 7000 : 3600); return () => clearTimeout(w); }, [t]);
  const end = (b: boolean) => { q?.r(b); setQ(null); };
  return <><div id="toast" role="status" className={t ? 'on' : ''}>{t?.t}{t?.act && <button onClick={() => { t.fn?.(); setT(null); }}>{t.act}</button>}</div>
    {q && <Modal title="تأكيد" close={() => end(false)} foot={<><button className="btn" onClick={() => end(true)}>{q.yes}</button><button className="btn line" onClick={() => end(false)}>إلغاء</button></>}><p>{q.q}</p></Modal>}</>;
}

export function useFile(path?: string) {
  const [u, set] = useState(''), [bad, setBad] = useState(false);
  useEffect(() => { let live = true; set(''); setBad(false); if (path) fileUrl(path).then(x => live && set(x), () => live && setBad(true)); return () => { live = false; }; }, [path]);
  return { url: u, bad };
}
/* تقرير منشور مع صور صفحاته: x.pdf ومعه x-1.jpg و x-2.jpg … */
export const pageImgs = (e: Evidence) => /\.pdf#\d+$/.test(e.url || '') ? [e.url!.replace(/\.pdf#(\d+)$/, (_, n) => `-${+n + 1}.jpg`)] : e.pages && e.url ? Array.from({ length: e.pages }, (_, i) => e.url!.replace(/\.pdf$/, `-${i + 1}.jpg`)) : [];
export const kindOf = (e: Evidence) => e.pages ? 'PDF' : /\.docx$/.test(e.url || '') ? 'مستند' : e.type?.startsWith('image/') ? 'صورة' : e.url ? 'رابط' : e.type === 'application/pdf' ? 'PDF' : e.type?.startsWith('video/') ? 'فيديو' : /presentation|powerpoint/.test(e.type || '') ? 'عرض' : /sheet|excel/.test(e.type || '') ? 'جدول' : /word/.test(e.type || '') ? 'مستند' : 'ملف';
export function Thumb({ e }: { e: Evidence }) {
  const pg = pageImgs(e)[0], img = !!pg || e.type?.startsWith('image/'), { url, bad } = useFile(img ? pg || e.path || safeUrl(e.url) : undefined);
  return img && !bad ? <span className="thumb">{url && <img src={url} alt="" loading="lazy" />}</span> : <span className="thumb k"><Icon n={e.url && !/\.docx$/.test(e.url) ? 'link' : e.type?.startsWith('video/') ? 'play' : 'file'} /><small>{kindOf(e)}</small></span>;
}
export const safeUrl = (u?: string) => u && /^https?:\/\//i.test(u) ? u : undefined;
export const Num = ({ v }: { v: string | number }) => {
  const r = useRef<HTMLElement>(null), n = parseFloat(String(v));
  useEffect(() => { const e = r.current!; if (!n || calm()) { e.textContent = String(v); return; } const o = { x: 0 }, d = String(v).includes('.') ? 1 : 0, t = gsap.to(o, { x: n, duration: 1, ease: 'power2.out', onUpdate: () => { e.textContent = o.x.toFixed(d); }, onComplete: () => { e.textContent = String(v); } }); return () => { t.kill(); }; }, [v]);
  return <b ref={r}>{v}</b>;
};
