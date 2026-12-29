import type { Evidence } from '../lib/store';
import { MORE } from './more';
/* التقارير التي تُفتح صفحةً تفاعلية داخل المنصة. الاسم في الرابط: #r-… */
export interface DocInfo { k: string; f: string; word?: boolean; item: string; t: string; sub: string }
const F1 = 'الفصل الدراسي الأول 1448هـ';
const BASE: DocInfo[] = [
  { k: 'lessons', f: 'lessons-report', item: '02-19', t: 'تقرير إعداد الدروس', sub: F1 },
  { k: 'batteries', f: 'lesson-batteries', word: true, item: '02-19', t: 'تقرير إعداد درس البطاريات', sub: 'كيمياء 3، الثالث الثانوي' },
  { k: 'homework', f: 'homework-report', item: '02-19', t: 'تقرير الواجبات والاختبارات', sub: F1 },
  { k: 'registers', f: 'registers-report', item: '02-19', t: 'تقرير سجلات المتابعة', sub: F1 },
  { k: 'madrasati', f: 'madrasati-report', word: true, item: '02-19', t: 'تقرير تفعيل منصة مدرستي', sub: F1 },
  { k: 'standby', f: 'standby-report', item: '02-04', t: 'تقرير حصص الانتظار', sub: 'نماذج من الحصص المسندة إليّ، ' + F1 },
  { k: 'duty', f: 'duty-report', item: '02-06', t: 'تقرير المناوبة المدرسية', sub: F1 },
  { k: 'activity', f: 'activity', word: true, item: '02-07', t: 'تقرير النشاط الطلابي', sub: F1 },
  { k: 'curriculum', f: 'curriculum', item: '02-20', t: 'خطط توزيع المنهج', sub: F1 },
  { k: 'parents', f: 'parents-report', item: '04-01', t: 'تقرير التواصل مع أولياء الأمور', sub: F1 },
  { k: 'levels', f: 'levels-report', item: '04-02', t: 'تقرير إشعارات مستويات الطالبات', sub: F1 },
  { k: 'meeting', f: 'meeting-report', item: '04-03', t: 'لقاء أولياء الأمور: الاستعداد لنافس', sub: 'لقاء مجدول، 16 شعبان 1448هـ' },
  { k: 'weekly', f: 'weekly-report', item: '04-05', t: 'تقرير الخطة الأسبوعية للأسرة', sub: F1 },
  { k: 'cards', f: 'cards-report', item: '04-06', t: 'تقرير بطاقات متابعة الطالبة', sub: F1 },
  { k: 'strategies', f: 'strategies-report', item: '05-02', t: 'تقارير استراتيجيات التدريس', sub: F1 },
  { k: 'diagnostic', f: 'diagnostic-report', item: '06-01', t: 'تقرير الاختبارات التشخيصية', sub: F1 },
  { k: 'skills', f: 'skills-report', item: '06-02', t: 'تقرير المهارات المفقودة', sub: F1 },
  { k: 'remedial', f: 'remedial-report', item: '06-03', t: 'تقرير الخطط العلاجية', sub: F1 },
  { k: 'enrich', f: 'enrich-report', item: '06-04', t: 'تقرير الخطط الإثرائية', sub: F1 },
  { k: 'results', f: 'results-report', item: '06-07', t: 'تقرير تحليل النتائج', sub: 'اختبارات الفترتين، ' + F1 },
  { k: 'honor', f: 'honor-report', item: '06-08', t: 'تقرير التحفيز والتكريم', sub: F1 },
  { k: 'nafis', f: 'nafis-report', item: '06-09', t: 'تقرير الاختبارات الوطنية نافس', sub: 'العلوم، الثالث المتوسط، من 1446 إلى 1448هـ' },
  { k: 'initiative', f: 'initiative', word: true, item: '02-10', t: 'المبادرات المدرسية', sub: 'من العلاج إلى التميز، ونحو التميز في القدرات' }
];
/* الترتيب بحسب البند، فيتبع «التالي» ترتيب الأقسام */
export const DOCS: DocInfo[] = [...BASE, ...MORE.map(({ k, f, item, t, sub }) => ({ k, f, item, t, sub }))].map((d, i) => ({ d, i })).sort((a, b) => a.d.item.localeCompare(b.d.item) || a.i - b.i).map(x => x.d);
/* رابط التقرير الذي يفتحه الشاهد، مثل lessons أو strategies-4 (من ‎.pdf#4) */
export const docOf = (e: Evidence) => { const m = /\/files\/duties\/([\w-]+)\.pdf(?:#(\d+))?$/.exec(e.url || ''), d = m && DOCS.find(x => x.f === m[1]); return d ? d.k + (m![2] ? '-' + m![2] : '') : undefined; };
/* موضع القارئة قبل فتح التقرير، لتعود إليه نفسه */
export const back = { h: '', y: 0 };
export const openDoc = (d: string) => { back.h = location.hash.slice(1); back.y = scrollY; location.hash = 'r-' + d; };
