import { useEffect, useState } from 'react';
import { sb, siteUrl } from '../lib/supabase';
import { store } from '../lib/store';
import { Icon, Modal, ask, toast } from './kit';

/* طريقتان للمشاهدة بلا حساب: الرابط الأساسي للجميع، أو رابط خاص بالجهة. كلتاهما للقراءة ويمكن إيقافها. */
const say = (t: string) => toast(t);
const copy = (u: string) => navigator.clipboard.writeText(u).then(() => say('نُسخ الرابط.'), () => say('تعذر النسخ. اضغطي مطولًا على الرابط لنسخه.'));
const send = (url: string) => navigator.share({ title: 'ملف الأداء المهني', url }).catch(() => { /* أُلغيت المشاركة */ });
const Link = ({ url }: { url: string }) => <><p className="slink"><code dir="ltr">{url}</code></p><div className="acts">{'share' in navigator && <button className="btn" onClick={() => send(url)}>إرسال</button>}<button className="btn line" onClick={() => copy(url)}>نسخ الرابط</button></div></>;
export function Share({ close }: { close: () => void }) {
  const [code, setCode] = useState<string | null>(null), [open, setOpen] = useState(false), [st, setSt] = useState<'load' | 'ok' | 'bad'>('load'), [busy, setBusy] = useState(false);
  const load = async () => { setSt('load'); const [a, b] = await Promise.all([sb.from('pf_shares').select('code').eq('owner', store.uid).limit(1), sb.from('pf_public').select('owner').eq('owner', store.uid).limit(1)]); if (a.error || b.error) return setSt('bad'); setCode(a.data[0]?.code || null); setOpen(b.data.length > 0); setSt('ok'); };
  useEffect(() => { load(); }, []);
  const run = async (f: () => PromiseLike<{ error: unknown }>, done: () => void) => { setBusy(true); const r = await f(); setBusy(false); if (r.error) say('تعذر الحفظ. أعيدي المحاولة.'); else done(); };
  const make = () => { const c = [...crypto.getRandomValues(new Uint8Array(32))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789012'[b % 32]).join(''); run(() => sb.from('pf_shares').insert({ code: c }), () => setCode(c)); };
  const stop = async () => { if (await ask('يتوقف الرابط الخاص فورًا عند كل من وصله.', 'إيقاف الرابط')) run(() => sb.from('pf_shares').delete().eq('owner', store.uid), () => { setCode(null); say('أُوقف الرابط الخاص.'); }); };
  const toggle = async () => {
    if (open) return run(() => sb.from('pf_public').delete().eq('owner', store.uid), () => { setOpen(false); say('أُغلق الملف أمام المشاهدين.'); });
    if (await ask('يصبح ملفك وشواهدك مرئيين لأي شخص يفتح رابط المنصة. الشواهد الكاملة التي رفعتِها من داخل التقارير لا تظهر فيه.', 'فتح للمشاهدين')) run(() => sb.from('pf_public').insert({}), () => { setOpen(true); say('أصبح الملف متاحًا للمشاهدين.'); });
  };
  return <Modal title="مشاركة الملف" close={close}><p>المشاهدون يقرؤون ويطبعون دون بريد ولا كلمة مرور، ولا يستطيعون تعديل شيء. لا يظهر لهم رقم التواصل ولا البريد ولا الرقم الوظيفي.</p>
    {st === 'load' && <p className="sub">يُحمّل…</p>}{st === 'bad' && <p className="warn">تعذر تحميل حالة المشاركة. <button className="mini" onClick={load}>إعادة المحاولة</button></p>}
    {st === 'ok' && <><section className="shs"><h3>رابط المنصة الأساسي</h3><p className="sub">{open ? 'مفتوح: كل من يفتحه يشاهد الملف مباشرة.' : 'مغلق: يطلب كلمة المرور، ولا يرى غيرك شيئًا.'}</p>{open && <Link url={siteUrl()} />}<button className={open ? 'mini red' : 'btn'} disabled={busy} onClick={toggle}>{open ? 'إغلاقه أمام المشاهدين' : 'فتحه للمشاهدين'}</button></section>
      <section className="shs"><h3>رابط خاص بالمديرة</h3><p className="sub">يصعب تخمينه، ويعمل حتى لو كان الرابط الأساسي مغلقًا. يرى صاحبه الملف كله ومعه الشواهد الكاملة بأسماء الطالبات، فأرسليه إلى المديرة وحدها.</p>{code && <Link url={siteUrl() + '?v=' + code} />}{code ? <button className="mini red" disabled={busy} onClick={stop}>إيقاف الرابط الخاص</button> : <button className="btn line" disabled={busy} onClick={make}><Icon n="link" />إنشاء رابط خاص</button>}</section></>}</Modal>;
}
