# CalculusLab — Báo cáo kiểm thử chéo (Mốc 4)

- **Dự án:** CalculusLab (`ngockhanh21/cse122-calculuslab-407-proxy-authentication-required`)
- **Nhánh kiểm thử:** `dev` (trước khi gộp vào `main`)
- **Người lập báo cáo:** Nguyễn Minh Dương (`Dng266`) — SV2 (QA & Kiểm thử chéo)
- **Ngày khởi tạo:** 28/12/2026
- **Hạn chốt Mốc 4:** 15/01/2027
- **Môi trường local:** Windows 11, Live Server (`http://127.0.0.1:5500`), REST API giả lập (`npx json-server db.json --port 3000`)
- **Trình duyệt kiểm thử:** Firefox / Chrome (phiên bản điền sau khi chạy test)
- **Bản deploy online (GitHub Pages):** Chưa cập nhật (SV1 bổ sung sau khi bật Pages từ `main`)
- **Liên kết Trello / GitHub Issues:** Chưa cập nhật

---

## 1. Phạm vi và dữ liệu chuẩn đối chiếu

Phạm vi bao phủ toàn bộ **24 trang HTML**, **13 file CSS**, **17 file JS gốc + `js/modules/` (4 file) + `js/viz/` (3 file)** và bộ dữ liệu chuẩn trong `db.json` / `js/mock-data.js`:

| Nhóm phụ trách | Số trang | Danh sách màn hình |
| --- | :---: | --- |
| **SV1** (Sinh viên, Trực quan hóa, Xác thực) | 12 | `index.html`, `courses.html`, `gallery.html`, `my-progress.html`, `notifications.html`, `lesson-view.html`, `practice.html`, `flashcards.html`, `exam-taking.html`, `login.html`, `register.html`, `forgot-password.html` |
| **SV2** (Giảng viên, Dữ liệu & API lõi) | 5 | `lesson-editor.html`, `assignment-manager.html`, `grading.html`, `class-stats.html`, `question-bank.html` |
| **SV3** (Admin, Design System, Dùng chung) | 7 | `admin-dashboard.html`, `admin-users.html`, `admin-courses.html`, `profile.html`, `settings.html`, `403.html`, `404.html` |

Số lượng bản ghi chuẩn cần đối chiếu khớp với `docs/data-schema.md`:
- `db.json` / `window.CL_DATA`: **16 khóa gốc**
- `chapters`: **36 chương** (`c1`: 10 chặng, `c2`: 6 chặng, `c3`–`c6`: mỗi khóa 5 chặng)
- `lessons`: **16 bài học 7 phần** (`lesson-c1-1` … `lesson-c1-10`, `lesson-c2-1` … `lesson-c2-6`), gồm **50 khối `visuals`** và **99 câu `exercises`**
- `lectures`: **8 bài giảng seed** (`l1`–`l8`), có `conceptOrigin`
- `practiceQuestions`: **61 câu** (45 `Trắc nghiệm`, 16 `Tự luận`, 20 chuyên đề)
- `questionBank`: **80 câu** | `flashcards`: **72 thẻ** (22 chuyên đề) | `gallery.html`: **22 thẻ đồ thị**

Tài khoản kiểm thử demo: `demo.sv` (Sinh viên), `demo.gv` (Giảng viên), `demo.admin` (Quản trị viên); mã mời đăng ký admin seed: `CL-ADMIN-2026`.

---

## 2. Kiểm thử dữ liệu, lớp API và `localStorage`

