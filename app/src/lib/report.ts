// @ts-nocheck
/* محرك تقارير مستقل: مكتوب بصيغة مختصرة لأن كل دالة ترسم إحداثيات على صفحة. */
import { SECTIONS, ITEMS, ORDER, STATUS, secIds } from '../data/structure';
import { RECORDS } from '../data/records';
import { ELEMENTS } from '../data/chem';
import { fileUrl } from './store';
import { profile, report, item, evidence, evOf, records, courses, done, progress, status, electrons, secEv, dt } from './calc';

/* محرك التقارير: يرسم صفحات A4 على canvas (تشكيل عربي سليم على كل جهاز) ثم يجمعها في PDF.
   المعاينة على الشاشة هي الصفحة نفسها التي تُطبع. */
export const A4 = { w: 794, h: 1123, m: 52 };
const INK = '#17231e', EM = '#0e5a45', GD = '#a57c33', MUT = '#6b665c', LN = '#d9d2c3', SG = '#e7eee4', IV = '#fbf9f2';
const FT = (s, w = 400, disp) => `${w} ${s}px ${disp ? '"Alexandria Variable",' : ''}"IBM Plex Sans Arabic",Tahoma,sans-serif`;
const meas = document.createElement('canvas').getContext('2d');

function wrap(text, font, max) {
  meas.font = font; meas.direction = 'rtl';
  const out = [];
  String(text ?? '').split('\n').forEach(par => {
    let line = '';
    par.split(/\s+/).forEach(w => {
      while (meas.measureText(w).width > max) { let k = w.length; while (k > 1 && meas.measureText(w.slice(0, k)).width > max) k--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, k)); w = w.slice(k); }
      const t = line ? line + ' ' + w : w;
      if (meas.measureText(t).width > max && line) { out.push(line); line = w; } else line = t;
    });
    out.push(line);
  });
  return out;
}

