import { secIds, type Section } from '../data/structure';
import { useStore } from '../lib/store';
import { done, evCount, secEv } from '../lib/calc';
import { LOOKS } from '../ui/Looks';
import { Icon } from '../ui/kit';
import { Scholar, Tile } from '../ui/Tile';

export default function SectionPage({ s }: { s: Section }) {
  useStore(); const ids = secIds(s), Look = LOOKS[s.n], ev = secEv(ids);
  return <div className={'sec look' + s.n}><header className="shead"><Tile n={s.n} mass={ev ? String(ev) : ''} /><div><h1>{s.t}</h1><p>{s.d}</p>
    <dl><div><dt>المكتمل</dt><dd>{done(ids)}<small> من {ids.length}</small></dd></div><div><dt>الشواهد</dt><dd>{ev}</dd></div><div><dt>الوزن</dt><dd>{s.w}%</dd></div></dl></div><Scholar n={s.n} /></header>
    <div className="sbody"><Look s={s} ids={ids} /></div>
    <footer className="sfoot"><a className="btn line" href={'#reports-' + s.n}><Icon n="doc" />تقرير هذا القسم</a><a className="btn line" href={'#evidence-' + s.n}><Icon n="box" />{ev ? evCount(ev) : 'شواهد القسم'}</a></footer></div>;
}
