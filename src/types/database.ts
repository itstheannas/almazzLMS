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
}
