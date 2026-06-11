create type public.app_role as enum ('admin', 'teacher', 'student');

create domain public.band_score as numeric(2, 1)
  check (value >= 0 and value <= 9 and (value * 2) = floor(value * 2));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          public.app_role not null default 'student',
  full_name     text not null,
  email         text not null,
  phone         text,
  avatar_url    text,
  status        text not null default 'active' check (status in ('active', 'inactive')),
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index profiles_email_key on public.profiles (lower(email));
create index profiles_role_idx on public.profiles (role) where status = 'active';

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role;
begin
  v_role := case
    when new.raw_user_meta_data ->> 'role' in ('admin', 'teacher', 'student')
      then (new.raw_user_meta_data ->> 'role')::public.app_role
    else 'student'
  end;

  insert into public.profiles (id, email, full_name, role, phone)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    v_role,
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'supabase_admin')
     or coalesce((auth.jwt() ->> 'role'), '') = 'service_role' then
    return new;
  end if;

  if (new.role   is distinct from old.role
   or new.status is distinct from old.status
   or new.email  is distinct from old.email)
  then
    if not exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
    ) then
      raise exception 'Only an admin can change role, status or email.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

create table public.courses (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  slug            text not null unique,
  description     text,
  course_type     text not null default 'ielts_academic' check (course_type in
                    ('ielts_academic', 'ielts_general', 'foundation',
                     'speaking_intensive', 'writing_intensive', 'custom')),
  level           text not null default 'custom' check (level in
                    ('beginner', 'intermediate', 'advanced',
                     'band_5', 'band_6', 'band_7_plus', 'custom')),
  language        text not null default 'mixed' check (language in
                    ('english', 'uzbek', 'russian', 'mixed')),
  start_date      date,
  end_date        date,
  schedule_note   text,
  live_days       smallint[] default '{}',
  homework_frequency text default 'daily' check (homework_frequency in
                    ('daily', 'per_lesson', 'weekly', 'custom')),
  capacity        integer check (capacity is null or capacity > 0),
  status          text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  cover_image_url text,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint courses_dates_chk check (end_date is null or start_date is null or end_date >= start_date)
);

create index courses_status_idx on public.courses (status, start_date);

create trigger courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

create table public.course_teachers (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  role_label text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (course_id, teacher_id)
);

create index course_teachers_teacher_idx on public.course_teachers (teacher_id);
create index course_teachers_course_idx  on public.course_teachers (course_id);

