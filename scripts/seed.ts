import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
  );
  process.exit(1);
}

const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function must<T>(step: string, data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(`${step}: ${error.message}`);
  if (data === null) throw new Error(`${step}: returned no data`);
  return data;
}

const TASHKENT_OFFSET_HOURS = 5;

function tashkent(daysFromNow: number, hour: number, minute = 0): Date {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + daysFromNow,
      hour - TASHKENT_OFFSET_HOURS,
      minute,
    ),
  );
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function nextMonday(): Date {
  const now = new Date();
  const day = now.getUTCDay();
  const ahead = ((1 - day + 7) % 7) || 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + ahead));
}

type SeedUser = {
  email: string;
  password: string;
  full_name: string;
  role: "admin" | "teacher" | "student";
  phone?: string;
};

const USERS: SeedUser[] = [
  {
    email: "jahongir@almazz.uz",
    password: "Almazz!Admin2026",
    full_name: "Jahongir Olimov",
    role: "admin",
    phone: "+998 90 000 00 01",
  },
  {
    email: "dilnoza@almazz.uz",
    password: "Almazz!Teach2026",
    full_name: "Dilnoza Karimova",
    role: "teacher",
    phone: "+998 90 000 00 02",
  },
  {
    email: "aziz@example.com",
    password: "Almazz!Study2026",
    full_name: "Aziz Tursunov",
    role: "student",
  },
  {
    email: "madina@example.com",
    password: "Almazz!Study2026",
    full_name: "Madina Rahimova",
    role: "student",
  },
];

async function ensureUser(u: SeedUser): Promise<string> {
  const existing = await db
    .from("profiles")
    .select("id")
    .ilike("email", u.email)
    .maybeSingle();
  if (existing.error) throw new Error(`lookup ${u.email}: ${existing.error.message}`);
  if (existing.data) {
    console.log(`  = ${u.email} already exists`);
    return existing.data.id as string;
  }

  const created = await db.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    user_metadata: { full_name: u.full_name, role: u.role, phone: u.phone ?? "" },
  });
  if (created.error) throw new Error(`create ${u.email}: ${created.error.message}`);
  console.log(`  + created ${u.role} ${u.email}`);
  return created.data.user.id;
}

