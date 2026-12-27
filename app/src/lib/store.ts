import { useSyncExternalStore } from 'react';
import { sb, BUCKET } from './supabase';

export type Col = 'info' | 'items' | 'records' | 'evidence' | 'timeline' | 'courses';
export type Role = 'loading' | 'out' | 'none' | 'teacher' | 'reviewer' | 'error';
export interface ItemDoc { mid?: number | null; fin?: number | null; status?: string; desc?: string; note?: string; updatedAt?: number }
export interface Evidence { id: string; title: string; path?: string; type?: string; size?: number; url?: string; cat?: string; tags?: string[]; date?: string; desc?: string; items?: string[]; createdAt?: number; deletedAt?: number; updatedAt?: number }
export interface Rec { id: string; item: string; v: Record<string, string>; createdAt?: number }
export interface Review { items?: Record<string, { mid?: number | null; fin?: number | null; note?: string }>; pos?: string; rec?: string; updatedAt?: number }
type Doc = Record<string, any>;
type Data = Record<Col, Record<string, Doc>>;
const empty = (): Data => ({ info: {}, items: {}, records: {}, evidence: {}, timeline: {}, courses: {} });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* حفظ تلقائي: كل تعديل يظهر فورًا، ويُكتب محليًا، ثم يُدمج في قاعدة البيانات حقلًا حقلًا بعد توقف الكتابة. */
class Store {
  data = empty(); review: Review = {}; role: Role = 'loading'; uid = ''; email = ''; owner = ''; recovery = false;
  state: 'idle' | 'saving' | 'saved' | 'error' = 'idle'; err = '';
  private pend: Record<string, Doc> = {}; private busy: Record<string, boolean> = {}; private timers: Record<string, number> = {};
  private subs = new Set<() => void>(); version = 0;

  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snap = () => this.version;
  emit() { this.version++; this.subs.forEach(f => f()); }
  private get key() { return 'chem-portfolio-pending-' + this.uid; }

  boot() {
    sb.auth.onAuthStateChange((ev, session) => {
      if (ev === 'PASSWORD_RECOVERY') this.recovery = true;
      const id = session?.user.id || '';
      if (id === this.uid && this.role !== 'loading' && this.role !== 'error') { this.emit(); return; }
      this.uid = id; this.email = session?.user.email || '';
      // استدعاء القاعدة خارج معالج الدخول حتى لا يتعطل قفل الجلسة
      setTimeout(() => this.load(), 0);
    });
    addEventListener('online', () => this.retry());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (this.ready) this.pull(); } else this.flushAll(); });
    addEventListener('beforeunload', e => { if (this.dirty) { this.flushAll(); e.preventDefault(); } });
  }
  get ready() { return this.role === 'teacher' || this.role === 'reviewer'; }
  get dirty() { return Object.keys(this.pend).length > 0 || Object.keys(this.busy).length > 0; }

  async load() {
    if (!this.uid) { this.role = 'out'; this.data = empty(); this.review = {}; this.pend = {}; this.emit(); return; }
    this.role = 'loading'; this.emit();
    const uid = this.uid, { data, error } = await sb.rpc('pf_role');
    if (uid !== this.uid) return;
    if (error) { this.role = 'error'; this.emit(); return; }
    if (data === 'none') { this.role = 'none'; this.emit(); return; }
    this.owner = uid;
    if (data === 'reviewer') {
      const a = await sb.from('pf_access').select('owner').eq('reviewer', uid).order('claimed_at', { ascending: false }).limit(1);
      if (a.error || !a.data.length) { this.role = 'error'; this.emit(); return; }
      this.owner = a.data[0].owner;
    }
    try { this.pend = JSON.parse(localStorage.getItem(this.key) || '{}'); } catch { this.pend = {}; }
    if (await this.pull()) { this.role = data as Role; this.retry(); } else this.role = 'error';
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
    const r = await sb.from('pf_reviews').select('data,updated_at').eq('owner', this.owner).order('updated_at', { ascending: false }).limit(1);
    if (r.error) return false;
    let rv: Review = r.data[0] ? { ...r.data[0].data, updatedAt: Date.parse(r.data[0].updated_at) } : {};
    for (const p in this.pend) { if (p === 'review') rv = { ...rv, ...this.pend[p] }; else { const [c, id] = p.split('/'); next[c as Col][id] = { ...next[c as Col][id], ...this.pend[p] }; } }
    // ما كُتب أثناء القراءة أحدث مما وصل
    if (Object.keys(this.busy).length) return true;
    this.data = next; this.review = rv; this.emit(); return true;
  }

  save(col: Col, id: string, patch: Doc, wait = 700) {
    if (this.role !== 'teacher') return;
    this.data[col] = { ...this.data[col], [id]: { ...this.data[col][id], ...patch, updatedAt: Date.now() } };
    this.stage(col + '/' + id, patch, wait);
  }
  saveReview(patch: Review, wait = 700) {
    if (this.role !== 'reviewer') return;
    this.review = { ...this.review, ...patch, updatedAt: Date.now() };
    this.stage('review', { ...this.review }, wait);
  }
  private stage(p: string, patch: Doc, wait: number) { this.pend[p] = { ...this.pend[p], ...patch }; this.keep(); this.queue(p, wait); this.emit(); }
  private keep() { try { if (Object.keys(this.pend).length) localStorage.setItem(this.key, JSON.stringify(this.pend)); else localStorage.removeItem(this.key); } catch { /* التخزين المحلي غير متاح */ } }
  private queue(p: string, wait: number) { this.state = 'saving'; clearTimeout(this.timers[p]); this.timers[p] = window.setTimeout(() => this.flush(p), wait); }
  private async flush(p: string, tries = 0): Promise<void> {
    if (this.busy[p] || !this.pend[p]) return;
    const patch = this.pend[p]; delete this.pend[p]; this.busy[p] = true;
    let error;
    if (p === 'review') { const { updatedAt: _, ...data } = patch; ({ error } = await sb.from('pf_reviews').upsert({ owner: this.owner, reviewer: this.uid, data, updated_at: new Date().toISOString() })); }
    else { const [col, id] = p.split('/'); ({ error } = await sb.rpc('pf_patch', { p_col: col, p_id: id, p_patch: patch })); }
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

/* روابط موقّعة مؤقتة للملفات الخاصة */
const urls = new Map<string, { at: number; p: Promise<string> }>();
export function fileUrl(path: string) {
  const c = urls.get(path); if (c && Date.now() - c.at < 50 * 60e3) return c.p;
  const p = sb.storage.from(BUCKET).createSignedUrl(path, 3600).then(r => { if (r.error) { urls.delete(path); throw r.error; } return r.data.signedUrl; });
  urls.set(path, { at: Date.now(), p }); return p;
}
