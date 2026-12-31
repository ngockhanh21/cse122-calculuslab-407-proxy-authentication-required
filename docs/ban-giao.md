# CalculusLab — Bàn giao và nghiệm thu

## Phạm vi mã nguồn

| Nhóm | Tệp chính |
|---|---|
| Dùng chung | `js/store.js`, `js/api.js`, `js/auth.js`, `js/nav.js`, `js/modules/data-source.js`, `js/modules/classroom.js`, `js/modules/classroom-ui.js`, `css/design-system.css`, `css/components.css`, `css/layout.css`, `css/responsive.css` |
| Công thức, đồ thị, tệp | `assets/vendor/katex/`, `js/modules/math-render.js`, `js/modules/math-toolbar.js`, `js/modules/file-vault.js`, `js/modules/graph-engine.js`, `js/modules/floating-graph.js`, `js/viz/graph2d.js`, `js/viz/graph3d.js`, `css/math-render.css`, `css/math-toolbar.css`, `css/floating-graph.css` |
| Sinh viên | `index.html`, `courses.html`, `lesson-view.html`, `class-lectures.html`, `practice.html`, `flashcards.html`, `exam-taking.html`, `my-progress.html`, `notifications.html`, `js/modules/student-classroom.js`, CSS trang chủ và mục lục |
| Giảng viên | `teacher-dashboard.html`, `lesson-editor.html`, `curriculum-editor.html`, `assignment-manager.html`, `grading.html`, `exam-manager.html`, `class-stats.html`, `js/modules/teacher-classroom.js`, `js/modules/reports-classroom.js` |
| Quản trị viên | `admin-users.html`, `admin-courses.html`, `admin-dashboard.html`, `settings.html`, `js/modules/admin-classroom.js` |
| Máy chủ dùng chung | `server.py`, `start-server.bat`, hướng dẫn [chay-qua-mang-lan.md](chay-qua-mang-lan.md) |
| Dữ liệu & tài liệu | `db.json`, `js/mock-data.js`, [data-schema.md](data-schema.md), `README.md` |

**Schema 5** giữ 16 bài giáo trình (`hasFormula: true`), bộ soạn giáo trình và collection di sản. Hai seed có nội dung JSON giống nhau. Kiểm tra di trú trong Chromium từ v2/v3/v4 giữ tài khoản và 16 bài, chuẩn hóa `approved` thành `active`, giữ `suspended` và `cancelled`.

## Kết quả kiểm thử

- **Trình duyệt:** Chromium qua HTTP cục bộ, 18 trang × 2 theme × 4 kích thước (`375/768/1024/1440px`), 144 lượt. Không ghi nhận sai route/theme, tràn ngang, lỗi console hoặc HTTP 4xx/5xx từ máy chủ tĩnh trong lượt này. Các lượt kết thúc có thể ghi nhận Windows đóng socket khi trình duyệt tắt; không kèm lỗi HTTP trong ma trận.
- **Công thức:** 32 lượt `lesson-view.html` tại 375px (16 bài × 2 theme). Không phát hiện LaTeX thô, ký tự ô vuông, fallback hoặc tràn cả trang theo bộ kiểm tra DOM. GT2 bài 5 kiểm tra riêng cuộn ngang trong `.math-block` và chiều cao KaTeX trong cả hai theme. `class-lectures.html` tại 375px: bài mẫu có công thức đã nạp font KaTeX, không rò mã/fallback, có ảnh kiểm tra hai theme. Chưa đối chiếu bằng mắt mọi công thức và mọi tab ẩn của cả 16 bài.
- **Sinh viên:** kiểm tra bài giảng được đăng, hỏi đáp và thông báo; lời giải rỗng/ẩn mặc định; hai tệp TXT từ hai tài khoản vẫn đọc được sau tải lại; phản hồi chấm bài xuất hiện phía SV; bài thi 10 phút giữ đáp án sau tải lại, tự chấm `10/10` theo đáp án và cập nhật tiến độ. Đồ thị nổi qua thao tác chuột: kéo nút, resize, xoay 3D, đổi mặt cắt/bảng màu, thu nhỏ và mở lại qua `practice.html` và `class-lectures.html`. Casio 2D chèn `sqrt(x)`/`sin(x)`; `∫`/`lim` mở khảo sát và không chèn lệnh LaTeX vào biểu thức vẽ. Kiểm tra Simpson `x²` trên `[-1,1]` ra `0,666667`.
- **Giảng viên:** tạo/đăng bài giảng, chèn `∫`, `lim`, `√`, `sin`; chặn ghi ngoài khóa phụ trách; tạo, lưu nháp và đăng bài tập lẫn đề thi 10 phút với bốn đáp án qua giao diện. Kiểm tra hai bài nộp, chặn điểm `99`, lưu điểm và nhận xét; báo cáo có SVG/cảnh báo, CSV chứa tiêu đề và sinh viên, nhắc học tập hiện phía người nhận.
- **Quản trị viên:** đăng ký qua form, duyệt/gán GV, chặn tự khóa và chặn hủy thiếu lý do; tạo khóa/thêm hai chương/đổi thứ tự và xác nhận trên `courses.html`. Kiểm tra bảng lệnh, audit, quét mồ côi, broadcast, SV chuyển `403.html`. Kiểm tra cấu hình dùng chung qua `settings.html` và Admin Dashboard giữ trường không sửa; bảo trì chặn màn lớp của SV, Admin vẫn thao tác. Xuất/nhập backup, hủy nhập và nhập đúng `RESET` đã qua thử nghiệm sau khi sửa bộ kiểm tra `demoAccounts` dùng `code` thay vì `id`.
- **Nguồn dữ liệu:** HTTP tĩnh và `file:///` được chạy trong Chromium. API fixture trong bộ nhớ xác nhận giữ tài khoản cục bộ sau khi kết nối, POST khi duyệt tài khoản chưa có ở server rồi PATCH lần sau; `closed` và `cancelled` không xuất hiện ở danh sách đã đăng; cập nhật cấu hình giữ `adminInviteCode`. Không có JSON Server chính thức trong môi trường. Nhánh `#cl=` được ép chạy bằng đối tượng vị trí `file:` mô phỏng trong Chromium: payload v2 giữ anchor và chỉ có metadata, không chứa nội dung PNG/PDF. Kiểm tra giải mã PNG, đọc PDF Blob, thu hồi URL và xóa Blob; trình xem PDF qua UI chưa nghiệm thu. Tệp nhị phân lưu theo browser/origin, không đồng bộ sang thiết bị khác.
- **Flashcards:** Chromium xác nhận `preserve-3d`, `overflow: visible`, `backface-visibility: hidden` và mặt trước không hiển thị sau lật. Firefox không có trong môi trường nên chưa nghiệm thu Gecko.

