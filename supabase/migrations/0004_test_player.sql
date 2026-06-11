alter table public.homework_submissions
  add column if not exists breakdown jsonb,
  add column if not exists auto_marked boolean not null default false;

create or replace function public.hw_submission_insert_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if public.is_admin() or public.is_course_teacher(public.homework_course(new.homework_id)) then
    return new;
  end if;
  if new.status not in ('in_progress', 'submitted') then
    new.status := 'in_progress';
  end if;
  new.started_at := now();
  if new.status = 'submitted' then
    new.submitted_at := coalesce(new.submitted_at, now());
  else
    new.submitted_at := null;
  end if;
  new.marked_at := null;
  new.marked_by := null;
  new.score := null;
  new.max_score := null;
  new.breakdown := null;
  new.auto_marked := false;
  new.feedback_summary := null;
  return new;
end;
$$;

create or replace function public.hw_submission_update_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.homework_id is distinct from old.homework_id
     or new.student_id is distinct from old.student_id then
    raise exception 'submission identity is immutable';
  end if;

  if public.is_admin() or public.is_course_teacher(public.homework_course(new.homework_id)) then
    if new.answers is distinct from old.answers then
      raise exception 'staff cannot change student answers';
    end if;
    if new.started_at is distinct from old.started_at then
      raise exception 'started_at is immutable';
    end if;
    return new;
  end if;

  if new.started_at is distinct from old.started_at then
    raise exception 'started_at is immutable';
  end if;
  if new.score is distinct from old.score
     or new.max_score is distinct from old.max_score
     or new.breakdown is distinct from old.breakdown
     or new.auto_marked is distinct from old.auto_marked
     or new.marked_at is distinct from old.marked_at
     or new.marked_by is distinct from old.marked_by
     or new.feedback_summary is distinct from old.feedback_summary then
    raise exception 'marking fields are set by Almazz, not the client';
  end if;
  if new.status is distinct from old.status then
    if not (old.status = 'in_progress' and new.status = 'submitted') then
      raise exception 'students may only move in_progress to submitted';
    end if;
    if new.submitted_at is null then
      new.submitted_at := now();
    end if;
  elsif new.submitted_at is distinct from old.submitted_at then
    raise exception 'submitted_at is set on submit only';
  end if;
  return new;
end;
$$;

drop trigger if exists hw_submissions_insert_guard on public.homework_submissions;
create trigger hw_submissions_insert_guard
  before insert on public.homework_submissions
  for each row execute function public.hw_submission_insert_guard();

drop trigger if exists hw_submissions_update_guard on public.homework_submissions;
create trigger hw_submissions_update_guard
  before update on public.homework_submissions
  for each row execute function public.hw_submission_update_guard();
