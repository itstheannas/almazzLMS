create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  );
$$;

create or replace function public.is_teacher()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'teacher' and p.status = 'active'
  );
$$;

create or replace function public.is_course_teacher(p_course_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.course_teachers ct
    where ct.course_id = p_course_id and ct.teacher_id = auth.uid()
  );
$$;

create or replace function public.is_enrolled(p_course_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.enrollments e
    where e.course_id = p_course_id
      and e.student_id = auth.uid()
      and e.status = 'active'
  );
$$;

create or replace function public.can_access_course(p_course_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.is_admin()
      or public.is_course_teacher(p_course_id)
      or public.is_enrolled(p_course_id);
$$;

create or replace function public.shares_course_with(p_target uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.course_teachers ct
      join public.enrollments e on e.course_id = ct.course_id
      where ct.teacher_id = auth.uid() and e.student_id = p_target
    )
    or exists (
      select 1
      from public.course_teachers ct
      join public.enrollments e on e.course_id = ct.course_id
      where e.student_id = auth.uid() and ct.teacher_id = p_target
    )
    or exists (
      select 1
      from public.course_teachers a
      join public.course_teachers b on b.course_id = a.course_id
      where a.teacher_id = auth.uid() and b.teacher_id = p_target
    );
$$;

create or replace function public.homework_course(p_homework_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select course_id from public.homework where id = p_homework_id;
$$;

create or replace function public.question_set_course(p_set_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select h.course_id
  from public.question_sets qs
  join public.homework h on h.id = qs.homework_id
  where qs.id = p_set_id;
$$;

create or replace function public.question_course(p_question_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select public.question_set_course(q.question_set_id)
  from public.questions q
  where q.id = p_question_id;
$$;

create or replace function public.lesson_course(p_lesson_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select course_id from public.lessons where id = p_lesson_id;
$$;

create or replace function public.writing_task_course(p_task_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select h.course_id
  from public.writing_tasks wt
  join public.homework h on h.id = wt.homework_id
  where wt.id = p_task_id;
$$;

create or replace function public.slot_course(p_slot_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select course_id from public.speaking_slots where id = p_slot_id;
$$;

create or replace function public.slot_teacher(p_slot_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select teacher_id from public.speaking_slots where id = p_slot_id;
$$;

create or replace function public.homework_visible_to_student(p_homework_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.homework h
    where h.id = p_homework_id
      and h.is_published
      and public.is_enrolled(h.course_id)
  );
$$;

alter table public.profiles             enable row level security;
alter table public.courses              enable row level security;
alter table public.course_teachers      enable row level security;
alter table public.enrollments          enable row level security;
alter table public.modules              enable row level security;
alter table public.lessons              enable row level security;
alter table public.lesson_progress      enable row level security;
alter table public.resources            enable row level security;
alter table public.live_sessions        enable row level security;
alter table public.homework             enable row level security;
alter table public.question_sets        enable row level security;
alter table public.questions            enable row level security;
alter table public.question_answers     enable row level security;
alter table public.homework_submissions enable row level security;
alter table public.writing_tasks        enable row level security;
alter table public.writing_submissions  enable row level security;
alter table public.writing_feedback     enable row level security;
alter table public.speaking_slots       enable row level security;
alter table public.speaking_bookings    enable row level security;
alter table public.speaking_feedback    enable row level security;
alter table public.announcements        enable row level security;
alter table public.audit_logs           enable row level security;

create policy "profiles: read own, admin, or course-linked"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.shares_course_with(id));

create policy "profiles: admin insert"
  on public.profiles for insert to authenticated
  with check (public.is_admin());

create policy "profiles: update own or admin"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "profiles: admin delete"
  on public.profiles for delete to authenticated
  using (public.is_admin());

create policy "courses: staff full read, students read non-draft enrolled"
  on public.courses for select to authenticated
  using (
    public.is_admin()
    or public.is_course_teacher(id)
    or (public.is_enrolled(id) and status <> 'draft')
  );

create policy "courses: admin insert"
  on public.courses for insert to authenticated
  with check (public.is_admin());

create policy "courses: admin update"
  on public.courses for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "courses: admin delete"
  on public.courses for delete to authenticated
  using (public.is_admin());

create policy "course_teachers: visible to course members"
  on public.course_teachers for select to authenticated
  using (public.can_access_course(course_id));

create policy "course_teachers: admin manage"
  on public.course_teachers for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "enrollments: own, course teacher, or admin"
  on public.enrollments for select to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin()
    or public.is_course_teacher(course_id)
  );

create policy "enrollments: admin manage"
  on public.enrollments for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "modules: visible to course members"
  on public.modules for select to authenticated
  using (public.can_access_course(course_id));

create policy "modules: admin or course teacher manage"
  on public.modules for all to authenticated
  using (public.is_admin() or public.is_course_teacher(course_id))
  with check (public.is_admin() or public.is_course_teacher(course_id));

create policy "lessons: staff read all, students read published"
  on public.lessons for select to authenticated
  using (
    public.is_admin()
    or public.is_course_teacher(course_id)
    or (
      public.is_enrolled(course_id)
      and is_published
      and (available_from is null or available_from <= now())
    )
  );

create policy "lessons: admin or course teacher manage"
  on public.lessons for all to authenticated
  using (public.is_admin() or public.is_course_teacher(course_id))
  with check (public.is_admin() or public.is_course_teacher(course_id));

create policy "lesson_progress: student own, staff of course"
  on public.lesson_progress for select to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin()
    or public.is_course_teacher(public.lesson_course(lesson_id))
  );

create policy "lesson_progress: student writes own in enrolled course"
  on public.lesson_progress for insert to authenticated
  with check (
    student_id = auth.uid()
    and public.is_enrolled(public.lesson_course(lesson_id))
  );

create policy "lesson_progress: student updates own"
  on public.lesson_progress for update to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "resources: course members or any signed-in for global"
  on public.resources for select to authenticated
  using (course_id is null or public.can_access_course(course_id));

create policy "resources: admin or course teacher manage"
  on public.resources for all to authenticated
  using (
    public.is_admin()
    or (course_id is not null and public.is_course_teacher(course_id))
  )
  with check (
    public.is_admin()
    or (course_id is not null and public.is_course_teacher(course_id))
  );

create policy "live_sessions: visible to course members"
  on public.live_sessions for select to authenticated
  using (public.can_access_course(course_id));

create policy "live_sessions: admin or course teacher manage"
  on public.live_sessions for all to authenticated
  using (public.is_admin() or public.is_course_teacher(course_id))
  with check (public.is_admin() or public.is_course_teacher(course_id));

create policy "homework: staff read all, students read published"
  on public.homework for select to authenticated
  using (
    public.is_admin()
    or public.is_course_teacher(course_id)
    or (public.is_enrolled(course_id) and is_published)
  );

create policy "homework: admin or course teacher manage"
  on public.homework for all to authenticated
  using (public.is_admin() or public.is_course_teacher(course_id))
  with check (public.is_admin() or public.is_course_teacher(course_id));

create policy "question_sets: staff, or student with published homework"
  on public.question_sets for select to authenticated
  using (
    public.is_admin()
    or public.is_course_teacher(public.homework_course(homework_id))
    or public.homework_visible_to_student(homework_id)
  );

create policy "question_sets: staff manage"
  on public.question_sets for all to authenticated
  using (public.is_admin() or public.is_course_teacher(public.homework_course(homework_id)))
  with check (public.is_admin() or public.is_course_teacher(public.homework_course(homework_id)));

create policy "questions: staff, or student with published homework"
  on public.questions for select to authenticated
  using (
    public.is_admin()
    or public.is_course_teacher(public.question_set_course(question_set_id))
    or exists (
      select 1 from public.question_sets qs
      where qs.id = question_set_id
        and public.homework_visible_to_student(qs.homework_id)
    )
  );

create policy "questions: staff manage"
  on public.questions for all to authenticated
  using (public.is_admin() or public.is_course_teacher(public.question_set_course(question_set_id)))
  with check (public.is_admin() or public.is_course_teacher(public.question_set_course(question_set_id)));

create policy "question_answers: staff only"
  on public.question_answers for all to authenticated
  using (public.is_admin() or public.is_course_teacher(public.question_course(question_id)))
  with check (public.is_admin() or public.is_course_teacher(public.question_course(question_id)));

create policy "hw_submissions: student own, staff of course"
  on public.homework_submissions for select to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin()
    or public.is_course_teacher(public.homework_course(homework_id))
  );

create policy "hw_submissions: student starts own attempt"
  on public.homework_submissions for insert to authenticated
  with check (
    student_id = auth.uid()
    and public.homework_visible_to_student(homework_id)
  );

create policy "hw_submissions: student edits own while in progress"
  on public.homework_submissions for update to authenticated
  using (student_id = auth.uid() and status = 'in_progress')
  with check (student_id = auth.uid());

create policy "hw_submissions: staff mark"
  on public.homework_submissions for update to authenticated
  using (public.is_admin() or public.is_course_teacher(public.homework_course(homework_id)))
  with check (public.is_admin() or public.is_course_teacher(public.homework_course(homework_id)));

create policy "writing_tasks: staff, or student with published homework"
  on public.writing_tasks for select to authenticated
  using (
    public.is_admin()
    or public.is_course_teacher(public.homework_course(homework_id))
    or public.homework_visible_to_student(homework_id)
  );

create policy "writing_tasks: staff manage"
  on public.writing_tasks for all to authenticated
  using (public.is_admin() or public.is_course_teacher(public.homework_course(homework_id)))
  with check (public.is_admin() or public.is_course_teacher(public.homework_course(homework_id)));

create policy "writing_submissions: student own, staff of course"
  on public.writing_submissions for select to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin()
    or public.is_course_teacher(public.writing_task_course(writing_task_id))
  );

create policy "writing_submissions: student creates own"
  on public.writing_submissions for insert to authenticated
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.writing_tasks wt
      where wt.id = writing_task_id
        and public.homework_visible_to_student(wt.homework_id)
    )
  );

create policy "writing_submissions: student edits own draft"
  on public.writing_submissions for update to authenticated
  using (student_id = auth.uid() and status in ('draft', 'returned'))
  with check (student_id = auth.uid());

create policy "writing_submissions: staff update"
  on public.writing_submissions for update to authenticated
  using (public.is_admin() or public.is_course_teacher(public.writing_task_course(writing_task_id)))
  with check (public.is_admin() or public.is_course_teacher(public.writing_task_course(writing_task_id)));

create policy "writing_feedback: student reads published own, staff read all"
  on public.writing_feedback for select to authenticated
  using (
    public.is_admin()
    or teacher_id = auth.uid()
    or exists (
      select 1 from public.writing_submissions ws
      where ws.id = submission_id
        and public.is_course_teacher(public.writing_task_course(ws.writing_task_id))
    )
    or (
      status = 'published'
      and exists (
        select 1 from public.writing_submissions ws
        where ws.id = submission_id and ws.student_id = auth.uid()
      )
    )
  );

create policy "writing_feedback: staff manage"
  on public.writing_feedback for all to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.writing_submissions ws
      where ws.id = submission_id
        and public.is_course_teacher(public.writing_task_course(ws.writing_task_id))
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.writing_submissions ws
      where ws.id = submission_id
        and public.is_course_teacher(public.writing_task_course(ws.writing_task_id))
    )
  );