## Các vòng sửa lỗi

1. Sửa spacing trang chủ, trạng thái lời giải và CSS lật thẻ; thêm render KaTeX cục bộ và ma trận đa vai trò.
2. Rà cả 16 bài, sửa văn bản trộn Unicode/LaTeX, render ví dụ trong ngăn giải mã ký hiệu và cuộn cục bộ cho công thức rộng ở GT2 bài 5.
3. Lượt hồi quy mở rộng bắt được `courses.html` rộng 496px ở viewport 375px. Đổi track thành `minmax(0, 1fr)` và cho danh mục khóa xuống dòng. Chạy lại 144 lượt: không còn tràn ngang. Sửa thêm backup tự xuất tự từ chối và phím Casio chèn LaTeX sai vào ô vẽ; cả hai đã kiểm tra lại.

## Dọn dữ liệu

Xóa IndexedDB trong luồng lớp, xóa hồ sơ trình duyệt dùng cho QA (bao gồm LocalStorage, IndexedDB và cờ `demo-fail`), dừng máy chủ tạm; fixture REST chỉ tồn tại trong bộ nhớ. `db.json` giữ nguyên từng byte qua các lượt kiểm thử; SHA-256 cuối: `85b3af4a2192c4e98f8b490a299f50b9acc696af6e072066f922ba6d53ec955e`. Bản mã không có `.git`, nên không có `git diff`, commit hay push.

## Điểm theo bằng chứng hiện có

| Tiêu chí | Tối đa | Sinh viên | Giảng viên | Quản trị viên |
|---|---:|---:|---:|---:|
| Nghiệp vụ | 3,0 | 3,0 | 3,0 | 3,0 |
| Đồng bộ/lưu trạng thái | 2,0 | 1,75 | 1,75 | 1,75 |
| Giao diện, công thức, trình duyệt | 2,0 | 1,5 | 1,75 | 1,75 |
| Phân quyền, validate và trạng thái | 1,5 | 1,25 | 1,25 | 1,25 |
| Trải nghiệm nâng cao | 1,5 | 1,5 | 1,5 | 1,5 |
| **Tổng** | **10,0** | **9,0** | **9,25** | **9,25** |

- **Đồng bộ −0,25 mỗi vai trò:** cùng các luồng với JSON Server chính thức và trình duyệt thực sự phải chuyển trạng thái qua `#cl=` chưa có bằng chứng trực tiếp; hiện có fixture và nhánh vận chuyển mô phỏng.
- **Giao diện −0,25 mỗi vai trò:** kiểm tra Light/Dark bốn độ rộng mới chạy bằng Chromium; SV trừ thêm **0,25** do chưa đối chiếu trực quan tất cả công thức và chưa xem PDF qua UI.
- **Phân quyền/trạng thái −0,25 mỗi vai trò:** đã kiểm tra luồng `403` và lỗi/thử lại ở `courses.html`; chưa quét đủ ma trận lỗi/rỗng cho mọi màn hình. Phân quyền là cơ chế của ứng dụng demo chạy trong trình duyệt, không phải bảo đảm ủy quyền ở máy chủ.

---

## Cập nhật đợt rà soát danh mục, đồng bộ học liệu và thống kê (30/12/2026)

### 1. Danh mục 3 nhóm môn

- Danh mục tập trung tại `js/store.js`: `COURSE_CATALOG`, `courseCatalog()`, `activeCourseIds()`, `activeCourses()`, `isActiveCourse()`, `courseLabel()`. Danh mục đang mở gồm `c1` Giải tích 1, `c2` Giải tích 2, `c6` Ôn tập Giải tích THPT.
- `c3` (Đại số tuyến tính), `c4` (Xác suất và thống kê), `c5` (Phương trình vi phân) được **lưu trữ** (`status: "archived"`, `archivedAt`, `archiveReason`) trong `db.json` và `js/mock-data.js`; không xóa bản ghi, chương, bài học hay tiến độ. UI vẫn lọc theo danh mục để an toàn với LocalStorage cũ.
- Đã cập nhật theo danh mục: `index.html` (roadmap 10/6/5 bài, khối amber cho `c6`, thẻ `c6` mở `class-lectures.html?chapterId=...`), `courses.html` (sidebar 3 môn, card `c6`), `register.html` (chọn môn học `c1/c2/c6`, môn dạy gồm `Ôn tập Giải tích THPT`), `js/nav.js` + `lesson-editor.html`/`assignment-manager.html`/`exam-manager.html`/`class-stats.html`/`admin-dashboard.html`/`admin-courses.html` (lọc theo `CLStore.isActiveCourse`/`activeCourses()`), `curriculum-editor.html` (select khóa học, nhãn khóa, nhóm bài học), `student-classroom.js` (bộ lọc khóa học lấy từ danh mục; chương chưa có nội dung hiển thị empty state thay vì báo lỗi chung), `admin-classroom.js` (dashboard, phân công giảng viên, palette lệnh, danh sách khóa học chỉ gồm 3 môn; khóa học ngoài danh mục không được chọn/tạo mới).
- `tutor.js` đã bỏ chủ đề `differential-equation`.
- Sinh viên vẫn xem được empty state rõ ràng cho `c2`/`c6` khi chưa có học liệu đăng.

