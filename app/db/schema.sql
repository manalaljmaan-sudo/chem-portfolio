create schema if not exists pf_private;
revoke all on schema pf_private from public;
grant usage on schema pf_private to authenticated;

create table public.pf_members (email text primary key check (email = lower(email)), added_at timestamptz not null default now());
create table public.pf_docs (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  col text not null check (col in ('info','items','records','evidence','timeline','courses')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 200000),
  updated_at timestamptz not null default now(),
  primary key (owner, col, id),
  constraint pf_scores check (col <> 'items' or (
    (data->'mid' is null or data->'mid' in ('null','1','2','3','4','5')) and
    (data->'fin' is null or data->'fin' in ('null','1','2','3','4','5')) and
    (data->>'status' is null or data->>'status' in ('none','doing','done'))))
);
create table public.pf_access (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text not null unique check (length(code) between 16 and 64),
  reviewer uuid references auth.users(id) on delete cascade,
  reviewer_name text check (length(reviewer_name) <= 120),
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index pf_access_owner on public.pf_access(owner);
create index pf_access_reviewer on public.pf_access(reviewer);
create table public.pf_reviews (
  owner uuid not null references auth.users(id) on delete cascade,
  reviewer uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 400000),
  updated_at timestamptz not null default now(),
  primary key (owner, reviewer)
);
create index pf_reviews_reviewer on public.pf_reviews(reviewer);

create function pf_private.is_teacher() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join public.pf_members m on m.email = lower(u.email) where u.id = (select auth.uid()) and u.email_confirmed_at is not null) $$;
create function pf_private.is_reviewer(o uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pf_access a where a.owner = o and a.reviewer = (select auth.uid())) $$;
create function pf_private.file_reviewer(folder text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pf_access a where a.owner::text = folder and a.reviewer = (select auth.uid())) $$;
revoke all on all functions in schema pf_private from public;
grant execute on all functions in schema pf_private to authenticated;

alter table public.pf_members enable row level security;
alter table public.pf_docs enable row level security;
alter table public.pf_access enable row level security;
alter table public.pf_reviews enable row level security;
revoke all on public.pf_members, public.pf_docs, public.pf_access, public.pf_reviews from anon, authenticated;
grant select, insert, update, delete on public.pf_docs to authenticated;
grant select, delete on public.pf_access to authenticated;
grant insert (code) on public.pf_access to authenticated;
grant select, insert, update on public.pf_reviews to authenticated;

create policy pf_docs_read on public.pf_docs for select to authenticated using (owner = (select auth.uid()) or pf_private.is_reviewer(owner));
create policy pf_docs_insert on public.pf_docs for insert to authenticated with check (owner = (select auth.uid()) and (select pf_private.is_teacher()));
create policy pf_docs_update on public.pf_docs for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()) and (select pf_private.is_teacher()));
create policy pf_docs_delete on public.pf_docs for delete to authenticated using (owner = (select auth.uid()));
create policy pf_access_read on public.pf_access for select to authenticated using (owner = (select auth.uid()) or reviewer = (select auth.uid()));
create policy pf_access_insert on public.pf_access for insert to authenticated with check (owner = (select auth.uid()) and (select pf_private.is_teacher()));
create policy pf_access_delete on public.pf_access for delete to authenticated using (owner = (select auth.uid()));
create policy pf_reviews_read on public.pf_reviews for select to authenticated using (owner = (select auth.uid()) or (reviewer = (select auth.uid()) and pf_private.is_reviewer(owner)));
create policy pf_reviews_insert on public.pf_reviews for insert to authenticated with check (reviewer = (select auth.uid()) and pf_private.is_reviewer(owner));
create policy pf_reviews_update on public.pf_reviews for update to authenticated using (reviewer = (select auth.uid()) and pf_private.is_reviewer(owner)) with check (reviewer = (select auth.uid()) and pf_private.is_reviewer(owner));

