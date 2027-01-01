-- ============================================================================
-- CalculusLab — Auth helpers, RLS policies, RPC đăng nhập & Storage bucket
-- Chạy SAU schema.sql, TRƯỚC seed.sql. Toàn bộ câu lệnh idempotent.
--
-- Nguyên tắc chống đệ quy RLS:
--   Mọi helper đọc bảng khác đều là SECURITY DEFINER + SET search_path = public
--   (chủ sở hữu là postgres nên bỏ qua RLS) → policy không bao giờ tự gọi lại
--   chính bảng đang được kiểm tra.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.current_profile_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select p.id
  from public.profiles p
  where p.user_id = auth.uid()
    and p.status in ('active', 'approved')
  limit 1;
$$;

create or replace function public.current_user_role()
returns text
language sql stable security definer set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.user_id = auth.uid()
    and p.status in ('active', 'approved')
  limit 1;
$$;

create or replace function public.is_active_user()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid()
      and p.status in ('active', 'approved')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.current_user_role() = 'admin';
$$;

create or replace function public.is_course_public(p_course_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course_id
      and coalesce(c.status, 'open') not in ('archived', 'cancelled')
  );
$$;

create or replace function public.is_course_instructor(p_course_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1 from public.courses c
        where c.id = p_course_id
          and c.instructor_ids @> jsonb_build_array(public.current_profile_id()::text)
      )
    );
$$;

create or replace function public.is_assignment_instructor(p_assignment_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1
        from public.assignments a
        left join public.courses c on c.id = a.course_id
        where a.id = p_assignment_id
          and (
            a.author_id = public.current_profile_id()
            or c.instructor_ids @> jsonb_build_array(public.current_profile_id()::text)
          )
      )
    );
$$;

create or replace function public.is_assignment_published(p_assignment_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.assignments a
    where a.id = p_assignment_id
      and a.status = 'published'
  );
$$;

create or replace function public.is_exam_instructor(p_exam_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1
        from public.exams e
        left join public.courses c on c.id = e.course_id
        where e.id = p_exam_id
          and (
            e.author_id = public.current_profile_id()
            or c.instructor_ids @> jsonb_build_array(public.current_profile_id()::text)
          )
      )
    );
$$;

create or replace function public.is_exam_published(p_exam_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.exams e
    where e.id = p_exam_id
      and e.status = 'published'
  );
$$;

create or replace function public.is_lecture_instructor(p_lecture_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1
        from public.class_lectures l
        left join public.courses c on c.id = l.course_id
        where l.id = p_lecture_id
          and (
            l.author_id = public.current_profile_id()
            or c.instructor_ids @> jsonb_build_array(public.current_profile_id()::text)
          )
      )
    );
$$;

