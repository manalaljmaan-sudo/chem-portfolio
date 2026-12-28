// رابط الاطلاع: يعيد ملف المعلمة للقراءة فقط لمن يملك الرمز، مع روابط مؤقتة لملفات الشواهد.
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info", "access-control-allow-methods": "POST, OPTIONS", "content-type": "application/json", "cache-control": "no-store" };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
const PRIVATE = ["phone", "email", "jobNo"]; // بيانات تواصل لا تُعرض للجهة

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return out({ error: "method" }, 405);
  const { code, open } = await req.json().catch(() => ({}));
  if (open !== true && (typeof code !== "string" || !/^[a-z0-9]{24,64}$/.test(code))) return out({ error: "not_found" }, 404);
  // open: الرابط الأساسي، ولا يعمل إلا إن فتحته المعلمة للمشاهدين
  const s = open === true ? await db.from("pf_public").select("owner").order("created_at").limit(1).maybeSingle() : await db.from("pf_shares").select("owner").eq("code", code).maybeSingle();
  if (s.error) return out({ error: "server" }, 500);
  if (!s.data) return out({ error: "not_found" }, 404);
  const owner = s.data.owner, docs: { col: string; id: string; data: Record<string, unknown>; updated_at: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const q = await db.from("pf_docs").select("col,id,data,updated_at").eq("owner", owner).order("col").order("id").range(from, from + 999);
    if (q.error) return out({ error: "server" }, 500);
    docs.push(...q.data); if (q.data.length < 1000) break;
  }
  const show = docs.filter((d) => !(d.col === "evidence" && d.data.deletedAt));
  const prof = show.find((d) => d.col === "info" && d.id === "profile");
  if (prof) PRIVATE.forEach((k) => delete prof.data[k]);
  // لا تُوقّع إلا ملفات مجلد صاحبة الملف
  const paths = show.flatMap((d) => [d.data.path, d.data.photoPath]).filter((p): p is string => typeof p === "string" && p.startsWith(owner + "/") && !p.includes(".."));
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const r = await db.storage.from("portfolio").createSignedUrls(paths.slice(i, i + 200), 6 * 3600);
    r.data?.forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  return out({ docs: show, urls });
});
