-- T&L — хранение состояния сайта для статического фронта + Supabase.
-- Выполните в Supabase: SQL Editor → New query → вставьте и Run.
--
-- ВАЖНО (безопасность): политика ниже разрешает роли anon читать и писать всё.
-- Это удобно для диплома и локальной отладки. Для продакшена замените на:
--   • чтение только строки id = 1 для всех;
--   • запись только через Supabase Auth (authenticated) или Edge Function с service_role.

create table if not exists public.tl_site_state (
  id smallint primary key check (id = 1),
  profiles jsonb not null default '[]'::jsonb,
  carousel_urls jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.tl_site_state is 'Строка id=1: JSON профилей и URL карусели.';

insert into public.tl_site_state (id, profiles, carousel_urls)
values (1, '[]'::jsonb, '[]'::jsonb)
on conflict (id) do nothing;

alter table public.tl_site_state enable row level security;

drop policy if exists "tl_site_state_anon_rw_dev" on public.tl_site_state;

create policy "tl_site_state_anon_rw_dev"
  on public.tl_site_state
  for all
  to anon, authenticated
  using (true)
  with check (true);

-- Администраторы входа (отдельная таблица, можно несколько записей)
create table if not exists public.tl_admin_users (
  id bigserial primary key,
  login text not null unique,
  password text not null,
  created_at timestamptz not null default now()
);

comment on table public.tl_admin_users is 'Логины для «Вход в систему T&L»; пароль в открытом виде (учебный проект).';

alter table public.tl_admin_users enable row level security;

drop policy if exists "tl_admin_users_anon_rw_dev" on public.tl_admin_users;

create policy "tl_admin_users_anon_rw_dev"
  on public.tl_admin_users
  for all
  to anon, authenticated
  using (true)
  with check (true);

insert into public.tl_admin_users (login, password)
select 'admin', 'tl2026'
where not exists (select 1 from public.tl_admin_users limit 1);

-- Запрет удаления главного администратора (id = 1) на уровне БД
create or replace function public.tl_admin_users_block_delete_id1()
returns trigger
language plpgsql
as $$
begin
  if old.id = 1 then
    raise exception 'Главного администратора (id = 1) удалить нельзя.';
  end if;
  return old;
end;
$$;

drop trigger if exists tl_admin_users_block_delete_id1 on public.tl_admin_users;
create trigger tl_admin_users_block_delete_id1
  before delete on public.tl_admin_users
  for each row
  execute function public.tl_admin_users_block_delete_id1();

-- После удаления: id всех записей кроме 1 сжимаются в 2, 3, …; сиквенс подстраивается под MAX(id).
create or replace function public.tl_admin_users_renumber_after_delete()
returns trigger
language plpgsql
as $$
declare
  mx bigint;
begin
  update public.tl_admin_users set id = -id where id <> 1;

  with ordered as (
    select id as old_id, (row_number() over (order by id)) + 1 as new_id
    from public.tl_admin_users
    where id < 0
  )
  update public.tl_admin_users t
  set id = o.new_id
  from ordered o
  where t.id = o.old_id;

  select coalesce(max(id), 1) into mx from public.tl_admin_users;
  perform setval(pg_get_serial_sequence('public.tl_admin_users', 'id'), greatest(mx, 1), true);
  return null;
end;
$$;

drop trigger if exists tl_admin_users_renumber_after_delete on public.tl_admin_users;
create trigger tl_admin_users_renumber_after_delete
  after delete on public.tl_admin_users
  for each row
  execute function public.tl_admin_users_renumber_after_delete();

-- Заявки на консультацию (см. migration_006_tl_consult_requests.sql)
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