create or replace function public.is_lecture_published(p_lecture_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.class_lectures l
    where l.id = p_lecture_id
      and l.status = 'published'
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. RPC đăng nhập / mã mời admin
-- ---------------------------------------------------------------------------
-- Chỉ trả về email ứng với ĐÚNG một mã định danh (username / email / mã SV / mã GV).
-- Không trả danh sách, không trả mật khẩu, không trả vai trò/trạng thái.
create or replace function public.resolve_login_email(p_identifier text)
returns text
language sql stable security definer set search_path = public
as $$
  select p.email
  from public.profiles p
  where p.email is not null
    and btrim(coalesce(p_identifier, '')) <> ''
    and (
      lower(p.username) = lower(btrim(p_identifier))
      or lower(p.email) = lower(btrim(p_identifier))
      or (nullif(btrim(p.student_code), '') is not null and lower(p.student_code) = lower(btrim(p_identifier)))
      or (nullif(btrim(p.teacher_code), '') is not null and lower(p.teacher_code) = lower(btrim(p_identifier)))
    )
  order by case when lower(p.username) = lower(btrim(p_identifier)) then 0 else 1 end, p.created_at
  limit 1;
$$;

create or replace function public.verify_admin_invite_code(p_code text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.private_config c
    where c.key = 'admin_invite_code'
      and btrim(coalesce(c.value, '')) <> ''
      and upper(btrim(c.value)) = upper(btrim(coalesce(p_code, '')))
  );
$$;

create or replace function public.set_admin_invite_code(p_code text)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if public.current_user_role() is distinct from 'admin' then
    raise exception 'Chỉ quản trị viên được đổi mã mời nội bộ.';
  end if;
  if p_code is null or btrim(p_code) = '' then
    raise exception 'Mã mời không được để trống.';
  end if;
  insert into public.private_config (key, value)
  values ('admin_invite_code', btrim(p_code))
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return true;
end;
$$;

revoke all on function public.resolve_login_email(text) from public;
grant execute on function public.resolve_login_email(text) to anon, authenticated;
revoke all on function public.verify_admin_invite_code(text) from public;
grant execute on function public.verify_admin_invite_code(text) to anon, authenticated;
revoke all on function public.set_admin_invite_code(text) from public;
grant execute on function public.set_admin_invite_code(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Tự tạo / liên kết hồ sơ khi có user trong auth.users
--    - Nếu đã có profiles trùng email (hồ sơ mẫu seed sẵn, user_id NULL) → gán user_id.
--    - Nếu chưa có → tạo profiles mới từ raw_user_meta_data (đăng ký từ web).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public, auth
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := lower(coalesce(meta->>'role', 'student'));
  v_invite text := coalesce(meta->>'invite_code', '');
  v_code text := '';
  v_existing public.profiles%rowtype;
  v_username text;
  v_require boolean := true;
  v_linked boolean := false;
begin
  select * into v_existing
  from public.profiles p
  where lower(p.email) = lower(new.email)
    and p.user_id is null
  limit 1;
  if found then
    update public.profiles
       set user_id = new.id, updated_at = now()
     where id = v_existing.id;
    return new;
  end if;

  if v_role not in ('student', 'teacher', 'admin') then
    v_role := 'student';
  end if;
  select coalesce((select value from public.private_config where key = 'admin_invite_code'), '') into v_code;
  if v_role = 'admin' then
    if btrim(v_code) <> '' and upper(btrim(v_invite)) = upper(btrim(v_code)) then
      v_linked := true;
    else
      v_role := 'student';
    end if;
  end if;

  select coalesce((select require_approval from public.system_config where id = 1), true) into v_require;

  v_username := nullif(lower(btrim(coalesce(meta->>'username', ''))), '');
  if v_username is null then
    v_username := lower(split_part(coalesce(new.email, 'user'), '@', 1));
    if v_username = '' then
      v_username := 'user';
    end if;
  end if;
  if exists (select 1 from public.profiles where lower(username) = v_username) then
    v_username := v_username || '-' || substr(new.id::text, 1, 6);
  end if;

  insert into public.profiles (
    user_id, username, email, full_name, role, status, joined_at,
    student_code, class_name, target_course_ids, learning_goal, learning_goal_label,
    teacher_code, department, academic_title, teaching_subjects, admin_department,
    invite_verified, approved_at
  ) values (
    new.id,
    v_username,
    new.email,
    coalesce(nullif(btrim(coalesce(meta->>'full_name', '')), ''), split_part(coalesce(new.email, 'Người dùng'), '@', 1)),
    v_role,
    case when v_role = 'admin' then 'active' when v_require then 'pending' else 'active' end,
    now(),
    nullif(btrim(coalesce(meta->>'student_code', '')), ''),
    nullif(btrim(coalesce(meta->>'class_name', '')), ''),
    case when jsonb_typeof(meta->'target_course_ids') = 'array' then meta->'target_course_ids' else '[]'::jsonb end,
    nullif(btrim(coalesce(meta->>'learning_goal', '')), ''),
    nullif(btrim(coalesce(meta->>'learning_goal_label', '')), ''),
    nullif(btrim(coalesce(meta->>'teacher_code', '')), ''),
    nullif(btrim(coalesce(meta->>'department', '')), ''),
    nullif(btrim(coalesce(meta->>'academic_title', '')), ''),
    case when jsonb_typeof(meta->'teaching_subjects') = 'array' then meta->'teaching_subjects' else '[]'::jsonb end,
    nullif(btrim(coalesce(meta->>'admin_department', '')), ''),
    v_linked,
    case when v_role <> 'admin' and not v_require then now() else null end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 4. Guard triggers: chặn tự đổi quyền / tự sửa điểm
--    (SECURITY INVOKER để current_user phản ánh đúng role gọi câu lệnh)
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_update()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') or auth.uid() is null then
    return new;
  end if;
  if public.is_admin() then
    if new.id = public.current_profile_id() and (
         new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.user_id is distinct from old.user_id
    ) then
      raise exception 'Quản trị viên không thể tự hạ quyền, tự khóa hay đổi liên kết đăng nhập của chính mình.';
    end if;
    return new;
  end if;
  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.user_id is distinct from old.user_id
     or new.username is distinct from old.username
     or new.email is distinct from old.email
     or new.approved_at is distinct from old.approved_at
     or new.cancelled_at is distinct from old.cancelled_at
     or new.cancelled_reason is distinct from old.cancelled_reason
     or new.invite_verified is distinct from old.invite_verified then
    raise exception 'Bạn không có quyền tự đổi vai trò, trạng thái hoặc thông tin hệ thống của hồ sơ.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_update on public.profiles;
create trigger trg_profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.guard_assignment_submission()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') or auth.uid() is null then
    return new;
  end if;
  if public.is_admin()
     or (public.current_user_role() = 'teacher' and public.is_assignment_instructor(old.assignment_id)) then
    return new;
  end if;
  if new.assignment_id is distinct from old.assignment_id
     or new.student_id is distinct from old.student_id
     or new.score is distinct from old.score
     or new.feedback is distinct from old.feedback
     or new.graded_by is distinct from old.graded_by
     or new.graded_at is distinct from old.graded_at then
    raise exception 'Sinh viên không được tự sửa điểm, nhận xét, người chấm hoặc chuyển bài sang bài tập khác.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assignment_submissions_guard on public.assignment_submissions;
create trigger trg_assignment_submissions_guard
  before update on public.assignment_submissions
  for each row execute function public.guard_assignment_submission();

-- Người nhận thông báo chỉ được bật/tắt cờ read; mọi cột khác do người tạo
-- (created_by) hoặc admin quản lý.
create or replace function public.guard_notification_update()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') or auth.uid() is null then
    return new;
  end if;
  if public.is_admin() or old.created_by = public.current_profile_id() then
    return new;
  end if;
  if old.user_id is distinct from public.current_profile_id() then
    raise exception 'Bạn không có quyền sửa thông báo này.';
  end if;
  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.role is distinct from old.role
     or new.title is distinct from old.title
     or new.description is distinct from old.description
     or new.course_id is distinct from old.course_id
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at
     or new.time_label is distinct from old.time_label then
    raise exception 'Bạn chỉ có thể đánh dấu đã đọc thông báo.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notifications_guard_update on public.notifications;
create trigger trg_notifications_guard_update
  before update on public.notifications
  for each row execute function public.guard_notification_update();

-- ---------------------------------------------------------------------------
-- 5. Row Level Security cho toàn bộ bảng
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.chapters enable row level security;
alter table public.lessons enable row level security;
alter table public.practice_questions enable row level security;
alter table public.exams enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.submissions enable row level security;
alter table public.lectures enable row level security;
alter table public.class_lectures enable row level security;
alter table public.question_bank enable row level security;
alter table public.flashcards enable row level security;
alter table public.notifications enable row level security;
alter table public.student_progress enable row level security;
alter table public.analytics_snapshots enable row level security;
alter table public.system_config enable row level security;
alter table public.private_config enable row level security;
alter table public.demo_accounts enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.lecture_questions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.broadcasts enable row level security;

-- ---------- profiles ----------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  user_id = auth.uid()
  or public.is_admin()
  or (public.current_user_role() = 'teacher' and role = 'student')
);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin() and user_id is distinct from auth.uid());

-- ---------- courses ----------
drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses for select to anon, authenticated using (
  coalesce(status, 'open') not in ('archived', 'cancelled')
  or public.is_admin()
  or public.is_course_instructor(id)
);
drop policy if exists courses_write on public.courses;
create policy courses_write on public.courses for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- chapters ----------
drop policy if exists chapters_select on public.chapters;
create policy chapters_select on public.chapters for select to anon, authenticated using (
  (public.is_course_public(course_id) and coalesce(status, 'active') <> 'cancelled')
  or public.is_admin()
  or public.is_course_instructor(course_id)
);
drop policy if exists chapters_write on public.chapters;
create policy chapters_write on public.chapters for all to authenticated
  using (public.is_admin() or public.is_course_instructor(course_id))
  with check (public.is_admin() or public.is_course_instructor(course_id));

-- ---------- lessons ----------
drop policy if exists lessons_select on public.lessons;
create policy lessons_select on public.lessons for select to anon, authenticated using (
  public.is_course_public(course_id)
  or public.is_admin()
  or public.is_course_instructor(course_id)
);
drop policy if exists lessons_write on public.lessons;
create policy lessons_write on public.lessons for all to authenticated
  using (public.is_admin() or public.is_course_instructor(course_id))
  with check (public.is_admin() or public.is_course_instructor(course_id));

-- ---------- practice_questions / flashcards (học liệu tĩnh công khai) ----------
drop policy if exists practice_questions_select on public.practice_questions;
create policy practice_questions_select on public.practice_questions for select to anon, authenticated using (true);
drop policy if exists practice_questions_write on public.practice_questions;
create policy practice_questions_write on public.practice_questions for all to authenticated
  using (public.current_user_role() in ('teacher', 'admin'))
  with check (public.current_user_role() in ('teacher', 'admin'));

drop policy if exists flashcards_select on public.flashcards;
create policy flashcards_select on public.flashcards for select to anon, authenticated using (true);
drop policy if exists flashcards_write on public.flashcards;
create policy flashcards_write on public.flashcards for all to authenticated
  using (public.current_user_role() in ('teacher', 'admin'))
  with check (public.current_user_role() in ('teacher', 'admin'));

-- ---------- demo_accounts ----------
drop policy if exists demo_accounts_select on public.demo_accounts;
create policy demo_accounts_select on public.demo_accounts for select to anon, authenticated using (true);

-- ---------- exams ----------
-- Lưu ý: các policy SELECT/UPDATE/DELETE kiểm tra trực tiếp cột author_id /
-- course_id của dòng, KHÔNG gọi is_exam_instructor(id) (hàm tra ngược bảng
-- exams). Với INSERT ... RETURNING (Supabase JS upsert(...).select("*")), hàm
-- STABLE tra cùng bảng không thấy dòng vừa chèn nên bản nháp draft bị RLS chặn
-- dù policy INSERT đã đúng. Cách viết trực tiếp này giống class_lectures.
drop policy if exists exams_select on public.exams;
create policy exams_select on public.exams for select to anon, authenticated using (
  (status = 'published' and (course_id is null or public.is_course_public(course_id)))
  or public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and (
      author_id = public.current_profile_id()
      or (course_id is not null and public.is_course_instructor(course_id))
    )
  )
);
drop policy if exists exams_insert on public.exams;
create policy exams_insert on public.exams for insert to authenticated with check (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and author_id = public.current_profile_id()
    and (course_id is null or public.is_course_instructor(course_id))
  )
);
drop policy if exists exams_update on public.exams;
create policy exams_update on public.exams for update to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        author_id = public.current_profile_id()
        or (course_id is not null and public.is_course_instructor(course_id))
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        author_id = public.current_profile_id()
        or (course_id is not null and public.is_course_instructor(course_id))
      )
    )
  );