create function public.pf_role() returns text language sql stable security invoker set search_path = '' as $$
  select case when pf_private.is_teacher() then 'teacher' when exists (select 1 from public.pf_access where reviewer = (select auth.uid())) then 'reviewer' else 'none' end $$;
create function public.pf_patch(p_col text, p_id text, p_patch jsonb) returns timestamptz language sql security invoker set search_path = '' as $$
  insert into public.pf_docs as d (owner, col, id, data) values ((select auth.uid()), p_col, p_id, p_patch)
  on conflict (owner, col, id) do update set data = d.data || excluded.data, updated_at = now() returning updated_at $$;
create function public.pf_claim(p_code text, p_name text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return false; end if;
  update public.pf_access set reviewer = (select auth.uid()), reviewer_name = left(p_name, 120), claimed_at = now()
    where code = p_code and reviewer is null and owner <> (select auth.uid()) and created_at > now() - interval '30 days';
  return found;
end $$;
revoke all on function public.pf_role(), public.pf_patch(text,text,jsonb), public.pf_claim(text,text) from public, anon;
grant execute on function public.pf_role(), public.pf_patch(text,text,jsonb), public.pf_claim(text,text) to authenticated;

-- بريد المعلمة المالكة يُضاف في قاعدة البيانات مباشرة، ولا يُكتب في المستودع:
-- insert into public.pf_members(email) values ('...');

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('portfolio','portfolio',false,26214400,
 array['image/jpeg','image/png','image/webp','image/gif','application/pdf','video/mp4','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
create policy pf_files_read on storage.objects for select to authenticated using (bucket_id = 'portfolio' and ((storage.foldername(name))[1] = (select auth.uid())::text or pf_private.file_reviewer((storage.foldername(name))[1])));
create policy pf_files_insert on storage.objects for insert to authenticated with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text and (select pf_private.is_teacher()));
create policy pf_files_delete on storage.objects for delete to authenticated using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- المراجعة ورقية: أُغلقت دعوات المراجعة، والملف لصاحبته وحدها
revoke execute on function public.pf_claim(text, text) from authenticated;
revoke insert (code) on public.pf_access from authenticated;
revoke insert, update on public.pf_reviews from authenticated;

-- رابط الاطلاع للجهة المقيِّمة: رمز واحد لكل ملف، تقرؤه دالة pf-share وحدها
create table public.pf_shares (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{24,64}$'),
  created_at timestamptz not null default now()
);
alter table public.pf_shares enable row level security;
revoke all on public.pf_shares from anon, authenticated;
grant select, delete on public.pf_shares to authenticated;
grant insert (code) on public.pf_shares to authenticated;
create policy pf_shares_read on public.pf_shares for select to authenticated using (owner = (select auth.uid()));
create policy pf_shares_insert on public.pf_shares for insert to authenticated with check (owner = (select auth.uid()) and (select pf_private.is_teacher()));
create policy pf_shares_delete on public.pf_shares for delete to authenticated using (owner = (select auth.uid()));
grant select on public.pf_shares, public.pf_docs to service_role;

-- فتح الرابط الأساسي للمشاهدين، ودخول المعلمة بكلمة المرور وحدها (دالة pf-login)
create table public.pf_public (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.pf_public enable row level security;
revoke all on public.pf_public from anon, authenticated;
grant select, insert, delete on public.pf_public to authenticated;
create policy pf_public_read on public.pf_public for select to authenticated using (owner = (select auth.uid()));
create policy pf_public_insert on public.pf_public for insert to authenticated with check (owner = (select auth.uid()) and (select pf_private.is_teacher()));
create policy pf_public_delete on public.pf_public for delete to authenticated using (owner = (select auth.uid()));
create table public.pf_login_tries (id bigint generated always as identity primary key, at timestamptz not null default now());
alter table public.pf_login_tries enable row level security;
revoke all on public.pf_login_tries from anon, authenticated;
grant select on public.pf_public, public.pf_members to service_role;
grant select, insert, delete on public.pf_login_tries to service_role;
