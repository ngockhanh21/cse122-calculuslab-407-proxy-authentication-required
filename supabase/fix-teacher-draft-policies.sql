-- ============================================================================
-- CalculusLab — Sửa nhanh RLS để giáo viên soạn được bản nháp bài tập / đề kiểm tra
--
-- Hiện tượng (dự án Supabase đã chạy SQL từ trước):
--   Giáo viên đã được phân công khóa học (courses.instructor_ids) nhưng bấm
--   "+ Tạo bài tập mới" / "+ Tạo đề kiểm tra mới" hoặc "Lưu nháp" lại bị
--   giao diện báo: "Supabase từ chối thao tác do chính sách bảo mật (RLS)..."
--   Lỗi gốc từ PostgREST:
--     new row violates row-level security policy for table "exams" / "assignments"
--
-- Nguyên nhân:
--   Policy INSERT trên dự án live còn bản cũ, chỉ cho giáo viên chèn bản ghi có
--   status = 'published' (và assignments còn bắt buộc course_id), trong khi ứng
--   dụng luôn tạo mới ở trạng thái 'draft' ("Bản nháp mới") rồi mới "Đăng cho
--   sinh viên". Vì vậy quyền phân công khóa học vẫn đúng nhưng thao tác tạo mới
--   luôn bị từ chối.
--
-- Cách dùng:
--   Supabase Dashboard → SQL Editor → New query → dán toàn bộ tệp này → Run.
--   Idempotent: chạy lại nhiều lần không lỗi, không nhân đôi dữ liệu.
--   (Chạy lại toàn bộ supabase/storage-and-rls.sql cũng cho kết quả tương đương;
--    tệp này chỉ gọn hơn để sửa đúng 2 policy đang lệch.)
--
-- Sau khi chạy, policy INSERT của exams / assignments giống hệt
-- supabase/storage-and-rls.sql: giáo viên được tạo bản nháp ('draft') hoặc
-- 'published' cho khóa học mình phụ trách, với author_id = hồ sơ của chính mình.
-- ============================================================================

begin;

-- 1) Gỡ mọi policy INSERT / ALL hiện có trên 2 bảng (kể cả policy cũ đặt tên khác
--    exams_insert / assignments_insert) để không còn điều kiện status = 'published'.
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

commit;

-- 3) Hiển thị kết quả để đối chiếu ngay trong SQL Editor.
--    Mong đợi đúng 2 dòng exams_insert / assignments_insert và cột with_check KHÔNG
--    còn chứa "published". Nếu vẫn thấy "published" => đang chạy nhầm dự án Supabase
--    hoặc câu lệnh phía trên chưa được chạy (hãy bấm Ctrl+A rồi Run lại toàn bộ tệp).
select tablename, policyname, cmd, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'assignments')
  and cmd = 'INSERT'
order by tablename;