create policy "speaking_slots: visible to course members"
  on public.speaking_slots for select to authenticated
  using (public.can_access_course(course_id));

create policy "speaking_slots: admin or slot teacher manage"
  on public.speaking_slots for all to authenticated
  using (public.is_admin() or (teacher_id = auth.uid() and public.is_course_teacher(course_id)))
  with check (public.is_admin() or (teacher_id = auth.uid() and public.is_course_teacher(course_id)));

create policy "speaking_bookings: student own, slot teacher, admin"
  on public.speaking_bookings for select to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin()
    or public.slot_teacher(slot_id) = auth.uid()
  );

create policy "speaking_bookings: slot teacher records attendance"
  on public.speaking_bookings for update to authenticated
  using (public.is_admin() or public.slot_teacher(slot_id) = auth.uid())
  with check (public.is_admin() or public.slot_teacher(slot_id) = auth.uid());

revoke insert on public.speaking_bookings from authenticated, anon;

create policy "speaking_feedback: student reads published own, staff read"
  on public.speaking_feedback for select to authenticated
  using (
    public.is_admin()
    or teacher_id = auth.uid()
    or public.slot_teacher((select b.slot_id from public.speaking_bookings b where b.id = booking_id)) = auth.uid()
    or (
      status = 'published'
      and exists (
        select 1 from public.speaking_bookings b
        where b.id = booking_id and b.student_id = auth.uid()
      )
    )
  );

