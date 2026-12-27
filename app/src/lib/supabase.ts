import { createClient } from '@supabase/supabase-js';
/* مفتاح النشر عام بطبيعته: الحماية في سياسات قاعدة البيانات (RLS)، لا في إخفائه. */
export const sb = createClient('https://vquayszjsppxyxwrvmdc.supabase.co', 'sb_publishable_Nc4a2kmCGVQF_QOz3Nj9Ig_XdRqTfJw', { auth: { flowType: 'pkce', storageKey: 'chem-portfolio-auth' } });
export const BUCKET = 'portfolio';
export const siteUrl = () => location.origin + location.pathname;
