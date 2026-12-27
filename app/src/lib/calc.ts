import { SECTIONS, ORDER, SCALE, PAGES, secIds, type Section, type Period } from '../data/structure';
import { store, type Evidence, type ItemDoc, type Rec } from './store';

export type Src = 'self' | 'lead';
export const profile = () => store.data.info.profile || {};
export const report = () => store.data.info.report || {};
export const item = (id: string): ItemDoc => store.data.items[id] || {};
export const evidence = (): Evidence[] => Object.entries(store.data.evidence).filter(([, e]) => !e.deletedAt).map(([id, e]) => ({ ...e, id }) as Evidence).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
export const records = (item: string): Rec[] => Object.entries(store.data.records).filter(([, r]) => r.item === item).map(([id, r]) => ({ ...r, id }) as Rec).sort((a, b) => (b.v?.f0 || '').localeCompare(a.v?.f0 || '') || (b.createdAt || 0) - (a.createdAt || 0));
export const timeline = () => Object.entries(store.data.timeline).map(([id, t]) => ({ ...t, id }) as { id: string; title: string; date?: string; desc?: string }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
export const courses = () => Object.entries(store.data.courses).map(([id, t]) => ({ ...t, id }) as { id: string; title: string; org?: string; hours?: string; date?: string }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

const mean = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
export const val = (id: string, p: Period, src: Src = 'self') => { const v = (src === 'lead' ? store.review.items?.[id] : item(id))?.[p]; return v && v >= 1 && v <= 5 ? v : null; };
export const latest = (id: string, src: Src = 'self') => val(id, 'fin', src) ?? val(id, 'mid', src);
export function secAvg(s: Section, p: Period | 'latest', src: Src = 'self') {
  const ids = secIds(s), v = ids.map(i => p === 'latest' ? latest(i, src) : val(i, p, src)).filter((x): x is number => !!x);
  return { avg: mean(v), rated: v.length, total: ids.length };
}
/* المتوسط الموزون على العناصر التي قُيّم منها بند واحد على الأقل */
export function total(p: Period | 'latest', src: Src = 'self') {
  let sum = 0, w = 0, rated = 0;
  SECTIONS.forEach(s => { const a = secAvg(s, p, src); rated += a.rated; if (a.avg) { sum += a.avg * s.w; w += s.w; } });
  return { avg: w ? sum / w : null, pct: w ? sum / w / 5 * 100 : null, rated, total: ORDER.length };
}
export const status = (id: string) => item(id).status || 'none';
export const done = (ids = ORDER) => ids.filter(i => status(i) === 'done').length;
export const progress = (ids = ORDER) => ids.length ? done(ids) / ids.length : 0;
export const evOf = (id: string) => evidence().filter(e => e.items?.includes(id));
export const pageFilled = (i: number) => { const p = PAGES[i]; return p.courses ? courses().length > 0 : !!p.f?.some(f => profile()[f[0]]); };
export const infoProgress = () => PAGES.filter((_, i) => pageFilled(i)).length / PAGES.length;
/* تقدّم كل قسم من الاثني عشر، بترتيب الإلكترونات */
export const electrons = () => [infoProgress(), ...SECTIONS.map(s => progress(secIds(s)))];

export const f1 = (v: number | null | undefined) => v == null ? '–' : (Math.round(v * 10) / 10).toString();
export const pc = (v: number | null | undefined) => v == null ? '–' : Math.round(v) + '%';
export const grade = (a: number | null | undefined) => a == null ? 'لم يُقيّم بعد' : SCALE[Math.min(5, Math.max(1, Math.round(a)))];
const HF = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
export const dt = (v?: string | number) => { if (!v) return ''; const d = typeof v === 'number' ? new Date(v) : new Date(v + 'T12:00'); return isNaN(+d) ? '' : HF.format(d); };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const plural = (n: number, one: string, two: string, few: string, many: string) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
export const evCount = (n: number) => n ? plural(n, 'شاهد واحد', 'شاهدان', 'شواهد', 'شاهدًا') : 'لا شواهد';
export const fold = (s: string) => s.toLowerCase().replace(/[\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
