-- После удаления строки в tl_admin_users: id остальных (кроме 1) перенумеровываются подряд 2,3,…;
-- сиквенс bigserial подстраивается, чтобы следующий INSERT не давал «дыру» в id.
-- Выполните в Supabase → SQL Editor.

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
