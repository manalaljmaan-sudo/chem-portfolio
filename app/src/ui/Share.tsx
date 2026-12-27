import { useEffect, useState } from 'react';
import { sb, siteUrl } from '../lib/supabase';
import { store } from '../lib/store';
import { Icon, Modal, ask, toast } from './kit';

/* رابط اطلاع واحد للجهة المقيِّمة، يعمل بلا حساب ويمكن إيقافه */
export function Share({ close }: { close: () => void }) {
  const [code, setCode] = useState<string | null>(null), [st, setSt] = useState<'load' | 'ok' | 'bad'>('load'), [busy, setBusy] = useState(false), url = code ? siteUrl() + '?v=' + code : '';
  const load = async () => { setSt('load'); const r = await sb.from('pf_shares').select('code').eq('owner', store.uid).limit(1); if (r.error) return setSt('bad'); setCode(r.data[0]?.code || null); setSt('ok'); };
  useEffect(() => { load(); }, []);
  const make = async () => { setBusy(true); const c = [...crypto.getRandomValues(new Uint8Array(32))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789012'[b % 32]).join(''), r = await sb.from('pf_shares').insert({ code: c }); setBusy(false); if (r.error) return toast('تعذر إنشاء الرابط. أعيدي المحاولة.'); setCode(c); };
  const stop = async () => { if (!await ask('يتوقف الرابط فورًا عند كل من وصله. يمكنك إنشاء رابط جديد لاحقًا.', 'إيقاف الرابط')) return; const r = await sb.from('pf_shares').delete().eq('owner', store.uid); if (r.error) return toast('تعذر الإيقاف. أعيدي المحاولة.'); setCode(null); toast('أُوقف الرابط.'); };
  const copy = () => navigator.clipboard.writeText(url).then(() => toast('نُسخ الرابط.'), () => toast('تعذر النسخ. اضغطي مطولًا على الرابط لنسخه.'));
  const send = () => navigator.share({ title: 'ملف الأداء المهني', url }).catch(() => { /* أُلغيت المشاركة */ });
  return <Modal title="مشاركة الملف مع الجهة" close={close} foot={code ? <>{'share' in navigator && <button className="btn" onClick={send}>إرسال الرابط</button>}<button className="btn line" onClick={copy}>نسخ الرابط</button></> : st === 'ok' ? <button className="btn" disabled={busy} onClick={make}><Icon n="link" />إنشاء رابط الاطلاع</button> : undefined}>
    <p>يفتح الرابط ملفك كاملًا للاطلاع والطباعة، بلا حساب ولا كلمة مرور. لا يستطيع من يفتحه تعديل شيء.</p>
    {st === 'load' && <p className="sub">يُحمّل…</p>}{st === 'bad' && <p className="warn">تعذر تحميل الرابط. <button className="mini" onClick={load}>إعادة المحاولة</button></p>}
    {code && <><p className="slink"><code dir="ltr">{url}</code></p><div className="acts"><a className="mini" href={url} target="_blank" rel="noopener">شاهديه كما تراه الجهة</a><button className="mini red" onClick={stop}>إيقاف الرابط</button></div></>}
    <p className="sub">لا يظهر فيه رقم التواصل ولا البريد ولا الرقم الوظيفي. كل من يصله الرابط يرى الشواهد، فراجعي ما فيها من أسماء الطالبات وصورهن قبل الإرسال.</p></Modal>;
}