| Mã TC | Hạng mục kiểm thử | Các bước thực hiện | Kết quả mong đợi | Trạng thái | Ghi chú |
| --- | --- | --- | --- | :---: | --- |
| TC-API-01 | Đọc nguồn `db.json` qua HTTP | Xóa `calculuslab:*`, mở `http://127.0.0.1:5500/index.html` bằng Live Server, xem `<html data-cl-source>` và tab `Network` | Tải `db.json` trả HTTP `200`, `CLModules.dataSource.status()` có `mode: "db.json"`, không lỗi CORS | Chờ kiểm thử | — |
| TC-API-02 | Kết nối REST API (`json-server`) | Chạy `npx json-server db.json --port 3000`, mở kèm `?api=http://localhost:3000`, thực hiện thêm/sửa 1 bản ghi | Tab `Network → Fetch/XHR` ghi nhận request `GET`/`POST`/`PATCH` thành công tới cổng `3000` | Chờ kiểm thử | Reset `db.json` sau khi test |
| TC-API-03 | Fallback khi mất kết nối server | Tắt `json-server`, tải lại trang `http://127.0.0.1:5500/index.html` | Tự rơi về `localStorage` + `js/mock-data.js`, không treo trắng trang | Chờ kiểm thử | — |
| TC-API-04 | Di trú schema v3 (`CLStore.migrate`) | Giả lập dữ liệu cũ (`calculuslab:schemaVersion = 2`) thiếu `conceptOrigin`, tải lại trang | Tự nâng `calculuslab:schemaVersion` lên `3`, bổ sung `conceptOrigin` cho dữ liệu seed mà không ghi đè dữ liệu người dùng tự tạo | Chờ kiểm thử | — |
| TC-API-05 | Chặn rò rỉ dữ liệu nhạy cảm | Gọi `CL_AUTH.getPublicAccount()` và `CLAPI.safePracticeQuestion()` / `safeExamQuestion()` trong Console | Không trả `password` của tài khoản; không lộ `correctIndex` với payload học sinh | Chờ kiểm thử | — |
| TC-API-06 | Giả lập lỗi (`calculuslab:demo-fail`) | Đặt `localStorage.setItem("calculuslab:demo-fail", "true")`, mở các trang chính rồi xóa cờ sau khi test | Hiển thị giao diện báo lỗi rõ ràng kèm nút thử lại, không văng lỗi JS không bắt | Chờ kiểm thử | — |
| TC-API-07 | Mở trực tiếp qua `file:///` | Nhấp đúp `index.html`, bấm sang `lesson-view.html` | Không văng `DOMException` ở `store.js:333`, hoặc có xử lý fallback URL gốc an toàn | **Fail** | Xem `BUG-01` |

---

## 3. Kiểm thử chức năng theo vai trò

### 3.1 Khách & Xác thực (SV1)

| Mã TC | Màn hình | Nội dung kiểm thử | Kết quả mong đợi | Trạng thái | Ghi chú |
| --- | --- | --- | --- | :---: | --- |
| TC-AU-01 | `index.html`, `courses.html`, `gallery.html` | Duyệt trang chủ, lọc khóa học, mở modal phóng to 22 thẻ đồ thị ở `gallery.html` và đóng bằng `Esc` | Hiển thị đúng 22 thẻ (8 hàm 1 biến, 4 nhiều biến, 4 tương tác 2D, 6 không gian 3D); đóng modal gọi `destroy()` không lag/rò RAM | Chờ kiểm thử | — |
| TC-AU-02 | `login.html` | Đăng nhập với `demo.sv`, `demo.gv`, `demo.admin` | Chuyển hướng đúng trang theo vai trò; nhập sai báo lỗi rõ bằng tiếng Việt | Chờ kiểm thử | — |
| TC-AU-03 | `register.html` | Đăng ký mới cho cả 3 vai trò (`student`, `teacher`, `admin`); thử mã mời admin sai và đúng (`CL-ADMIN-2026`, không phân biệt hoa thường) | Tạo bản ghi `status: "pending"`, đẩy thông báo `n-register-...` cho Admin; chặn đăng nhập tài khoản `pending` và `cancelled` (kèm `cancelledReason`) | Chờ kiểm thử | — |
| TC-AU-04 | `forgot-password.html` | Nhập email sai định dạng và email hợp lệ | Kiểm tra validate rõ ràng, không reload trang bất thường | Chờ kiểm thử | — |

