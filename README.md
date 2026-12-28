# CalculusLab — Nền tảng học tập & trực quan hóa Giải tích 1, 2

Dự án bài tập lớn học phần **CSE122 — Phát triển ứng dụng Web** (lớp **67TTNT1**, Khoa Công nghệ thông tin, **Trường Đại học Thủy lợi**), thực hiện bởi nhóm **407 Proxy Authentication Required**.

**CalculusLab** là ứng dụng web tĩnh hỗ trợ học tập môn **Giải tích 1** và **Giải tích 2** theo 3 vai trò (**Sinh viên**, **Giảng viên**, **Quản trị viên**), kết hợp bài giảng 7 phần, đồ thị 2D/3D tương tác, luyện tập có lời giải từng bước, flashcard, thi thử và quản lý dữ liệu qua `db.json` / `json-server` / `localStorage`.

## 1. Liên kết nhanh

| Hạng mục                           | Liên kết                                                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Repository GitHub**              | https://github.com/ngockhanh21/cse122-calculuslab-407-proxy-authentication-required                                                                                                       |
| **Bản deploy (GitHub Pages)**      | https://ngockhanh21.github.io/cse122-calculuslab-407-proxy-authentication-required/ _(SV1 kiểm tra lại sau khi bật Pages từ nhánh `main`)_                                                |
| **Video demo & thuyết minh (OBS)** | Chưa cập nhật _(SV1 dán link Google Drive / YouTube sau khi ghép video)_                                                                                                                  |
| **Bảng tiến độ (Trello)**          | Chưa cập nhật _(SV1 dán link bảng Trello nhóm)_                                                                                                                                           |
| **Tài liệu kỹ thuật**              | [docs/data-schema.md](docs/data-schema.md) · [docs/screen-list.md](docs/screen-list.md) · [docs/test-report.md](docs/test-report.md) · [docs/ai-usage-report.md](docs/ai-usage-report.md) |

## 2. Tính năng chính theo vai trò

- **Khách & Xác thực:** Trang chủ, duyệt danh mục khóa học, khám phá thư viện **22 thẻ đồ thị** (phóng to tương tác bằng modal, đóng bằng `Esc`), đăng nhập, đăng ký phân theo vai trò (`student` / `teacher` / `admin`, có xét duyệt `pending`) và quên mật khẩu.
- **Sinh viên:**
  - Học bài giảng cấu trúc **7 phần** kèm mục lục điều hướng nhanh bên trái (`sticky` trên desktop, Drawer trên mobile), khối nguồn gốc công thức (`conceptOrigin`), đánh dấu _Đã hiểu bản chất_, **Sổ tay lỗi sai** và gửi câu hỏi _Đoạn này em chưa hiểu_.
  - Luyện tập trắc nghiệm & tự luận (lời giải từng bước **ẩn mặc định**), học bằng **Flashcards** (lật mặt sau, tự reset khi đổi thẻ), làm bài thi thử tự lưu tiến độ khi tải lại trang.
  - Theo dõi tiến độ học, lịch sử làm quiz, **Gia sư AI cục bộ** (hỗ trợ đạo hàm, tích phân, khái niệm) và thông báo.
- **Giảng viên:** Biên soạn bài giảng & xem trước như học sinh (kiểm soát quyền theo `instructorIds`), quản lý bài tập & đề thi, quản lý ngân hàng câu hỏi, chấm điểm có validate và xem thống kê lớp học.
- **Quản trị viên:** Bảng điều khiển tổng quan (KPI khớp dữ liệu thực), duyệt/khóa tài khoản (bắt buộc nhập lý do hủy, chặn tự khóa chính mình), quản lý khóa học/phân công giảng viên, cấu hình hệ thống, hồ sơ cá nhân, hỗ trợ **Light/Dark Mode** và các trang lỗi `403` / `404`.

## 3. Công nghệ & Kiến trúc

