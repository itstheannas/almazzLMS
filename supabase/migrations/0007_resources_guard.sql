create or replace function public.res_write_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return new;
  end if;
  if not (public.is_admin()
          or (new.course_id is not null and public.is_course_teacher(new.course_id))) then
    raise exception 'resources are added by Almazz staff only';
  end if;
  new.created_by := v_uid;
  return new;
end;
$$;

drop trigger if exists res_write_guard on public.resources;
create trigger res_write_guard
  before insert on public.resources
  for each row execute function public.res_write_guard();