drop policy if exists exams_delete on public.exams;
create policy exams_delete on public.exams for delete to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        author_id = public.current_profile_id()
        or (course_id is not null and public.is_course_instructor(course_id))
      )
    )
  );

-- ---------- assignments ----------
-- Cùng lý do như exams_select ở trên: tránh is_assignment_instructor(id) trong
-- RETURNING để giáo viên tạo được bản nháp qua upsert(...).select("*").
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select to anon, authenticated using (
  (status = 'published' and public.is_course_public(course_id))
  or public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and (
      author_id = public.current_profile_id()
      or (course_id is not null and public.is_course_instructor(course_id))
    )
  )
);
drop policy if exists assignments_insert on public.assignments;
create policy assignments_insert on public.assignments for insert to authenticated with check (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and author_id = public.current_profile_id()
    and (course_id is null or public.is_course_instructor(course_id))
  )
);
drop policy if exists assignments_update on public.assignments;
create policy assignments_update on public.assignments for update to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        author_id = public.current_profile_id()
        or (course_id is not null and public.is_course_instructor(course_id))
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        author_id = public.current_profile_id()
        or (course_id is not null and public.is_course_instructor(course_id))
      )
    )
  );
drop policy if exists assignments_delete on public.assignments;
create policy assignments_delete on public.assignments for delete to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        author_id = public.current_profile_id()
        or (course_id is not null and public.is_course_instructor(course_id))
      )
    )
  );

