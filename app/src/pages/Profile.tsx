import { useState } from 'react';
import { PAGES } from '../data/structure';
import { store, useStore } from '../lib/store';
import { courses, dt, pageFilled, profile } from '../lib/calc';
import { EntryForm, shrink } from '../ui/Editors';
import { Empty, Field, Icon, Num, teacher, toast, useFile } from '../ui/kit';
import { Tile, Scholar } from '../ui/Tile';

export default function Profile({ k }: { k: number }) {
  useStore(); const pg = PAGES[k - 1], p = profile(), on = teacher(), [ed, setEd] = useState<string | null>(null), { url } = useFile(p.photoPath), cs = courses();
  const days = p.licEnd ? Math.ceil((+new Date(p.licEnd + 'T23:59') - Date.now()) / 864e5) : null;
  const photo = async (f?: File) => { if (!f) return; toast('تُرفع الصورة…'); try { store.save('info', 'profile', { photoPath: await store.upload(await shrink(f, 900)) }, 20); toast('حُفظت الصورة.'); } catch { toast('تعذر رفع الصورة. أعيدي المحاولة.'); } };
  return <div className="sec"><header className="shead"><Tile n="01" /><div><h1>البيانات المهنية</h1><p>{on ? 'تُكتب هنا مرة واحدة، وتستخدمها الصفحة الرئيسية وكل التقارير.' : 'المؤهل والخبرة والدورات والرخصة والمدرسة.'}</p></div><Scholar n="01" /></header>
    <div className="idx"><nav aria-label="صفحات البيانات المهنية">{PAGES.map((q, i) => <a key={q.t} href={'#p-' + (i + 1)} aria-current={i + 1 === k ? 'page' : undefined}><i className={pageFilled(i) ? 'on' : ''} />{q.t}</a>)}</nav>
      <div className="sheet" key={k}><h2>{pg.t}</h2>
        {k === 1 && <div className="photoed">{url ? <img className="photo" src={url} alt="الصورة الشخصية" /> : <span className="photo none"><Icon n="id" /></span>}{on && <div><label className="btn line">{p.photoPath ? 'تغيير الصورة' : 'إضافة صورة شخصية'}<input type="file" accept="image/*" hidden onChange={e => { photo(e.target.files?.[0]); e.target.value = ''; }} /></label>{p.photoPath && <button className="mini" onClick={() => store.save('info', 'profile', { photoPath: '' }, 20)}>إزالة الصورة</button>}<p className="sub">اختيارية، وتظهر في الصفحة الرئيسية.</p></div>}</div>}
        {k === 6 && days !== null && <div className={'lic' + (days < 180 ? ' soon' : '')}><Num v={Math.max(0, days)} /><p>{days > 0 ? 'يومًا حتى انتهاء الرخصة' : 'انتهت الرخصة'}<br />{dt(p.licEnd)}</p></div>}
        {pg.courses ? <><div className="hd"><p className="sub">{cs.length ? `${cs.length} مسجلة، مجموع الساعات ${cs.reduce((a, c) => a + (+(c.hours || 0) || 0), 0)}` : on ? 'سجّلي كل دورة مرة واحدة، فتظهر في التقرير تلقائيًا.' : ''}</p>{on && <button className="btn" onClick={() => setEd('')}><Icon n="plus" />إضافة دورة</button>}</div>
          {cs.length ? <ul className="courses">{cs.map(c => <li key={c.id}><div><h3>{c.title}</h3><p>{[c.org, dt(c.date)].filter(Boolean).join('، ')}</p></div>{c.hours && <span><b>{c.hours}</b> ساعة</span>}{on && <button className="mini" onClick={() => setEd(c.id)}>تعديل</button>}</li>)}</ul> : <Empty>لا دورات مسجلة بعد.</Empty>}{on && <p className="sub">صورة الشهادة تُرفع من <a href="#evidence">مركز الشواهد</a> بتصنيف «شهادات الدورات».</p>}</>
          : <div className="form">{pg.f!.filter(x => on || p[x[0]]).map(([key, lab, type, opts]) => <Field key={key} label={lab} type={type} opts={opts} value={p[key]} on={on} set={v => store.save('info', 'profile', { [key]: v })} hint={type === 'date' ? dt(p[key]) : undefined} />)}</div>}
        <div className="pn">{k > 1 ? <a href={'#p-' + (k - 1)}><Icon n="back" /><span>{PAGES[k - 2].t}</span></a> : <span />}{k < 7 && <a className="n" href={'#p-' + (k + 1)}><span>{PAGES[k].t}</span><Icon n="fwd" /></a>}</div></div></div>
    {ed !== null && <EntryForm col="courses" id={ed || undefined} close={() => setEd(null)} />}</div>;
}