### 2. Đồng bộ học liệu Giáo viên → Sinh viên

- `js/api.js`: `canManageCourse` chỉ cho phép khóa đang mở trong danh mục, đúng phân công/trạng thái; `coursesForCurrentInstructor` chỉ trả môn active; `writeRecord` cập nhật tại chỗ theo `id`, gộp bản ghi trùng `id` và xóa đúng `id`.
- `js/modules/classroom.js`: `rows()` khử trùng `id`; `published()` chỉ gồm khóa active đang mở, có `authorId`, `status: "published"`; `saveContent` chặn khóa ngoài danh mục và giữ nguyên `id`/`authorId`/`createdAt`/`publishedAt` khi cập nhật.
- Đã kiểm thử bằng Chromium (CDP) ở chế độ đọc `db.json` qua HTTP, trên profile tạm:
  - Sửa tiêu đề `class-l1`, `a1`, `exam-gk1` rồi cập nhật: giữ nguyên `id`, `authorId: u-002`, `publishedAt`; số bản ghi lần lượt vẫn là 3 / 24 / 3, mỗi `id` xuất hiện đúng 1 lần.
  - Gỡ đăng cả 3 loại: sinh viên không còn thấy mục đã gỡ; dữ liệu vẫn còn với `status: "draft"`, `publishedAt: null`.
  - Đăng lại: sinh viên thấy lại sau khi tải lại trang, tiêu đề chi tiết đúng.
  - Tạo mới cho cả `classLectures`, `assignments`, `exams` trong `c2` (đề có 1 câu hỏi): lưu nháp → đăng → sinh viên thấy → gỡ → sinh viên không thấy → đăng lại → tải lại trang giữ đúng → xóa; số bản ghi trở về 3 / 24 / 3, không nhân bản `id`, không lỗi console/network.
- Bản nháp không lộ ra phía sinh viên (đã kiểm tra cả bản nháp có sẵn lẫn bản nháp vừa tạo).

### 3. Thống kê Giáo viên & Bảng điều khiển Admin

- Viết lại `js/modules/reports-classroom.js` và bổ sung CSS trong `css/classroom.css`:
  - KPI thực (tính trực tiếp từ học liệu đã đăng, bài nộp, lượt kiểm tra), bộ lọc khóa học/ngưỡng cảnh báo, biểu đồ SVG donut tiến độ nộp bài, cột phổ điểm thang 10, thanh điểm trung bình theo học liệu, bảng sinh viên responsive (chuyển thành card dưới 760px), chi tiết theo sinh viên, xuất CSV giữ nguyên.
  - Empty state riêng cho từng khối (chưa có bài tập, chưa có điểm, chưa có sinh viên...). Không còn dùng biến `--color-*` chưa định nghĩa.
- `dashboard(root)` trong `js/modules/admin-classroom.js`: KPI theo vai trò/trạng thái/khóa học thực, donut cơ cấu vai trò và trạng thái tài khoản, phổ điểm tổng hợp, stacked bar học liệu theo 3 khóa, bảng "Sức khỏe khóa học", bảng tài khoản chờ duyệt, bảng nhật ký có bộ lọc; giữ nguyên cấu hình hệ thống, sao lưu/khôi phục, phát thông báo, quét dữ liệu mồ côi. Palette `Ctrl+K` không còn liệt kê khóa đã lưu trữ.
- Đã ghi nhận số liệu thực trên dữ liệu mẫu: Admin 11 tài khoản (4 SV · 5 GV · 2 QTV), 3 chờ duyệt, 3 khóa đang mở, 6 học liệu đăng, tỉ lệ nộp 50%, chưa có điểm TB; Giáo viên `c1`: sĩ số 2, tỉ lệ nộp 50% (2/4), 0 lượt kiểm tra, 6 học liệu, 0 cảnh báo; `c2`/`c6`: KPI bằng 0/— và toàn bộ khối có empty state.

### 4. Kết quả kiểm thử đợt này

- **Quét trang theo vai trò** (Khách 12 trang, Sinh viên 14, Giáo viên 14, Quản trị 13) ở 375/768/1024/1440: không lỗi JS/console trên tất cả trang; không tràn ngang tài liệu (`scrollWidth == clientWidth`) ở mọi trang đã quét. Các phần tử tràn cục bộ duy nhất nằm trong `.decoder-drawer` đóng sẵn của `lesson-view.html`, không tạo thanh cuộn trang. Điều hướng phân quyền đúng: khách → `login.html?next=...`; sinh viên vào trang GV/QTV → `403.html`; giáo viên vào trang Admin → `403.html`.
- **Menu Học tập:** desktop dropdown mở/đóng bằng click, đóng khi click ngoài; bàn phím `ArrowDown`/`ArrowUp` mở và focus mục đầu/cuối, `Home`/`End`, `Escape` đóng và trả focus về nút; mobile drawer dùng `<details>` (375px không tràn ngang); hoạt động ở Light và Dark.
- **Responsive & Dark:** `admin-dashboard.html`, `admin-courses.html`, `class-stats.html`, và các trang studio quản lý (lesson-editor, assignment-manager, exam-manager) không tràn ngang tại 375/768/1024/1440. Màu Dark được kiểm tra bằng computed style: nền panel `rgb(18,26,51)`, chữ `rgb(241,245,249)`, trục/biểu đồ dùng biến theme; không có vùng chữ tối trên nền tối.
- **Dữ liệu đĩa:** `db.json` giữ nguyên (SHA-256 `7568c8ae04914225431e549fa217485e4dcf78c00381e5aa68a063ee627b4bef`), số bản ghi `classLectures` 3, `assignments` 24, `exams` 3, `assignmentSubmissions` 2, `examAttempts` 0, `lectureQuestions` 0; mọi thao tác ghi trong kiểm thử chỉ nằm trong LocalStorage của profile Chrome tạm.