-- ---------- assignment_submissions ----------
drop policy if exists assignment_submissions_select on public.assignment_submissions;
create policy assignment_submissions_select on public.assignment_submissions for select to authenticated using (
  public.is_admin()
  or student_id = public.current_profile_id()
  or (public.current_user_role() = 'teacher' and public.is_assignment_instructor(assignment_id))
);
drop policy if exists assignment_submissions_insert_student on public.assignment_submissions;
create policy assignment_submissions_insert_student on public.assignment_submissions for insert to authenticated with check (
  public.current_user_role() = 'student'
  and public.is_active_user()
  and student_id = public.current_profile_id()
  and public.is_assignment_published(assignment_id)
  and score is null and feedback is null and graded_by is null and graded_at is null
);
drop policy if exists assignment_submissions_insert_staff on public.assignment_submissions;
create policy assignment_submissions_insert_staff on public.assignment_submissions for insert to authenticated with check (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_assignment_instructor(assignment_id))
);
drop policy if exists assignment_submissions_update on public.assignment_submissions;
create policy assignment_submissions_update on public.assignment_submissions for update to authenticated
  using (
    public.is_admin()
    or student_id = public.current_profile_id()
    or (public.current_user_role() = 'teacher' and public.is_assignment_instructor(assignment_id))
  )
  with check (
    public.is_admin()
    or student_id = public.current_profile_id()
    or (public.current_user_role() = 'teacher' and public.is_assignment_instructor(assignment_id))
  );
