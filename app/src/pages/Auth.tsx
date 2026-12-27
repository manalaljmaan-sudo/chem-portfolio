import { useEffect, useState } from 'react';
import { sb, siteUrl } from '../lib/supabase';
import { store } from '../lib/store';
import { Atom } from '../ui/Atom';
import { toast } from '../ui/kit';

const ERR: [RegExp, string][] = [[/invalid login/i, 'البريد أو كلمة المرور غير صحيحة.'], [/not confirmed/i, 'لم يُؤكد البريد بعد. افتحي رسالة التأكيد ثم سجّلي الدخول.'], [/already registered/i, 'لهذا البريد حساب. سجّلي الدخول به.'], [/rate|seconds/i, 'محاولات كثيرة. انتظري دقيقة ثم أعيدي.'], [/password/i, 'كلمة المرور ضعيفة. اجعليها 8 أحرف فأكثر.'], [/fetch|network/i, 'لا يوجد اتصال بالخادم. تحققي من الإنترنت.'], [/signups/i, 'إنشاء الحسابات متوقف حاليًا.']];
const say = (m: string) => ERR.find(x => x[0].test(m))?.[1] || 'تعذر إكمال الطلب. أعيدي المحاولة.';
const Wrap = ({ children }: { children: React.ReactNode }) => <main className="auth"><div className="stage"><Atom e={Array(12).fill(0)} still /></div><div className="door">{children}</div></main>;

export function Auth() {
  const invited = location.hash.startsWith('#join-');
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>(invited ? 'up' : 'in'), [email, setE] = useState(''), [pw, setP] = useState(''), [busy, setB] = useState(false), [msg, setM] = useState('');
  useEffect(() => { if (invited) try { localStorage.setItem('chem-join', location.hash.slice(6)); } catch { /* يُدخل الرمز يدويًا */ } }, []);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setB(true); setM('');
    const r = mode === 'in' ? await sb.auth.signInWithPassword({ email, password: pw }) : mode === 'up' ? await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: siteUrl() } }) : await sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() });
    setB(false);
    if (r.error) return setM(say(r.error.message));
    if (mode === 'reset') setM('أُرسل رابط إعادة التعيين إلى بريدك. افتحيه من هذا الجهاز نفسه.');
    if (mode === 'up' && !(r.data as any).session) setM('أُرسلت رسالة تأكيد إلى بريدك. افتحيها ثم سجّلي الدخول.');
  };
  return <Wrap><h1>ملف الأداء المهني</h1><p className="lead">{mode === 'in' ? 'سجّلي الدخول لفتح ملفك.' : mode === 'up' ? 'حساب جديد لمراجعة الملف بدعوة من المعلمة.' : 'اكتبي بريدك لنرسل رابط تعيين كلمة مرور جديدة.'}</p>
    <form onSubmit={go}><div className="fld"><label htmlFor="em">البريد الإلكتروني</label><input id="em" type="email" dir="ltr" autoComplete="email" required value={email} onChange={e => setE(e.target.value)} /></div>
      {mode !== 'reset' && <div className="fld"><label htmlFor="pw">كلمة المرور</label><input id="pw" type="password" dir="ltr" minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required value={pw} onChange={e => setP(e.target.value)} /></div>}
      <p className="msg" role="status">{msg}</p><button className="btn gold" disabled={busy}>{busy ? 'لحظة…' : mode === 'in' ? 'تسجيل الدخول' : mode === 'up' ? 'إنشاء الحساب' : 'إرسال الرابط'}</button></form>
    <div className="alt">{mode !== 'in' && <button onClick={() => { setMode('in'); setM(''); }}>لدي حساب</button>}{mode === 'in' && <button onClick={() => { setMode('reset'); setM(''); }}>نسيت كلمة المرور</button>}{mode !== 'up' && <button onClick={() => { setMode('up'); setM(''); }}>لدي دعوة مراجعة</button>}</div></Wrap>;
}
export function Join() {
  const [code, setC] = useState(() => { if (location.hash.startsWith('#join-')) return location.hash.slice(6); try { return localStorage.getItem('chem-join') || ''; } catch { return ''; } }), [name, setN] = useState(''), [m, setM] = useState(''), [b, setB] = useState(false);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setB(true); const r = await sb.rpc('pf_claim', { p_code: code.trim(), p_name: name }); setB(false); if (r.error) return setM(say(r.error.message)); if (!r.data) return setM('الرمز غير صحيح أو استُخدم من قبل. اطلبي رمزًا جديدًا من المعلمة.'); try { localStorage.removeItem('chem-join'); } catch { /* لا شيء */ } location.hash = 'review'; store.load(); };
  return <Wrap><h1>دعوة المراجعة</h1><p className="lead">دخلتِ بالبريد {store.email}. اكتبي الرمز الذي أرسلته لك المعلمة.</p><form onSubmit={go}><div className="fld"><label htmlFor="nm">الاسم</label><input id="nm" required value={name} onChange={e => setN(e.target.value)} /></div><div className="fld"><label htmlFor="cd">رمز الدعوة</label><input id="cd" dir="ltr" required value={code} onChange={e => setC(e.target.value)} /></div><p className="msg" role="status">{m}</p><button className="btn gold" disabled={b}>فتح الملف</button></form><div className="alt"><button onClick={() => store.signOut()}>الخروج والدخول ببريد آخر</button></div></Wrap>;
}
export function NewPassword() {
  const [p, setP] = useState(''), [m, setM] = useState('');
  return <Wrap><h1>كلمة مرور جديدة</h1><form onSubmit={async e => { e.preventDefault(); const r = await sb.auth.updateUser({ password: p }); if (r.error) return setM(say(r.error.message)); store.recovery = false; toast('تغيّرت كلمة المرور.'); store.emit(); }}><div className="fld"><label htmlFor="np">كلمة المرور الجديدة</label><input id="np" type="password" dir="ltr" minLength={8} autoComplete="new-password" required value={p} onChange={e => setP(e.target.value)} /></div><p className="msg" role="status">{m}</p><button className="btn gold">حفظ كلمة المرور</button></form></Wrap>;
}