### 5. Hạn chế còn lại (chưa tuyên bố hoàn hảo)

- Không có Playwright/Selenium/Node trong môi trường; kiểm thử tự động dùng Python + CDP Chrome headless, chưa kiểm thử trên Firefox/Safari hay thiết bị thật.
- Chưa chạy JSON Server chính thức; đồng bộ REST mới chỉ theo thiết kế `writeRecord` và kiểm thử ở nhánh `db.json`/LocalStorage.
- `curriculum-editor.html` vẫn là công cụ giáo trình riêng (16 bài `lessons` hiện chỉ có `c1`/`c2`); đã thêm nhãn/nhóm/filter `c6` nhưng chưa có bài `lessons` cho `c6`.
- Chưa đối chiếu bằng mắt thủ công mọi biểu đồ ở mọi mức dữ liệu lớn (hiện dữ liệu mẫu chỉ có `c1` là có bài nộp); trạng thái empty/zero đã được kiểm tra trên `c2`/`c6`.
- Không có `git` trong workspace nên không có diff/commit/push; toàn bộ thay đổi nằm trực tiếp trên tệp.

### 6. Tệp thay đổi trong đợt này

`index.html`, `courses.html`, `register.html`, `curriculum-editor.html`, `db.json`, `js/store.js`, `js/api.js`, `js/nav.js`, `js/ui.js`, `js/mock-data.js`, `js/modules/classroom.js`, `js/modules/student-classroom.js`, `js/modules/teacher-classroom.js`, `js/modules/admin-classroom.js`, `js/modules/reports-classroom.js`, `js/modules/tutor.js`, `css/layout.css`, `css/classroom.css`, `css/home-upgrade.css`, `docs/ban-giao.md`.

---

## Cập nhật đợt 31/12/2026 — Đồng bộ dữ liệu thật qua mạng LAN giữa các máy

### 1. Yêu cầu và cách giải quyết

Yêu cầu: “khi máy khác đăng nhập ở phần giảng viên đăng bài thì máy của tôi ở phần học sinh phải nhận được, tức là truyền qua mạng”. Trước đây mọi thay đổi chỉ nằm trong `localStorage` của từng máy nên không thể nhận giữa các máy. Đợt này bổ sung **máy chủ dùng chung** và chuyển toàn bộ luồng đọc/ghi của lớp học sang mạng:

- **`server.py`** (mới): máy chủ thuần Python 3 (chỉ thư viện chuẩn, không Node/npm), bind mặc định `0.0.0.0:8787`, phục vụ tệp tĩnh của ứng dụng + REST API `/api` trên một `db.json` + kho tệp `/api/files`. Ghi atomic (tệp tạm + `os.replace`), khóa `RLock`, `rev = max(now_ms, prev_rev + 1)` tăng mỗi lần ghi thực sự thay đổi, tự tạo `db.backup.json` một lần lúc khởi động đầu (tắt bằng `--no-backup`), header `X-CL-Rev`/`X-CL-Server` trên phản hồi, CORS `*`, giới hạn 40 MB/request. Tham số: `--host`, `--port`, `--db`, `--uploads`, `--no-backup`, `--open`.
- **`start-server.bat`** (mới): chạy `server.py` bằng `py -3` hoặc `python` trên Windows.
- **`js/modules/data-source.js`** (viết lại): tự dò máy chủ cùng nguồn (`GET api/health` với marker `calculuslab-server`; thêm `HEAD db.json` kiểm tra header `X-CL-Server` để không sinh lỗi 404 khi chạy bằng web server tĩnh thuần) → chế độ `server`; fallback `db.json` tĩnh / `local` / JSON Server cũ khi có `?api=`. Polling 2000 ms gọi `/api/meta`, chỉ tải `/api/db` khi `rev > knownRev`; `noteWrite(rev)` sau mỗi lệnh ghi của chính máy này; `onChange(fn)` + `CustomEvent("cl:data-changed")`; `focus`/`online`/`visibilitychange` đánh thức poll; mất kết nối → `online:false`, giữ `connected:true`, tự phục hồi khi máy chủ trở lại. Ở chế độ `server`, máy chủ là nguồn chuẩn cho mọi collection; tài khoản dùng `remote-account-ids` để không “hồi sinh” tài khoản đã bị xóa trên máy chủ.
- **`js/api.js`**: `writeRecord`/`saveLesson`/`updateSystemConfig` ở chế độ dùng chung luôn ghi lên máy chủ trước; lỗi mạng/HTTP thì báo lỗi (`throw`) và **không** ghi LocalStorage giả; `noteServerWrite` gọi `noteWrite(rev)` qua đối tượng `dataSource` sống. Sửa lỗi phát hiện trong kiểm thử: `noteServerWrite` từng nhận bản chụp trạng thái (không có `noteWrite`) nên rev không được ghi nhận, gây tải lại `db` thừa sau mỗi lần ghi.
- **`js/modules/file-vault.js`**: tệp đính kèm được tải lên `/api/files` (meta `storage:"server"`), tải xuống qua `GET /api/files/<id>` có đệm IndexedDB, xóa cả trên máy chủ.
- **`js/modules/classroom-ui.js`**: `boot` nhận hàm refresh tại chỗ; Sinh viên tự cập nhật khi không gõ dở ô nhập (`!dirty && !isEditing()`), nếu đang gõ thì hiện dải nhắc `#class-live` + nút “Cập nhật nội dung”; Giáo viên/Quản trị chỉ hiện dải nhắc, bấm mới vẽ lại; đang trong phòng thi (`.cl-clock`) tuyệt đối không vẽ lại/không hiện dải nhắc. CSS `.cl-live` ở cuối `css/classroom.css`.
- **`js/modules/student-classroom.js`**, **`js/modules/teacher-classroom.js`**: trả hàm refresh cho `browse`/`lectures`/`practice`/`studio`/`grading`; Sinh viên chưa tự chọn bài thì tự mở bài mới được đăng, đã chọn bài thì giữ nguyên bài đang xem; phòng thi trả `null`.
- **Các ghi LocalStorage trực tiếp chuyển sang `CLAPI`**: `profile.html` (tên/email/mật khẩu), `question-bank.html` (thêm/sửa/nhân bản/lưu trữ–khôi phục), `lesson-view.html` (“Đoạn này em chưa hiểu” → `notifications`), `settings.html` (cấu hình hệ thống + audit), `notifications.html` (đánh dấu đã đọc: vẫn lưu cục bộ cho broadcast; thông báo gửi riêng tài khoản còn ghi `read: true` lên máy chủ), `login.html`/`register.html` chờ `dataSource.ready()` trước khi kiểm tra tài khoản; `tutor.js` hiện nhãn nguồn `server`.
- Tài liệu mới: **`docs/chay-qua-mang-lan.md`** (cài đặt, chạy, firewall, các chế độ `?api=`/`?source=local`, sao lưu, xử lý sự cố, giới hạn bảo mật). Cập nhật `README.md`, `docs/data-schema.md` (mục 9.1 và mục 11 mới).

