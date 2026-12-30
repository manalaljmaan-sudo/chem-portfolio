import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ITEMS, ORDER } from '../data/structure';
import { useStore } from '../lib/store';
import { done, dt, electrons, evOf, evidence, infoProgress, plural, profile, progress, status, timeline } from '../lib/calc';
import { Atom } from '../ui/Atom';
import { CINE, Cine, cineOn } from '../ui/Cine';
import { PeriodicTable } from '../ui/Table';
import { EntryForm, Preview } from '../ui/Editors';
import { Empty, Icon, Num, Thumb, calm, teacher, useFile } from '../ui/kit';
import type { Evidence } from '../lib/store';
gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  useStore();
  const [old, setOld] = useState(() => !cineOn()), face = (o: boolean) => { try { localStorage.setItem('chem-face', o ? 'old' : ''); } catch { /* تفضيل غير محفوظ */ } scrollTo(0, 0); setOld(o); dispatchEvent(new Event('chem-face')); }, cine = CINE && !old;
  const root = useRef<HTMLDivElement>(null), [ed, setEd] = useState<string | null>(null), [pv, setPv] = useState<Evidence | null>(null);
  const p = profile(), on = teacher(), d = done(), ev = evidence(), tl = timeline(), photo = useFile(p.photoPath).url;
  const next = ORDER.find(i => status(i) === 'doing') || ORDER.find(i => status(i) === 'none');
  const bare = ORDER.filter(i => status(i) === 'done' && !evOf(i).length), doing = ORDER.filter(i => status(i) === 'doing'), loose = ev.filter(e => !e.items?.length);
  const tasks = [
    infoProgress() < 1 && { t: 'أكملي بياناتك المهنية', s: 'تظهر في الغلاف وكل التقارير', h: '#p-1' },
    doing.length && { t: `${plural(doing.length, 'بند واحد', 'بندان', 'بنود', 'بندًا')} قيد التنفيذ`, s: ITEMS[doing[0]].t, h: '#i-' + doing[0] },
    bare.length && { t: `${plural(bare.length, 'بند واحد', 'بندان', 'بنود', 'بندًا')} بلا شاهد رغم اكتماله`, s: ITEMS[bare[0]].t, h: '#i-' + bare[0] },
    loose.length && { t: `${plural(loose.length, 'شاهد واحد', 'شاهدان', 'شواهد', 'شاهدًا')} دون ربط ببند`, s: loose[0].title, h: '#evidence' }
  ].filter(Boolean) as { t: string; s: string; h: string }[];
  useEffect(() => {
    if (calm()) return;
    const c = gsap.context(() => {
      if (!cine) gsap.from('.who > *', { y: 26, opacity: 0, duration: .7, stagger: .06, ease: 'power3.out', clearProps: 'all' });
      if (!cine) gsap.to('.hero .atom', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.from('.pt .cell', { scale: .82, opacity: 0, duration: .5, stagger: .035, ease: 'back.out(1.5)', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pt', start: 'top 86%' } });
      gsap.from('.pt .fill', { scaleY: 0, duration: 1, delay: .4, ease: 'power3.out', scrollTrigger: { trigger: '.pt', start: 'top 86%' } });
      if (root.current!.querySelector('.tl .grow')) gsap.fromTo('.tl .grow', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 80%', end: 'bottom 60%', scrub: .5 } });
    }, root); return () => c.revert();
  }, [cine]);
  return <div ref={root} className="home">
    {cine ? <Cine old={() => face(true)} /> : <section className="hero"><div className="who">{photo && <img className="photo" src={photo} alt={'صورة ' + (p.name || '')} />}
      <h1>{p.name || 'ملف الأداء المهني'}</h1>
      <p className="role">{[p.title, p.subject].filter(Boolean).join('، ') || (on ? 'ابدئي بكتابة بياناتك المهنية، وستظهر هنا وفي كل تقرير.' : 'لم تُكتب البيانات المهنية بعد.')}</p>
      {(p.spec || p.school || p.year) && <p className="role2">{[p.spec && 'التخصص: ' + p.spec, p.school, p.year && 'العام الدراسي ' + p.year].filter(Boolean).join('، ')}</p>}
      <dl className="key"><div><dt>نسبة الإنجاز</dt><dd><Num v={Math.round(progress() * 100)} /><i>%</i><small>{d} من {ORDER.length} بندًا مكتملًا</small></dd></div><div><dt>الشواهد</dt><dd><Num v={ev.length} /><small>تغطي {ORDER.filter(i => evOf(i).length).length} من {ORDER.length} بندًا</small></dd></div></dl>
      {on && next && <div className="cta"><a className="btn gold" href={'#i-' + next}>{doing.length || d ? 'أكملي من حيث توقفتِ' : 'ابدئي بأول بند'}</a><a className="btn ghost" href="#p-1">البيانات المهنية</a></div>}</div>
      <Atom e={electrons()} />
      <p className="cap">ذرة مغنيسيوم: اثنا عشر إلكترونًا، لكل قسم إلكترون. يذهّب الإلكترون حين يكتمل قسمه. يفتح لمس أي إلكترون قسمه.</p>{CINE && on && <button className="newf" onClick={() => face(false)}>الواجهة السينمائية</button>}</section>}

    <section className="wrap tablew"><PeriodicTable gap={<><h2>الجدول الدوري لملفك</h2><p>كل قسم عنصر. العدد أعلى الخلية عدده الذري، وبجانبه عدد شواهده، ويرتفع اللون بقدر ما اكتمل من بنوده.</p></>}
      tail={<nav aria-label="أدوات الملف"><a href="#evidence"><Icon n="box" /><b>مركز الشواهد</b><small>{ev.length ? plural(ev.length, 'شاهد واحد', 'شاهدان', 'شواهد', 'شاهدًا') : 'فارغ'}</small></a><a href="#analytics"><Icon n="chart" /><b>التحليلات</b><small>الاكتمال والشواهد</small></a><a href="#reports"><Icon n="doc" /><b>التقارير</b><small>معاينة وتنزيل PDF</small></a></nav>} /></section>

    <section className={on ? 'wrap duo' : 'wrap'}>{on && <div><h2>ما تبقّى</h2>{tasks.length ? <ul className="tasks">{tasks.map(t => <li key={t.t}><a href={t.h}><i /><div><b>{t.t}</b><small>{t.s}</small></div><Icon n="fwd" /></a></li>)}</ul> : <Empty>{d ? 'لا مهام معلّقة الآن.' : 'لا مهام معلّقة. ابدئي بأي بند، وستظهر هنا خطوته التالية.'}</Empty>}</div>}
      <div><div className="hd"><h2>آخر الشواهد</h2>{ev.length > 0 && <a href="#evidence">كل الشواهد</a>}</div>{ev.length ? <ul className="recent">{ev.slice(0, 5).map(e => <li key={e.id}><button onClick={() => setPv(e)}><Thumb e={e} /><span><b>{e.title}</b><small>{[e.items?.[0] && ITEMS[e.items[0]]?.t, dt(e.date)].filter(Boolean).join('، ')}</small></span></button></li>)}</ul> : <Empty>{on ? <>لم يُضف شاهد بعد. ارفعي أول ملف من <a href="#evidence">مركز الشواهد</a>.</> : 'لم يُضف شاهد بعد.'}</Empty>}</div></section>

    <section className="wrap"><div className="hd"><h2>الخط الزمني للإنجازات</h2>{on && <button className="btn line" onClick={() => setEd('')}><Icon n="plus" />إضافة إنجاز</button>}</div>
      {tl.length ? <ol className="tl"><i className="grow" />{tl.map(t => <li key={t.id}><time>{dt(t.date)}</time><div><h3>{t.title}</h3>{t.desc && <p>{t.desc}</p>}{on && <button className="mini" onClick={() => setEd(t.id)}>تعديل</button>}</div></li>)}</ol> : <Empty>{on ? 'لم يُسجل إنجاز بعد. ابدئي بآخر جائزة أو مبادرة، وترتبها المنصة حسب تاريخها.' : 'لم يُسجل إنجاز بعد.'}</Empty>}</section>
    {ed !== null && <EntryForm col="timeline" id={ed || undefined} close={() => setEd(null)} />}{pv && <Preview e={pv} close={() => setPv(null)} />}
  </div>;
}
