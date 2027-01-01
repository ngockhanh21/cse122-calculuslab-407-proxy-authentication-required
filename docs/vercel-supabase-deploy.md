# Triển khai CalculusLab trên Vercel + Supabase

Tài liệu này hướng dẫn đưa CalculusLab (website HTML/CSS/JS thuần, không build) lên
**Vercel** cho phần giao diện và **Supabase** (Postgres + Auth + Storage + RLS) cho phần
dữ liệu dùng chung giữa nhiều máy.

> **Trạng thái:** toàn bộ cấu hình, mã nguồn và 3 tệp SQL đã sẵn sàng trong repo và đã
> được kiểm tra tĩnh (`node --check`, kiểm tra cú pháp/khớp cột SQL với adapter, kiểm thử
> fallback chạy local với `enabled: false`). **Chưa chạy thử trên dự án Supabase/Vercel
> thật** vì repo chưa có URL/anon key của dự án thật — bước 1–5 dưới đây là việc bạn cần
> tự làm để bật chế độ Supabase.

## 0. Tổng quan nhanh

| Thành phần | Vai trò |
| --- | --- |
| `vercel.json` | Web tĩnh nhiều trang (`cleanUrls: false`, `trailingSlash: false`), header bảo mật + `Cache-Control`, không đặt CSP chặn Supabase/CDN. |
| `supabase/schema.sql` | 23 bảng (22 collection của `db.json` + `private_config`), khóa ngoại, trigger `updated_at`. |
| `supabase/storage-and-rls.sql` | Hàm helper `SECURITY DEFINER`, bật RLS + policy cho mọi bảng, trigger chống tự nâng quyền, RPC đăng nhập/duyệt mã mời admin, bucket private `calculuslab-files` + policy thư mục. |
| `supabase/seed.sql` | Dữ liệu mẫu sạch từ `db.json` (không chứa mật khẩu), idempotent. |
| `js/supabase-config.js` | Cấu hình công khai phía trình duyệt — **mặc định `enabled: false`** để giữ nguyên hành vi cũ. |
| `js/modules/supabase-client.js` | Chỉ tải `@supabase/supabase-js@2` từ jsDelivr UMD khi cấu hình hợp lệ; có timeout và fallback. |
| `js/modules/supabase-adapter.js` | Chuyển đổi `snake_case` ↔ `camelCase`, đọc/ghi dữ liệu, Auth, Storage (Signed URL ngắn hạn). |

Nguyên tắc bảo mật:

- Trình duyệt **chỉ dùng URL dự án + anon/publishable key** (khóa công khai; mọi quyền
  được kiểm soát bằng RLS). **Tuyệt đối không** đặt `service_role` key, mật khẩu Postgres
  hay bất kỳ secret nào vào `js/supabase-config.js`, `js/`, HTML hay commit lên Git.
- Khi chưa cấu hình Supabase (hoặc cấu hình sai/không tải được SDK), trang tự rơi về
  nguồn cũ: `server.py`/`json-server` → `db.json` → `localStorage` + `window.CL_DATA`.
  Không có lỗi 404/đỏ nào phát sinh vì tệp cấu hình mặc định không bật SDK.
- Nhận biết nguồn đang dùng: khung **Gia sư AI** ở góc màn hình hiện
  “Nguồn dữ liệu: Supabase” (hoặc `db.json`, `LocalStorage + mock-data.js`, `JSON Server`,
  `máy chủ dùng chung`); thẻ `<html>` có thuộc tính `data-cl-source`.

## 1. Bước 1 — Tạo dự án Supabase (region Singapore)

1. Vào <https://supabase.com/dashboard> → **New project** (chọn tổ chức của bạn).
2. Điền:
   - **Project name**: ví dụ `calculuslab`.
   - **Database Password**: đặt mật khẩu mạnh và lưu lại (chỉ dùng cho CLI/psql ở máy
     bạn, **không** nhúng vào web).
   - **Region**: **Southeast Asia (Singapore) — `ap-southeast-1`** (gần Việt Nam nhất,
     giảm độ trễ).
3. Bấm **Create new project**, chờ vài phút tới khi dự án ở trạng thái Active.
4. Lấy thông tin kết nối công khai: **Project Settings → API** (một số giao diện gọi là
   *Data API* / *API Keys*):
   - **Project URL**: dạng `https://<project-ref>.supabase.co`.
   - **anon** key (JWT `eyJ...`) hoặc **publishable** key (`sb_publishable_...`).

