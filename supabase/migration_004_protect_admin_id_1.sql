-- Запрет удаления записи с id = 1 в tl_admin_users (главный администратор).
-- Выполните в Supabase → SQL Editor, если проект уже создан без этого триггера.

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
