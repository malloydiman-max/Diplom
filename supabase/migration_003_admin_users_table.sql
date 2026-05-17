-- Отдельная таблица администраторов (несколько логинов). После выполнения колонки admin_* в tl_site_state удаляются.
-- Запустите в Supabase → SQL Editor.

create table if not exists public.tl_admin_users (
  id bigserial primary key,
  login text not null unique,
  password text not null,
  created_at timestamptz not null default now()
);

comment on table public.tl_admin_users is 'Учебный стенд: логины входа в админку; пароль в открытом виде. Для боя — Supabase Auth.';

alter table public.tl_admin_users enable row level security;

drop policy if exists "tl_admin_users_anon_rw_dev" on public.tl_admin_users;

create policy "tl_admin_users_anon_rw_dev"
  on public.tl_admin_users
  for all
  to anon, authenticated
  using (true)
  with check (true);

-- Первый админ, если таблица пуста
insert into public.tl_admin_users (login, password)
select 'admin', 'tl2026'
where not exists (select 1 from public.tl_admin_users limit 1);

-- Перенос из старых колонок tl_site_state (если были после migration_002)
do $$
begin
  if exists (
    select 1 from information_schema.columns c
    where c.table_schema = 'public' and c.table_name = 'tl_site_state' and c.column_name = 'admin_login'
  ) then
    execute
      'insert into public.tl_admin_users (login, password) ' ||
      'select trim(s.admin_login::text), s.admin_password::text from public.tl_site_state s where s.id = 1 and trim(s.admin_login::text) <> '''' ' ||
      'on conflict (login) do nothing';
  end if;
end $$;

alter table public.tl_site_state drop column if exists admin_login;
alter table public.tl_site_state drop column if exists admin_password;