create policy "speaking_feedback: slot teacher or admin manage"
  on public.speaking_feedback for all to authenticated
  using (
    public.is_admin()
    or public.slot_teacher((select b.slot_id from public.speaking_bookings b where b.id = booking_id)) = auth.uid()
  )
  with check (
    public.is_admin()
    or public.slot_teacher((select b.slot_id from public.speaking_bookings b where b.id = booking_id)) = auth.uid()
  );

create policy "announcements: global to all signed-in, course ones to members"
  on public.announcements for select to authenticated
  using (
    (course_id is null and audience in ('all', 'students', 'teachers'))
    or (course_id is not null and public.can_access_course(course_id))
  );

create policy "announcements: admin or course teacher manage"
  on public.announcements for all to authenticated
  using (
    public.is_admin()
    or (course_id is not null and public.is_course_teacher(course_id))
  )
  with check (
    public.is_admin()
    or (course_id is not null and public.is_course_teacher(course_id))
  );

create policy "audit_logs: admin read"
  on public.audit_logs for select to authenticated
  using (public.is_admin());

revoke insert, update, delete on public.audit_logs from authenticated, anon;

revoke create on schema public from public, anon, authenticated;

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from public, anon;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from public, anon;

grant execute on function
  public.is_admin(),
  public.is_teacher(),
  public.is_course_teacher(uuid),
  public.is_enrolled(uuid),
  public.can_access_course(uuid),
  public.shares_course_with(uuid),
  public.homework_course(uuid),
  public.question_set_course(uuid),
  public.question_course(uuid),
  public.lesson_course(uuid),
  public.writing_task_course(uuid),
  public.slot_course(uuid),
  public.slot_teacher(uuid),
  public.homework_visible_to_student(uuid)
to authenticated;
