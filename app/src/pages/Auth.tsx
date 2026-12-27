import { useState } from 'react';
import { sb, siteUrl } from '../lib/supabase';
import { store } from '../lib/store';
import { Atom } from '../ui/Atom';
import { toast } from '../ui/kit';

const ERR: [RegExp, string][] = [[/invalid login/i, 'البريد أو كلمة المرور غير صحيحة.'], [/not confirmed/i, 'لم يُؤكد البريد بعد. افتحي رسالة التأكيد ثم سجّلي الدخول.'], [/rate|seconds/i, 'محاولات كثيرة. انتظري دقيقة ثم أعيدي.'], [/password/i, 'كلمة المرور ضعيفة. اجعليها 8 أحرف فأكثر.'], [/fetch|network/i, 'لا يوجد اتصال بالخادم. تحققي من الإنترنت.']];
const say = (m: string) => ERR.find(x => x[0].test(m))?.[1] || 'تعذر إكمال الطلب. أعيدي المحاولة.';
const Wrap = ({ children }: { children: React.ReactNode }) => <main className="auth"><div className="stage"><Atom e={Array(12).fill(0)} still /></div><div className="door">{children}</div></main>;

export function Auth() {
  const [mode, setMode] = useState<'in' | 'reset'>('in'), [email, setE] = useState(''), [pw, setP] = useState(''), [busy, setB] = useState(false), [msg, setM] = useState('');
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setB(true); setM('');
    const r = mode === 'in' ? await sb.auth.signInWithPassword({ email, password: pw }) : await sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() });
    setB(false);
    if (r.error) return setM(say(r.error.message));
    if (mode === 'reset') setM('أُرسل رابط إعادة التعيين إلى بريدك. افتحيه من هذا الجهاز نفسه.');
  };
  return <Wrap><h1>ملف الأداء المهني</h1><p className="lead">{mode === 'in' ? 'الدخول لصاحبة الملف وحدها. للاطلاع على الملف افتحوا رابط المشاركة الذي أرسلته المعلمة.' : 'اكتبي بريدك لنرسل رابط تعيين كلمة مرور جديدة.'}</p>
    <form onSubmit={go}><div className="fld"><label htmlFor="em">البريد الإلكتروني</label><input id="em" type="email" dir="ltr" autoComplete="email" required value={email} onChange={e => setE(e.target.value)} /></div>
      {mode !== 'reset' && <div className="fld"><label htmlFor="pw">كلمة المرور</label><input id="pw" type="password" dir="ltr" autoComplete="current-password" required value={pw} onChange={e => setP(e.target.value)} /></div>}
      <p className="msg" role="status">{msg}</p><button className="btn gold" disabled={busy}>{busy ? 'لحظة…' : mode === 'in' ? 'تسجيل الدخول' : 'إرسال الرابط'}</button></form>
    <div className="alt">{mode !== 'in' && <button onClick={() => { setMode('in'); setM(''); }}>لدي حساب</button>}{mode === 'in' && <button onClick={() => { setMode('reset'); setM(''); }}>نسيت كلمة المرور</button>}</div></Wrap>;
}
export const BadLink = () => <Wrap><h1>هذا الرابط لا يعمل</h1><p className="lead">أُوقف الرابط أو نُسخ ناقصًا. اطلبوا من المعلمة رابطًا جديدًا.</p></Wrap>;
export const NotOwner = () => <Wrap><h1>هذا الحساب ليس صاحب الملف</h1><p className="lead">دخلتِ بالبريد {store.email}. الملف يفتح بحساب المعلمة وحده.</p><button className="btn gold" onClick={() => store.signOut()}>الدخول ببريد آخر</button></Wrap>;
export function NewPassword() {
  const [p, setP] = useState(''), [m, setM] = useState('');
  return <Wrap><h1>كلمة مرور جديدة</h1><form onSubmit={async e => { e.preventDefault(); const r = await sb.auth.updateUser({ password: p }); if (r.error) return setM(say(r.error.message)); store.recovery = false; toast('تغيّرت كلمة المرور.'); store.emit(); }}><div className="fld"><label htmlFor="np">كلمة المرور الجديدة</label><input id="np" type="password" dir="ltr" minLength={8} autoComplete="new-password" required value={p} onChange={e => setP(e.target.value)} /></div><p className="msg" role="status">{m}</p><button className="btn gold">حفظ كلمة المرور</button></form></Wrap>;
}