### 3.2 Sinh viên (SV1 — `demo.sv`)

| Mã TC | Màn hình | Nội dung kiểm thử | Kết quả mong đợi | Trạng thái | Ghi chú |
| --- | --- | --- | --- | :---: | --- |
| TC-ST-01 | `lesson-view.html` | Mở `lesson-view.html?course=1&chapter=2` và `course=2&chapter=6`; kiểm tra 7 phần (hook → visuals → concept → examples → pitfalls → exercises → summary) và khối `conceptOrigin` | Ký hiệu toán học chuẩn (`lim`, phân số, tích phân), đồ thị 2D/3D tương tác mượt, câu hỏi `interactiveThought` và `prerequisiteCheck` chấm cục bộ đúng | Chờ kiểm thử | — |
| TC-ST-02 | `lesson-view.html` (`lesson-toc.js`) | Cuộn từ đầu tới cuối trang bài giảng; kiểm tra đổi mục sáng tự động và đánh số | Thanh mục lục trái bám `sticky` không bị header che, tự đánh số liên tục nếu ẩn mục không có công thức, sáng đúng mục cuối khi cuộn tới đáy | Chờ kiểm thử | — |
| TC-ST-03 | `lesson-view.html` | Bấm **Lưu vào Sổ tay lỗi sai** ở phần bẫy, đánh dấu **Đã hiểu bản chất**, gửi form **Đoạn này em chưa hiểu** | Ghi đúng vào `calculuslab:mistake-notebook:<userId>`, `calculuslab:lesson-progress:<userId>` và tạo thông báo `n-confused-...` cho Giảng viên | Chờ kiểm thử | — |
| TC-ST-04 | `practice.html` | Lọc theo 20 chuyên đề; làm cả câu `Trắc nghiệm` và `Tự luận` (nhập dấu phẩy/phân số/biểu thức); xem lời giải từng bước; kiểm tra thẻ **Bẫy kinh điển đã lưu** | Lời giải từng bước **ẩn mặc định** khi mở câu mới; `CLExpr` chấm đúng theo `tolerance`; xóa được bẫy khỏi sổ tay | Chờ kiểm thử | — |
| TC-ST-05 | `flashcards.html` | Lọc chuyên đề (72 thẻ), bấm lật thẻ xem mặt sau, chuyển thẻ Trước/Sau | Mặt sau hiển thị rõ đáp án/nội dung; đổi thẻ tự reset về mặt trước, không bị kẹt góc quay | Chờ kiểm thử | — |
| TC-ST-06 | `exam-taking.html` | Bắt đầu làm đề, tải lại trang giữa chừng kiểm tra lưu trạng thái, nộp bài | Lưu trạng thái theo `calculuslab:exam-state:<examId>`, tính điểm đúng khi nộp | Chờ kiểm thử | — |
| TC-ST-07 | `my-progress.html`, `notifications.html` | Xem tiến độ chương đã đánh dấu, lịch sử `quizAttempts` (5 câu) và `aiTutorSessions` (Gia sư AI local — derivative/integral/concept) | Số liệu khớp `localStorage`, tối đa 50 bản ghi mỗi khóa; thông báo đọc/chưa đọc đồng bộ | Chờ kiểm thử | — |
| TC-ST-08 | Phân quyền SV | Đăng nhập `demo.sv`, gõ thẳng URL `lesson-editor.html` và `admin-dashboard.html` | Bị chặn truy cập hoặc chuyển về `403.html`, không lộ dữ liệu quản trị | Chờ kiểm thử | — |

### 3.3 Giảng viên (SV2 — `demo.gv`)