> **Gói Free:** dự án Supabase Free sẽ **tạm dừng (pause) sau 7 ngày không có hoạt động**
> với cơ sở dữ liệu/API. Khi bị pause, web sẽ báo không kết nối được Supabase và tự rơi
> về nguồn dự phòng; bạn vào Dashboard bấm **Restore project** để chạy lại. Nếu triển
> khai lâu dài cho lớp học, nên có lượt truy cập định kỳ hoặc cân nhắc gói trả phí.
> Dự án bị pause quá lâu (mặc định 90 ngày) có thể bị xóa — xem chính sách hiện hành của
> Supabase.

## 2. Bước 2 — Chạy 3 tệp SQL đúng thứ tự

Mở **SQL Editor → New query** trong Supabase Dashboard, dán nội dung từng tệp và bấm
**Run** theo đúng thứ tự:

1. `supabase/schema.sql` — tạo bảng, khóa ngoại, trigger `updated_at`.
2. `supabase/storage-and-rls.sql` — helper, RLS toàn bộ bảng, trigger chống tự nâng
   quyền, RPC (`resolve_login_email`, `verify_admin_invite_code`, `set_admin_invite_code`),
   quyền bảng, bucket private `calculuslab-files` (10 MB, giới hạn MIME) + policy Storage.
3. `supabase/seed.sql` — nạp dữ liệu mẫu từ `db.json` (11 hồ sơ, 6 khóa học, 16 bài
   giảng, 61 câu luyện tập, 80 câu ngân hàng, …; không chứa mật khẩu).

Cả 3 tệp đều **idempotent**: chạy lại không lỗi, không nhân đôi dữ liệu.

> **Dự án đã chạy SQL từ trước?** Khi cập nhật code có thay đổi policy, hãy chạy lại
> `supabase/storage-and-rls.sql` (idempotent). Riêng lỗi giáo viên không tạo được bản
> nháp bài tập / đề kiểm tra (RLS chặn `status = 'draft'` hoặc chặn bước đọc lại dòng vừa
> tạo), chỉ cần chạy `supabase/fix-teacher-draft-policies.sql` trong SQL Editor. Tệp này
> sửa cả policy INSERT lẫn policy SELECT/UPDATE/DELETE của `exams` và `assignments`.

Kiểm tra nhanh sau khi chạy (chạy trong SQL Editor):

```sql
-- 1) Số bảng public tạo được (kể cả private_config) — mong đợi 23
select count(*) as public_tables
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE';

-- 2) Không còn bảng public nào chưa bật RLS — mong đợi 0 dòng
select c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

-- 3) Bucket đã tạo, phải là private (public = false)
select id, public, file_size_limit
from storage.buckets
where id = 'calculuslab-files';

-- 4) Dữ liệu mẫu
select count(*) as profiles from public.profiles;   -- 11
select count(*) as courses  from public.courses;    -- 6
select count(*) as lessons  from public.lessons;    -- 16
```

Ghi chú: mã mời admin mặc định được seed vào bảng riêng `private_config` (không có policy
đọc cho `anon`/`authenticated`, chỉ đọc qua RPC boolean `verify_admin_invite_code`).
Sau khi đăng nhập admin thành công, nên đổi mã mời (xem bước 3).

## 3. Bước 3 — Tạo 3 tài khoản Auth demo và gán vai trò/khóa học

### 3.1. Tạo user Auth trùng đúng email đã seed

Vào **Authentication → Users → Add user → Create new user**, tạo lần lượt 3 user (bật
**Auto Confirm User** để không cần xác nhận email):

| Vai trò | Email đăng nhập | Username gõ nhanh | Hồ sơ seed tương ứng |
| --- | --- | --- | --- |
| Học sinh | `demo.sv@calculuslab.edu.vn` | `demo.sv` | `u-001` — student, active |
| Giáo viên | `demo.gv@calculuslab.edu.vn` | `demo.gv` | `u-002` — teacher, active |
| Quản trị viên | `demo.admin@calculuslab.edu.vn` | `demo.admin` | `u-003` — admin, active |