drop policy if exists assignment_submissions_delete on public.assignment_submissions;
create policy assignment_submissions_delete on public.assignment_submissions for delete to authenticated using (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_assignment_instructor(assignment_id))
);

-- ---------- submissions (bộ chấm điểm / thống kê phía GV-Admin) ----------
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions for select to authenticated using (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id))
);
drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions for insert to authenticated with check (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id))
);
drop policy if exists submissions_update on public.submissions;
create policy submissions_update on public.submissions for update to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id))
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id))
  );
drop policy if exists submissions_delete on public.submissions;
create policy submissions_delete on public.submissions for delete to authenticated using (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id))
);

-- ---------- lectures ----------
drop policy if exists lectures_select on public.lectures;
create policy lectures_select on public.lectures for select to anon, authenticated using (
  (status = 'published' and public.is_course_public(course_id))
  or public.is_admin()
  or public.is_course_instructor(course_id)
);
drop policy if exists lectures_insert on public.lectures;
create policy lectures_insert on public.lectures for insert to authenticated with check (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and author_id = public.current_profile_id()
    and (course_id is null or public.is_course_instructor(course_id))
  )
);
drop policy if exists lectures_update on public.lectures;
create policy lectures_update on public.lectures for update to authenticated
  using (public.is_admin() or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id)))
  with check (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (
        (course_id is not null and public.is_course_instructor(course_id))
        or (course_id is null and author_id = public.current_profile_id())
      )
    )
  );
drop policy if exists lectures_delete on public.lectures;
create policy lectures_delete on public.lectures for delete to authenticated
  using (public.is_admin() or (public.current_user_role() = 'teacher' and public.is_course_instructor(course_id)));

-- ---------- class_lectures ----------
drop policy if exists class_lectures_select on public.class_lectures;
create policy class_lectures_select on public.class_lectures for select to anon, authenticated using (
  (status = 'published' and public.is_course_public(course_id))
  or public.is_admin()
  or public.is_course_instructor(course_id)
  or author_id = public.current_profile_id()
);
drop policy if exists class_lectures_insert on public.class_lectures;
create policy class_lectures_insert on public.class_lectures for insert to authenticated with check (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and author_id = public.current_profile_id()
    and (course_id is null or public.is_course_instructor(course_id))
  )
);
drop policy if exists class_lectures_update on public.class_lectures;
create policy class_lectures_update on public.class_lectures for update to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and (public.is_course_instructor(course_id) or author_id = public.current_profile_id()))
  )
  with check (
    public.is_admin()
    or (
      public.current_user_role() = 'teacher'
      and (course_id is null or public.is_course_instructor(course_id))
    )
  );