- **Giao diện:** HTML5 ngữ nghĩa, CSS3 thuần theo Design System (`css/design-system.css`, biến màu Light/Dark Mode, responsive 4 mốc `1440px` / `1024px` / `768px` / `375px`).
- **Logic & Trực quan hóa:** JavaScript thuần (module hóa trong `js/modules/`), bộ vẽ đồ thị 2D/3D và xử lý biểu thức toán trong `js/viz/`, `js/expr.js`, `js/graph.js`, `js/steps.js`.
- **Dữ liệu & API:** Hỗ trợ **3 tầng nguồn dữ liệu** thông qua `js/modules/data-source.js`, `js/api.js`, `js/store.js`:
  1. **REST API giả lập (`json-server`)** khi truyền tham số `?api=http://localhost:3000`.
  2. **Dữ liệu tĩnh (`db.json`)** khi chạy qua HTTP/HTTPS (Live Server hoặc GitHub Pages).
  3. **Fallback cục bộ (`localStorage` + `js/mock-data.js`)** khi mất kết nối server hoặc chạy bản tĩnh.

## 4. Quy mô dữ liệu chuẩn (`db.json` & `CL_DATA`)

- **24** trang HTML · **13** file CSS · **17** file JS gốc + **4** file `js/modules/` + **3** file `js/viz/`
- **16** khóa gốc dữ liệu · **36** chương (`c1`: 10 chặng, `c2`: 6 chặng, `c3`–`c6`: mỗi khóa 5 chặng)
- **16** bài học 7 phần (**50** khối `visuals`, **99** câu `exercises`) · **8** bài giảng seed (`l1`–`l8`)
- **61** câu luyện tập (`45` trắc nghiệm, `16` tự luận, `20` chuyên đề) · **80** câu ngân hàng câu hỏi
- **72** thẻ flashcard (`22` chuyên đề) · **22** thẻ đồ thị (`gallery.html`: 8 hàm 1 biến, 4 nhiều biến, 4 tương tác 2D, 6 không gian 3D)

## 5. Hướng dẫn chạy cục bộ (Local)

> **Lưu ý quan trọng:** Bắt buộc chạy dự án qua giao thức **`http://`** (Live Server hoặc máy chủ tĩnh cục bộ). **Không nhấp đúp trực tiếp `index.html` (`file:///`)** vì trình duyệt cô lập `localStorage` giữa các file HTML khiến `installLinkSync` trong `js/store.js` dễ văng lỗi `DOMException: Location.assign` khi dữ liệu URL quá dài.

### Cách 1: Chạy nhanh bằng Live Server (khuyên dùng)

1. Clone repository về máy:
   ```bash
   git clone [https://github.com/ngockhanh21/cse122-calculuslab-407-proxy-authentication-required.git](https://github.com/ngockhanh21/cse122-calculuslab-407-proxy-authentication-required.git)
   cd cse122-calculuslab-407-proxy-authentication-required
   ```
2. Mở thư mục bằng **VS Code** (đã cài extension **Live Server**).
3. Chuột phải vào `index.html` → chọn **Open with Live Server**.
4. Truy cập `http://127.0.0.1:5500/index.html`.

_(Nếu không cài Live Server, chạy `python -m http.server 5500` trong Terminal tại thư mục gốc rồi mở `http://localhost:5500/index.html`.)_

### Cách 2: Chạy kèm REST API giả lập (`json-server`)

1. Mở một Terminal riêng tại thư mục gốc (cần cài sẵn Node.js):
   ```bash
   npx json-server db.json --port 3000
   ```
2. Chạy song song Live Server ở Cách 1 và mở trình duyệt kèm tham số API:
   ```text
   [http://127.0.0.1:5500/index.html?api=http://localhost:3000](http://127.0.0.1:5500/index.html?api=http://localhost:3000)
   ```
3. Mở DevTools (`F12` → `Network` → `Fetch/XHR`) để theo dõi các request `GET`/`POST`/`PATCH` thật tới cổng `3000`.
4. Sau khi demo/test ghi dữ liệu, khôi phục lại `db.json` sạch bằng:
   ```bash
   git checkout -- db.json
   ```

## 6. Tài khoản demo

| Vai trò       | Tên đăng nhập | Mật khẩu | Ghi chú                                                    |
| ------------- | ------------- | -------- | ---------------------------------------------------------- |
| Sinh viên     | `demo.sv`     | `123456` | Truy cập bài giảng, luyện tập, flashcard, thi thử, tiến độ |
| Giảng viên    | `demo.gv`     | `123456` | Truy cập 5 màn hình giảng viên theo `instructorIds`        |
| Quản trị viên | `demo.admin`  | `123456` | Quản lý người dùng, khóa học, cấu hình hệ thống            |

- **Mã mời đăng ký Admin mẫu:** `CL-ADMIN-2026` _(không phân biệt hoa/thường)_
- _(SV1 kiểm tra lại mật khẩu thực tế trong `db.json` trước khi chốt bàn giao.)_