create table public.enrollments (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references public.courses (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'active' check (status in ('active', 'completed', 'dropped')),
  enrolled_at  timestamptz not null default now(),
  completed_at timestamptz,
  unique (course_id, student_id)
);

create index enrollments_student_idx on public.enrollments (student_id) where status = 'active';
create index enrollments_course_idx  on public.enrollments (course_id);

create table public.modules (
  id             uuid primary key default gen_random_uuid(),
  course_id      uuid not null references public.courses (id) on delete cascade,
  title          text not null,
  description    text,
  order_index    integer not null default 0,
  available_from date,
  created_at     timestamptz not null default now()
);

create index modules_course_idx on public.modules (course_id, order_index);

create table public.lessons (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses (id) on delete cascade,
  module_id        uuid references public.modules (id) on delete set null,
  title            text not null,
  description      text,
  skill            text not null default 'mixed' check (skill in
                     ('reading', 'listening', 'writing', 'speaking',
                      'grammar', 'vocabulary', 'strategy', 'mixed')),
  content_type     text not null default 'external_link' check (content_type in
                     ('external_link', 'google_drive', 'youtube', 'telegram', 'upload')),
  recording_url    text,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  teacher_id       uuid references public.profiles (id) on delete set null,
  order_index      integer not null default 0,
  is_published     boolean not null default false,
  available_from   timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index lessons_course_idx on public.lessons (course_id, order_index);

create trigger lessons_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

create table public.lesson_progress (
  id               uuid primary key default gen_random_uuid(),
  lesson_id        uuid not null references public.lessons (id) on delete cascade,
  student_id       uuid not null references public.profiles (id) on delete cascade,
  watched          boolean not null default false,
  watched_at       timestamptz,
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  notes            text,
  updated_at       timestamptz not null default now(),
  unique (lesson_id, student_id)
);

create index lesson_progress_student_idx on public.lesson_progress (student_id);
create index lesson_progress_lesson_idx  on public.lesson_progress (lesson_id);

create trigger lesson_progress_updated_at
  before update on public.lesson_progress
  for each row execute function public.set_updated_at();

create table public.resources (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid references public.courses (id) on delete cascade,
  title         text not null,
  description   text,
  resource_type text not null default 'link' check (resource_type in
                  ('pdf', 'link', 'vocab', 'model_answer', 'slides', 'audio', 'file', 'other')),
  url           text,
  file_path     text,
  skill         text check (skill is null or skill in
                  ('reading', 'listening', 'writing', 'speaking',
                   'grammar', 'vocabulary', 'strategy', 'mixed')),
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);

create index resources_course_idx on public.resources (course_id);

create table public.live_sessions (
  id              uuid primary key default gen_random_uuid(),
  course_id       uuid not null references public.courses (id) on delete cascade,
  title           text not null,
  description     text,
  platform        text not null default 'google_meet' check (platform in
                    ('google_meet', 'zoom', 'telegram', 'other')),
  join_url        text,
  scheduled_start timestamptz not null,
  scheduled_end   timestamptz not null,
  teacher_id      uuid references public.profiles (id) on delete set null,
  status          text not null default 'scheduled' check (status in
                    ('scheduled', 'completed', 'cancelled')),
  recording_url   text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint live_sessions_time_chk check (scheduled_end > scheduled_start)
);

create index live_sessions_course_idx on public.live_sessions (course_id, scheduled_start);
create index live_sessions_upcoming_idx on public.live_sessions (scheduled_start) where status = 'scheduled';

create trigger live_sessions_updated_at
  before update on public.live_sessions
  for each row execute function public.set_updated_at();

create table public.homework (
  id                 uuid primary key default gen_random_uuid(),
  course_id          uuid not null references public.courses (id) on delete cascade,
  lesson_id          uuid references public.lessons (id) on delete set null,
  title              text not null,
  instructions       text,
  skill              text not null default 'mixed' check (skill in
                       ('reading', 'listening', 'writing', 'speaking',
                        'grammar', 'vocabulary', 'mixed')),
  homework_type      text not null default 'general' check (homework_type in
                       ('reading_set', 'listening_set', 'writing_task', 'speaking_prep', 'general')),
  assigned_date      date not null default current_date,
  due_at             timestamptz,
  time_limit_minutes integer check (time_limit_minutes is null or time_limit_minutes > 0),
  max_score          numeric(6, 2),
  grading            text not null default 'teacher' check (grading in ('auto', 'teacher', 'hybrid')),
  is_published       boolean not null default false,
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index homework_course_idx on public.homework (course_id, assigned_date);
create index homework_due_idx    on public.homework (due_at) where is_published;

create trigger homework_updated_at
  before update on public.homework
  for each row execute function public.set_updated_at();

create table public.question_sets (
  id           uuid primary key default gen_random_uuid(),
  homework_id  uuid not null references public.homework (id) on delete cascade,
  title        text,
  passage_text text,
  audio_url    text,
  order_index  integer not null default 0,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index question_sets_homework_idx on public.question_sets (homework_id, order_index);

create table public.questions (
  id              uuid primary key default gen_random_uuid(),
  question_set_id uuid not null references public.question_sets (id) on delete cascade,
  question_type   text not null check (question_type in
                    ('multiple_choice', 'true_false_ng', 'yes_no_ng', 'short_answer',
                     'fill_blank', 'matching', 'sentence_completion', 'summary_completion')),
  prompt          text not null,
  options         jsonb,
  order_index     integer not null default 0,
  marks           numeric(5, 2) not null default 1,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index questions_set_idx on public.questions (question_set_id, order_index);

create table public.question_answers (
  question_id    uuid primary key references public.questions (id) on delete cascade,
  correct_answer jsonb not null,
  explanation    text,
  created_at     timestamptz not null default now()
);

create table public.homework_submissions (
  id               uuid primary key default gen_random_uuid(),
  homework_id      uuid not null references public.homework (id) on delete cascade,
  student_id       uuid not null references public.profiles (id) on delete cascade,
  status           text not null default 'in_progress' check (status in
                     ('in_progress', 'submitted', 'marked', 'returned')),
  answers          jsonb not null default '{}'::jsonb,
  score            numeric(6, 2),
  max_score        numeric(6, 2),
  started_at       timestamptz not null default now(),
  submitted_at     timestamptz,
  marked_at        timestamptz,
  marked_by        uuid references public.profiles (id) on delete set null,
  feedback_summary text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (homework_id, student_id)
);

create index hw_submissions_homework_idx on public.homework_submissions (homework_id, status);
create index hw_submissions_student_idx  on public.homework_submissions (student_id);

create trigger hw_submissions_updated_at
  before update on public.homework_submissions
  for each row execute function public.set_updated_at();

create table public.writing_tasks (
  id                     uuid primary key default gen_random_uuid(),
  homework_id            uuid not null references public.homework (id) on delete cascade,
  task_type              text not null default 'academic_task2' check (task_type in
                           ('academic_task1', 'academic_task2',
                            'general_task1', 'general_task2', 'custom')),
  prompt                 text not null,
  instructions           text,
  prompt_image_url       text,
  min_words              integer not null default 250 check (min_words > 0),
  suggested_time_minutes integer,
  created_at             timestamptz not null default now()
);

create index writing_tasks_homework_idx on public.writing_tasks (homework_id);

create table public.writing_submissions (
  id              uuid primary key default gen_random_uuid(),
  writing_task_id uuid not null references public.writing_tasks (id) on delete cascade,
  student_id      uuid not null references public.profiles (id) on delete cascade,
  attempt_number  integer not null default 1 check (attempt_number > 0),
  text            text not null default '',
  word_count      integer not null default 0,
  status          text not null default 'draft' check (status in ('draft', 'submitted', 'marked', 'returned')),
  submitted_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (writing_task_id, student_id, attempt_number)
);

create index writing_submissions_student_idx on public.writing_submissions (student_id);
create index writing_submissions_task_idx    on public.writing_submissions (writing_task_id, status);

create trigger writing_submissions_updated_at
  before update on public.writing_submissions
  for each row execute function public.set_updated_at();

create table public.writing_feedback (
  id              uuid primary key default gen_random_uuid(),
  submission_id   uuid not null unique references public.writing_submissions (id) on delete cascade,
  teacher_id      uuid not null references public.profiles (id) on delete cascade,
  ta_tr_score     public.band_score,
  cc_score        public.band_score,
  lr_score        public.band_score,
  gra_score       public.band_score,
  overall_band    public.band_score,
  teacher_comments text,
  strengths       text,
  weaknesses      text,
  action_plan     text,
  inline_comments jsonb not null default '[]'::jsonb,
  status          text not null default 'draft' check (status in ('draft', 'published')),
  published_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index writing_feedback_teacher_idx on public.writing_feedback (teacher_id);

create trigger writing_feedback_updated_at
  before update on public.writing_feedback
  for each row execute function public.set_updated_at();

create table public.speaking_slots (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  start_time timestamptz not null,
  end_time   timestamptz not null,
  capacity   integer not null default 1 check (capacity > 0),
  platform   text not null default 'google_meet' check (platform in
               ('google_meet', 'zoom', 'telegram', 'other')),
  join_url   text,
  status     text not null default 'open' check (status in
               ('open', 'full', 'closed', 'completed', 'cancelled')),
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint speaking_slots_time_chk check (end_time > start_time)
);

create index speaking_slots_course_idx  on public.speaking_slots (course_id, start_time);
create index speaking_slots_teacher_idx on public.speaking_slots (teacher_id, start_time);

create trigger speaking_slots_updated_at
  before update on public.speaking_slots
  for each row execute function public.set_updated_at();

create table public.speaking_bookings (
  id           uuid primary key default gen_random_uuid(),
  slot_id      uuid not null references public.speaking_slots (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'booked' check (status in
                 ('booked', 'cancelled', 'attended', 'no_show')),
  booked_at    timestamptz not null default now(),
  cancelled_at timestamptz
);

create unique index speaking_bookings_active_key
  on public.speaking_bookings (slot_id, student_id) where status = 'booked';
create index speaking_bookings_student_idx on public.speaking_bookings (student_id);
create index speaking_bookings_slot_idx    on public.speaking_bookings (slot_id) where status = 'booked';

create table public.speaking_feedback (
  id                  uuid primary key default gen_random_uuid(),
  booking_id          uuid not null unique references public.speaking_bookings (id) on delete cascade,
  teacher_id          uuid not null references public.profiles (id) on delete cascade,
  fluency_score       public.band_score,
  lexical_score       public.band_score,
  grammar_score       public.band_score,
  pronunciation_score public.band_score,
  overall_band        public.band_score,
  comments            text,
  action_plan         text,
  recording_url       text,
  status              text not null default 'draft' check (status in ('draft', 'published')),
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger speaking_feedback_updated_at
  before update on public.speaking_feedback
  for each row execute function public.set_updated_at();

create table public.announcements (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid references public.courses (id) on delete cascade,
  title        text not null,
  body         text not null,
  audience     text not null default 'course' check (audience in
                 ('all', 'students', 'teachers', 'course')),
  published_at timestamptz not null default now(),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index announcements_course_idx on public.announcements (course_id, published_at desc);

create table public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