drop policy if exists class_lectures_delete on public.class_lectures;
create policy class_lectures_delete on public.class_lectures for delete to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and (public.is_course_instructor(course_id) or author_id = public.current_profile_id()))
  );

-- ---------- question_bank ----------
drop policy if exists question_bank_select on public.question_bank;
create policy question_bank_select on public.question_bank for select to authenticated using (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and (course_id is null or public.is_course_instructor(course_id) or author_id = public.current_profile_id())
  )
);
drop policy if exists question_bank_insert on public.question_bank;
create policy question_bank_insert on public.question_bank for insert to authenticated with check (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and author_id = public.current_profile_id()
    and (course_id is null or public.is_course_instructor(course_id))
  )
);
drop policy if exists question_bank_update on public.question_bank;
create policy question_bank_update on public.question_bank for update to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and (course_id is not null and public.is_course_instructor(course_id) or author_id = public.current_profile_id()))
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and (course_id is null or public.is_course_instructor(course_id) or author_id = public.current_profile_id()))
  );
drop policy if exists question_bank_delete on public.question_bank;
create policy question_bank_delete on public.question_bank for delete to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and (course_id is not null and public.is_course_instructor(course_id) or author_id = public.current_profile_id()))
  );

-- ---------- notifications ----------
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated using (
  public.is_admin()
  or user_id = public.current_profile_id()
  or (user_id is null and role = public.current_user_role())
  or created_by = public.current_profile_id()
);
drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications for insert to authenticated with check (
  public.is_active_user()
  and (created_by is null or created_by = public.current_profile_id() or public.is_admin())
);
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (
    public.is_admin()
    or created_by = public.current_profile_id()
    or (user_id = public.current_profile_id() and public.is_active_user())
  )
  with check (
    public.is_admin()
    or created_by = public.current_profile_id()
    or (user_id = public.current_profile_id() and public.is_active_user())
  );
drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications for delete to authenticated
  using (public.is_admin() or created_by = public.current_profile_id());

-- ---------- student_progress ----------
drop policy if exists student_progress_select on public.student_progress;
create policy student_progress_select on public.student_progress for select to authenticated using (
  user_id = public.current_profile_id()
  or public.current_user_role() in ('teacher', 'admin')
);
drop policy if exists student_progress_insert on public.student_progress;
create policy student_progress_insert on public.student_progress for insert to authenticated with check (
  user_id = public.current_profile_id() or public.is_admin()
);
drop policy if exists student_progress_update on public.student_progress;
create policy student_progress_update on public.student_progress for update to authenticated
  using (user_id = public.current_profile_id() or public.is_admin())
  with check (user_id = public.current_profile_id() or public.is_admin());
drop policy if exists student_progress_delete on public.student_progress;
create policy student_progress_delete on public.student_progress for delete to authenticated using (public.is_admin());

-- ---------- analytics_snapshots ----------
drop policy if exists analytics_snapshots_select on public.analytics_snapshots;
create policy analytics_snapshots_select on public.analytics_snapshots for select to authenticated using (public.is_active_user());
drop policy if exists analytics_snapshots_write on public.analytics_snapshots;
create policy analytics_snapshots_write on public.analytics_snapshots for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- system_config / private_config ----------
drop policy if exists system_config_select on public.system_config;
create policy system_config_select on public.system_config for select to anon, authenticated using (true);
drop policy if exists system_config_write on public.system_config;
create policy system_config_write on public.system_config for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- private_config: KHÔNG tạo policy nào. Chỉ service_role / hàm SECURITY DEFINER đọc được.
revoke all on public.private_config from anon, authenticated;

