export type AppRole = "admin" | "teacher" | "student";

export interface Profile {
  id: string;
  full_name: string;
  role: AppRole;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  course_type:
    | "ielts_academic"
    | "ielts_general"
    | "foundation"
    | "speaking_intensive"
    | "writing_intensive"
    | "custom";
  level:
    | "beginner"
    | "intermediate"
    | "advanced"
    | "band_5"
    | "band_6"
    | "band_7_plus"
    | "custom";
  language: "english" | "uzbek" | "russian" | "mixed";
  start_date: string;
  end_date: string | null;
  live_days: number[] | null;
  capacity: number | null;
  status: "draft" | "active" | "archived";
  cover_image_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourseTeacher {
  id: string;
  course_id: string;
  teacher_id: string;
  role_label: string | null;
  is_primary: boolean;
  created_at: string;
}

export interface Enrollment {
  id: string;
  course_id: string;
  student_id: string;
  status: "active" | "completed" | "dropped";
  enrolled_at: string;
  completed_at: string | null;
}

export interface Lesson {
  id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  description: string | null;
  skill: string;
  content_type: string;
  recording_url: string | null;
  duration_minutes: number | null;
  teacher_id: string | null;
  order_index: number;
  is_published: boolean;
  available_from: string | null;
  created_at: string;
  updated_at: string;
}

export interface LessonProgress {
  id: string;
  lesson_id: string;
  student_id: string;
  watched: boolean;
  watched_at: string | null;
  progress_percent: number;
  notes: string | null;
}

export interface LiveSession {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  platform: "google_meet" | "zoom" | "telegram" | "other";
  join_url: string | null;
  scheduled_start: string;
  scheduled_end: string;
  teacher_id: string | null;
  status: "scheduled" | "completed" | "cancelled";
  recording_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Homework {
  id: string;
  course_id: string;
  lesson_id: string | null;
  title: string;
  instructions: string | null;
  skill: string;
  homework_type: string;
  assigned_date: string;
  due_at: string | null;
  time_limit_minutes: number | null;
  max_score: number | null;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  grading: "auto" | "teacher" | "hybrid";
}

export interface Module {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  order_index: number;
  available_from: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  course_id: string | null;
  title: string;
  body: string;
  audience: "all" | "students" | "teachers" | "course";
  published_at: string;
  created_by: string | null;
  created_at: string;
}

export interface QuestionSet {
  id: string;
  homework_id: string;
  title: string | null;
  passage_text: string | null;
  audio_url: string | null;
  order_index: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Question {
  id: string;
  question_set_id: string;
  question_type: string;
  prompt: string;
  options: string[] | null;
  order_index: number;
  marks: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface QuestionAnswer {
  question_id: string;
  correct_answer: { value?: string; accept?: string[] };
  explanation: string | null;
  created_at: string;
}

export interface Resource {
  id: string;
  course_id: string | null;
  title: string;
  description: string | null;
  resource_type:
    | "pdf"
    | "link"
    | "vocab"
    | "model_answer"
    | "slides"
    | "audio"
    | "file"
    | "other";
  url: string | null;
  file_path: string | null;
  skill: string | null;
  created_by: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SpeakingSlot {
  id: string;
  course_id: string;
  teacher_id: string;
  start_time: string;
  end_time: string;
  capacity: number;
  platform: "google_meet" | "zoom" | "telegram" | "other";
  join_url: string | null;
  status: "open" | "full" | "closed" | "completed" | "cancelled";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpeakingBooking {
  id: string;
  slot_id: string;
  student_id: string;
  status: "booked" | "cancelled" | "attended" | "no_show";
  booked_at: string;
  cancelled_at: string | null;
}

export interface SpeakingFeedback {
  id: string;
  booking_id: string;
  teacher_id: string;
  fluency_score: number | null;
  lexical_score: number | null;
  grammar_score: number | null;
  pronunciation_score: number | null;
  overall_band: number | null;
  comments: string | null;
  action_plan: string | null;
  recording_url: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WritingTask {
  id: string;
  homework_id: string;
  task_type:
    | "academic_task1"
    | "academic_task2"
    | "general_task1"
    | "general_task2"
    | "custom";
  prompt: string;
  instructions: string | null;
  prompt_image_url: string | null;
  min_words: number;
  suggested_time_minutes: number | null;
  created_at: string;
}

export interface WritingSubmission {
  id: string;
  writing_task_id: string;
  student_id: string;
  attempt_number: number;
  text: string;
  word_count: number;
  status: "draft" | "submitted" | "marked" | "returned";
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WritingFeedback {
  id: string;
  submission_id: string;
  teacher_id: string;
  ta_tr_score: number | null;
  cc_score: number | null;
  lr_score: number | null;
  gra_score: number | null;
  overall_band: number | null;
  teacher_comments: string | null;
  strengths: string | null;
  weaknesses: string | null;
  action_plan: string | null;
  inline_comments: unknown[];
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubmissionBreakdown {
  v: number;
  items: Record<string, { g: string | null; c: 0 | 1 }>;
  meta: { sec: number; late: boolean; correct: number; total: number };
}

export interface HomeworkSubmission {
  id: string;
  homework_id: string;
  student_id: string;
  status: "in_progress" | "submitted" | "marked" | "returned";
  answers: Record<string, string>;
  score: number | null;
  max_score: number | null;
  started_at: string;
  submitted_at: string | null;
  marked_at: string | null;
  marked_by: string | null;
  feedback_summary: string | null;
  created_at: string;
  updated_at: string;
  breakdown: SubmissionBreakdown | null;
  auto_marked: boolean;
}
