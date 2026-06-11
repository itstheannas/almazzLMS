create or replace function public.book_speaking_slot(p_slot_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student   uuid := auth.uid();
  v_slot      public.speaking_slots%rowtype;
  v_booked    integer;
  v_overlap   integer;
  v_booking_id uuid;
begin
  if v_student is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_student and role = 'student' and status = 'active'
  ) then
    raise exception 'Only active students can book speaking slots';
  end if;

  select * into v_slot
  from public.speaking_slots
  where id = p_slot_id
  for update;

  if not found then
    raise exception 'Slot not found';
  end if;

  if v_slot.status <> 'open' then
    raise exception 'This slot is no longer open';
  end if;

  if v_slot.start_time <= now() then
    raise exception 'This slot has already started';
  end if;

  if not exists (
    select 1 from public.enrollments
    where course_id = v_slot.course_id
      and student_id = v_student
      and status = 'active'
  ) then
    raise exception 'You are not enrolled in this course';
  end if;

  if exists (
    select 1 from public.speaking_bookings
    where slot_id = p_slot_id and student_id = v_student and status = 'booked'
  ) then
    raise exception 'You have already booked this slot';
  end if;

  select count(*) into v_overlap
  from public.speaking_bookings b
  join public.speaking_slots s on s.id = b.slot_id
  where b.student_id = v_student
    and b.status = 'booked'
    and s.start_time < v_slot.end_time
    and s.end_time   > v_slot.start_time;

  if v_overlap > 0 then
    raise exception 'You already have a booking that overlaps this time';
  end if;

  select count(*) into v_booked
  from public.speaking_bookings
  where slot_id = p_slot_id and status = 'booked';

  if v_booked >= v_slot.capacity then
    update public.speaking_slots set status = 'full' where id = p_slot_id;
    raise exception 'This slot is already full';
  end if;

  insert into public.speaking_bookings (slot_id, student_id, status)
  values (p_slot_id, v_student, 'booked')
  returning id into v_booking_id;

  if v_booked + 1 >= v_slot.capacity then
    update public.speaking_slots set status = 'full' where id = p_slot_id;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_student, 'speaking_slot.booked', 'speaking_booking', v_booking_id,
          jsonb_build_object('slot_id', p_slot_id));

  return v_booking_id;
end;
$$;

create or replace function public.cancel_speaking_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_booking public.speaking_bookings%rowtype;
  v_slot    public.speaking_slots%rowtype;
  v_is_staff boolean;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_booking
  from public.speaking_bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.status <> 'booked' then
    raise exception 'This booking is not active';
  end if;

  select * into v_slot
  from public.speaking_slots
  where id = v_booking.slot_id
  for update;

  v_is_staff := public.is_admin() or public.is_course_teacher(v_slot.course_id);

  if v_booking.student_id <> v_uid and not v_is_staff then
    raise exception 'You cannot cancel this booking';
  end if;

  if v_booking.student_id = v_uid and not v_is_staff then
    if v_slot.start_time <= now() + interval '2 hours' then
      raise exception 'Bookings can only be cancelled up to 2 hours before the session';
    end if;
  end if;

  update public.speaking_bookings
  set status = 'cancelled', cancelled_at = now()
  where id = p_booking_id;

  if v_slot.status = 'full' and v_slot.start_time > now() then
    update public.speaking_slots set status = 'open' where id = v_slot.id;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'speaking_slot.cancelled', 'speaking_booking', p_booking_id,
          jsonb_build_object('slot_id', v_slot.id, 'by_staff', v_is_staff));
end;
$$;

create or replace function public.log_audit(
  p_action      text,
  p_entity_type text,
  p_entity_id   uuid default null,
  p_metadata    jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

revoke all on function public.book_speaking_slot(uuid)       from public, anon;
revoke all on function public.cancel_speaking_booking(uuid)  from public, anon;
revoke all on function public.log_audit(text, text, uuid, jsonb) from public, anon;

grant execute on function public.book_speaking_slot(uuid)        to authenticated;
grant execute on function public.cancel_speaking_booking(uuid)   to authenticated;
grant execute on function public.log_audit(text, text, uuid, jsonb) to authenticated;