| Mã TC | Màn hình | Nội dung kiểm thử | Kết quả mong đợi | Trạng thái | Ghi chú |
| --- | --- | --- | --- | :---: | --- |
| TC-TC-01 | `lesson-editor.html` | Chỉnh sửa `realWorldAnalogy`, `commonTraps`, `conceptOrigin` (tối đa 4 thẻ `applications`), bấm **Xem trước như học sinh** (`#origin-preview-modal`) | Form lưu đúng cấu trúc, modal dựng khớp `lesson-view.html` | Chờ kiểm thử | — |
| TC-TC-02 | `lesson-editor.html` (`#lesson-studio`) | Chỉnh sửa bài học 7 phần (`ls-order`, `ls-chapter`, `ls-title`, các khối nội dung/Visual Form Builder hoặc JSON), thử nhập dữ liệu sai | Validate chặn lưu lỗi (`aria-invalid`), có cảnh báo `beforeunload` khi chưa lưu, nút xem trước mở đúng `lesson-view.html?course=1\|2&chapter=<order>` | Chờ kiểm thử | Rà thêm phần thay textarea JSON bằng Visual Form Builder nếu hoàn thiện ở M4 |
| TC-TC-03 | `lesson-editor.html` | Mở bài giảng thuộc khóa `demo.gv` **không** phụ trách (`instructorIds`) | Hiện khối `#editor-permission`, vô hiệu hóa nút lưu/xuất bản/đóng bài và trả lỗi `403` nếu cố ghi | Chờ kiểm thử | — |
| TC-TC-04 | `assignment-manager.html` | Xem chi tiết đề/bài tập đang có, tạo bài tập mới / tải tệp đề lên | Hiển thị rõ nội dung đề hiện có, dữ liệu mới đồng bộ sang phía sinh viên | Chờ kiểm thử | — |
| TC-TC-05 | `question-bank.html` | Lọc 80 câu theo chuyên đề/chương, sửa 1 câu có sẵn `solution`/`hints`/`steps` rồi mở lại | Nội dung xuống dòng bằng `<br>` đúng; `Object.assign` không làm mất các trường mở rộng | Chờ kiểm thử | — |
| TC-TC-06 | `grading.html`, `class-stats.html` | Nhập điểm không hợp lệ (âm / vượt thang) và điểm hợp lệ; xem biểu đồ/số liệu lớp | Validate chặn điểm sai; số liệu ở `class-stats.html` khớp bài nộp trong `submissions` | Chờ kiểm thử | — |

### 3.4 Quản trị viên & Hệ thống (SV3 — `demo.admin`)

| Mã TC | Màn hình | Nội dung kiểm thử | Kết quả mong đợi | Trạng thái | Ghi chú |
| --- | --- | --- | --- | :---: | --- |
| TC-AD-01 | `admin-dashboard.html` | Đối chiếu các chỉ số KPI với `accounts`, `courses`, `submissions` | Số liệu hiển thị khớp dữ liệu thực, không `NaN`/`undefined` | Chờ kiểm thử | — |
| TC-AD-02 | `admin-users.html` | Duyệt tài khoản `pending` (thử gán khóa học cho `teacher`); hủy 1 tài khoản để trống lý do rồi nhập lý do ≥ 4 ký tự; thử tự khóa chính tài khoản `demo.admin` đang dùng | Duyệt `teacher` cập nhật `courses[].instructorIds`; hủy bắt buộc nhập `cancelledReason`; chặn tự khóa/tự hạ quyền bản thân | Chờ kiểm thử | — |
| TC-AD-03 | `admin-courses.html` | Kiểm tra danh sách khóa học và số lượng bài (`c1: 10`, `c2: 6`) | Hiển thị chính xác, gán giảng viên không trùng ID | Chờ kiểm thử | — |
| TC-AD-04 | `settings.html` | Lưu cấu hình hệ thống (`systemName`, `supportEmail`, `timezone`, `allowRegistration`, `maintenanceMode`) rồi đọc lại `calculuslab:systemConfig` | Giữ nguyên không bị xóa mất `adminInviteCode` và `requireApproval` | Chờ kiểm thử | — |
| TC-AD-05 | `profile.html`, `403.html`, `404.html` | Cập nhật thông tin hồ sơ; truy cập đường dẫn lỗi; bấm nút quay về trang chủ | Điều hướng đúng đường dẫn tương đối (an toàn khi deploy GitHub Pages), `assets/favicon.svg` hiển thị trên tab trình duyệt | Chờ kiểm thử | — |