- **Mật khẩu**: nút “Đăng nhập nhanh bằng tài khoản demo” ở `login.html`/`register.html`
  dùng mật khẩu `123456`. Vì vậy với môi trường demo, hãy đặt mật khẩu 3 user trên đúng
  `123456` (chỉ nên dùng cho demo); nếu đặt mật khẩu khác, người dùng nhập tay ở form đăng
  nhập bình thường (chọn đúng tab vai trò).
- Khi tạo user, trigger `public.handle_new_user()` tự tìm `profiles` có cùng email
  (`user_id is null`) và gán `user_id` — giữ nguyên vai trò/trạng thái đã seed. Không cần
  gán lại role thủ công cho 3 tài khoản này.
- Thứ tự khuyến nghị: **chạy SQL trước, tạo user Auth sau**. Nếu bạn lỡ tạo user trước khi
  chạy `seed.sql`, khối `DELETE` đầu `seed.sql` sẽ gỡ hồ sơ tạm do trigger sinh ra cho
  đúng 3 email demo, và câu `UPDATE` cuối phần `profiles` liên kết lại user Auth với hồ sơ
  seed; khi đó chỉ cần chạy lại `seed.sql` một lần.

Kiểm tra liên kết (SQL Editor):

```sql
select username, role, status, email, (user_id is not null) as linked
from public.profiles
where username in ('demo.sv', 'demo.gv', 'demo.admin')
order by username;
-- Mong đợi cả 3 dòng linked = true và đúng role/status như bảng trên.
```

### 3.2. Vai trò & khóa học (đã seed sẵn cho 3 tài khoản demo)

- `demo.sv`: student, active, `student_code = 2551361617`, lớp `67TTNT1`, `target_course_ids = ["c1"]`.
- `demo.gv`: teacher, active, giảng viên phụ trách khóa **c1** (Giải tích 1) và **c2**
  (Giải tích 2) qua `courses.instructor_ids`.
- `demo.admin`: admin, active.
- Các hồ sơ minh họa khác (`u-101`…`u-109`) chỉ là dữ liệu mẫu, **không có mật khẩu**;
  muốn đăng nhập được thì tạo user Auth trùng email tương ứng (xem cột `email` trong
  `public.profiles`).

### 3.3. Gán vai trò / khóa học / duyệt tài khoản (thao tác trên web)

Sau khi đăng nhập bằng `demo.admin` (tab **Quản trị viên**), dùng giao diện quản trị:

- **Duyệt / hủy tài khoản** (kể cả giáo viên mới đăng ký): `admin-users.html`. Tài khoản
  mới đăng ký từ `register.html` sẽ ở trạng thái **Chờ duyệt** vì `system_config.require_approval = true`;
  chưa được duyệt thì không đăng nhập được. Khi duyệt giáo viên có thể chọn khóa học để
  gán vào `instructor_ids`.
- **Gán / đổi giảng viên khóa học, mở/khóa học**: `admin-courses.html` (sửa khóa học →
  chọn giảng viên phụ trách).
- **Cấu hình hệ thống** (tên hệ thống, email hỗ trợ, múi giờ, cho phép đăng ký, yêu cầu
  duyệt, ngưỡng cảnh báo, cỡ tệp tối đa…): `admin-dashboard.html` mục **Cấu hình hệ thống**
  (`#system-settings`), hoặc form rút gọn ở `settings.html`.
- **Mã mời admin**: seed đặt sẵn `CL-ADMIN-2026` trong `private_config`. Ở chế độ Supabase,
  ô “Mã mời Admin” bị ẩn khỏi form cấu hình và mã mời **không được trả về** qua
  `systemConfig`; chỉ có thể đổi bằng một trong hai cách:
  - Đăng nhập admin trên web, mở Console trình duyệt và gọi
    `await CLSupabaseAdapter.setAdminInviteCode("MA-MOI-CUA-BAN")`, hoặc
  - Chạy trực tiếp trong SQL Editor (role `postgres`):
    ```sql
    update public.private_config
       set value = 'MA-MOI-CUA-BAN', updated_at = now()
     where key = 'admin_invite_code';
    ```
    (Không gọi `select public.set_admin_invite_code(...)` trong SQL Editor vì hàm kiểm tra
    `auth.uid()` của phiên đăng nhập — chỉ gọi được khi đang đăng nhập admin trên web.)

### 3.4. Tùy chọn Auth cho đăng ký mới

