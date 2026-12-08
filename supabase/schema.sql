create extension if not exists vector;
create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  college_name text not null,
  department text,
  logo_url text,
  bot_name text not null,
  welcome_message text not null,
  response_mode text not null default 'both' check (response_mode in ('text','pdf','both')),
  authorized_emails text[] not null default '{}',
  is_published boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  roll_number text not null,
  semester text not null,
  email text not null,
  created_at timestamptz not null default now(),
  last_active_at timestamptz,
  unique(workspace_id, auth_user_id)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  filename text not null,
  subject text not null default 'Uncategorized',
  semester text not null default '',
  exam_year text,
  language text not null default 'Bilingual' check (language in ('Assamese','English','Bilingual')),
  storage_path text not null,
  chunk_count integer not null default 0,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  source_id text,
  metadata jsonb not null default '{}',
  embedding vector(768),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  query_text text not null,
  retrieved_sources jsonb not null default '[]',
  response_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists document_chunks_embedding_idx on public.document_chunks using hnsw (embedding vector_cosine_ops);
create index if not exists document_chunks_workspace_idx on public.document_chunks(workspace_id);
create index if not exists students_workspace_idx on public.students(workspace_id);
create index if not exists audit_workspace_created_idx on public.audit_logs(workspace_id,created_at desc);

alter table public.workspaces enable row level security;
alter table public.students enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.normalize_email(email text)
returns text language sql immutable as $$ select lower(trim(email)); $$;

create or replace function public.is_workspace_admin(workspace_id uuid)
returns boolean language sql security definer set search_path=public as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = is_workspace_admin.workspace_id
      and normalize_email(coalesce(auth.jwt()->>'email','')) = any(select normalize_email(v) from unnest(w.authorized_emails) v)
  );
$$;

create policy "Published workspace public read" on public.workspaces
for select using (is_published = true);
create policy "Student own profile read" on public.students for select
using (auth_user_id = auth.uid());
create policy "Student own profile insert" on public.students for insert
with check (auth_user_id = auth.uid());
create policy "Student own profile update" on public.students for update
using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

create policy "Admin workspace read" on public.workspaces for select using (is_workspace_admin(id));
create policy "Admin workspace update" on public.workspaces for update using (is_workspace_admin(id));
create policy "Admin document read" on public.documents for select using (is_workspace_admin(workspace_id));
create policy "Admin document write" on public.documents for all using (is_workspace_admin(workspace_id)) with check (is_workspace_admin(workspace_id));
create policy "Admin chunks read" on public.document_chunks for select using (is_workspace_admin(workspace_id));
create policy "Admin student read" on public.students for select using (is_workspace_admin(workspace_id));
create policy "Admin audit read" on public.audit_logs for select using (is_workspace_admin(workspace_id));

create or replace function public.match_college_chunks(
  query_embedding vector(768),
  match_workspace_id uuid,
  match_threshold float default 0.45,
  match_count int default 6
)
returns table(id uuid, document_id uuid, chunk_index int, content text, source_id text, similarity float, filename text, subject text, semester text, exam_year text, page_number text)
language plpgsql stable as $$
begin
  return query
  select c.id,c.document_id,c.chunk_index,c.content,c.source_id,
         (1 - (c.embedding <=> query_embedding))::float,
         d.filename,d.subject,d.semester,d.exam_year,
         coalesce(c.metadata->>'page_number','Not specified')
  from public.document_chunks c
  join public.documents d on d.id=c.document_id
  where c.workspace_id=match_workspace_id
    and c.embedding is not null
    and (1-(c.embedding<=>query_embedding)) >= match_threshold
  order by c.embedding <=> query_embedding
  limit match_count;
end;
$$;

insert into storage.buckets(id,name,public) values ('knowledge-documents','knowledge-documents',false), ('college-assets','college-assets',true)
on conflict (id) do update set public=excluded.public;