export class Flow {
  constructor(title) { this.title = title; this.pages = []; this.page(); }
  page(o = {}) { this.p = { ops: [], links: [], bare: o.bare }; this.pages.push(this.p); this.y = o.bare ? 0 : A4.m + 44; }
  get left() { return A4.h - 66 - this.y; }
  need(h) { if (h > this.left) this.page(); }
  op(f) { this.p.ops.push(f); }
  rect(x, y, w, h, c, r = 0) { this.op(g => { g.fillStyle = c; if (r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); }); }
  line(x1, y1, x2, y2, c = LN, w = 1) { this.op(g => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }); }
  put(s, x, y, font, c = INK, al = 'right') { this.op(g => { g.font = font; g.fillStyle = c; g.textAlign = al; g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); }); }
  text(s, { z = 14, w = 400, c = INK, d = 0, x = A4.w - A4.m, mw = A4.w - 2 * A4.m, lh = 1.75, after = 8, al = 'right' } = {}) {
    const font = FT(z, w, d), h = z * lh;
    wrap(s, font, mw).forEach(l => { this.need(h); this.put(l, x, this.y + h * .72, font, c, al); this.y += h; });
    this.y += after;
  }
  h1(s, sub) { this.text(s, { z: 25, w: 600, d: 1, c: EM, lh: 1.5, after: 2 }); if (sub) this.text(sub, { z: 13, c: MUT, after: 6 }); this.line(A4.m, this.y, A4.w - A4.m, this.y, GD, 1.5); this.y += 18; }
  h2(s) { this.need(90); this.y += 8; this.text(s, { z: 17, w: 600, d: 1, c: INK, lh: 1.6, after: 6 }); }
  /* cols: [{t, w, al}] من اليمين إلى اليسار */
  table(cols, rows, z = 12.5) {
    const W = A4.w - 2 * A4.m, sum = cols.reduce((a, c) => a + c.w, 0), ws = cols.map(c => c.w / sum * W), lh = z * 1.65, pad = 8;
    const draw = (cells, o = {}) => {
      const font = FT(z, o.head ? 600 : 400), ls = cells.map((c, i) => wrap(c, font, ws[i] - pad * 2)), h = Math.max(...ls.map(l => l.length)) * lh + 12;
      let x = A4.w - A4.m; const y = this.y;
      if (o.head) this.rect(A4.m, y, W, h, EM); else if (o.fill) this.rect(A4.m, y, W, h, SG);
      ls.forEach((l, i) => { const mid = cols[i].al === 'center'; l.forEach((t, k) => this.put(t, mid ? x - ws[i] / 2 : x - pad, y + 6 + lh * (k + .74), font, o.head ? '#fff' : INK, mid ? 'center' : 'right')); x -= ws[i]; if (i < cols.length - 1) this.line(x, y, x, y + h, o.head ? '#3c7d69' : LN); });
      this.line(A4.m, y + h, A4.w - A4.m, y + h); this.line(A4.m, y, A4.m, y + h); this.line(A4.w - A4.m, y, A4.w - A4.m, y + h);
      this.y += h;
    };
    const height = c => { const font = FT(z); return Math.max(...c.map((t, i) => wrap(t, font, ws[i] - pad * 2).length)) * lh + 12; };
    const head = () => draw(cols.map(c => c.t), { head: 1 });
    this.need(110); head();
    rows.forEach(r => {
      let cells = r.c || r;
      const maxL = 40; // نص أطول من صفحة يُكمل في صف تالٍ
      const long = cells.map((t, i) => wrap(t, FT(z), ws[i] - pad * 2));
      const parts = Math.ceil(Math.max(...long.map(l => l.length)) / maxL) || 1;
      for (let k = 0; k < parts; k++) {
        const c = parts > 1 ? long.map(l => l.slice(k * maxL, (k + 1) * maxL).join('\n')) : cells;
        if (height(c) > this.left) { this.page(); head(); }
        draw(c, { fill: !Array.isArray(r) && r.fill });
      }
    });
    this.y += 16;
  }
  bars(rows) { // [اسم، نسبة من 0 إلى 1، نص]
    const rx = A4.w - A4.m, lw = 285, bx = A4.m + 70, bw = rx - lw - bx - 12;
    rows.forEach(([t, v, n]) => { this.need(30); const y = this.y; this.put(t, rx, y + 18, FT(12.5), INK); this.rect(bx, y + 8, bw, 11, '#efebe1', 4); if (v) this.rect(bx + bw - bw * v, y + 8, bw * v, 11, EM, 4); this.put(n, bx - 34, y + 18, FT(11.5, 600), INK, 'center'); this.y += 30; });
    this.y += 10;
  }
}

export function paint(cv, flow, i, scale) {
  const p = flow.pages[i]; cv.width = A4.w * scale; cv.height = A4.h * scale;
  const g = cv.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, A4.w, A4.h);
  if (!p.bare) {
    g.direction = 'rtl'; g.font = FT(11); g.fillStyle = MUT; g.textAlign = 'right'; g.fillText(flow.title, A4.w - A4.m, 42); g.textAlign = 'left'; g.fillText([profile().school, profile().year].filter(Boolean).join('، '), A4.m, 42);
    g.strokeStyle = LN; g.beginPath(); g.moveTo(A4.m, 54); g.lineTo(A4.w - A4.m, 54); g.stroke();
    g.textAlign = 'center'; g.fillText(`${i + 1} من ${flow.pages.length}`, A4.w / 2, A4.h - 30);
  }
  p.ops.forEach(f => { g.save(); f(g); g.restore(); });
}