- `register.html` ở chế độ Supabase gọi `supabase.auth.signUp` kèm metadata (username dạng
  `sv.<mã SV>` / `gv.<mã GV>`, họ tên, lớp, mục tiêu học…).
  - Nếu dự án **bật xác nhận email** (mặc định của Supabase), sau khi đăng ký người dùng
    phải bấm link trong email rồi mới đăng nhập được. Với lớp học/demo, có thể tắt tại
    **Authentication → Sign In / Providers → Email → Confirm email** (hoặc giữ bật và cấu
    hình **Site URL / Redirect URLs** trỏ về địa chỉ Vercel của bạn).
  - Tài khoản mới (student/teacher) được tạo hồ sơ ở trạng thái `pending` cho tới khi admin
    duyệt.
  - Đăng ký admin qua web cần nhập đúng **mã mời admin**; mã được kiểm tra bằng RPC
    `verify_admin_invite_code` (trả về boolean) và kiểm lại trong trigger, không lộ giá
    trị mã.
- Đăng nhập bằng **username ngắn** (`demo.sv`, `sv.<mã SV>`, `gv.<mã GV>`, hoặc mã SV/mã GV)
  hoạt động nhờ RPC `resolve_login_email(p_identifier) → email`. Nếu không tra được trong
  `profiles`, adapter thử email suy diễn `<username>@calculuslab.edu.vn`
  (`usernameEmailDomain` trong `js/supabase-config.js`).

## 4. Bước 4 — Điền URL và anon/publishable key vào `js/supabase-config.js`

Mở `js/supabase-config.js`, sửa trực tiếp 3 giá trị đầu tiên của đối tượng
`window.CL_SUPABASE_CONFIG`:

```js
window.CL_SUPABASE_CONFIG = window.CL_SUPABASE_CONFIG || {
  enabled: true,                                      // bật chế độ Supabase
  url: "https://<project-ref>.supabase.co",           // Project URL ở bước 1
  anonKey: "<anon-hoặc-publishable-key>",             // CHỈ anon/publishable key
  bucket: "calculuslab-files",                        // giữ nguyên (khớp bucket đã tạo)
  usernameEmailDomain: "calculuslab.edu.vn"           // giữ nguyên trừ khi đổi quy ước tài khoản
};
```

Yêu cầu để cấu hình được coi là hợp lệ (`CLSupabaseConfig.isConfigured()`):

- `enabled === true`.
- `url` bắt đầu bằng `https://` và thuộc dạng `*.supabase.co` / `*.supabase.in` / `*.supabase.net` (không chứa chữ placeholder).
- `anonKey` dài ≥ 20 ký tự, là JWT 3 phần (`eyJ...`) hoặc khóa `sb_publishable_...`, không phải chuỗi placeholder.

Nếu thiếu/sai một điều kiện, ứng dụng **không tải SDK**, không gọi mạng và dùng nguồn dự
phòng như cũ (không lỗi 404/đỏ). Không dán `service_role` key hoặc mật khẩu DB vào đây.

Các cách thay thế (không bắt buộc):

- **Test nhanh trên một trình duyệt, không sửa tệp**: mở Console và chạy
  `localStorage.setItem("calculuslab:supabase-config", JSON.stringify({ enabled: true, url: "https://<ref>.supabase.co", anonKey: "<key>" }))`
  rồi tải lại trang. Xóa bằng `localStorage.removeItem("calculuslab:supabase-config")`.
- **Cấu hình cục bộ ngoài Git**: sao chép `js/supabase-config.local.js.example` thành
  `js/supabase-config.local.js` (đã nằm trong `.gitignore`), điền
  `window.CL_SUPABASE_LOCAL_CONFIG`, và thêm
  `<script defer src="js/supabase-config.local.js"></script>` **ngay trước**
  `js/supabase-config.js` ở các trang bạn muốn bật. Không commit tệp này.
- `.env`/`.env.example` chỉ là mẫu tham khảo cho công cụ CLI ở máy bạn; **website tĩnh
  không đọc tệp `.env`** (không có bước build).

Kiểm tra sau khi điền: mở `login.html` (qua Vercel hoặc web server tĩnh), mở Console:

```js
CLSupabaseConfig.isConfigured()            // true
CLSupabaseConfig.reason()                  // "" (rỗng là đúng)
document.documentElement.getAttribute("data-cl-source") // "supabase"
```