---

## 4. Kiểm thử giao diện, Light/Dark Mode & Responsive

| Hạng mục | `1440px` (Desktop) | `1024px` (Laptop nhỏ) | `768px` (Tablet) | `375px` (Mobile) | Ghi chú |
| --- | :---: | :---: | :---: | :---: | --- |
| Không tràn ngang (`scrollWidth <= innerWidth`) | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Kiểm tra bảng ở `admin-users.html`, `grading.html` |
| Thanh mục lục trái (`lesson-toc.css`) | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | `sticky` trên desktop, đóng/mở Drawer trên `375px`; rà `overflow: hidden` cha |
| Light / Dark Mode & độ tương phản chữ | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Đặc biệt thẻ `flashcards.html`, khối công thức, modal |
| 4 trạng thái UI (Đang tải / Thành công / Rỗng / Lỗi) | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Kiểm tra cả khi lọc không có kết quả (empty state) |
| Liên kết & nút chết (`href="#"`) / lỗi Console đỏ | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Chờ kiểm thử | Yêu cầu `0` lỗi `404` cho CSS/JS/SVG |

---

## 5. Nhật ký lỗi phát hiện (Bug Log)

| Mã lỗi | Ngày | Màn hình / File | Mức độ | Mô tả & bước tái hiện | Người sửa | Issue / Trello | Trạng thái | Kết quả test lại |
| --- | :---: | --- | :---: | --- | :---: | :---: | :---: | :---: |
| **BUG-01** | 28/12/2026 | `js/store.js:333` (`installLinkSync`) | Trung bình | Mở trực tiếp `index.html` qua giao thức `file:///` trên Firefox, bấm liên kết sang `lesson-view.html` gặp `Uncaught DOMException: Location.assign` do chuỗi dữ liệu `#cl=eyJ2Ijox...` mã hóa Base64 quá dài trên URL. Cần kiểm chứng lại trên `http://` và bọc `try/catch` / thu gọn khóa đồng bộ để dự phòng offline. | SV2 | Chưa gắn link | Mở | Chờ kiểm thử lại trên Live Server & bản vá |
| BUG-02 | — | — | — | *(Thêm lỗi phát sinh khi kiểm thử chéo nhánh `dev`)* | — | — | — | — |

---

## 6. Checklist chốt Go / No-Go trước khi merge `dev` → `main`

- [ ] Toàn bộ test case ở mục 2–4 đạt `Pass` (hoặc có ghi chú chấp nhận rõ đối với ngoại lệ `file://`).
- [ ] Tất cả lỗi mức Cao / Trung bình ở mục 5 đã đóng và được SV2 test lại.
- [ ] Không còn lỗi đỏ `404` / `SyntaxError` / `TypeError` trên DevTools Console của cả 24 trang.
- [ ] `db.json` đã ở bản sạch (không lẫn tài khoản/bài giảng test tạm khi quay video OBS).
- [ ] Không còn thư mục khóa tạm `docs/.qoder-office-pptx-locks` hay file `data-schema.md` trùng ở gốc repo.
- [ ] `README.md`, `docs/screen-list.md`, `docs/data-schema.md` đã đồng bộ đúng mã nguồn cuối cùng (kèm link deploy GitHub Pages và video OBS).
- [ ] Tất cả đường dẫn tài nguyên (`css/`, `js/`, `assets/`, `db.json`) dùng đường dẫn tương đối, kiểm tra chạy thật trên GitHub Pages.