-- ---------- exam_attempts ----------
drop policy if exists exam_attempts_select on public.exam_attempts;
create policy exam_attempts_select on public.exam_attempts for select to authenticated using (
  public.is_admin()
  or student_id = public.current_profile_id()
  or (public.current_user_role() = 'teacher' and public.is_exam_instructor(exam_id))
);
drop policy if exists exam_attempts_insert on public.exam_attempts;
create policy exam_attempts_insert on public.exam_attempts for insert to authenticated with check (
  (
    student_id = public.current_profile_id()
    and public.is_active_user()
    and public.is_exam_published(exam_id)
  )
  or public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_exam_instructor(exam_id))
);
drop policy if exists exam_attempts_update on public.exam_attempts;
create policy exam_attempts_update on public.exam_attempts for update to authenticated
  using (
    student_id = public.current_profile_id()
    or public.is_admin()
    or (public.current_user_role() = 'teacher' and public.is_exam_instructor(exam_id))
  )
  with check (
    student_id = public.current_profile_id()
    or public.is_admin()
    or (public.current_user_role() = 'teacher' and public.is_exam_instructor(exam_id))
  );
drop policy if exists exam_attempts_delete on public.exam_attempts;
create policy exam_attempts_delete on public.exam_attempts for delete to authenticated using (public.is_admin());

-- ---------- lecture_questions ----------
drop policy if exists lecture_questions_select on public.lecture_questions;
create policy lecture_questions_select on public.lecture_questions for select to authenticated using (
  public.is_admin()
  or student_id = public.current_profile_id()
  or (public.current_user_role() = 'teacher' and public.is_lecture_instructor(lecture_id))
  or (public.is_active_user() and public.is_lecture_published(lecture_id))
);
drop policy if exists lecture_questions_insert_student on public.lecture_questions;
create policy lecture_questions_insert_student on public.lecture_questions for insert to authenticated with check (
  public.current_user_role() = 'student'
  and public.is_active_user()
  and student_id = public.current_profile_id()
  and public.is_lecture_published(lecture_id)
);
drop policy if exists lecture_questions_insert_staff on public.lecture_questions;
create policy lecture_questions_insert_staff on public.lecture_questions for insert to authenticated with check (
  public.is_admin()
  or (public.current_user_role() = 'teacher' and public.is_lecture_instructor(lecture_id))
);
drop policy if exists lecture_questions_update_own on public.lecture_questions;
create policy lecture_questions_update_own on public.lecture_questions for update to authenticated
  using (student_id = public.current_profile_id() and status = 'open')
  with check (
    student_id = public.current_profile_id()
    and status = 'open'
    and answer is null and answered_by is null and answered_at is null
  );
drop policy if exists lecture_questions_update_staff on public.lecture_questions;
create policy lecture_questions_update_staff on public.lecture_questions for update to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and public.is_lecture_instructor(lecture_id))
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'teacher' and public.is_lecture_instructor(lecture_id))
  );
drop policy if exists lecture_questions_delete on public.lecture_questions;
create policy lecture_questions_delete on public.lecture_questions for delete to authenticated
  using (
    public.is_admin()
    or student_id = public.current_profile_id()
    or (public.current_user_role() = 'teacher' and public.is_lecture_instructor(lecture_id))
  );

-- ---------- audit_logs ----------
drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs for select to authenticated using (public.is_admin());
drop policy if exists audit_logs_insert on public.audit_logs;
create policy audit_logs_insert on public.audit_logs for insert to authenticated with check (
  public.is_admin() and (actor_id is null or actor_id = public.current_profile_id())
);

-- ---------- broadcasts ----------
drop policy if exists broadcasts_select on public.broadcasts;
create policy broadcasts_select on public.broadcasts for select to authenticated using (
  public.is_admin()
  or (public.is_active_user() and active and audience in ('all', public.current_user_role()))
);
drop policy if exists broadcasts_write on public.broadcasts;
create policy broadcasts_write on public.broadcasts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Quyền bảng (RLS vẫn là lớp kiểm soát chính)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select on
  public.courses, public.chapters, public.lessons, public.practice_questions,
  public.exams, public.assignments, public.lectures, public.class_lectures,
  public.flashcards, public.demo_accounts, public.system_config
to anon;

grant select on all tables in schema public to authenticated;
grant insert, update, delete on
  public.profiles, public.courses, public.chapters, public.lessons,
  public.practice_questions, public.exams, public.assignments,
  public.assignment_submissions, public.submissions, public.lectures,
  public.class_lectures, public.question_bank, public.flashcards,
  public.notifications, public.student_progress, public.analytics_snapshots,
  public.system_config, public.exam_attempts, public.lecture_questions,
  public.audit_logs, public.broadcasts