### 2. Kết quả kiểm thử đợt này

Tất cả kiểm thử đều chạy trên **bản sao `db.json` trong thư mục tạm** (`…\Temp\opencode\cl-server-test\db.json`), không ghi vào `db.json` của ứng dụng. Công cụ: Python + CDP Chrome headless (không có Playwright/Selenium/Firefox trong môi trường).

| Bộ kiểm thử | Kết quả | Nội dung chính |
| --- | --- | --- |
| `api_smoke.py` (API thuần) | **ALL PASS** | `/api`, `/api/health`, `/api/meta`, `/api/db`; header `X-CL-Rev` tăng đúng; CORS; POST/PUT/PATCH/DELETE; POST/PUT upsert không nhân bản; PATCH/PUT giống hệt không tăng rev; lỗi 400/404/405; upload–download–delete tệp; chặn id tệp xấu; tệp tĩnh + MIME; đọc lại `db.json` trên đĩa khôi phục đúng |
| `net_e2e_test.py` (2 Chrome riêng biệt: Giáo viên ↔ Sinh viên) | **56/56 PASS** | A) GV tạo bài giảng + tệp `.txt` → nháp không lộ → đăng → SV nhận sau **1,58 s** không tải lại trang, tự mở bài mới, thấy tệp và xem trước tệp tải từ `/api/files/<id>`; SV tự chọn bài khác rồi GV sửa tiêu đề → nhận sau **0,99 s**, không nhân bản, không nhảy bài; gỡ đăng → SV ẩn bài sau **1,90 s**, máy chủ về `draft`; không có dải nhắc trên máy GV do chính thay đổi của mình. B) GV tạo bài tập → nháp không lộ → đăng (**1,71 s**) → SV nộp bài → GV thấy dải nhắc, bấm cập nhật thấy bài nộp, chấm 8,5/10 + nhận xét → SV (đang gõ dở) thấy dải nhắc, bấm nhận điểm + nhận xét, thông báo “Đã chấm…” lên máy chủ. C) GV tạo đề 1 câu → nháp không lộ → đăng (**1,41 s**) → SV vào phòng thi → GV gỡ đăng, chờ 4,6 s phòng thi không vẽ lại, không hiện dải nhắc → SV chọn đáp án, nộp → máy chủ ghi `examAttempts` 2/2, SV thấy “Điểm: 2/2”. Không lỗi console/JS, không request thất bại; dọn sạch 6 bản ghi kiểm thử, DB copy về baseline |
| `net_modes_test.py` | **25/25 PASS** | Web tĩnh thuần cổng 8765 → tự lùi về `db.json`, không gọi `/api`, console không 404; `?source=local` → `local`; `?api=http://127.0.0.1:8787/api` từ origin khác → `server` qua CORS, polling `/api/meta` 200, POST ghi được (kèm preflight), `noteWrite` khớp `rev` máy chủ. Mất mạng (tắt máy chủ 8790): `online:false`, `connected:true`, có thông báo mất kết nối, ghi báo lỗi “Không kết nối được máy chủ…” và **không** lưu cục bộ; bật lại máy chủ → tự `online:true`, tiếp tục nhận thay đổi mới |
| `net_extra_test.py` (4 Chrome riêng biệt) | **29/29 PASS** | Đăng ký tài khoản mới qua biểu mẫu trên máy A → máy chủ nhận `pending` + thông báo cho Quản trị; Quản trị duyệt trên máy B → `active`, audit, danh sách chờ cập nhật; máy C (profile hoàn toàn mới) đăng nhập bằng tài khoản vừa tạo, cập nhật hồ sơ → máy chủ nhận tên mới; gửi “Đoạn này em chưa hiểu” → thông báo cho Giảng viên trên máy chủ; máy D (Giáo viên) nhân bản câu hỏi → `questionBank` trên máy chủ; dải nhắc `#class-live`: hiện khi SV đang gõ tìm kiếm (không mất chữ đang gõ), 375 px Light/Dark không tràn ngang, đổi màu theo theme, bấm “Cập nhật nội dung” thì ẩn và vẽ lại |
| `net_pages_test.py` | **11/11 PASS** | Admin lưu `systemConfig.supportEmail` trên `settings.html` → máy chủ nhận, giữ nguyên các khóa khác kể cả `adminInviteCode`, ghi `auditLogs` (`config.update`), khôi phục lại giá trị gốc qua giao diện; cài đặt cá nhân vẫn ở LocalStorage; `notifications.html` của SV hiển thị thông báo tạo từ máy khác qua API; bấm “Đánh dấu đã đọc” ghi `read: true` lên máy chủ |
| `net_theme_scan.py` | **28/28 PASS** | Ở chế độ máy chủ: `class-lectures.html` (SV), `practice.html`, `exam-taking.html` (danh sách đề + **phòng thi thật** với đồng hồ đếm ngược, lượt làm bài ghi lên máy chủ), `lesson-editor.html`, `grading.html`, `teacher-dashboard.html`, `admin-dashboard.html` — Light/Dark đổi màu nền/chữ đúng, không tràn ngang ở 375/768/1024/1440 ở cả hai theme, không lỗi console; phòng thi không hiện dải nhắc; GV vào `class-lectures.html` (trang chỉ dành cho SV) bị chuyển `403.html`; lượt làm bài kiểm thử được xóa, `examAttempts` về 0 |
| `net_sweep.py` (trước đợt sửa nhỏ cuối) | 53 trang, **0 lỗi** | 4 vai trò × các trang, 375/768/1024/1440: không lỗi console/JS, không request thất bại, không tràn ngang tài liệu. 1 cảnh báo là dương tính giả: `.decoder-drawer` của `lesson-view.html` đóng sẵn (`visibility:hidden`, dịch ra ngoài khung; `scrollWidth == clientWidth`) |