Nếu `document.querySelectorAll('script[data-cl-supabase-sdk]').length === 1` nghĩa là SDK
`@supabase/supabase-js@2` đã được tải từ `cdn.jsdelivr.net` (máy/trường chặn CDN này thì
SDK không tải được và ứng dụng tự rơi về nguồn cũ — khi đó cần mở mạng hoặc tự lưu trữ
SDK).

## 5. Bước 5 — Triển khai lên Vercel

1. Đẩy nhánh đang làm (`feat/vercel-supabase`) lên GitHub (repo
   `ngockhanh21/cse122-calculuslab-407-proxy-authentication-required`), rồi vào
   <https://vercel.com/new> → **Import** repo đó. (Có thể gộp vào `main` trước nếu muốn
   bản production lấy từ `main`.)
2. Ở màn hình cấu hình dự án, giữ đúng các giá trị sau:
   - **Framework Preset**: `Other`.
   - **Root Directory**: `./` (thư mục gốc repo, nơi có `index.html` và `vercel.json`).
   - **Build Command**: để trống (không có bước build).
   - **Output Directory**: để trống (Vercel phục vụ tĩnh từ thư mục gốc).
   - **Environment Variables**: không cần khai báo biến nào (cấu hình Supabase nằm trong
     `js/supabase-config.js`, chỉ chứa khóa công khai).