async function main() {
  console.log("Seeding Almazz LMS demo data →", url);

  console.log("\n1) Accounts");
  const ids: Record<string, string> = {};
  for (const u of USERS) ids[u.email] = await ensureUser(u);
  const admin = ids["jahongir@almazz.uz"];
  const teacher = ids["dilnoza@almazz.uz"];
  const aziz = ids["aziz@example.com"];
  const madina = ids["madina@example.com"];

  console.log("\n2) Course");
  const slug = "ielts-intensive-7";
  let course = (
    await db.from("courses").select("id").eq("slug", slug).maybeSingle()
  ).data as { id: string } | null;

  if (!course) {
    const start = nextMonday();
    const end = new Date(start.getTime() + 56 * 24 * 3600 * 1000);
    course = must(
      "insert course",
      (
        await db
          .from("courses")
          .insert({
            title: "IELTS Intensive — Band 7.0+",
            slug,
            description:
              "An eight-week sprint to Band 7.0 and above: daily homework, " +
              "three live classes a week, weekly writing feedback and " +
              "one-to-one speaking slots.",
            course_type: "ielts_academic",
            level: "band_7_plus",
            language: "mixed",
            start_date: isoDate(start),
            end_date: isoDate(end),
            schedule_note: "Live classes Mon · Wed · Fri, 19:00 Tashkent time",
            live_days: [1, 3, 5],
            homework_frequency: "daily",
            capacity: 20,
            status: "active",
            created_by: admin,
          })
          .select("id")
          .single()
      ).data,
      null,
    );
    console.log("  + created IELTS Intensive — Band 7.0+");
  } else {
    console.log("  = course already exists");
  }
  const courseId = course.id;

  console.log("\n3) Teachers & enrollments");
  {
    const { error } = await db.from("course_teachers").upsert(
      [
        {
          course_id: courseId,
          teacher_id: admin,
          role_label: "Lead teacher",
          is_primary: true,
        },
        {
          course_id: courseId,
          teacher_id: teacher,
          role_label: "Speaking coach",
          is_primary: false,
        },
      ],
      { onConflict: "course_id,teacher_id" },
    );
    if (error) throw new Error(`course_teachers: ${error.message}`);
    console.log("  ✓ 2 teachers assigned");
  }
  {
    const { error } = await db.from("enrollments").upsert(
      [
        { course_id: courseId, student_id: aziz, status: "active" },
        { course_id: courseId, student_id: madina, status: "active" },
      ],
      { onConflict: "course_id,student_id" },
    );
    if (error) throw new Error(`enrollments: ${error.message}`);
    console.log("  ✓ 2 students enrolled");
  }

  console.log("\n4) Module & lessons");
  let moduleRow = (
    await db
      .from("modules")
      .select("id")
      .eq("course_id", courseId)
      .eq("title", "Week 1 — Foundations")
      .maybeSingle()
  ).data as { id: string } | null;
  if (!moduleRow) {
    moduleRow = must(
      "insert module",
      (
        await db
          .from("modules")
          .insert({
            course_id: courseId,
            title: "Week 1 — Foundations",
            description: "Test format, scoring and the habits that move bands.",
            order_index: 0,
          })
          .select("id")
          .single()
      ).data,
      null,
    );
    console.log("  + module Week 1 — Foundations");
  } else {
    console.log("  = module already exists");
  }

  const LESSONS = [
    {
      title: "Listening: how the test really works",
      skill: "listening",
      content_type: "youtube",
      recording_url: "https://www.youtube.com/watch?v=demo_listening_w1",
      duration_minutes: 45,
      teacher_id: teacher,
      order_index: 0,
    },
    {
      title: "Reading: skimming & scanning toolkit",
      skill: "reading",
      content_type: "google_drive",
      recording_url: "https://drive.google.com/file/d/demo-reading-w1/view",
      duration_minutes: 50,
      teacher_id: admin,
      order_index: 1,
    },
    {
      title: "Writing Task 2: structures that score",
      skill: "writing",
      content_type: "telegram",
      recording_url: "https://t.me/almazz_academy/101",
      duration_minutes: 60,
      teacher_id: admin,
      order_index: 2,
    },
  ];

  const lessonIds: string[] = [];
  for (const l of LESSONS) {
    const found = (
      await db
        .from("lessons")
        .select("id")
        .eq("course_id", courseId)
        .eq("title", l.title)
        .maybeSingle()
    ).data as { id: string } | null;
    if (found) {
      lessonIds.push(found.id);
      console.log(`  = lesson "${l.title}"`);
      continue;
    }
    const row = must(
      `insert lesson ${l.title}`,
      (
        await db
          .from("lessons")
          .insert({
            ...l,
            course_id: courseId,
            module_id: moduleRow.id,
            is_published: true,
          })
          .select("id")
          .single()
      ).data,
      null,
    );
    lessonIds.push(row.id as string);
    console.log(`  + lesson "${l.title}"`);
  }

  console.log("\n5) Live sessions");
  const SESSIONS = [
    {
      title: "Speaking drills: Part 1 confidence",
      description: "Warm-up patterns and fluency drills for common Part 1 topics.",
      teacher_id: teacher,
      start: tashkent(1, 19, 0),
      end: tashkent(1, 20, 30),
    },
    {
      title: "Writing clinic: Task 2 planning",
      description: "Live planning of two Task 2 questions, step by step.",
      teacher_id: admin,
      start: tashkent(3, 19, 0),
      end: tashkent(3, 20, 30),
    },
  ];
  for (const s of SESSIONS) {
    const found = (
      await db
        .from("live_sessions")
        .select("id")
        .eq("course_id", courseId)
        .eq("title", s.title)
        .maybeSingle()
    ).data;
    if (found) {
      console.log(`  = session "${s.title}"`);
      continue;
    }
    const { error } = await db.from("live_sessions").insert({
      course_id: courseId,
      title: s.title,
      description: s.description,
      platform: "google_meet",
      join_url: "https://meet.google.com/demo-almazz-link",
      scheduled_start: s.start.toISOString(),
      scheduled_end: s.end.toISOString(),
      teacher_id: s.teacher_id,
      status: "scheduled",
    });
    if (error) throw new Error(`live_session ${s.title}: ${error.message}`);
    console.log(`  + session "${s.title}"`);
  }

  console.log("\n6) Homework — auto-marked listening set");
  const hwTitle = "Day 1 — Listening Section 1 practice";
  const generalTitle = "Vocabulary: 8 collocations from the lesson";
  const existingGeneral = (
    await db
      .from("homework")
      .select("id")
      .eq("course_id", courseId)
      .eq("title", generalTitle)
      .maybeSingle()
  ).data as { id: string } | null;
  if (!existingGeneral) {
    must(
      "insert general homework",
      (
        await db
          .from("homework")
          .insert({
            course_id: courseId,
            lesson_id: lessonIds[0] ?? null,
            title: generalTitle,
            instructions:
              "Pick 8 collocations from this week's lesson. For each one, " +
              "write your own sentence that could appear in a Band 7 essay. " +
              "Type them below, or attach a link to your doc.",
            skill: "vocabulary",
            homework_type: "general",
            assigned_date: isoDate(new Date()),
            due_at: tashkent(2, 21, 0).toISOString(),
            max_score: 8,
            grading: "teacher",
            is_published: true,
            created_by: admin,
          })
          .select("id")
          .single()
      ).data,
      null,
    );
    console.log(`  + homework "${generalTitle}"`);
  }

  let hw = (
    await db
      .from("homework")
      .select("id")
      .eq("course_id", courseId)
      .eq("title", hwTitle)
      .maybeSingle()
  ).data as { id: string } | null;

  if (!hw) {
    hw = must(
      "insert homework",
      (
        await db
          .from("homework")
          .insert({
            course_id: courseId,
            lesson_id: lessonIds[0] ?? null,
            title: hwTitle,
            instructions:
              "Listen to the recording once, exam-style, then answer all four " +
              "questions. You have 20 minutes from the moment you start.",
            skill: "listening",
            homework_type: "listening_set",
            assigned_date: isoDate(new Date()),
            due_at: tashkent(1, 23, 0).toISOString(),
            time_limit_minutes: 20,
            max_score: 4,
            grading: "auto",
            is_published: true,
            created_by: admin,
          })
          .select("id")
          .single()
      ).data,
      null,
    );
    console.log(`  + homework "${hwTitle}"`);

    const qset = must(
      "insert question_set",
      (
        await db
          .from("question_sets")
          .insert({
            homework_id: hw.id,
            title: "Section 1 — Campus accommodation call",
            audio_url: "https://drive.google.com/file/d/demo-listening-audio/view",
            order_index: 0,
          })
          .select("id")
          .single()
      ).data,
      null,
    );

    const QUESTIONS = [
      {
        question_type: "multiple_choice",
        prompt: "What type of room does the student want?",
        options: ["A  Single room", "B  Shared twin room", "C  Studio apartment"],
        answer: { value: "A" },
        explanation: "She says she would prefer a room of her own.",
      },
      {
        question_type: "fill_blank",
        prompt: "The weekly rent is £______.",
        options: null,
        answer: { accept: ["95", "£95"] },
        explanation: "The officer quotes ninety-five pounds per week.",
      },
      {
        question_type: "fill_blank",
        prompt: "Move-in date: ______ September.",
        options: null,
        answer: { accept: ["21", "21st", "twenty-first"] },
        explanation: "Rooms are available from the twenty-first of September.",
      },
      {
        question_type: "short_answer",
        prompt: "What must the student pay before moving in?",
        options: null,
        answer: { accept: ["a deposit", "deposit", "the deposit"] },
        explanation: "A refundable deposit is required to confirm the booking.",
      },
    ];

    for (let i = 0; i < QUESTIONS.length; i++) {
      const q = QUESTIONS[i];
      const qRow = must(
        `insert question ${i + 1}`,
        (
          await db
            .from("questions")
            .insert({
              question_set_id: qset.id,
              question_type: q.question_type,
              prompt: q.prompt,
              options: q.options,
              order_index: i,
              marks: 1,
            })
            .select("id")
            .single()
        ).data,
        null,
      );
      const { error } = await db.from("question_answers").insert({
        question_id: qRow.id,
        correct_answer: q.answer,
        explanation: q.explanation,
      });
      if (error) throw new Error(`answer ${i + 1}: ${error.message}`);
    }
    console.log("  + 4 questions with protected answer key");
  } else {
    console.log("  = homework already exists (questions assumed seeded)");
  }

  console.log("\n7) Homework — writing task");
  const wTitle = "Writing Task 2 — Education & technology";
  let whw = (
    await db
      .from("homework")
      .select("id")
      .eq("course_id", courseId)
      .eq("title", wTitle)
      .maybeSingle()
  ).data as { id: string } | null;
  if (!whw) {
    whw = must(
      "insert writing homework",
      (
        await db
          .from("homework")
          .insert({
            course_id: courseId,
            lesson_id: lessonIds[2] ?? null,
            title: wTitle,
            instructions:
              "Spend 5 minutes planning before you write. Aim for 4–5 " +
              "paragraphs and at least 250 words.",
            skill: "writing",
            homework_type: "writing_task",
            assigned_date: isoDate(new Date()),
            due_at: tashkent(3, 23, 0).toISOString(),
            grading: "teacher",
            is_published: true,
            created_by: admin,
          })
          .select("id")
          .single()
      ).data,
      null,
    );
    const { error } = await db.from("writing_tasks").insert({
      homework_id: whw.id,
      task_type: "academic_task2",
      prompt:
        "Some people believe that computers and the internet are more " +
        "important for a child's education than going to school. " +
        "To what extent do you agree or disagree?",
      instructions: "Give reasons for your answer and include relevant examples.",
      min_words: 250,
      suggested_time_minutes: 40,
    });
    if (error) throw new Error(`writing_task: ${error.message}`);
    console.log(`  + homework "${wTitle}" with Task 2 prompt`);
  } else {
    console.log("  = writing homework already exists");
  }

  console.log("\n8) Announcement");
  const aTitle = "Welcome to IELTS Intensive!";
  const aFound = (
    await db
      .from("announcements")
      .select("id")
      .eq("course_id", courseId)
      .eq("title", aTitle)
      .maybeSingle()
  ).data;
  if (!aFound) {
    const { error } = await db.from("announcements").insert({
      course_id: courseId,
      title: aTitle,
      body:
        "Assalomu alaykum and welcome! Your first live class is tomorrow at " +
        "19:00 (Tashkent). Before then, watch the Week 1 listening lesson and " +
        "finish the Day 1 homework. See you in class — Jahongir.",
      audience: "course",
      created_by: admin,
    });
    if (error) throw new Error(`announcement: ${error.message}`);
    console.log("  + welcome announcement");
  } else {
    console.log("  = announcement already exists");
  }

  console.log("\n9) Speaking slots");
  const slotCount = (
    await db
      .from("speaking_slots")
      .select("id", { count: "exact", head: true })
      .eq("course_id", courseId)
      .eq("teacher_id", admin)
  ).count;
  if ((slotCount ?? 0) >= 3) {
    console.log("  = speaking slots already exist");
  } else {
    const SLOTS = [
      { start: tashkent(2, 17, 0), end: tashkent(2, 17, 30) },
      { start: tashkent(2, 17, 30), end: tashkent(2, 18, 0) },
      { start: tashkent(4, 17, 0), end: tashkent(4, 17, 30) },
    ];
    const { error } = await db.from("speaking_slots").insert(
      SLOTS.map((s) => ({
        course_id: courseId,
        teacher_id: admin,
        start_time: s.start.toISOString(),
        end_time: s.end.toISOString(),
        capacity: 1,
        platform: "google_meet",
        join_url: "https://meet.google.com/demo-almazz-link",
        status: "open",
        notes: "Bring one Part 2 cue card you find difficult.",
      })),
    );
    if (error) throw new Error(`speaking_slots: ${error.message}`);
    console.log("  + 3 open one-to-one slots");
  }

  console.log("\n10) Sample progress");
  if (lessonIds[0]) {
    const { error } = await db.from("lesson_progress").upsert(
      {
        lesson_id: lessonIds[0],
        student_id: aziz,
        watched: true,
        watched_at: new Date().toISOString(),
        progress_percent: 100,
      },
      { onConflict: "lesson_id,student_id" },
    );
    if (error) throw new Error(`lesson_progress: ${error.message}`);
    console.log("  ✓ Aziz marked lesson 1 as watched");
  }

  console.log("\nDone. Demo sign-ins:\n");
  console.table(
    USERS.map((u) => ({ role: u.role, email: u.email, password: u.password })),
  );
  console.log(
    "Note: lesson/meeting URLs are placeholders — replace them with real " +
      "YouTube / Drive / Meet links from the teacher dashboard.",
  );
}

main().catch((err) => {
  console.error("\nSeed failed:", err.message ?? err);
  process.exit(1);
});
