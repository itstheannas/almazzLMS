create or replace function public.speaking_slot_occupied(p_slot_id uuid, p_exclude_booking uuid default null)
returns integer
language sql stable
set search_path = ''
as $$
  select count(*)::integer
  from public.speaking_bookings
  where slot_id = p_slot_id
    and status in ('booked', 'attended')
    and (p_exclude_booking is null or id <> p_exclude_booking);
$$;

create or replace function public.sb_update_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_slot public.speaking_slots%rowtype;
begin
  if new.id is distinct from old.id
     or new.slot_id is distinct from old.slot_id
     or new.student_id is distinct from old.student_id
     or new.booked_at is distinct from old.booked_at then
    raise exception 'booking identity is immutable';
  end if;

  if new.status = 'cancelled' and old.status <> 'cancelled' then
    new.cancelled_at := now();
  elsif new.status <> 'cancelled' then
    new.cancelled_at := null;
  elsif new.cancelled_at is distinct from old.cancelled_at then
    raise exception 'cancellation time is set by Almazz, not the client';
  end if;

  if new.status in ('booked', 'attended') and old.status not in ('booked', 'attended') then
    select * into v_slot from public.speaking_slots where id = new.slot_id for update;
    if v_slot.status in ('cancelled', 'completed') then
      raise exception 'this slot is no longer active';
    end if;
    if public.speaking_slot_occupied(new.slot_id, new.id) >= v_slot.capacity then
      raise exception 'this slot is already full';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.sb_recount()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.speaking_slots s
  set status = case
    when public.speaking_slot_occupied(s.id) >= s.capacity then 'full'
    else 'open'
  end
  where s.id = new.slot_id
    and s.status in ('open', 'full');
  return null;
end;
$$;

create or replace function public.ss_update_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.course_id is distinct from old.course_id
     or new.created_at is distinct from old.created_at then
    raise exception 'slot identity is immutable';
  end if;

  if new.capacity < public.speaking_slot_occupied(new.id) then
    raise exception 'capacity cannot drop below active bookings';
  end if;

  if new.status in ('open', 'full') then
    if public.speaking_slot_occupied(new.id) >= new.capacity then
      new.status := 'full';
    else
      new.status := 'open';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.ss_cancel_cascade()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.speaking_bookings
    set status = 'cancelled'
    where slot_id = new.id and status = 'booked';
  end if;
  return null;
end;
$$;

create or replace function public.sf_write_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.speaking_bookings%rowtype;
  v_slot_teacher uuid;
  v_course uuid;
begin
  select * into v_booking
    from public.speaking_bookings where id = new.booking_id;
  if not found then
    raise exception 'booking not found';
  end if;
  if v_booking.status in ('cancelled', 'no_show') then
    raise exception 'feedback is for attended sessions';
  end if;

  select teacher_id, course_id into v_slot_teacher, v_course
    from public.speaking_slots where id = v_booking.slot_id;

  new.overall_band := public.writing_overall_band(
    new.fluency_score, new.lexical_score, new.grammar_score, new.pronunciation_score);

  if tg_op = 'UPDATE' then
    if new.booking_id is distinct from old.booking_id then
      raise exception 'feedback cannot move between bookings';
    end if;
    if new.status = 'published' and old.status = 'draft' then
      new.published_at := now();
    elsif new.status = 'draft' then
      new.published_at := null;
    else
      new.published_at := old.published_at;
    end if;
  else
    if new.status = 'published' then
      new.published_at := now();
    else
      new.published_at := null;
    end if;
  end if;

  if v_uid is null then
    return new;
  end if;

  if not (public.is_admin() or (v_slot_teacher = v_uid and public.is_course_teacher(v_course))) then
    raise exception 'feedback is written by Almazz teachers only';
  end if;

  new.teacher_id := v_uid;
  return new;
end;
$$;

drop trigger if exists sb_update_guard on public.speaking_bookings;
create trigger sb_update_guard
  before update on public.speaking_bookings
  for each row execute function public.sb_update_guard();

drop trigger if exists sb_recount_ins on public.speaking_bookings;
create trigger sb_recount_ins
  after insert on public.speaking_bookings
  for each row execute function public.sb_recount();

drop trigger if exists sb_recount_upd on public.speaking_bookings;
create trigger sb_recount_upd
  after update on public.speaking_bookings
  for each row execute function public.sb_recount();

drop trigger if exists ss_update_guard on public.speaking_slots;
create trigger ss_update_guard
  before update on public.speaking_slots
  for each row execute function public.ss_update_guard();

drop trigger if exists ss_cancel_cascade on public.speaking_slots;
create trigger ss_cancel_cascade
  after update on public.speaking_slots
  for each row execute function public.ss_cancel_cascade();

drop trigger if exists sf_write_guard_ins on public.speaking_feedback;
create trigger sf_write_guard_ins
  before insert on public.speaking_feedback
  for each row execute function public.sf_write_guard();

drop trigger if exists sf_write_guard_upd on public.speaking_feedback;
create trigger sf_write_guard_upd
  before update on public.speaking_feedback
  for each row execute function public.sf_write_guard();