to authenticated;
grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- 7. Storage bucket private + chính sách thư mục
--    submissions/<assignment_id>/<user_id>/<file>  — SV chỉ thấy/thao tác thư mục của mình;
--                                                    GV phụ trách bài tập & admin đọc được.
--    staff/<user_id>/<file>, courses/<course_id>/<file> — học liệu GV/Admin; người dùng
--                                                    đã đăng nhập & active đọc được.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'calculuslab-files',
  'calculuslab-files',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg',
    'image/webp',
    'text/plain',
    'application/zip',
    'application/x-zip-compressed'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

alter table storage.objects enable row level security;

drop policy if exists cl_files_select on storage.objects;
create policy cl_files_select on storage.objects for select to authenticated using (
  bucket_id = 'calculuslab-files'
  and public.is_active_user()
  and (
    public.is_admin()
    or (
      (storage.foldername(name))[1] = 'submissions'
      and (
        (storage.foldername(name))[3] = public.current_profile_id()::text
        or (public.current_user_role() = 'teacher' and public.is_assignment_instructor((storage.foldername(name))[2]))
      )
    )
    or (storage.foldername(name))[1] in ('courses', 'staff')
  )
);

drop policy if exists cl_files_insert on storage.objects;
create policy cl_files_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'calculuslab-files'
  and public.is_active_user()
  and (
    public.is_admin()
    or (
      (storage.foldername(name))[1] = 'submissions'
      and (
        (
          (storage.foldername(name))[3] = public.current_profile_id()::text
          and public.is_assignment_published((storage.foldername(name))[2])
        )
        or (public.current_user_role() = 'teacher' and public.is_assignment_instructor((storage.foldername(name))[2]))
      )
    )
    or (
      public.current_user_role() = 'teacher'
      and (
        ((storage.foldername(name))[1] = 'staff' and (storage.foldername(name))[2] = public.current_profile_id()::text)
        or ((storage.foldername(name))[1] = 'courses' and public.is_course_instructor((storage.foldername(name))[2]))
      )
    )
  )
);

drop policy if exists cl_files_update on storage.objects;
create policy cl_files_update on storage.objects for update to authenticated
  using (
    bucket_id = 'calculuslab-files'
    and (
      public.is_admin()
      or ((storage.foldername(name))[1] = 'submissions' and (storage.foldername(name))[3] = public.current_profile_id()::text)
      or ((storage.foldername(name))[1] = 'staff' and (storage.foldername(name))[2] = public.current_profile_id()::text)
      or ((storage.foldername(name))[1] = 'courses' and public.current_user_role() = 'teacher' and public.is_course_instructor((storage.foldername(name))[2]))
    )
  )
  with check (
    bucket_id = 'calculuslab-files'
    and (
      public.is_admin()
      or ((storage.foldername(name))[1] = 'submissions' and (storage.foldername(name))[3] = public.current_profile_id()::text)
      or ((storage.foldername(name))[1] = 'staff' and (storage.foldername(name))[2] = public.current_profile_id()::text)
      or ((storage.foldername(name))[1] = 'courses' and public.current_user_role() = 'teacher' and public.is_course_instructor((storage.foldername(name))[2]))
    )
  );

drop policy if exists cl_files_delete on storage.objects;
create policy cl_files_delete on storage.objects for delete to authenticated using (
  bucket_id = 'calculuslab-files'
  and (
    public.is_admin()
    or (
      (storage.foldername(name))[1] = 'submissions'
      and (
        (storage.foldername(name))[3] = public.current_profile_id()::text
        or (public.current_user_role() = 'teacher' and public.is_assignment_instructor((storage.foldername(name))[2]))
      )
    )
    or (
      public.current_user_role() = 'teacher'
      and (
        ((storage.foldername(name))[1] = 'staff' and (storage.foldername(name))[2] = public.current_profile_id()::text)
        or ((storage.foldername(name))[1] = 'courses' and public.is_course_instructor((storage.foldername(name))[2]))
      )
    )
  )
);