- Ảnh bằng chứng (thư mục tạm `C:\Users\IT\AppData\Local\Temp\opencode\`): `shot_live_banner_375_light.png`, `shot_live_banner_375_dark.png`, `shot_net_class_lectures_sv_375_dark.png`, `shot_net_exam_room_375_dark.png`, `shot_net_lesson_editor_gv_1440_dark.png`, `shot_net_grading_375_dark.png` (cùng các ảnh thống kê của đợt trước).
- Trong quá trình viết kiểm thử có 3 lần FAIL đầu do **kịch bản kiểm thử** (kiểm tra số lượng sau khi tạo nháp, selector `<pre>` nằm ngoài `.cl-files`, `&&` trả về phần tử DOM không tuần tự hóa được qua CDP, điều kiện `document.readyState === 'complete'` bị chậm bởi Google Fonts khi mạng ngoài chập chờn), không phải lỗi sản phẩm. Một lần FAIL khác là lỗi sản phẩm thật (`noteServerWrite` không ghi nhận `rev`), đã sửa và chạy lại toàn bộ `net_modes_test.py` + `net_e2e_test.py`. Lần đầu kiểm thử “đánh dấu đã đọc” phát hiện `notifications.html` chỉ lưu cục bộ; đã bổ sung đồng bộ `read` cho thông báo cá nhân và chạy lại `net_pages_test.py` đạt 11/11.

### 3. Dọn dẹp và tính toàn vẹn dữ liệu

- Máy chủ kiểm thử (cổng 8787, dùng bản sao DB trong temp) đã dừng; bản sao DB sau dọn dẹp về đúng baseline: `classLectures` 3, `assignments` 24, `exams` 3, `accounts` 11, `assignmentSubmissions` 2, `examAttempts` 0, `notifications` 12, `questionBank` 80, `lectureQuestions` 0, `auditLogs` 0; thư mục `uploads/` của bản sao đã xóa.
- `db.json` của ứng dụng **không bị ghi** trong suốt đợt kiểm thử; SHA-256 vẫn là `7568c8ae04914225431e549fa217485e4dcf78c00381e5aa68a063ee627b4bef`.
- Trong thư mục ứng dụng không có `uploads/`, `db.backup.json`, `__pycache__` hay tệp tạm nào khác; `db.json` gốc được giữ nguyên, không xóa đáp án/dữ liệu/tiến độ.
- Các kịch bản kiểm thử nằm ngoài thư mục ứng dụng, tại `C:\Users\IT\AppData\Local\Temp\opencode\` (`api_smoke.py`, `net_e2e_test.py`, `net_modes_test.py`, `net_extra_test.py`, `net_pages_test.py`, `net_theme_scan.py`, `net_sweep.py`, `cdp.py`, các tệp `*_out.txt`).

### 4. Hạn chế và điều chưa kiểm thử (báo cáo trung thực)

- **Chưa chạy trên hai máy vật lý khác nhau qua router/Wi-Fi thật.** Kiểm thử “hai máy” dùng các tiến trình Chrome headless riêng biệt (profile, LocalStorage, IndexedDB riêng) trên cùng một máy, nói chuyện qua HTTP `127.0.0.1:8787`; phần khác nguồn được kiểm tra bằng cổng 8765 → 8787 (CORS). Quy trình firewall Windows và `start-server.bat` chưa được chạy thử trong môi trường không có desktop; cần người dùng kiểm tra lại trên mạng LAN thực tế (hướng dẫn trong `docs/chay-qua-mang-lan.md`).
- **Bảo mật:** máy chủ không có xác thực/ủy quyền phía máy chủ; ai truy cập được cổng cũng đọc/ghi/xóa được qua `/api`; `/api/db` trả cả bản nháp nên “nháp không lộ” chỉ đúng trên giao diện; mật khẩu trong `db.json` dạng rõ; không HTTPS; CORS `*`. Chỉ dùng trong mạng LAN tin cậy, không mở ra Internet.
- **Đồng bộ là polling 2 giây** (nhận ~1,0–1,9 s trong kiểm thử), không phải WebSocket; chưa kiểm thử xung đột khi hai máy sửa cùng bản ghi đồng thời (ghi sau thắng), chưa kiểm thử tải cao/nhiều chục trình duyệt, chưa kiểm thử tệp rất lớn (gần 40 MB) hay nhiều tệp tải song song.
- **Chưa có Firefox/Safari/thiết bị di động thật** trong môi trường; chỉ Chrome headless (Chromium) qua CDP. Chưa chạy JSON Server chính thức. `c6` vẫn chưa có `lessons` 7 phần. Chưa có `git` nên không có diff/commit/push.
- Đánh dấu đã đọc của thông báo broadcast chỉ lưu trên từng máy; thông báo gửi riêng tài khoản mới đồng bộ `read` lên máy chủ.
- `db.backup.json` chỉ được tạo một lần lúc khởi động đầu và không tự sao lưu định kỳ; khi máy chủ đang chạy không nên sửa tay `db.json`.

### 5. Cập nhật nhỏ sau bàn giao (31/12/2026)

- **Ô “Ngân hàng câu hỏi → Chọn câu” khi soạn đề:** trước đây nhãn `<option>` lấy nguyên `q.content.slice(0, 90)` nên lộ LaTeX thô (`$x^{3}$`, `\frac`, `\int_0^1`…). Đã thêm hàm `plainMath()` trong `js/modules/teacher-classroom.js` chuyển công thức sang chữ thuần dễ đọc khi hiển thị trong hộp chọn (`x³`, `∫₀¹`, `lim_(n → ∞)`, `(3n+2)/(n-1)`, `π`, `∞`, `√`, `≤`…), cắt còn ~90 ký tự kèm `…`. Dữ liệu câu hỏi **không đổi**: khi bấm “Nhập câu đã chọn”, prompt vẫn giữ LaTeX gốc và phần xem trước/trang Sinh viên vẫn render bằng KaTeX.
- **Menu Sinh viên:** thêm mục **Thư viện đồ thị** (`gallery.html`) vào cuối danh sách trong nhóm **Học tập** (`js/nav.js`), dùng chung cho dropdown máy tính và ngăn kéo di động; khi ở `gallery.html`, nhóm “Học tập” và mục này được đánh dấu đang chọn. Menu Giáo viên/Quản trị/khách giữ nguyên.
- **Kiểm thử (`qa_fix_test.py`, Chrome CDP, máy chủ trên bản sao DB trong temp):** **29/29 PASS** — 49 lựa chọn trong ô chọn câu không còn `$`, `\`, `{`, `}`; có `x²/x³`, `∫`, `π`, `∞`, `√`, `≤`; “Nhập câu đã chọn” thêm câu, LaTeX gốc còn nguyên và xem trước render KaTeX; Sinh viên mở “Học tập → Thư viện đồ thị” vào được trang có thẻ đồ thị, mục đang chọn được tô, ngăn kéo 375 px có mục mới trong nhóm “Học tập” đang mở; `index.html` và `gallery.html` không tràn ngang ở 375/768/1024/1440 × Light/Dark; không lỗi console/request. Ảnh: `shot_fix_exam_picker_gv.png`, `shot_fix_nav_study_open.png`, `shot_fix_gallery_student.png`, `shot_fix_drawer_375.png` (thư mục temp). `db.json` gốc không bị ghi (SHA-256 không đổi).
- **Thư viện đồ thị: 62 thẻ, phân theo 12 dạng và 3 cấp độ (cùng ngày 31/12/2026):**
  - Thêm **40 đồ thị mới** vào mảng `GRAPHS` của `gallery.html` (14 hàm một biến: đường thẳng, nghịch đảo bình phương, cosin, tang, nửa đường tròn, trùng phương, phân thức bậc nhất, hữu tỉ đối xứng, |sin x|, |x² − 4|, √(x² − 1), logistic, cosh, sinh; 4 đường đồng mức: yên khỉ, gợn sóng tròn, sinc, đồi hữu tỉ; 12 tương tác 2D: diện tích dưới parabol, diện tích giữa hai đường, tổng Riemann của sin x và 1/x, hoa hồng 4 cánh, limaçon, xoắn ốc Archimedes, astroid, Lissajous, cycloid, dãy 1/n, dãy (1 + 1/n)ⁿ; 10 không gian 3D: mặt nón, mặt gợn sóng, tròn xoay sin x, kèn Gabriel, mặt yên khỉ 3D, xuyến, dải Möbius, đinh ốc trên mặt nón, nút ba lá trefoil, trường hướng tâm). **Giữ nguyên 22 mục gốc** (id, công thức, mô tả không đổi) → tổng **62 thẻ**: 22 hàm một biến, 8 nhiều biến, 16 tương tác 2D, 16 không gian 3D. Mục tang mới dùng id `tangent-fn` để không trùng `tangent` (Tiếp tuyến & sin(x)/x) của mục gốc.
  - Mỗi mục có thêm `type` (12 dạng: Đa thức, Phân thức, Căn & trị tuyệt đối, Lượng giác, Mũ & logarit, Tích phân, Cực & tham số, Dãy số, Hàm nhiều biến, Mặt không gian, Đường cong 3D, Trường vectơ) và `level` (`basic` Cơ bản / `intermediate` Trung bình / `advanced` Nâng cao); 22 mục gốc được gán qua bảng `LEGACY_META`. Các mục mới mang thêm trường `tex` (LaTeX hiển thị bằng KaTeX); 22 mục gốc vẫn dùng `formulaDisplay` (bổ sung `surface`, `paraboloid3d` để hai mục này cũng render KaTeX).
  - Phân bổ: **Cơ bản 17 · Trung bình 27 · Nâng cao 18**. Thứ tự mặc định: cấp độ tăng dần → Loại (`one → multi → viz2d → three`) → Dạng → thứ tự gốc.
  - Giao diện: giữ chip **Loại** cũ, thêm chip **Cấp độ** (có chấm màu) và **Dạng** (12 dạng), dòng đếm `#gallery-count` (“Hiển thị X / 62 đồ thị · cấp độ… · dạng…”), nhãn cấp độ + dạng trên mỗi thẻ và trong modal (`#gallery-modal-badges`), trạng thái rỗng có nút **Xóa bộ lọc** (`#gallery-reset`, xóa cả Loại, Cấp độ, Dạng và ô tìm kiếm). Bộ lọc kết hợp cả 4 điều kiện; ô tìm kiếm khớp theo tên, công thức và nhãn cấp độ/dạng. CSS thêm trong `css/layout.css` (`.gallery-filters`, `.chip-row-label`, `.gallery-count`) và `css/components.css` (`.gallery-badges`, `.gallery-badge*`, `.gallery-modal-badges`, chấm màu chip cấp độ). Không đổi ID hay selector cũ (`.gallery-card[data-id]`, `.gallery-grid`, `.chip-row .chip`).
  - **Sửa lỗi liên quan trong `js/viz/graph3d.js`:** hàm `substitute()` trước đây thay mọi tên tham số bằng giá trị hiện tại, kể cả `t` trùng với biến chạy của đường cong không gian, nên `xExpr: "2*cos(t)"` với `params: { t: 2 }` bị biến thành hằng `2*cos(2)` — mọi `spacecurve` chỉ còn một điểm, không vẽ được đường cong. Đã sửa thành `substitute(expression, keep)` bỏ qua các tên nằm trong danh sách biến độc lập (`x, y, z, u, v, t`), cùng cách làm với `graph2d.js`. Nhờ đó 3 thẻ `helix3d`, `conical-helix`, `trefoil3d` và 2 hình 3D có sẵn trong bài học (`c2-ch1-v1` đường đinh ốc, `c2-ch5-v2` đường tròn đơn vị) hiển thị đủ đường cong; đã kiểm bằng ảnh chụp trang học `shot_lesson_c2_ch1_helix_curve_fixed.png` và `shot_lesson_c2_ch5_circle_curve_fixed.png` (đường đinh ốc và đường tròn hiện trọn vẹn kèm điểm chạy, mũi tên tiếp tuyến). Không sửa `db.json` hay dữ liệu câu hỏi.
  - **Kiểm thử (`qa_gallery62_test.py`, Chrome headless/CDP, máy chủ trên bản sao DB temp, cổng 8787):** **49/49 PASS** — đủ 62 thẻ, 62 id không trùng, 22 id gốc còn đủ, đúng 40 đồ thị mới; phân bổ cấp độ 17/27/18 và dạng đúng 12 nhóm; thứ tự Cơ bản → Nâng cao; mỗi thẻ đủ 2 nhãn; 62/62 công thức render KaTeX; 62/62 canvas thumbnail có nét vẽ và không báo lỗi biểu thức; 3 đường cong 3D có đủ nét cong (số pixel màu: 1408/1315/1765 ở thẻ, 2871/2734/3613 ở modal; trước khi sửa `graph3d.js` ảnh chụp chỉ thấy điểm đánh dấu và trục, không có đường cong); lọc Cơ bản/Trung bình/Nâng cao ra 17/27/18; lọc dạng “Tích phân” ra 5, kết hợp “Tích phân + Cơ bản” còn 1; tổ hợp rỗng hiện trạng thái rỗng và nút Xóa bộ lọc đưa về 62; tìm “tích phân” ra 5, “lissajous” ra 1, chuỗi lạ ra 0/62; mở được modal cả 62 đồ thị, canvas đều có nét vẽ, không modal nào báo lỗi biên dịch/khởi tạo, KaTeX và nhãn hiển thị đủ; `gallery.html` không tràn ngang ở 375/768/1024/1440 × Light/Dark, Dark đổi màu rõ, modal 375 px nằm gọn màn hình; không lỗi console/request mạng. Thời gian từ lúc mở trang tới khi đủ 62 thẻ + canvas ổn định: **~2,8–2,9 giây** (Chrome headless 1440×900, có độ trễ giả lập 400–700 ms của `CLAPI.run`). Ảnh: `shot_gallery62_top.png`, `shot_gallery62_advanced_surfaces.png`, `shot_gallery62_modal_torus.png`, `shot_gallery62_mobile.png`, `shot_gallery62_mobile_modal.png`, `shot_g62_type_*.png` (12 dạng), `shot_g62_empty.png`, `shot_g62_dark_basic.png`, `shot_g62_mobile_top_fresh.png`, `shot_g62_mobile_curve3d.png`, `shot_g62_mobile_modal_trefoil.png`, `shot_lesson_c2_ch5_circle_curve_fixed.png`, `shot_lesson_c2_ch1_helix_curve_fixed.png` (thư mục temp).
  - **Hồi quy:** `qa_fix_test.py` vẫn **29/29 PASS**; `net_sweep.py` quét 53 lượt trang (4 vai trò, 375/768/1024/1440) không lỗi console/request, không tràn ngang (`scrollWidth = clientWidth`); bộ quét chỉ gắn cờ 1 dòng `lesson-view.html?course=1&chapter=1` (Sinh viên) vì phần tử `#decoder-drawer` đang đóng nằm ngoài màn hình — báo động giả của tiêu chí “phần tử vượt viewport”, không phải tràn ngang thật. Giới hạn: chỉ kiểm bằng Chrome headless/CDP, chưa kiểm trên Firefox/Safari/điện thoại thật; thời gian tải 62 đồ thị đo trên một máy, máy yếu hơn có thể lâu hơn. `db.json` gốc không bị ghi (SHA-256 `7568c8ae04914225431e549fa217485e4dcf78c00381e5aa68a063ee627b4bef`); không thêm tệp nào vào thư mục ứng dụng. Tệp đã sửa: `gallery.html`, `css/layout.css`, `css/components.css`, `js/viz/graph3d.js`, `README.md`, `docs/screen-list.md`, `docs/data-schema.md`, `data-schema.md`, `docs/ban-giao.md`.
