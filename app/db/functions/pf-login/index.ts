// دخول المعلمة بكلمة المرور وحدها: البريد محفوظ في القاعدة ولا يظهر في الموقع.
import { createClient } from "npm:@supabase/supabase-js@2";
const url = Deno.env.get("SUPABASE_URL")!, off = { auth: { persistSession: false, autoRefreshToken: false } };
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, off);
const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info", "access-control-allow-methods": "POST, OPTIONS", "content-type": "application/json", "cache-control": "no-store" };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: H });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return out({ error: "method" }, 405);
  const { password } = await req.json().catch(() => ({}));
  if (typeof password !== "string" || !password || password.length > 200) return out({ error: "invalid" }, 401);
  // تُسجَّل المحاولة قبل الفحص: 8 محاولات كل 15 دقيقة تمنع التخمين
  const t = await db.from("pf_login_tries").insert({});
  if (t.error) return out({ error: "server" }, 500);
  const n = await db.from("pf_login_tries").select("id", { count: "exact", head: true }).gt("at", new Date(Date.now() - 15 * 60e3).toISOString());
  if (n.error || n.count === null) return out({ error: "server" }, 500);
  if (n.count > 8) return out({ error: "wait" }, 429);
  const m = await db.from("pf_members").select("email").order("added_at").limit(1).maybeSingle();
  if (m.error || !m.data) return out({ error: "server" }, 500);
  const r = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, off).auth.signInWithPassword({ email: m.data.email, password });
  if (r.error || !r.data.session) return r.error?.code === "invalid_credentials" ? out({ error: "invalid" }, 401) : out({ error: "server" }, r.error?.status === 429 ? 429 : 500);
  await db.from("pf_login_tries").delete().gt("id", 0);
  return out({ access_token: r.data.session.access_token, refresh_token: r.data.session.refresh_token });
});
