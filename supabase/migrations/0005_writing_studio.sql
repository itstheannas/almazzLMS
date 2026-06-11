create or replace function public.writing_word_count(p_text text)
returns integer
language sql immutable
set search_path = ''
as $$
  select case
    when p_text is null or btrim(p_text) = '' then 0
    else array_length(regexp_split_to_array(btrim(p_text), '\s+'), 1)
  end;
$$;

create or replace function public.writing_overall_band(
  p_ta public.band_score,
  p_cc public.band_score,
  p_lr public.band_score,
  p_gra public.band_score
)
returns public.band_score
language sql immutable
set search_path = ''
as $$
  select case
    when p_ta is null or p_cc is null or p_lr is null or p_gra is null then null
    else (
      with avg_cte as (
        select (p_ta + p_cc + p_lr + p_gra) / 4.0 as a
      )
      select (floor(a) + case
        when a - floor(a) < 0.25 then 0
        when a - floor(a) < 0.75 then 0.5
        else 1
      end)::public.band_score
      from avg_cte
    )
  end;
$$;

create or replace function public.ws_insert_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_staff boolean;
begin
  new.word_count := public.writing_word_count(new.text);

  if v_uid is null then
    return new;
  end if;

  v_staff := public.is_admin()
    or public.is_course_teacher(public.writing_task_course(new.writing_task_id));

  if v_staff then
    return new;
  end if;

  new.student_id := v_uid;
  if new.status = 'submitted' then
    new.submitted_at := now();
  else
    new.status := 'draft';
    new.submitted_at := null;
  end if;
  select coalesce(max(attempt_number), 0) + 1
    into new.attempt_number
    from public.writing_submissions
    where writing_task_id = new.writing_task_id and student_id = v_uid;
  return new;
end;
$$;

create or replace function public.ws_update_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_staff boolean;
begin
  if new.id is distinct from old.id
     or new.writing_task_id is distinct from old.writing_task_id
     or new.student_id is distinct from old.student_id
     or new.attempt_number is distinct from old.attempt_number
     or new.created_at is distinct from old.created_at then
    raise exception 'writing submission identity is immutable';
  end if;

  new.word_count := public.writing_word_count(new.text);

  if v_uid is null then
    return new;
  end if;

  v_staff := public.is_admin()
    or public.is_course_teacher(public.writing_task_course(new.writing_task_id));

  if v_staff then
    if new.text is distinct from old.text then
      raise exception 'student writing is read-only for staff';
    end if;
    if new.submitted_at is distinct from old.submitted_at then
      raise exception 'submitted_at is set by Almazz, not the client';
    end if;
    if old.status = 'draft' or new.status = 'draft' then
      raise exception 'staff cannot move a submission into or out of draft';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if not (old.status in ('draft', 'returned') and new.status = 'submitted') then
      raise exception 'marking fields are set by Almazz, not the client';
    end if;
    new.submitted_at := now();
  elsif new.submitted_at is distinct from old.submitted_at then
    raise exception 'submitted_at is set by Almazz, not the client';
  end if;

  if new.text is distinct from old.text
     and old.status not in ('draft', 'returned') then
    raise exception 'answers are locked after submission';
  end if;

  return new;
end;
$$;

create or replace function public.wf_write_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_staff boolean;
  v_task uuid;
begin
  select writing_task_id into v_task
    from public.writing_submissions where id = new.submission_id;

  new.overall_band := public.writing_overall_band(
    new.ta_tr_score, new.cc_score, new.lr_score, new.gra_score);

  if tg_op = 'UPDATE' then
    if new.submission_id is distinct from old.submission_id then
      raise exception 'feedback cannot move between submissions';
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

  v_staff := public.is_admin() or public.is_course_teacher(public.writing_task_course(v_task));
  if not v_staff then
    raise exception 'feedback is written by Almazz teachers only';
  end if;

  new.teacher_id := v_uid;
  return new;
end;
$$;

drop trigger if exists ws_insert_guard on public.writing_submissions;
create trigger ws_insert_guard
  before insert on public.writing_submissions
  for each row execute function public.ws_insert_guard();

drop trigger if exists ws_update_guard on public.writing_submissions;
create trigger ws_update_guard
  before update on public.writing_submissions
  for each row execute function public.ws_update_guard();

drop trigger if exists wf_write_guard_ins on public.writing_feedback;
create trigger wf_write_guard_ins
  before insert on public.writing_feedback
  for each row execute function public.wf_write_guard();

drop trigger if exists wf_write_guard_upd on public.writing_feedback;
create trigger wf_write_guard_upd
  before update on public.writing_feedback
  for each row execute function public.wf_write_guard();
