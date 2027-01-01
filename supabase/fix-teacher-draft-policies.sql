-- ============================================================================
-- CalculusLab — Sửa RLS để giáo viên soạn được bản nháp bài tập / đề kiểm tra
--
-- Hiện tượng 1 (policy INSERT bản cũ):
--   Giáo viên đã được phân công khóa học (courses.instructor_ids) nhưng bấm
--   "+ Tạo bài tập mới" / "+ Tạo đề kiểm tra mới" hoặc "Lưu nháp" lại bị
--   giao diện báo: "Supabase từ chối thao tác do chính sách bảo mật (RLS)..."
--   Lỗi gốc từ PostgREST:
--     new row violates row-level security policy for table "exams" / "assignments"
--   Nguyên nhân: policy INSERT còn bản cũ, chỉ cho giáo viên chèn bản ghi có
--   status = 'published' (và assignments còn bắt buộc course_id), trong khi ứng
--   dụng luôn tạo mới ở trạng thái 'draft' ("Bản nháp mới") rồi mới "Đăng cho
--   sinh viên".
--
-- Hiện tượng 2 (policy SELECT tra cùng bảng):
--   Sau khi policy INSERT đã đúng, tạo bản nháp bằng API "return=minimal" thì
--   thành công (201), nhưng giao diện vẫn báo RLS. Lý do: ứng dụng ghi bằng
--   Supabase JS `upsert(...).select("*")` (tương đương PostgREST
--   `Prefer: return=representation`). Với INSERT ... RETURNING, PostgreSQL kiểm
--   tra thêm policy SELECT trên dòng vừa chèn. Policy SELECT cũ của exams /
--   assignments gọi `is_exam_instructor(id)` / `is_assignment_instructor(id)` —
--   hai hàm này lại SELECT chính bảng exams/assignments. Trong cùng một câu
--   lệnh, hàm STABLE không nhìn thấy dòng đang được chèn nên trả false với bản
--   nháp (draft). Bản đã đăng (published) thì lọt qua nhánh public của policy.
--   Vì vậy "Soạn bài giảng" (class_lectures) chạy được: policy SELECT của
--   class_lectures kiểm tra trực tiếp cột author_id / course_id chứ không tra
--   ngược lại chính bảng đó.
--
-- Cách dùng:
--   Supabase Dashboard → SQL Editor → New query → dán toàn bộ tệp này →
--   Ctrl+A → Run. Idempotent: chạy lại nhiều lần không lỗi, không nhân đôi dữ
--   liệu. (Chạy lại toàn bộ supabase/storage-and-rls.sql cũng cho kết quả
--   tương đương; tệp này chỉ gọn hơn để sửa đúng các policy đang lệch.)
--
-- Sau khi chạy:
--   - INSERT: giáo viên tạo được bản nháp ('draft') hoặc 'published' cho khóa
--     học mình phụ trách, với author_id = hồ sơ của chính mình.
--   - SELECT/UPDATE/DELETE: giáo viên thấy/sửa/xóa được học liệu do mình tạo
--     hoặc thuộc khóa học mình phụ trách, kiểm tra trực tiếp trên cột của dòng
--     (không tra ngược bảng exams/assignments), nên INSERT ... RETURNING hoạt
--     động đúng với cả bản nháp.
-- ============================================================================

begin;

-- 1) Gỡ mọi policy INSERT / ALL hiện có trên 2 bảng (kể cả policy cũ đặt tên
--    khác exams_insert / assignments_insert) để không còn điều kiện
--    status = 'published'.
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('exams', 'assignments')
      and cmd in ('INSERT', 'ALL')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end
$$;

-- 2) Tạo lại policy INSERT đúng theo supabase/storage-and-rls.sql
drop policy if exists exams_insert on public.exams;
create policy exams_insert on public.exams for insert to authenticated with check (
  public.is_admin()
  or (
    public.current_user_role() = 'teacher'
    and author_id = public.current_profile_id()
    and (course_id is null or public.is_course_instructor(course_id))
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

-- 3) Policy SELECT: kiểm tra trực tiếp cột của dòng (giống class_lectures_select)
--    thay vì gọi is_exam_instructor(id) / is_assignment_instructor(id) — hàm
--    tra cùng bảng sẽ không thấy dòng mới trong INSERT ... RETURNING.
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

-- 4) Policy UPDATE/DELETE: dùng cùng điều kiện trực tiếp trên cột để nhất quán
--    và không phụ thuộc hàm tra ngược bảng.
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

commit;

-- 5) Hiển thị kết quả để đối chiếu ngay trong SQL Editor.
--    Mong đợi 4 policy cho mỗi bảng: exams_insert/assignments_insert (with_check
--    KHÔNG còn "published"), exams_select/assignments_select (qual có
--    author_id = current_profile_id() và KHÔNG còn is_exam_instructor /
--    is_assignment_instructor), kèm update/delete.
--    Nếu vẫn thấy is_exam_instructor / is_assignment_instructor trong policy
--    SELECT => đang chạy nhầm dự án Supabase hoặc chưa chạy hết tệp (hãy bấm
--    Ctrl+A rồi Run lại toàn bộ tệp).
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'assignments')
order by tablename, cmd, policyname;