export const Rep: any = {
  KINDS: { full: 'ملف الأداء المهني الكامل', section: 'تقرير قسم واحد', exec: 'ملخص الملف', evidence: 'تقرير الشواهد', notes: 'نقاط القوة والتوصيات', extra: 'إضافات المعلمة' },

  cover(f, title, sub) {
    f.p.bare = 1; f.rect(0, 0, A4.w, A4.h, '#0b3b30');
    f.op((g: any) => { // ذرة المغنيسيوم: اثنا عشر إلكترونًا بعدد أقسام الملف
      const C = [330, 330], e = electrons(); let k = 0;
      g.strokeStyle = '#4f8a72'; g.lineWidth = 1.4;
      [[92, 2], [168, 8], [250, 2]].forEach(([r, n], sh) => {
        g.beginPath(); g.arc(C[0], C[1], r, 0, 7); g.stroke();
        for (let i = 0; i < n; i++, k++) { const t = i / n * Math.PI * 2 - Math.PI / 2 + sh * .5, x = C[0] + Math.cos(t) * r, y = C[1] + Math.sin(t) * r; g.fillStyle = e[k] >= 1 ? '#d8b565' : '#0b3b30'; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); g.strokeStyle = e[k] > 0 ? '#d8b565' : '#7fa895'; g.lineWidth = 2; g.stroke(); g.fillStyle = e[k] >= 1 ? '#0b3b30' : '#f4f1e4'; g.font = FT(14, 600, 1); g.textAlign = 'center'; g.direction = 'ltr'; g.fillText(ELEMENTS[k].sym, x, y + 5); g.strokeStyle = '#4f8a72'; g.lineWidth = 1.4; }
      });
      g.fillStyle = '#d8b565'; g.beginPath(); g.arc(C[0], C[1], 44, 0, 7); g.fill(); g.fillStyle = '#0b3b30'; g.font = FT(32, 700, 1); g.fillText('Mg', C[0], C[1] + 12);
    });
    const p = profile(), R0 = A4.w - 64; f.y = 660;
    f.text('المملكة العربية السعودية', { x: R0, z: 14, c: '#b9cfc2', after: 0 }); f.text('وزارة التعليم', { x: R0, z: 14, c: '#b9cfc2', after: 26 });
    f.text(title, { x: R0, mw: 660, z: 38, w: 600, d: 1, c: '#fbfaf5', lh: 1.4, after: 4 });
    if (sub) f.text(sub, { x: R0, mw: 660, z: 19, c: '#d8b565', after: 18 });
    f.text(p.name || 'اسم المعلمة: ............................', { x: R0, z: 23, w: 600, c: '#fbfaf5', after: 4 });
    f.text([p.title, p.subject].filter(Boolean).join('، '), { x: R0, z: 15, c: '#b9cfc2', after: 0 });
    f.text([p.school, p.year && 'العام الدراسي ' + p.year].filter(Boolean).join('، '), { x: R0, z: 15, c: '#b9cfc2' });
  },
  info(f) {
    f.h1('البيانات المهنية'); const p = profile(), v = k => p[k] || '—';
    f.table([{ t: 'البيان', w: 26 }, { t: 'التفاصيل', w: 74 }], [['الاسم', v('name')], ['المسمى الوظيفي', v('title')], ['المؤهل العلمي', [p.degree, p.university, p.gradYear].filter(Boolean).join('، ') || '—'], ['التخصص', v('spec')], ['المواد', v('subject')], ['سنوات الخبرة', v('expYears')], ['الرخصة المهنية', [p.licLevel, p.licField, p.licEnd && 'تنتهي ' + dt(p.licEnd)].filter(Boolean).join('، ') || '—'], ['المدرسة', v('school')], ['إدارة التعليم', v('admin')], ['مديرة المدرسة', v('principal')], ['العام الدراسي', v('year')]]);
    const cs = courses();
    if (cs.length) { f.h2('الدورات والشهادات'); f.table([{ t: 'الدورة', w: 45 }, { t: 'الجهة', w: 27 }, { t: 'الساعات', w: 10, al: 'center' }, { t: 'التاريخ', w: 18 }], cs.map(c => [c.title, c.org || '—', c.hours || '—', dt(c.date) || '—'])); }
  },
  exec(f) {
    f.h1('ملخص الملف', '');
    const n = evidence().length, cov = ORDER.filter(i => evOf(i).length).length;
    f.text(`اكتمل توثيق ${done()} بندًا من ${ORDER.length} (${Math.round(progress() * 100)}%)، وأُرفق ${n} شاهدًا تغطي ${cov} بندًا.`, { z: 15, after: 14 });
    f.table([{ t: 'م', w: 6, al: 'center' }, { t: 'القسم', w: 52 }, { t: 'المكتمل', w: 21, al: 'center' }, { t: 'الشواهد', w: 21, al: 'center' }], SECTIONS.map((s, i) => { const ids = secIds(s); return [String(i + 1), s.t, `${done(ids)} من ${ids.length}`, String(secEv(ids))]; }));
    f.h2('بنود لها شواهد في كل قسم'); f.bars(SECTIONS.map(s => { const ids = secIds(s), c = ids.filter(i => evOf(i).length).length; return [s.t, c / ids.length, `${c} من ${ids.length}`]; }));
  },
  section(f, s) {
    const ids = secIds(s);
    f.h1(s.t, `الوزن ${s.w}%، المكتمل ${done(ids)} من ${ids.length}، الشواهد ${secEv(ids)}`);
    f.table([{ t: 'م', w: 6, al: 'center' }, { t: 'البند', w: 30 }, { t: 'الوصف والشواهد', w: 64 }], ids.map((id, i) => {
      const it = item(id), ev = evOf(id);
      return [String(i + 1), ITEMS[id].t, [it.desc, ev.length && 'الشواهد: ' + ev.map(e => e.title).join('، '), it.note && 'ملاحظة المعلمة: ' + it.note].filter(Boolean).join('\n') || '—'];
    }));
    ids.forEach((id: string) => {
      const rs = records(id); if (!rs.length) return; const fm = RECORDS[id];
      f.h2(`${fm.t}: ${ITEMS[id].t}`);
      f.table(fm.f.map(x => ({ t: x.t, w: x.type === 'a' ? 30 : x.type === 'n' ? 11 : 17 })), rs.map(r => fm.f.map(x => (x.type === 'd' ? dt(r.v[x.k]) : r.v[x.k]) || '—')), 11.5);
    });
  },
  async evidence(f) {
    const n = evidence().length, cov = ORDER.filter(i => evOf(i).length).length;
    f.h1('تقرير الشواهد', `عدد الشواهد ${n}، وتغطي ${cov} من ${ORDER.length} بندًا`);
    f.table([{ t: 'القسم', w: 56 }, { t: 'الشواهد', w: 16, al: 'center' }, { t: 'بنود لها شاهد', w: 28, al: 'center' }], SECTIONS.map(s => { const ids = secIds(s); return [s.t, String(new Set(ids.flatMap(i => evOf(i).map(e => e.id))).size), `${ids.filter(i => evOf(i).length).length} من ${ids.length}`]; }));
    await this.gallery(f);
  },
  blank(f, t, s, n = 8) { f.h2(t); if (s && s.trim()) f.text(s, { z: 14 }); else for (let i = 0; i < n; i++) { f.need(34); f.y += 34; f.line(A4.m, f.y, A4.w - A4.m, f.y); } f.y += 14; },
  notes(f) { f.h1('الإيجابيات والتوصيات'); const r = report(); this.blank(f, 'الإيجابيات', r.pos); this.blank(f, 'التوصيات', r.rec); },
  extra(f) { f.h1('إضافات المعلمة'); this.blank(f, 'ما أودّ إضافته', report().add, 16); },
  sign(f) {
    f.need(210); f.y += 20; const y = f.y, half = (A4.w - 2 * A4.m - 28) / 2;
    [['المعلمة', profile().name, A4.w - A4.m], ['مديرة المدرسة', profile().principal, A4.w - A4.m - half - 28]].forEach(([r, n, x]) => {
      f.op(g => { g.strokeStyle = LN; g.lineWidth = 1.2; g.beginPath(); g.roundRect(x - half, y, half, 165, [0, 22, 0, 22]); g.stroke(); });
      f.put(r, x - 18, y + 34, FT(15, 600, 1), EM); f.put('الاسم: ' + (n || '.................................'), x - 18, y + 70, FT(13)); f.put('التوقيع: .................................', x - 18, y + 106, FT(13)); f.put('التاريخ:      /      /      14هـ', x - 18, y + 142, FT(13));
    });
    f.y += 190;
  },
  async gallery(f, only) {
    const ev = evidence().filter(e => !only || (e.items || []).some(i => i.startsWith(only)));
    if (!ev.length) return;
    f.page(); f.h1('ملحق الشواهد');
    f.table([{ t: 'م', w: 6, al: 'center' }, { t: 'الشاهد', w: 34 }, { t: 'التصنيف', w: 16 }, { t: 'التاريخ', w: 17 }, { t: 'البنود المرتبطة', w: 27 }], ev.map((e, i) => [String(i + 1), e.title + (e.url && !e.type?.startsWith('image/') ? '\n' + e.url : ''), e.cat || '—', dt(e.date) || '—', (e.items || []).map(x => ITEMS[x]?.t).filter(Boolean).join('، ') || '—']), 12);
    let col = 0; const cw = (A4.w - 2 * A4.m - 20) / 2;
    for (const e of ev.filter(x => (x.type || '').startsWith('image/'))) {
      let bmp; try { bmp = await createImageBitmap(await (await fetch(await fileUrl(e.path || e.url!))).blob()); } catch { continue; }
      const k = Math.min(cw / bmp.width, 230 / bmp.height), w = bmp.width * k, h = bmp.height * k;
      if (col === 0) f.need(280);
      const x = A4.w - A4.m - (col ? cw + 20 : 0), y = f.y;
      f.op(g => g.drawImage(bmp, x - cw + (cw - w) / 2, y + (230 - h) / 2, w, h));
      f.put(wrap(e.title, FT(12), cw)[0], x, y + 252, FT(12));
      if (col) f.y += 276; col ^= 1;
    }
    if (col) f.y += 276;
  },
  async build({ kind, sec, gallery }) {
    await Promise.all(['400 14px "IBM Plex Sans Arabic"', '600 14px "IBM Plex Sans Arabic"', '600 20px "Alexandria Variable"'].map(x => document.fonts.load(x, 'عA'))).catch(() => {});
    const s = SECTIONS.find(x => x.n === sec) || SECTIONS[0], f = new Flow(kind === 'section' ? 'تقرير: ' + s.t : this.KINDS[kind]);
    if (kind === 'full') {
      this.cover(f, 'ملف الأداء المهني'); f.page(); this.info(f); f.page(); this.exec(f);
      SECTIONS.forEach(x => { f.page(); this.section(f, x); }); f.page(); this.notes(f); f.page(); this.extra(f); this.sign(f);
      if (gallery) await this.gallery(f);
    } else if (kind === 'section') { this.section(f, s); this.sign(f); if (gallery) await this.gallery(f, s.n + '-'); }
    else { await this[kind](f); this.sign(f); }
    return f;
  },

  /* كاتب PDF صغير: صفحة = صورة JPEG عالية الدقة */
  async pdf(flow, step) {
    const enc = new TextEncoder(), parts = []; let len = 0; const off = [];
    const add = b => { b = typeof b === 'string' ? enc.encode(b) : b; parts.push(b); len += b.length; };
    const obj = (n, body) => { off[n] = len; add(`${n} 0 obj\n`); (Array.isArray(body) ? body : [body]).forEach(add); add('\nendobj\n'); };
    add('%PDF-1.4\n'); const N = flow.pages.length, cv = document.createElement('canvas'), kids = [];
    for (let i = 0; i < N; i++) {
      paint(cv, flow, i, 2.2);
      const jpg = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', .88))).arrayBuffer()), a = 3 + i * 3;
      kids.push(a + ' 0 R'); const c = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
      obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`);
      obj(a + 1, [`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, '\nendstream']);
      obj(a + 2, `<</Length ${c.length}>>stream\n${c}\nendstream`);
      step?.(i + 1, N); await new Promise(r => setTimeout(r));
    }
    obj(1, '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</Direction/R2L>>>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${kids.join(' ')}]>>`);
    const at = len, T = 3 + N * 3; add(`xref\n0 ${T}\n0000000000 65535 f \n`);
    for (let i = 1; i < T; i++) add(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    add(`trailer\n<</Size ${T}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`); cv.width = cv.height = 1;
    return new Blob(parts, { type: 'application/pdf' });
  },
  csv() {
    const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const rows = [['القسم', 'الوزن', 'البند', 'حالة الإنجاز', 'عدد الشواهد', 'الوصف', 'ملاحظات المعلمة', 'آخر تحديث']];
    ORDER.forEach(id => { const x = ITEMS[id], it = item(id); rows.push([x.s.t, x.s.w + '%', x.t, STATUS[status(id)], evOf(id).length, it.desc, it.note, it.updatedAt ? dt(it.updatedAt) : '']); });
    return '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
  }
};