## 7. Cấu trúc thư mục

```text
cse122-calculuslab-407-proxy-authentication-required/
├── index.html                   # Trang chủ
├── courses.html                 # Danh sách & lọc khóa học
├── gallery.html                 # Thư viện 22 thẻ đồ thị 2D/3D
├── lesson-view.html             # Xem bài giảng 7 phần + TOC + sổ tay lỗi sai
├── practice.html                # Luyện tập trắc nghiệm & tự luận từng bước
├── flashcards.html              # Thẻ ghi nhớ 72 thẻ
├── exam-taking.html             # Làm bài thi thử
├── my-progress.html             # Tiến độ học tập & Gia sư AI cục bộ
├── notifications.html           # Trung tâm thông báo
├── login.html                   # Đăng nhập
├── register.html                # Đăng ký theo vai trò
├── forgot-password.html         # Quên mật khẩu
├── lesson-editor.html           # Biên soạn bài giảng (Giảng viên)
├── assignment-manager.html      # Quản lý bài tập & đề thi (Giảng viên)
├── question-bank.html           # Ngân hàng 80 câu hỏi (Giảng viên)
├── grading.html                 # Chấm bài (Giảng viên)
├── class-stats.html             # Thống kê lớp học (Giảng viên)
├── admin-dashboard.html         # Bảng điều khiển Admin
├── admin-users.html             # Quản lý & xét duyệt tài khoản
├── admin-courses.html           # Quản lý khóa học & phân công GV
├── profile.html                 # Hồ sơ cá nhân
├── settings.html                # Cài đặt & cấu hình hệ thống
├── 403.html                     # Trang từ chối quyền truy cập
├── 404.html                     # Trang không tìm thấy
├── db.json                      # Cơ sở dữ liệu chuẩn (dùng cho HTTP & json-server)
├── .gitignore                   # Bỏ qua node_modules, file khóa tạm & backup
├── README.md                    # Tài liệu hướng dẫn dự án
├── assets/
│   └── favicon.svg
├── css/
│   ├── design-system.css        # Biến màu, typography, theme Light/Dark
│   ├── base.css                 # Reset & kiểu nền tảng
│   ├── layout.css               # Bố cục header, sidebar, grid
│   ├── components.css           # Nút, thẻ, bảng, modal, form
│   ├── responsive.css           # Quy tắc hiển thị đa thiết bị
│   ├── admin-upgrade.css        # Kiểu giao diện Admin
│   ├── home-upgrade.css         # Kiểu trang chủ
│   ├── discovery.css            # Kiểu khóa học & thư viện đồ thị
│   ├── upgrade.css              # Kiểu bài giảng & flashcard
│   ├── practice-upgrade.css     # Kiểu luyện tập
│   ├── register.css             # Kiểu đăng ký & xác thực
│   ├── lesson-toc.css           # Thanh mục lục trái bài giảng
│   └── editor-upgrade.css       # Kiểu trình soạn bài giảng
├── js/
│   ├── mock-data.js             # Dữ liệu fallback (window.CL_DATA)
│   ├── store.js                 # Quản lý localStorage & migrate schema v3
│   ├── api.js                   # Lớp API trừu tượng & ẩn trường nhạy cảm
│   ├── auth.js                  # Đăng nhập, phân quyền, tài khoản công khai
│   ├── nav.js                   # Điều hướng & trạng thái phiên
│   ├── main.js                  # Khởi tạo chung
│   ├── ui.js                    # Thành phần UI & thông báo
│   ├── validate.js              # Kiểm tra hợp lệ form
│   ├── expr.js                  # Phân tích & so khớp biểu thức toán
│   ├── graph.js                 # Vẽ đồ thị cơ bản
│   ├── steps.js                 # Hiển thị lời giải từng bước
│   ├── flashcards.js            # Logic lật thẻ ghi nhớ
│   ├── exam.js                  # Logic thi thử & lưu trạng thái
│   ├── grading.js               # Chấm bài phía Giảng viên
│   ├── stats.js                 # Thống kê lớp học
│   ├── lesson-toc.js            # Mục lục tự động & highlight khi cuộn
│   ├── admin.js                 # Logic quản trị hệ thống
│   ├── modules/
│   │   ├── data-source.js       # Điều phối nguồn json-server / db.json / mock
│   │   ├── mini-quiz.js         # Câu hỏi nhanh trong bài học
│   │   ├── modern-lesson.js     # Render bài giảng 7 phần & conceptOrigin
│   │   └── tutor.js             # Gia sư AI cục bộ
│   └── viz/
│       ├── math.js              # Hàm toán học phụ trợ
│       ├── graph2d.js           # Đồ thị 2D tương tác
│       └── graph3d.js           # Đồ thị không gian 3D tương tác
└── docs/
    ├── data-schema.md           # Đặc tả cấu trúc dữ liệu
    ├── screen-list.md           # Danh sách màn hình & vai trò
    ├── test-report.md           # Báo cáo kiểm thử chéo (Mốc 4)
    ├── ai-usage-report.md       # Báo cáo sử dụng AI (Mốc 4)
    ├── CalculusLab_Pitch_2Slides.pptx
    └── CalculusLab-VanDe-GiaiPhap.pptx
```