3. Bấm **Deploy**. `vercel.json` đã lo phần header bảo mật (`X-Content-Type-Options`,
   `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `HSTS`,
   `Cross-Origin-Opener-Policy`) và `Cache-Control` (HTML/CSS/JS/db.json: `max-age=0, must-revalidate`;
   `assets/`: cache 7 ngày; `supabase/`: 1 giờ). Không có CSP nên `@supabase/supabase-js`
   từ jsDelivr, kết nối `https://*.supabase.co` và `wss://*.supabase.co`, `blob:` cho
   tệp/đồ thị đều hoạt động.
4. Mở URL Vercel (dạng `https://<ten-du-an>.vercel.app`). Nếu đổi nội dung
   `js/supabase-config.js` sau này, chỉ cần commit + push để Vercel tự deploy lại.
5. (Tùy chọn) Trong Supabase **Authentication → URL Configuration**, đặt **Site URL** =
   địa chỉ Vercel để link xác nhận email (nếu bật Confirm email) quay về đúng trang.

### Checklist kiểm tra sau khi deploy (test trên 2 thiết bị)

Chuẩn bị 2 thiết bị/máy khác nhau (ví dụ laptop + điện thoại, hoặc 2 hồ sơ trình duyệt
khác nhau) cùng mở URL Vercel, để chắc chắn dữ liệu thật sự đồng bộ qua Supabase (không
phải chỉ `localStorage` của một máy). Chờ ~6 giây (chu kỳ đồng bộ) hoặc tải lại trang.

1. **Nhận diện nguồn**: cả 2 thiết bị mở `login.html` → khung Gia sư AI hiện
   “Nguồn dữ liệu: Supabase”; Console không có lỗi đỏ; tab Network thấy SDK tải từ
   jsDelivr và request tới `*.supabase.co`.
2. **Đăng nhập 3 vai trò** (mỗi vai trò ở một hồ sơ trình duyệt riêng để không lẫn phiên):
   - Thiết bị A: đăng nhập `demo.sv` (tab Học sinh) → vào không gian học sinh.
   - Thiết bị A (hồ sơ khác): đăng nhập `demo.gv` (tab Giáo viên) → vào dashboard giáo viên.
   - Thiết bị A (hồ sơ khác): đăng nhập `demo.admin` (tab Quản trị viên) → vào dashboard quản trị.
   - Thử gõ **sai mật khẩu** → báo lỗi thông tin đăng nhập; gõ `demo.sv` ở tab Giáo viên →
     báo không đúng vai trò (có nút chuyển vai trò).
3. **Học sinh ↔ Giáo viên (ghi thật lên Supabase)**: trên thiết bị A, học sinh nộp bài tập
   có đính kèm tệp (PDF/ảnh/DOCX ≤ 10 MB); trên thiết bị B mở `grading.html` bằng
   `demo.gv` → thấy bài nộp mới và tệp đính kèm (tải/preview được qua Signed URL), chấm
   điểm + nhận xét. Quay lại thiết bị A (học sinh) → thấy điểm/nhận xét sau khi tải lại
   trang; thông báo mới xuất hiện.
4. **Hỏi đáp bài giảng & thông báo**: học sinh gửi câu hỏi ở `lesson-view.html` (hoặc
   thắc mắc trong bài); giáo viên thấy ở `teacher-dashboard.html`/`class-lectures.html`,
   trả lời → học sinh thấy câu trả lời. Đánh dấu thông báo đã đọc trên một máy → máy kia
   cập nhật.
5. **Giáo viên sửa nội dung**: `demo.gv` sửa một bài giảng trong `curriculum-editor.html`,
   thêm câu hỏi vào ngân hàng (`question-bank.html`), tạo đề/bài tập mới → học sinh thấy
   nội dung mới trên thiết bị khác.
6. **Quản trị**: `demo.admin` duyệt một tài khoản đang “Chờ duyệt” (tạo thử một đăng ký
   mới bằng email khác từ `register.html`), đổi cấu hình hệ thống; học sinh thấy thông báo
   broadcast (nếu tạo) và giáo viên mới được gán khóa học (nếu có). Thử hủy tài khoản mà
   không nhập lý do → bị chặn; nhập lý do → hủy được và tài khoản đó không đăng nhập được.
7. **Kiểm tra phân quyền (RLS) ngay trên Console** — dán khi đang đăng nhập `demo.sv`:
   ```js
   const { data, error } = await CLSupabase.client().from('profiles')
     .update({ role: 'admin', status: 'active' }).eq('id', '1d053999-adfa-2d92-964f-eab7d81054ff').select();
   // Mong đợi: bị từ chối/không có dòng nào được đổi; profiles.role vẫn là 'student'.
   const r = await CLSupabase.client().from('private_config').select('*');
   // Mong đợi: lỗi quyền (permission denied / không trả dữ liệu) — mã mời admin không đọc được.
   ```
   Đăng xuất (`demo.admin` → Đăng xuất) rồi kiểm tra tương tự với dữ liệu của giáo viên:
   học sinh không chấm được điểm (`assignment_submissions` / `assignment_submissions_update`).
8. **Kiểm tra fallback (không phá bản cũ)**: ở bản dev, bỏ trống lại `js/supabase-config.js`
   (`enabled: false`) → mở `index.html` qua web server tĩnh vẫn chạy bình thường với
   `db.json`/`localStorage`, không có lỗi 404/đỏ, không tải SDK.

## 6. Xử lý sự cố thường gặp

| Hiện tượng | Nguyên nhân thường gặp / cách xử lý |
| --- | --- |
| Vẫn hiện “Nguồn dữ liệu: db.json” dù đã sửa config | `enabled` chưa phải `true`; URL/key sai định dạng hoặc còn là placeholder; key không phải JWT 3 phần/`sb_publishable_...`; chưa deploy lại; còn `localStorage["calculuslab:supabase-config"]` cũ đang ghi đè (xóa nó). Kiểm tra bằng `CLSupabaseConfig.isConfigured()` / `CLSupabaseConfig.reason()`. |
| Trang tải nhưng báo lỗi mạng, rơi về nguồn cũ | Máy/trường chặn `cdn.jsdelivr.net` (SDK không tải được) hoặc dự án Supabase bị pause. |
| `Invalid login credentials` | Sai email/mật khẩu, hoặc user Auth chưa được tạo (mới chỉ có hồ sơ seed), hoặc tắt Auto Confirm nhưng chưa bấm link xác nhận email. |
| “Hồ sơ … đang ở trạng thái Chờ duyệt” | Tài khoản `pending` — admin cần duyệt ở `admin-users.html`. |
| “Tài khoản này không thuộc vai trò đã chọn” | Đang chọn sai tab vai trò ở trang đăng nhập; bấm nút chuyển vai trò hoặc chọn đúng tab. |
| Lưu thất bại với thông báo quyền (RLS) | Tài khoản không có quyền trên bản ghi đó theo ma trận RLS: ví dụ giáo viên sửa bài của khóa mình không phụ trách, học sinh tự sửa hồ sơ/điểm, hoặc chưa chạy đủ 3 tệp SQL. |
| Giáo viên đã được phân công khóa học nhưng tạo bản nháp bài tập/đề vẫn báo RLS | Policy INSERT trên dự án live còn bản cũ, chỉ cho giáo viên chèn `status = 'published'` (bản nháp `draft` bị chặn). Chạy `supabase/fix-teacher-draft-policies.sql` (hoặc chạy lại `supabase/storage-and-rls.sql`) trong SQL Editor rồi thử lại. |
| Tạo bản nháp được qua API (`return=minimal` → 201) nhưng giao diện vẫn báo RLS | Policy SELECT của `exams`/`assignments` gọi `is_exam_instructor(id)` / `is_assignment_instructor(id)` — hàm tra ngược chính bảng đó nên trong `INSERT ... RETURNING` (Supabase JS `upsert(...).select("*")`) không thấy dòng vừa chèn và chặn bản nháp. Chạy `supabase/fix-teacher-draft-policies.sql` để thay bằng kiểm tra trực tiếp `author_id`/`course_id` (giống `class_lectures_select`, nên Soạn bài giảng không bị). |
| Tải tệp báo “chưa được hỗ trợ” | Bucket chỉ nhận PDF/DOC/DOCX/PNG/JPG/WEBP/TXT/ZIP ≤ 10 MB; tệp `.md` hoặc tệp khác bị từ chối (có chủ đích). |
| Đăng ký xong không vào được ngay | Nếu bật Confirm email: cần bấm link trong email. Nếu đã xác nhận: hồ sơ mới đang `pending` chờ admin duyệt. |
| Đăng ký admin báo “Mã mời chưa đúng” | Dùng đúng mã trong `private_config` (seed mặc định `CL-ADMIN-2026`), không phân biệt hoa/thường khi so khớp. |
| Trang báo không tải được dữ liệu Supabase (tên bảng) | Adapter hủy nạp dở dang khi có bảng lỗi — thường do SQL chưa chạy đủ hoặc RLS chặn; xem thông báo chi tiết và kiểm tra bằng tài khoản admin. |

## 7. Giới hạn đã biết & lưu ý

- **Chưa kiểm thử live** trên dự án Supabase/Vercel thật trong quá trình phát triển (không
  có URL/key thật); mới kiểm tra tĩnh cú pháp/khớp cột SQL–adapter, kiểm thử fallback HTTP
  local với `enabled: false` (0 lỗi đỏ JS, 0 lỗi 404) và `node --check` toàn bộ JS. Sau
  khi bạn làm bước 1–5, hãy chạy checklist mục 5 để nghiệm thu thực tế.
- **Đổi email đăng nhập** chưa hỗ trợ ở chế độ Supabase (form hồ sơ giữ nguyên email hiện
  tại và thông báo khi cố đổi); đổi mật khẩu đi qua `supabase.auth.updateUser`.
- **Cấu hình hệ thống / mã mời admin** trong chế độ Supabase không trả `adminInviteCode`
  về trình duyệt (`systemConfig.adminInviteCode` luôn rỗng); đổi mã qua Console (admin)
  hoặc SQL như mục 3.3.
- **Danh sách tài khoản** không lộ cho khách: khi chưa đăng nhập, adapter chỉ đọc các
  collection công khai (khóa học đang mở, chương, bài giảng/bài lên lớp đã xuất bản, câu
  luyện tập, flashcard, đề thi và bài tập đã xuất bản, demo accounts, system config);
  `accounts`, ngân hàng câu hỏi (`questionBank`), bài nộp, tiến độ… cần đăng nhập đúng vai
  trò mới đọc được (RLS lọc theo vai trò/khóa học).
- **Kho tệp** là bucket private; liên kết tải/preview dùng Signed URL hạn 120 giây, không
  có URL công khai vĩnh viễn.
- **Đồng bộ giữa các máy** dựa trên polling ~6 giây/lần khi đã bật Supabase (không dùng
  Realtime websocket để giữ đơn giản, ít rủi ro với RLS); thao tác ghi báo lỗi ngay trên
  giao diện nếu RLS từ chối.
- Toàn bộ `db.json` vẫn giữ nguyên trong repo làm nguồn fallback; `seed.sql` được sinh từ
  chính `db.json` (hash `db.json` không đổi trong suốt quá trình chuẩn bị).
- Tệp cấu hình mẫu `.env.example` và `js/supabase-config.local.js.example` **không chứa
  khóa thật**; `.env`, `.env.local`, `js/supabase-config.local.js` đã nằm trong
  `.gitignore`.
