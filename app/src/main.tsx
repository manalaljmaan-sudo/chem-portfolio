import { createRoot } from 'react-dom/client';
import '@fontsource-variable/alexandria';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import './styles.css';
import './cine.css';
import App from './App';
import { store } from './lib/store';
/* إن بقيت الصفحة مفتوحة وصدرت نسخة جديدة، تُحدَّث عند العودة إليها. لا تُقاطع كتابة ولا نافذة مفتوحة. */
const mine = document.querySelector<HTMLScriptElement>('script[src*="assets/index-"]')?.src.split('/').pop();
const fresh = async () => {
  if (!mine || document.visibilityState !== 'visible' || store.dirty || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
  try { const r = await fetch('./index.html?t=' + Date.now(), { cache: 'no-store' }), t = r.ok ? await r.text() : ''; if (/assets\/index-[\w-]+\.js/.test(t) && !t.includes(mine)) { await fetch(location.pathname + location.search, { cache: 'reload' }); location.reload(); } } catch { /* لا اتصال */ }
};
document.addEventListener('visibilitychange', fresh); setInterval(fresh, 5 * 60e3);
store.boot();
createRoot(document.getElementById('root')!).render(<App />);
