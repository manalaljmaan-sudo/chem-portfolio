import { useSyncExternalStore } from 'react';
import { sb, BUCKET, shareCode } from './supabase';

export type Col = 'info' | 'items' | 'records' | 'evidence' | 'timeline' | 'courses';
export type Role = 'loading' | 'out' | 'none' | 'teacher' | 'viewer' | 'badlink' | 'error';
export interface ItemDoc { status?: string; desc?: string; note?: string; updatedAt?: number }
export interface Evidence { id: string; title: string; path?: string; type?: string; size?: number; url?: string; pages?: number; cat?: string; tags?: string[]; date?: string; desc?: string; items?: string[]; doc?: string; priv?: boolean; createdAt?: number; deletedAt?: number; updatedAt?: number }
export interface Rec { id: string; item: string; v: Record<string, string>; createdAt?: number }
type Doc = Record<string, any>;
type Data = Record<Col, Record<string, Doc>>;
const empty = (): Data => ({ info: {}, items: {}, records: {}, evidence: {}, timeline: {}, courses: {} });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* حفظ تلقائي: كل تعديل يظهر فورًا، ويُكتب محليًا، ثم يُدمج في قاعدة البيانات حقلًا حقلًا بعد توقف الكتابة. */
class Store {
  data = empty(); role: Role = 'loading'; uid = ''; email = ''; owner = ''; recovery = false; login = false;
  state: 'idle' | 'saving' | 'saved' | 'error' = 'idle'; err = '';
  private pend: Record<string, Doc> = {}; private busy: Record<string, boolean> = {}; private timers: Record<string, number> = {};
  private subs = new Set<() => void>(); version = 0;

  /* المفتوح للجميع لا تصله الشواهد الخاصة أصلًا، والرابط الخاص تصله */
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snap = () => this.version;
  emit() { this.version++; this.subs.forEach(f => f()); }
  private get key() { return 'chem-portfolio-pending-' + this.uid; }

