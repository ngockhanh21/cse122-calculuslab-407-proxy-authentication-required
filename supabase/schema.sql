-- ============================================================================
-- CalculusLab — Supabase schema (idempotent)
-- Chạy trong Supabase SQL Editor TRƯỚC storage-and-rls.sql và seed.sql.
-- 22 collection thực tế trong db.json + bảng private_config cho mã mời admin.
--
-- Quy ước:
--   * id nội dung là text (giữ nguyên id như db.json: "c1", "a1", "q1"…).
--   * profiles.id là uuid riêng, profiles.user_id nối tới auth.users(id).
--   * Trường lồng phức tạp / mảng động dùng JSONB.
--   * Mọi mốc thời gian dùng TIMESTAMPTZ, created_at/updated_at mặc định now().
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Hàm dùng chung
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles (collection accounts) — hồ sơ người dùng, KHÔNG chứa mật khẩu
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  username text not null,
  email text,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'teacher', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'active', 'approved', 'cancelled', 'suspended')),
  joined_at timestamptz not null default now(),
  student_code text,
  class_name text,
  target_course_ids jsonb not null default '[]'::jsonb,
  learning_goal text,
  learning_goal_label text,
  teacher_code text,
  department text,
  academic_title text,
  teaching_subjects jsonb not null default '[]'::jsonb,
  admin_department text,
  invite_verified boolean not null default false,
  approved_at timestamptz,
  cancelled_at timestamptz,
  cancelled_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_cancelled_reason_check
    check (status <> 'cancelled' or (cancelled_reason is not null and btrim(cancelled_reason) <> ''))
);
create unique index if not exists profiles_username_lower_key on public.profiles (lower(username));
create unique index if not exists profiles_email_lower_key on public.profiles (lower(email)) where email is not null;
create index if not exists profiles_role_status_idx on public.profiles (role, status);
create index if not exists profiles_student_code_idx on public.profiles (student_code);
create index if not exists profiles_teacher_code_idx on public.profiles (teacher_code);