## 8. Phân công thành viên

| Thành viên | Họ và tên / GitHub                    | Phạm vi phụ trách                                                                                                                                                   | Nhiệm vụ Mốc 4                                                                                                                     |
| ---------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **SV1**    | _(SV1 điền họ tên & GitHub username)_ | 12 trang Sinh viên & Xác thực, `css/` (5 file), `js/` lõi toán (5 file) & `js/viz/` (3 file)                                                                        | Vá lỗi luồng SV, hoàn thiện `README.md`, deploy GitHub Pages, quay video OBS phần SV1                                              |
| **SV2**    | Nguyễn Minh Dương (`Dng266`)          | 5 trang Giảng viên, `db.json`, `docs/data-schema.md`, `js/store.js`, `js/api.js`, `js/modules/`, `js/lesson-toc.js`, `css/lesson-toc.css`, `css/editor-upgrade.css` | Kiểm thử chéo toàn hệ thống, `docs/test-report.md`, `.gitignore`, vá lỗi API/GV, quay video OBS phần SV2 & `json-server`           |
| **SV3**    | _(SV3 điền họ tên & GitHub username)_ | 7 trang Admin/Hồ sơ/Lỗi, `css/` nền tảng & Admin (6 file), `js/admin.js`, `assets/favicon.svg`, `docs/screen-list.md`                                               | Rà soát CSS/Dark Mode/Responsive, tổng hợp báo cáo AI (`docs/ai-usage-report.md`), cập nhật slide `docs/`, quay video OBS phần SV3 |

## 9. Quy trình Git & Mốc phát hành

- **Chiến lược nhánh:** Từng thành viên làm việc trên nhánh `feature/svX-...` (tách từ `dev`), mở Pull Request về `base: dev` với thông điệp theo chuẩn Conventional Commits (`feat`, `fix`, `docs`, `chore`), kiểm thử chéo đạt yêu cầu rồi mới gộp `dev` → `main` (chế độ **Create a merge commit** để giữ nguyên lịch sử từng người).
- **Mốc nộp cuối (Mốc 4):** Hạn **15/01/2027**, gắn tag phát hành `v1.0-m4` trên nhánh `main` và bật GitHub Pages từ `main` (`/ (root)`).

## 10. Xử lý sự cố thường gặp

- **Bấm chuyển trang không chạy, Console báo `DOMException: Location.assign` (`store.js:333`):** Do mở file trực tiếp bằng `file:///`. Đóng tab đó và mở lại qua Live Server (`http://127.0.0.1:5500/index.html`).
- **Dữ liệu hiển thị cũ hoặc lỗi khi đổi cấu trúc `db.json`:** Mở DevTools → `Console`, chạy lệnh xóa khóa cục bộ rồi nhấn `Ctrl + F5`:
  ```javascript
  Object.keys(localStorage)
    .filter((k) => k.startsWith("calculuslab:"))
    .forEach((k) => localStorage.removeItem(k));
  location.reload();
  ```
- **Giả lập kiểm thử trạng thái lỗi giao diện:** Chạy `localStorage.setItem("calculuslab:demo-fail", "true")` rồi tải lại trang; test xong nhớ chạy `localStorage.removeItem("calculuslab:demo-fail")`.
- **Lỗi `404` tài nguyên khi chạy GitHub Pages:** Kiểm tra toàn bộ đường dẫn `css/`, `js/`, `assets/`, `db.json` phải là đường dẫn tương đối (không có `/` ở đầu) và khớp chính xác chữ hoa/thường tên file