  boot() {
    if (shareCode) { this.loadShared(); return; }
    sb.auth.onAuthStateChange((ev, session) => {
      if (ev === 'PASSWORD_RECOVERY') this.recovery = true;
      const id = session?.user.id || '';
      if (id === this.uid && this.role !== 'loading' && this.role !== 'error') { this.emit(); return; }
      this.uid = id; this.email = session?.user.email || '';
      // استدعاء القاعدة خارج معالج الدخول حتى لا يتعطل قفل الجلسة
      setTimeout(() => this.load(), 0);
    });
    addEventListener('online', () => this.retry());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (this.role === 'teacher') this.pull(); } else this.flushAll(); });
    addEventListener('beforeunload', e => { if (this.dirty) { this.flushAll(); e.preventDefault(); } });
  }
  get ready() { return this.role === 'teacher' || this.role === 'viewer'; }
  get dirty() { return Object.keys(this.pend).length > 0 || Object.keys(this.busy).length > 0; }

  /* وضع الاطلاع: قراءة فقط عبر رابط المشاركة، بلا حساب */
  async loadShared() {
    this.role = 'loading'; this.emit(); const uid = this.uid;
    const { data, error } = await sb.functions.invoke('pf-share', { body: shareCode ? { code: shareCode } : { open: true } });
    if (uid !== this.uid) return;
    if (error && !shareCode) { this.role = 'out'; this.emit(); return; }
    if (error) { this.role = (error as { context?: Response }).context?.status === 404 ? 'badlink' : 'error'; this.emit(); return; }
    const next = empty(); (data.docs as { col: Col; id: string; data: Doc; updated_at: string }[]).forEach(d => { next[d.col][d.id] = { ...d.data, updatedAt: Date.parse(d.updated_at) }; });
    Object.entries<string>(data.urls).forEach(([p, u]) => urls.set(p, { at: Date.now() + 5 * 3600e3, p: Promise.resolve(u) }));
    this.data = next; this.role = 'viewer'; this.emit();
  }
  async load() {
    if (shareCode) return this.loadShared();
    if (!this.uid) { this.data = empty(); this.pend = {}; return this.loadShared(); }
    this.role = 'loading'; this.emit();
    const uid = this.uid, { data, error } = await sb.rpc('pf_role');
    if (uid !== this.uid) return;
    if (error) { this.role = 'error'; this.emit(); return; }
    if (data !== 'teacher') { this.role = 'none'; this.emit(); return; }
    this.owner = uid;
    try { this.pend = JSON.parse(localStorage.getItem(this.key) || '{}'); } catch { this.pend = {}; }
    if (await this.pull()) { this.role = 'teacher'; this.login = false; this.retry(); } else this.role = 'error';
    this.emit();
  }
  async pull() {
    const next = empty(), size = 1000;
    for (let from = 0; ; from += size) {
      const q = await sb.from('pf_docs').select('col,id,data,updated_at').eq('owner', this.owner).order('col').order('id').range(from, from + size - 1);
      if (q.error) return false;
      q.data.forEach(d => { next[d.col as Col][d.id] = { ...d.data, updatedAt: Date.parse(d.updated_at) }; });
      if (q.data.length < size) break;
    }
    for (const p in this.pend) { const [c, id] = p.split('/'); next[c as Col][id] = { ...next[c as Col][id], ...this.pend[p] }; }
    // ما كُتب أثناء القراءة أحدث مما وصل
    if (Object.keys(this.busy).length) return true;
    this.data = next; this.emit(); return true;
  }

  save(col: Col, id: string, patch: Doc, wait = 700) {
    if (this.role !== 'teacher') return;
    this.data[col] = { ...this.data[col], [id]: { ...this.data[col][id], ...patch, updatedAt: Date.now() } };
    this.stage(col + '/' + id, patch, wait);
  }
  private stage(p: string, patch: Doc, wait: number) { this.pend[p] = { ...this.pend[p], ...patch }; this.keep(); this.queue(p, wait); this.emit(); }
  private keep() { try { if (Object.keys(this.pend).length) localStorage.setItem(this.key, JSON.stringify(this.pend)); else localStorage.removeItem(this.key); } catch { /* التخزين المحلي غير متاح */ } }
  private queue(p: string, wait: number) { this.state = 'saving'; clearTimeout(this.timers[p]); this.timers[p] = window.setTimeout(() => this.flush(p), wait); }
  private async flush(p: string, tries = 0): Promise<void> {
    if (this.busy[p] || !this.pend[p]) return;
    const patch = this.pend[p]; delete this.pend[p]; this.busy[p] = true;
    const [col, id] = p.split('/'), { error } = await sb.rpc('pf_patch', { p_col: col, p_id: id, p_patch: patch });
    delete this.busy[p];
    if (error) {
      this.pend[p] = { ...patch, ...this.pend[p] }; this.keep();
      if (tries < 3) { this.timers[p] = window.setTimeout(() => this.flush(p, tries + 1), 1500 * (tries + 1)); return; }
      this.err = error.message; this.state = 'error'; this.emit(); return;
    }
    this.keep();
    if (this.pend[p]) { this.queue(p, 200); return; }
    if (!this.dirty) { this.state = 'saved'; this.emit(); }
  }
  flushAll() { Object.keys(this.pend).forEach(p => { clearTimeout(this.timers[p]); this.flush(p); }); }
  retry = () => { Object.keys(this.pend).forEach(p => this.queue(p, 20)); if (this.dirty) this.emit(); };
  async remove(col: Col, id: string) {
    const p = col + '/' + id; clearTimeout(this.timers[p]); delete this.pend[p]; this.keep();
    const { error } = await sb.from('pf_docs').delete().match({ owner: this.uid, col, id });
    if (error) throw error;
    const { [id]: _, ...rest } = this.data[col]; this.data[col] = rest; this.emit();
  }
  async upload(file: File) {
    const ext = (file.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] || 'bin').toLowerCase(), path = `${this.uid}/${newId()}.${ext}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000' });
    if (error) throw error;
    return path;
  }
  async signOut() { this.flushAll(); for (let i = 0; i < 20 && this.dirty; i++) await new Promise(r => setTimeout(r, 150)); await sb.auth.signOut(); location.hash = ''; }
}
export const store = new Store();
export const useStore = () => { useSyncExternalStore(store.sub, store.snap); return store; };

/* الشواهد بأسماء الطالبات: ملف مشفّر AES-GCM في الموقع، ومفتاحه في سجل الشاهد الخاص بقاعدة البيانات. enc:الملف:المفتاح */
const opened = new Map<string, Promise<string>>();
function unseal(path: string) {
  const old = opened.get(path); if (old) return old;
  const p = (async () => {
    const [, f, k] = path.split(':'); if (!/^[a-f0-9]{24}$/.test(f)) throw new Error('path');
    const r = await fetch(`./files/x/${f}.bin`); if (!r.ok) throw new Error('fetch');
    const b = new Uint8Array(await r.arrayBuffer()), raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))], { type: 'image/jpeg' }));
  })();
  opened.set(path, p); p.catch(() => opened.delete(path)); return p;
}

/* روابط موقّعة مؤقتة للملفات الخاصة */
const urls = new Map<string, { at: number; p: Promise<string> }>();
export function fileUrl(path: string) {
  if (/^https:\/\//i.test(path)) return Promise.resolve(path);
  if (path.startsWith('enc:')) return unseal(path);
  const c = urls.get(path); if (c && Date.now() - c.at < 50 * 60e3) return c.p;
  const p = sb.storage.from(BUCKET).createSignedUrl(path, 3600).then(r => { if (r.error) { urls.delete(path); throw r.error; } return r.data.signedUrl; });
  urls.set(path, { at: Date.now(), p }); return p;
}
