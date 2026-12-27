import { useEffect, useState } from 'react';
import { ITEMS, ORDER, SECTIONS, STATUS, secIds, type Period } from '../data/structure';
import { el } from '../data/chem';
import { sb, siteUrl } from '../lib/supabase';
import { store, useStore } from '../lib/store';
import { dt, evCount, evOf, item, profile, status } from '../lib/calc';
import { Area, Field, Icon, Rating, Rubric, ask, teacher, toast } from '../ui/kit';

interface Access { id: string; code: string; reviewer: string | null; reviewer_name: string | null; created_at: string }
function Invite() {
  const [l, set] = useState<Access[] | null>(null), [bad, setBad] = useState(false);
  const load = async () => { const r = await sb.from('pf_access').select('id,code,reviewer,reviewer_name,created_at').eq('owner', store.uid).order('created_at'); setBad(!!r.error); if (r.data) set(r.data); };
  useEffect(() => { load(); }, []);
  const make = async () => { const code = [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''), r = await sb.from('pf_access').insert({ code }); if (r.error) toast('تعذر إنشاء الدعوة. أعيدي المحاولة.'); load(); };
  const drop = async (a: Access) => { if (!await ask(a.reviewer ? `تتوقف صلاحية ${a.reviewer_name || 'المراجِعة'} على ملفك فورًا.` : 'يتوقف رابط الدعوة عن العمل.', 'إيقاف')) return; const r = await sb.from('pf_access').delete().eq('id', a.id); toast(r.error ? 'تعذر الإيقاف. أعيدي المحاولة.' : 'أُوقفت الصلاحية.'); load(); };
  const copy = (t: string) => navigator.clipboard.writeText(t).then(() => toast('نُسخ رابط الدعوة.'), () => toast('تعذر النسخ. اضغطي مطولًا على الرابط لنسخه.'));
  return <section className="invite"><h2>دعوة المديرة</h2><p>أنشئي رابط دعوة وأرسليه إلى المديرة. تدخل بحسابها، فتقرأ الملف كاملًا وتكتب تقديراتها وملاحظاتها. لا تستطيع تعديل بياناتك، ولا تستطيعين تعديل تقديراتها. يعمل الرابط لشخص واحد خلال 30 يومًا.</p>{bad && <p className="warn">تعذر تحميل الدعوات. <button className="mini" onClick={load}>إعادة المحاولة</button></p>}
    <ul>{l?.map(a => { const u = siteUrl() + '#join-' + a.code; return <li key={a.id}>{a.reviewer ? <span><b>{a.reviewer_name || 'مراجِعة'}</b> لديها صلاحية المراجعة</span> : <><code dir="ltr">{u}</code><button className="btn line" onClick={() => copy(u)}>نسخ الرابط</button></>}<button className="mini red" onClick={() => drop(a)}>إيقاف</button></li>; })}</ul><button className="btn" onClick={make}><Icon n="plus" />إنشاء رابط دعوة</button></section>;
}
export default function Review() {
  useStore(); const rv = store.review, its = rv.items || {}, n = Object.values(its).filter(v => v.mid || v.fin).length, two = (a?: number | null, b?: number | null) => `${a || '–'} / ${b || '–'}`;
  if (teacher()) {
    const diff = ORDER.filter(i => its[i] && (['mid', 'fin'] as Period[]).some(p => its[i][p] && item(i)[p] && its[i][p] !== item(i)[p])), noted = ORDER.filter(i => its[i]?.note);
    return <div className="rev"><header className="hd top"><div><h1>مراجعة المديرة</h1><p>{n ? `قيّمت ${n} من ${ORDER.length} بندًا. آخر تحديث: ${dt(rv.updatedAt)}` : 'لم تبدأ المراجعة بعد.'}</p></div></header>
      {(n > 0 || rv.pos || rv.rec) && <><div className="duo"><section><h2>الإيجابيات</h2><p>{rv.pos || 'لم تُكتب بعد.'}</p></section><section><h2>التوصيات</h2><p>{rv.rec || 'لم تُكتب بعد.'}</p></section></div><h2>بنود يختلف فيها التقديران</h2><p className="sub">الرقم الأول للنصف سنوية والثاني للنهائية.</p>{diff.length ? <ul className="rows">{diff.map(i => <li key={i}><a href={'#i-' + i}>{ITEMS[i].t}</a><span>أنتِ <b>{two(item(i).mid, item(i).fin)}</b></span><span>المديرة <b>{two(its[i].mid, its[i].fin)}</b></span></li>)}</ul> : <p className="sub">لا اختلاف حتى الآن.</p>}{noted.length > 0 && <><h2>ملاحظات على البنود</h2><ul className="rows n">{noted.map(i => <li key={i}><a href={'#i-' + i}>{ITEMS[i].t}</a><p>{its[i].note}</p></li>)}</ul></>}</>}<Invite /></div>;
  }
  const put = (i: string, x: object) => store.saveReview({ items: { ...its, [i]: { ...its[i], ...x } } });
  return <div className="rev"><header className="hd top"><div><h1>مراجعة ملف {profile().name || 'المعلمة'}</h1><p>قيّمتِ {n} من {ORDER.length} بندًا. يُحفظ كل تغيير تلقائيًا.</p></div></header>
    {SECTIONS.map((s, q) => { const ids = secIds(s); return <details className="rs" key={s.n} open={q === 0 || undefined}><summary><b className={'chip sh' + el(s.n).shell} dir="ltr">{el(s.n).sym}</b><span>{s.t}</span><small>{ids.filter(i => its[i]?.mid || its[i]?.fin).length} من {ids.length}</small></summary><Rubric n={s.n} />{ids.map(i => <div className="ri" key={i}><div><h3><a href={'#i-' + i}>{ITEMS[i].t}</a></h3><p className="sub">{STATUS[status(i)]}، {evCount(evOf(i).length)}، تقدير المعلمة {two(item(i).mid, item(i).fin)}</p>{item(i).desc && <p>{item(i).desc}</p>}</div><div className="rr"><span>النصف سنوية</span><Rating label="النصف سنوية" value={its[i]?.mid || null} on set={v => put(i, { mid: v })} /><span>النهائية</span><Rating label="النهائية" value={its[i]?.fin || null} on set={v => put(i, { fin: v })} /><div className="fld area"><label htmlFor={'r' + i}>ملاحظة</label><Area id={'r' + i} rows={2} value={its[i]?.note || ''} onChange={v => put(i, { note: v })} /></div></div></div>)}</details>; })}
    <div className="form"><Field label="الإيجابيات" type="area" value={rv.pos} set={v => store.saveReview({ pos: v })} /><Field label="التوصيات" type="area" value={rv.rec} set={v => store.saveReview({ rec: v })} /></div></div>;
}
