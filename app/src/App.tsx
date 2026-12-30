import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ITEMS, ORDER, PAGES, SECTIONS } from './data/structure';
import { ELEMENTS, el } from './data/chem';
import { shareCode } from './lib/supabase';
import { store, useStore, type Evidence } from './lib/store';
import { DOCS, back, docOf } from './data/docs';
import { electrons, fold } from './lib/calc';
import { cineOn } from './ui/Cine';
import { FlatAtom, secHref, secName } from './ui/Atom';
import { Share } from './ui/Share';
import { Icon, Modal, Notices, calm } from './ui/kit';
import { Auth, BadLink, NotOwner, NewPassword } from './pages/Auth';
import Home from './pages/Home';
import Profile from './pages/Profile';
import SectionPage from './pages/Section';
import ItemPage from './pages/Item';
import Library from './pages/Library';
const Analytics = lazy(() => import('./pages/Analytics')), Reports = lazy(() => import('./pages/Reports')), DocPage = lazy(() => import('./pages/Doc'));

const useHash = () => { const [h, set] = useState(location.hash.slice(1)); useEffect(() => { const f = () => set(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return h; };
class Guard extends Component<{ children: ReactNode; k: string }, { bad: boolean }> {
  state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; }
  componentDidUpdate(p: { k: string }) { if (p.k !== this.props.k && this.state.bad) this.setState({ bad: false }); }
  render() { return this.state.bad ? <div className="wait"><p>تعذر عرض هذه الصفحة. بياناتك محفوظة.</p><button className="btn" onClick={() => location.reload()}>إعادة التحميل</button></div> : this.props.children; }
}
const Wait = ({ t = 'يُفتح الملف…' }) => <div className="wait"><FlatAtom e={Array(12).fill(0)} /><p>{t}</p></div>;

function page(h: string) {
  const [k, a = '', b] = h.split('-');
  if (k === 'p') return { nav: '01', el: <Profile k={Math.min(7, Math.max(1, +a || 1))} /> };
  const s = SECTIONS.find(x => x.n === a), id = a + '-' + b;
  if (k === 's' && s) return { nav: a, el: <SectionPage s={s} key={a} /> };
  if (k === 'i' && ITEMS[id]) return { nav: a, el: <ItemPage id={id} key={id} /> };
  const d = k === 'r' && DOCS.find(x => x.k === a); if (d) return { nav: d.item.slice(0, 2), el: <DocPage d={d} n={+b || 0} key={a + (b || '')} /> };
  if (k === 'evidence') return { nav: k, el: <Library sec={s && a} key={a} /> };
  if (k === 'analytics') return { nav: k, el: <Analytics /> };
  if (k === 'reports') return { nav: k, el: <Reports sec={s && a} key={a} /> };
  return { nav: 'home', el: <Home /> };
}
const LINKS = [['evidence', 'box', 'مركز الشواهد'], ['analytics', 'chart', 'التحليلات'], ['reports', 'doc', 'التقارير والطباعة']];

function Finder({ close }: { close: () => void }) {
  const [q, set] = useState(''), all = [...ELEMENTS.map(x => [secHref(x.n), secName(x.n), 'قسم']), ...ORDER.map(i => ['#i-' + i, ITEMS[i].t, ITEMS[i].s.t]), ...PAGES.map((p, i) => ['#p-' + (i + 1), p.t, 'البيانات المهنية']), ...LINKS.map(l => ['#' + l[0], l[2], '']), ...Object.entries(store.data.evidence).filter(([, e]) => !e.deletedAt).map(([, e]) => [docOf(e as Evidence) ? '#r-' + docOf(e as Evidence)! : e.items?.[0] ? '#i-' + e.items[0] : '#evidence', e.title, 'شاهد'])];
  const r = all.filter(x => fold(x[1] + ' ' + x[2]).includes(fold(q.trim()))).slice(0, 40);
  return <Modal title="البحث في الملف" close={close}><div className="srch"><Icon n="search" /><input type="search" autoFocus value={q} onChange={e => set(e.target.value)} placeholder="بند أو قسم أو شاهد" aria-label="بحث" onKeyDown={e => { if (e.key === 'Enter' && r[0]) { location.hash = r[0][0]; close(); } }} /></div><div className="found">{r.map((x, i) => <a key={i} href={x[0]} onClick={close}>{x[1]}<small>{x[2]}</small></a>)}{!r.length && <p className="sub">لا نتيجة. جرّبي كلمة أقصر.</p>}</div></Modal>;
}
function Shell() {
  const s = useStore(), h = useHash(), { nav, el: view } = page(h), [open, setOpen] = useState(false), [rail, setRail] = useState(() => { try { return !!localStorage.getItem('chem-rail'); } catch { return false; } }), [find, setFind] = useState(false), [peek, setPeek] = useState(false), [, face] = useState(0), film = (nav === 'home' || h.startsWith('s-')) && cineOn(), slim = film ? !peek : rail, [share, setShare] = useState(false), owner = s.role === 'teacher', main = useRef<HTMLElement>(null), e = electrons(), first = useRef(true);
  useLayoutEffect(() => {
    const y = back.h === h ? back.y : 0; scrollTo(0, y); if (y) { requestAnimationFrame(() => scrollTo(0, y)); setTimeout(() => scrollTo(0, y), 80); } if (!h.startsWith('r-')) back.h = ''; setOpen(false); if (first.current) { first.current = false; return; } main.current?.focus({ preventScroll: true });
    if (nav === 'home' || calm()) return; const t = gsap.fromTo(main.current, { opacity: 0 }, { opacity: 1, duration: .22, ease: 'power1.out', clearProps: 'opacity' }); return () => { t.kill(); gsap.set(main.current, { clearProps: 'opacity' }); };
  }, [h]);
  useEffect(() => { const f = (x: KeyboardEvent) => { if ((x.metaKey || x.ctrlKey) && x.key === 'k') { x.preventDefault(); setFind(true); } if (x.key === 'Escape') setOpen(false); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  useEffect(() => { const f = () => face(x => x + 1); addEventListener('chem-face', f); return () => removeEventListener('chem-face', f); }, []);
  const toggle = () => { if (innerWidth < 900) return setOpen(!open); if (film) return setPeek(!peek); setRail(!rail); try { localStorage.setItem('chem-rail', rail ? '' : '1'); } catch { /* تفضيل غير محفوظ */ } };
  const cur = (k: string) => nav === k ? 'page' as const : undefined;
  return <div className={'app' + (open ? ' open' : '') + (slim ? ' rail' : '')}><a className="skip" href="#main" onClick={x => { x.preventDefault(); main.current?.focus(); }}>تجاوز إلى المحتوى</a>
    <aside id="side"><a className="brand" href="#home" aria-label="الرئيسية"><svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="20" rx="17" ry="7" /><ellipse cx="20" cy="20" rx="17" ry="7" transform="rotate(60 20 20)" /><ellipse cx="20" cy="20" rx="17" ry="7" transform="rotate(-60 20 20)" /><circle cx="20" cy="20" r="3.4" /></svg><span>ملف الأداء المهني</span></a>
      <nav aria-label="التنقل الرئيسي"><a href="#home" aria-current={cur('home')} title="الرئيسية"><Icon n="home" /><span>الرئيسية</span></a><hr />
        {ELEMENTS.map((x, i) => <a key={x.n} href={secHref(x.n)} aria-current={cur(x.n)} title={secName(x.n)}><b className={'chip' + (e[i] >= 1 ? ' full' : '')} dir="ltr" style={{ ['--p' as any]: e[i] }}>{el(x.n).sym}</b><span>{secName(x.n)}</span></a>)}<hr />
        {LINKS.map(l => <a key={l[0]} href={'#' + l[0]} aria-current={cur(l[0])} title={l[2]}><Icon n={l[1]} /><span>{l[2]}</span></a>)}</nav></aside><div id="shade" onClick={() => setOpen(false)} />
    <div id="page"><header id="top"><button className="ib" onClick={toggle} aria-label="إظهار القائمة أو طيّها" aria-expanded={open || !slim}><Icon n="side" /></button><button className="findb" onClick={() => setFind(true)}><Icon n="search" /><span>ابحثي عن بند أو شاهد</span></button>
      {owner && <button className={'save ' + s.state} disabled={s.state !== 'error'} onClick={store.retry} aria-live="polite" title={s.err}><i />{{ idle: '', saving: 'جارٍ الحفظ', saved: 'محفوظ', error: 'لم يُحفظ. إعادة المحاولة' }[s.state]}</button>}{owner ? <><button className="btn sharb" onClick={() => setShare(true)}><Icon n="link" />مشاركة</button><button className="mini out" onClick={() => store.signOut()}>خروج</button></> : <><span className="ro">للاطلاع فقط</span>{!shareCode && <button className="mini out" onClick={() => { store.login = true; store.emit(); }}>دخول المعلمة</button>}</>}</header>
      <main id="main" ref={main} tabIndex={-1}><Guard k={h}><Suspense fallback={<Wait t="تُفتح الصفحة…" />}>{view}</Suspense></Guard></main></div>
    <nav id="tabs" aria-label="تنقل سريع"><a href="#home" aria-current={cur('home')}><Icon n="home" />الرئيسية</a><a href="#evidence" aria-current={cur('evidence')}><Icon n="box" />الشواهد</a><button className="core" onClick={() => setOpen(!open)} aria-expanded={open}><b dir="ltr">{ELEMENTS.find(x => x.n === nav)?.sym || 'Mg'}</b>الأقسام</button><a href="#analytics" aria-current={cur('analytics')}><Icon n="chart" />التحليلات</a><a href="#reports" aria-current={cur('reports')}><Icon n="doc" />التقارير</a></nav>
    {share && <Share close={() => setShare(false)} />}{find && <Finder close={() => setFind(false)} />}</div>;
}
export default function App() {
  const s = useStore();
  return <>{s.recovery ? <NewPassword /> : s.role === 'loading' ? <Wait /> : s.role === 'out' || (s.login && s.role === 'viewer') ? <Auth /> : s.role === 'none' ? <NotOwner /> : s.role === 'badlink' ? <BadLink /> : s.role === 'error' ? <div className="wait"><FlatAtom e={Array(12).fill(0)} /><p>تعذر الوصول إلى البيانات. تحققي من الاتصال.</p><button className="btn" onClick={() => store.load()}>إعادة المحاولة</button></div> : <Shell />}<Notices /></>;
}