-- ---------------------------------------------------------------------------
-- 2. courses (collection courses)
-- ---------------------------------------------------------------------------
create table if not exists public.courses (
  id text primary key,
  code text,
  title text not null,
  short_title text,
  category text,
  teacher text,
  students integer not null default 0,
  lessons integer not null default 0,
  status text not null default 'open',
  semester text,
  description text,
  instructor_ids jsonb not null default '[]'::jsonb,
  archived_at timestamptz,
  closed_at timestamptz,
  archive_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. chapters (collection chapters)
-- ---------------------------------------------------------------------------
create table if not exists public.chapters (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  sort_order integer not null default 1,      -- js: order (từ khoá SQL nên đổi tên)
  order_index integer not null default 1,     -- js: orderIndex
  title text not null,
  description text,
  accent text,
  formula_short text,
  content jsonb not null default '{}'::jsonb, -- {overview, definition, conceptOrigin, graph, ...}
  status text not null default 'active',
  cancelled_at timestamptz,
  lesson_id text,                             -- js: lessonId (tham chiếu mềm tới lessons.id)
  topic text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chapters_course_order_idx on public.chapters (course_id, sort_order);

-- ---------------------------------------------------------------------------
-- 4. lessons (collection lessons)
-- ---------------------------------------------------------------------------
create table if not exists public.lessons (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  chapter_id text references public.chapters(id) on delete set null,
  sort_order integer not null default 1,      -- js: order
  topic text,
  title text not null,
  description text,
  eyebrow text,
  goal text,
  hook jsonb not null default '{}'::jsonb,
  concept jsonb not null default '{}'::jsonb,
  visuals jsonb not null default '[]'::jsonb,
  examples jsonb not null default '[]'::jsonb,
  pitfalls jsonb not null default '[]'::jsonb,
  exercises jsonb not null default '[]'::jsonb,
  summary jsonb not null default '{}'::jsonb,
  formula_short text,
  has_formula boolean not null default false,
  formula_origins jsonb not null default '[]'::jsonb,
  real_life_applications jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lessons_course_order_idx on public.lessons (course_id, sort_order);

-- ---------------------------------------------------------------------------
-- 5. practice_questions (collection practiceQuestions)
-- ---------------------------------------------------------------------------
create table if not exists public.practice_questions (
  id text primary key,
  topic text,
  topic_tag text,
  difficulty text,
  type text,
  points numeric not null default 1,
  prompt text,
  formula text,
  options jsonb not null default '[]'::jsonb,
  correct_index integer,
  answer text,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. exams (collection exams)
-- ---------------------------------------------------------------------------
create table if not exists public.exams (
  id text primary key,
  title text not null,
  course text,
  course_id text references public.courses(id) on delete set null,
  assignment_id text,                          -- js: assignmentId (tham chiếu mềm)
  class_code text,
  semester text,
  duration_sec integer,
  question_count integer,
  total_points numeric,
  score_per_question numeric,
  student_name text,
  student_code text,
  student_class text,
  status text not null default 'draft',
  questions jsonb not null default '[]'::jsonb,
  author_id uuid references public.profiles(id) on delete set null,
  duration_minutes integer,
  max_attempts integer not null default 1,
  shuffle_questions boolean not null default false,
  show_result_mode text,
  open_at timestamptz,
  close_at timestamptz,
  pass_score numeric,
  published_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists exams_course_status_idx on public.exams (course_id, status);

-- ---------------------------------------------------------------------------
-- 7. assignments (collection assignments)
-- ---------------------------------------------------------------------------
create table if not exists public.assignments (
  id text primary key,
  title text not null,
  subtitle text,
  type text,
  type_label text,
  course text,
  chapter text,
  question_count integer,
  minutes integer,
  due_at timestamptz,
  status text not null default 'draft',
  course_id text references public.courses(id) on delete cascade,
  archived_at timestamptz,
  closed_at timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  instructions text,
  graphs jsonb not null default '[]'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  solution_steps jsonb not null default '[]'::jsonb,
  hints jsonb not null default '[]'::jsonb,
  solution_visibility text default 'hidden',
  max_score numeric not null default 10,
  allowed_extensions jsonb not null default '[]'::jsonb,
  max_file_size_mb integer not null default 10,
  allow_late boolean not null default false,
  published_at timestamptz,
  chapter_id text,
  exam_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists assignments_course_status_idx on public.assignments (course_id, status);

-- ---------------------------------------------------------------------------
-- 8. assignment_submissions (collection assignmentSubmissions)
-- ---------------------------------------------------------------------------
create table if not exists public.assignment_submissions (
  id text primary key,
  assignment_id text not null references public.assignments(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  student_name text,
  files jsonb not null default '[]'::jsonb,
  note text,
  status text not null default 'draft',
  submitted_at timestamptz,
  late boolean not null default false,
  score numeric,
  feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists assignment_submissions_assignment_idx on public.assignment_submissions (assignment_id);
create index if not exists assignment_submissions_student_idx on public.assignment_submissions (student_id);
create unique index if not exists assignment_submissions_assignment_student_key
  on public.assignment_submissions (assignment_id, student_id) where student_id is not null;
-- Bổ sung idempotent cho DB đã tạo trước đó (client gửi cờ nộp muộn).
alter table public.assignment_submissions add column if not exists late boolean not null default false;

-- ---------------------------------------------------------------------------
-- 9. submissions (collection submissions + khoá localStorage "grading-submissions")
-- ---------------------------------------------------------------------------
create table if not exists public.submissions (
  id text primary key,
  name text,
  student_code text,
  class_code text,
  student_id uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz,
  status text not null default 'pending',
  score numeric,
  feedback text,
  question_title text,
  question_desc text,
  answer_text text,
  max_score numeric not null default 10,
  type text,
  disabled_at timestamptz,
  disabled_reason text,
  course_id text references public.courses(id) on delete set null,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists submissions_course_status_idx on public.submissions (course_id, status);

-- ---------------------------------------------------------------------------
-- 10. lectures (collection lectures)
-- ---------------------------------------------------------------------------
create table if not exists public.lectures (
  id text primary key,
  title text not null,
  course text,
  chapter text,
  status text not null default 'draft',
  content text,
  expression text,
  x_min numeric,
  x_max numeric,
  tangent boolean not null default false,
  tangent_at numeric,
  course_id text references public.courses(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  closed_at timestamptz,
  archived_at timestamptz,
  real_world_analogy jsonb not null default '{}'::jsonb,
  common_traps jsonb not null default '[]'::jsonb,
  concept_origin jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lectures_course_status_idx on public.lectures (course_id, status);

-- ---------------------------------------------------------------------------
-- 11. class_lectures (collection classLectures)
-- ---------------------------------------------------------------------------
create table if not exists public.class_lectures (
  id text primary key,
  course_id text references public.courses(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  title text not null,
  summary text,
  body text,
  graphs jsonb not null default '[]'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  status text not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists class_lectures_course_status_idx on public.class_lectures (course_id, status);

-- ---------------------------------------------------------------------------
-- 12. question_bank (collection questionBank)
-- ---------------------------------------------------------------------------
create table if not exists public.question_bank (
  id text primary key,
  content text,
  topic text,
  chapter text,
  type text,
  difficulty text,
  points numeric not null default 1,
  options jsonb not null default '[]'::jsonb,
  correct_index integer,
  usage_count integer not null default 0,      -- js: usage
  status text not null default 'active',
  archived_at timestamptz,
  solution text,
  hints jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  course_id text references public.courses(id) on delete set null,
  lesson_id text,
  answer text,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists question_bank_course_idx on public.question_bank (course_id);

-- ---------------------------------------------------------------------------
-- 13. flashcards (collection flashcards)
-- ---------------------------------------------------------------------------
create table if not exists public.flashcards (
  id text primary key,
  topic text,
  front text,
  back text,
  example text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 14. notifications (collection notifications)
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id text primary key,
  role text,                                   -- vai trò nhận: student / teacher / admin
  title text not null,
  description text,
  time_label text,                             -- js: time
  read boolean not null default false,
  course_id text references public.courses(id) on delete set null,
  user_id uuid references public.profiles(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notifications_role_created_idx on public.notifications (role, created_at desc);
create index if not exists notifications_user_idx on public.notifications (user_id);

-- ---------------------------------------------------------------------------
-- 15. student_progress (collection progress) — mỗi sinh viên một dòng
-- ---------------------------------------------------------------------------
create table if not exists public.student_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  average numeric,
  average_delta numeric,
  completion_percent integer,
  completed_lessons integer,
  total_lessons integer,
  exercises integer,
  weekly_exercises integer,
  study_hours numeric,
  goal_percent integer,
  streak_days integer,
  weekly_goal jsonb not null default '{}'::jsonb,
  recent_scores jsonb not null default '[]'::jsonb,
  recent_exams jsonb not null default '[]'::jsonb,
  mastery jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 16. analytics_snapshots (collection analytics) — một dòng id='global'
-- ---------------------------------------------------------------------------
create table if not exists public.analytics_snapshots (
  id text primary key default 'global',
  total_accounts integer,
  account_growth text,
  total_courses integer,
  course_breakdown text,
  total_enrollments integer,
  enrollments_note text,
  completion_rate numeric,
  completion_growth text,
  monthly_enrollments jsonb not null default '[]'::jsonb,
  report_range text,
  course_effectiveness jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 17. system_config (collection systemConfig) — một dòng id=1, KHÔNG chứa mã mời
-- ---------------------------------------------------------------------------
create table if not exists public.system_config (
  id integer primary key default 1 check (id = 1),
  system_name text not null default 'CalculusLab',
  support_email text,
  timezone text,
  allow_registration boolean not null default true,
  maintenance_mode boolean not null default false,
  require_approval boolean not null default true,
  weak_student_score_threshold numeric not null default 5,
  weak_student_missing_limit integer not null default 2,
  inactive_days_alert integer not null default 7,
  max_upload_size_mb integer not null default 10,
  allow_file_upload boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bảng riêng cho bí mật cấu hình: RLS bật, KHÔNG policy → chỉ service_role /
-- hàm SECURITY DEFINER đọc được. Không bao giờ SELECT công khai.
create table if not exists public.private_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 18. demo_accounts (collection demoAccounts) — chỉ gợi ý mã demo, không mật khẩu
-- ---------------------------------------------------------------------------
create table if not exists public.demo_accounts (
  code text primary key,
  role text not null,
  label text
);

-- ---------------------------------------------------------------------------
-- 19. exam_attempts (collection examAttempts)
-- ---------------------------------------------------------------------------
create table if not exists public.exam_attempts (
  id text primary key,
  exam_id text not null references public.exams(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  flags jsonb not null default '[]'::jsonb,
  question_order jsonb not null default '[]'::jsonb,
  score numeric,
  max_score numeric,
  correct_count integer,
  total_questions integer,
  auto_graded boolean not null default false,
  status text not null default 'in_progress',
  started_at timestamptz,
  expires_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists exam_attempts_exam_idx on public.exam_attempts (exam_id);
create index if not exists exam_attempts_student_idx on public.exam_attempts (student_id);
-- Bổ sung idempotent cho DB đã tạo trước đó (các trường client ghi khi làm bài).
alter table public.exam_attempts add column if not exists flags jsonb not null default '[]'::jsonb;
alter table public.exam_attempts add column if not exists question_order jsonb not null default '[]'::jsonb;
alter table public.exam_attempts add column if not exists max_score numeric;
alter table public.exam_attempts add column if not exists total_questions integer;
alter table public.exam_attempts add column if not exists auto_graded boolean not null default false;
alter table public.exam_attempts add column if not exists expires_at timestamptz;

-- ---------------------------------------------------------------------------
-- 20. lecture_questions (collection lectureQuestions) — hỏi đáp bài giảng lớp
-- ---------------------------------------------------------------------------
create table if not exists public.lecture_questions (
  id text primary key,
  lecture_id text not null references public.class_lectures(id) on delete cascade,
  course_id text references public.courses(id) on delete set null,
  student_id uuid references public.profiles(id) on delete set null,
  author_name text,
  body text not null,
  answer text,
  answered_by uuid references public.profiles(id) on delete set null,
  answered_at timestamptz,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lecture_questions_lecture_idx on public.lecture_questions (lecture_id);

-- ---------------------------------------------------------------------------
-- 21. audit_logs (collection auditLogs) — chỉ ghi thêm, admin đọc
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id text primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  action text not null,
  target_type text,
  target_id text,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- 22. broadcasts (collection broadcasts)
-- ---------------------------------------------------------------------------
create table if not exists public.broadcasts (
  id text primary key,
  title text not null,
  message text not null,
  audience text not null default 'all',
  severity text not null default 'info',
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 23. Trigger updated_at cho mọi bảng có cột updated_at
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'courses', 'chapters', 'lessons', 'practice_questions', 'exams',
    'assignments', 'assignment_submissions', 'submissions', 'lectures', 'class_lectures',
    'question_bank', 'flashcards', 'notifications', 'student_progress',
    'analytics_snapshots', 'system_config', 'exam_attempts', 'lecture_questions',
    'broadcasts'
  ]
  loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format('create trigger trg_%1$s_updated_at before update on public.%1$I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

drop trigger if exists trg_private_config_updated_at on public.private_config;
create trigger trg_private_config_updated_at before update on public.private_config
  for each row execute function public.set_updated_at();
