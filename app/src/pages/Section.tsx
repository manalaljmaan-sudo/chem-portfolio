import { SECTIONS, secIds, type Section } from '../data/structure';
import { useStore } from '../lib/store';
import { done, evCount, secEv } from '../lib/calc';
import { LOOKS } from '../ui/Looks';
import { Icon } from '../ui/kit';
import { TINT, cineOn, setLast } from '../ui/Cine';
import { Scholar, Tile } from '../ui/Tile';

export default function SectionPage({ s }: { s: Section }) {
  useStore(); const ids = secIds(s), Look = LOOKS[s.n], ev = secEv(ids), film = cineOn(), k = SECTIONS.indexOf(s);
  return <div className={'sec look' + s.n + (film ? ' film' : '')} style={film ? { ['--shot' as any]: `url(${new URL('files/cine/s' + String(k).padStart(2, '0') + '.webp', document.baseURI).href})`, ['--c' as any]: TINT[k] } : undefined}><header className="shead">{film && <a className="up" href="#home" onClick={() => setLast(k)}><Icon n="back" />العودة إلى العمود</a>}<Tile n={s.n} mass={ev ? String(ev) : ''} /><div><h1>{s.t}</h1><p>{s.d}</p>
    <dl><div><dt>المكتمل</dt><dd>{done(ids)}<small> من {ids.length}</small></dd></div><div><dt>الشواهد</dt><dd>{ev}</dd></div><div><dt>الوزن</dt><dd>{s.w}%</dd></div></dl></div><Scholar n={s.n} /></header>
    <div className="sbody"><Look s={s} ids={ids} /></div>
    <footer className="sfoot"><a className="btn line" href={'#reports-' + s.n}><Icon n="doc" />تقرير هذا القسم</a><a className="btn line" href={'#evidence-' + s.n}><Icon n="box" />{ev ? evCount(ev) : 'شواهد القسم'}</a></footer></div>;
}
