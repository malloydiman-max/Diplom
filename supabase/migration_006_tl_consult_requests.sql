-- Заявки на консультацию (главная + страница «Услуги»).
-- Выполните в Supabase: SQL Editor → Run.
--
-- RLS: анонимный клиент может только вставлять строки (форма на сайте).
-- Просмотр заявок — в Table Editor в панели Supabase (service role) или отдельная политика позже.

create table if not exists public.tl_consult_requests (
  id bigserial primary key,
  source text not null default 'index',
  name text not null,
  phone text not null,
  message text not null default '',
  specialist_id text not null default '',
  specialist_fio text not null default '',
  specialist_email text not null default '',
  service_title text not null default '',
  created_at timestamptz not null default now()
);

comment on table public.tl_consult_requests is 'Заявки на консультацию с сайта (index / services).';

create index if not exists tl_consult_requests_created_at_idx
  on public.tl_consult_requests (created_at desc);

alter table public.tl_consult_requests enable row level security;

drop policy if exists "tl_consult_requests_anon_insert" on public.tl_consult_requests;

create policy "tl_consult_requests_anon_insert"
  on public.tl_consult_requests
  for insert
  to anon, authenticated
  with check (true);
