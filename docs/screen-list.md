# Danh sách màn hình CalculusLab

Tài liệu này đối chiếu từng màn hình với tệp HTML, vai trò được phép truy cập và các trạng thái/nghiệp vụ chính. Toàn bộ giao diện dùng tiếng Việt có dấu, chạy trực tiếp bằng `file://` và khi phục vụ qua HTTP sẽ đọc thêm `db.json`.

## Quy ước vai trò

- **Khách:** chưa đăng nhập.
- **Học sinh:** tài khoản `demo.sv`.
- **Giáo viên:** tài khoản `demo.gv`.
- **Quản trị viên:** tài khoản `demo.admin`.
- Các trang chỉ dành cho một vai trò sẽ chuyển khách tới `login.html?next=...` và chuyển sai vai trò tới `403.html`.

## Danh sách màn hình

| STT | Màn hình | Tệp | Vai trò | Chức năng chính | Trạng thái và lưu ý |
| --- | --- | --- | --- | --- | --- |
| 1 | Trang chủ | `index.html` | Khách, Học sinh | Hero, 2 khóa Giải tích 1–2, lộ trình 10 thẻ chặng Giải tích 1 và 6 thẻ chặng Giải tích 2, 3 bước học, góc tự học, banner, FAQ, footer | Skeleton khi tải dữ liệu chương; trạng thái đăng nhập thay đổi nút và navbar |
| 2 | Khóa học | `courses.html` | Khách, Học sinh | Sidebar Giải tích 1/2, lưới thẻ khóa học và chặng (Giải tích 1 có 10 chặng + thẻ Kho luyện đề; Giải tích 2 có 6 chặng + thẻ Kho luyện đề), lọc theo danh mục, số thứ tự chặng 2 chữ số | Tải, rỗng, lỗi, thử lại; navbar theo vai trò |
| 3 | Thư viện đồ thị | `gallery.html` | Khách, Học sinh | Tìm kiếm theo tên/công thức/dạng/cấp độ, lọc kết hợp theo Loại (Một biến / Nhiều biến / Tương tác 2D / Không gian 3D), Cấp độ (Cơ bản / Trung bình / Nâng cao) và 12 Dạng đồ thị, 62 thẻ Canvas có nhãn cấp độ + dạng, dòng đếm kết quả, nút Xóa bộ lọc, tooltip, modal phóng to, đóng bằng Esc | Tải, rỗng, lỗi; 2D dùng `CLViz2D`/`CLGraph`, 3D dùng `CLViz3D` thuần Canvas; modal có nút Chạy/kéo xoay với thẻ tương tác |
| 4 | Đăng nhập | `login.html` | Khách | Chọn vai trò, mã/email, mật khẩu hiện/ẩn, quên mật khẩu, đăng nhập Google demo | Lỗi từng ô, lỗi chung, tài khoản chờ duyệt/đã hủy, chuyển hướng theo vai trò và `next` |
| 5 | Đăng ký | `register.html` | Khách | Họ tên, email, vai trò Học sinh/Giáo viên, mật khẩu, xác nhận mật khẩu | Tạo tài khoản Chờ duyệt; kiểm tra trùng email; thông báo thành công |
| 6 | Quên mật khẩu | `forgot-password.html` | Khách | Nhập email nhận hướng dẫn đặt lại mật khẩu | Kiểm tra email; phản hồi demo, không gửi email thật |
| 7 | Học bài – chọn khóa | `lesson-view.html` | Học sinh, Giáo viên | Hai thẻ Giải tích 1/2 (lần lượt 10 và 6 chặng), chuyển sang lộ trình | Tải, lỗi; lưu lựa chọn trong phiên |
| 8 | Học bài – lộ trình | `lesson-view.html` | Học sinh, Giáo viên | 10 chặng Giải tích 1 hoặc 6 chặng Giải tích 2, mô tả, trạng thái đã hiểu, mở nội dung chặng | Tải, lỗi; đánh dấu chặng đã học vào `lesson-progress:<userId>` |
| 9 | Học bài – nội dung | `lesson-view.html` | Học sinh, Giáo viên | Bài học 7 phần, nguồn gốc công thức khi có dữ liệu, thẻ ứng dụng đời sống cuối bài; mục lục trái có tiến độ và chuyển thành ngăn trượt trên màn hình nhỏ | Tải, rỗng, thành công, lỗi và thử lại; liên kết bổ sung ứng dụng khi trống chỉ hiện cho giáo viên phụ trách. |
| 10 | Luyện tập | `practice.html` | Học sinh | 61 câu trắc nghiệm và tự luận; lọc chuyên đề, độ khó, loại bài; gợi ý và lời giải từng bước | `?lessonId=…` chọn sẵn chuyên đề tương ứng, có đường dẫn về toàn bộ chuyên đề; tự chấm, lưu bài nộp, tiến độ và sổ tay lỗi sai. |
| 11 | Làm bài kiểm tra | `exam-taking.html` | Học sinh | 20 câu trắc nghiệm, đồng hồ đếm ngược, đánh dấu xem lại, danh sách câu, tự lưu, nộp bài | Xác nhận thoát/nộp, cảnh báo câu chưa làm, hết giờ tự nộp, bảng kết quả; chỉ chặn đóng tab khi đã tương tác và chưa nộp |
| 12 | Tiến độ học tập | `my-progress.html` | Học sinh | KPI điểm/hoàn thành/bài tập/thời gian, biểu đồ phong độ, thế mạnh chuyên đề, bảng điểm gần đây, gợi ý bước tiếp theo | Tải, rỗng, lỗi; tên lấy từ phiên đăng nhập |
| 13 | Flashcards | `flashcards.html` | Học sinh | Lọc chuyên đề, thẻ lật 3D, đã thuộc/chưa thuộc, tiến độ, quiz nhanh 5 câu; 72 thẻ thuộc 22 chuyên đề | Tải, rỗng; phím ← → Space; lưu trạng thái thẻ |
| 14 | Soạn bài giảng | `lesson-editor.html` | Giáo viên | Soạn bài giảng cũ (8 bài) và chỉnh sửa 16 bài học Giải tích 1 & 2; biểu mẫu công thức và ứng dụng có các hàng thêm/xóa; xem trước nội dung và mục lục | Kiểm tra dữ liệu bằng tiếng Việt; chỉ giáo viên phụ trách được sửa bài. Lưu qua `CLAPI.saveLesson`, hỗ trợ LocalStorage và JSON Server khi kết nối. |
| 15 | Quản lý bài tập & đề | `assignment-manager.html` | Giáo viên | 4 KPI, tab loại, tìm kiếm, lọc môn/trạng thái, sắp xếp tên, bảng, phân trang, tạo/sửa/nhân bản/lưu trữ, xuất CSV | Tải, rỗng, lỗi; kiểm tra thời gian, hạn nộp; xác nhận trước khi lưu trữ |
| 16 | Ngân hàng câu hỏi | `question-bank.html` | Giáo viên | Tìm kiếm, lọc chuyên đề/chương/loại/độ khó với lựa chọn sinh động từ dữ liệu, bảng 80 câu hỏi, tạo/sửa/nhân bản/lưu trữ | Kiểm tra nội dung, đáp án đúng, điểm; giữ nguyên các trường mở rộng (`solution`, `answer`, `hints`, `steps`, `courseId`, `lessonId`); nội dung nhiều dòng hiển thị xuống dòng; trạng thái lưu trữ |
| 17 | Chấm bài | `grading.html` | Giáo viên | Danh sách bài nộp, tab Chờ chấm/Đã chấm/Cảnh báo yếu, xem bài làm, nhập điểm, nhận xét, cảnh báo sinh viên, lưu và trả bài | Kiểm tra điểm 0–10; cập nhật badge, danh sách và bài tiếp theo |
| 18 | Thống kê lớp | `class-stats.html` | Giáo viên | KPI lớp, phổ điểm, tỷ lệ sai theo câu, danh sách sinh viên yếu, gửi cảnh báo từng bạn hoặc tất cả | Tải, lỗi; nút đổi thành Đã gửi; lưu trạng thái cảnh báo |
| 19 | Quản lý tài khoản | `admin-users.html` | Quản trị viên | Tìm kiếm, lọc vai trò/trạng thái, bảng tài khoản, duyệt/hủy, phân trang, đổi số dòng | Tải, rỗng, lỗi, thử lại; xác nhận thao tác; thanh Trạng thái mẫu chỉ để demo |
| 20 | Quản lý khóa học | `admin-courses.html` | Quản trị viên | Tìm kiếm, lọc danh mục/trạng thái, bảng khóa học, thêm/sửa/duyệt, liên kết xem | Tải, rỗng, lỗi; mã khóa duy nhất, tên tối thiểu 5 ký tự, mô tả tối thiểu 10 ký tự |
| 21 | Bảng điều khiển admin | `admin-dashboard.html` | Quản trị viên | 4 KPI, cấu hình hệ thống, bật/tắt đăng ký và bảo trì, đổi kỳ báo cáo, biểu đồ, hiệu quả khóa học, xuất CSV | Tải, lỗi, thử lại; kiểm tra email; lưu/khôi phục cấu hình; thông báo thành công |
| 22 | Hồ sơ cá nhân | `profile.html` | Đã đăng nhập | Ảnh đại diện chữ cái, thông tin vai trò/trạng thái/ngày tham gia, sửa tên/email, đổi mật khẩu | Kiểm tra email, trùng email, mật khẩu hiện tại, độ dài, xác nhận mật khẩu; cập nhật navbar |
| 23 | Cài đặt | `settings.html` | Đã đăng nhập | Giao diện Sáng/Tối, ngôn ngữ, bật/tắt thông báo email/nhắc hạn/bài nộp/tin mới, khôi phục mặc định | Lưu theo từng tài khoản; đổi giao diện ngay; tiếng Anh chỉ lưu lựa chọn demo |
| 24 | Thông báo | `notifications.html` | Đã đăng nhập | Tab Tất cả/Chưa đọc/Đã đọc, số lượng, đánh dấu từng thông báo hoặc tất cả, liên kết hành động | Lọc theo vai trò; tải, rỗng, lỗi; cập nhật chấm đỏ trên chuông |
| 25 | Không có quyền | `403.html` | Mọi vai trò | Minh họa SVG, giải thích lỗi quyền, nút về trang phù hợp | Trang tĩnh, dùng khi sai vai trò |
| 26 | Không tìm thấy | `404.html` | Mọi vai trò | Minh họa SVG, nút về trang chủ | Trang tĩnh |

Ghi chú: `lesson-view.html` chứa ba chế độ trong cùng một tệp nên được tách thành ba dòng 7–9 để dễ đối chiếu. Với hai khóa Giải tích 1 và Giải tích 2, màn hình nội dung dùng module `js/modules/modern-lesson.js` (bài học 7 phần); các khóa Giải tích 3–6 vẫn hiển thị giao diện bài học cũ. Trang `lesson-editor.html` có thêm studio sửa 16 bài học mới bên cạnh trình soạn bài giảng cũ.

## Luồng nghiệp vụ chính

### Học sinh

1. Đăng nhập bằng `demo.sv` / `123456`.
2. Vào **Học bài**, chọn Giải tích 1 (10 chặng) hoặc Giải tích 2 (6 chặng), mở một bài học 7 phần, tương tác với đồ thị/mô phỏng 2D–3D, làm bài tập tự kiểm tra, lưu bẫy vào Sổ tay lỗi sai và đánh dấu **Đã hiểu bản chất**.
3. Mở **Thư viện đồ thị** để xem 62 thẻ (lọc theo loại, cấp độ, dạng hoặc tìm kiếm), phóng to và tương tác với đồ thị 2D/3D.
4. Vào **Luyện tập**, lọc theo chuyên đề/loại bài, chọn đáp án trắc nghiệm hoặc nhập đáp án tự luận (ví dụ `0,5`, `1/2`, `π/4`), kiểm tra và xem lời giải từng bước cùng đáp án tham khảo.
5. Vào **Kiểm tra**, làm bài, đánh dấu câu, nộp bài và xem kết quả.
6. Mở **Tiến độ**, **Flashcards**, **Hồ sơ**, **Cài đặt**, **Thông báo**.

### Giáo viên

1. Đăng nhập bằng `demo.gv` / `123456`.
2. Mở khối **Bài học 7 phần · Giải tích 1 & 2** trong trang Soạn bài giảng, chọn bài, sửa thông tin/JSON và lưu (chỉ với khóa mình phụ trách); hoặc soạn bài giảng cũ, cấu hình đồ thị, lưu nháp/xuất bản.
3. Tạo bài tập/đề, lọc, sắp xếp, nhân bản hoặc lưu trữ.
4. Thêm/sửa câu hỏi trong ngân hàng; bộ lọc chuyên đề và chương tự cập nhật theo dữ liệu, các trường lời giải/gợi ý/các bước được giữ nguyên.
5. Chấm bài, nhập điểm và phản hồi.
6. Xem thống kê lớp và gửi cảnh báo cho sinh viên yếu.

### Quản trị viên

1. Đăng nhập bằng `demo.admin` / `123456`.
2. Duyệt hoặc hủy tài khoản đang chờ.
3. Thêm khóa học, duyệt khóa học đang chờ.
4. Chỉnh cấu hình hệ thống, đổi kỳ báo cáo và xuất báo cáo CSV.

## Thành phần dùng chung

- **Navbar:** logo ∫ CalculusLab, menu theo vai trò, tên và nhãn vai trò lấy từ tài khoản đăng nhập; menu tài khoản có Hồ sơ, Cài đặt, Đăng xuất; chuông thông báo cho giáo viên và quản trị viên.
- **Footer:** khẩu hiệu, liên kết khám phá, năm 2026.
- **Nút:** primary, outline, danger, ghost, small, large, block, trạng thái disabled và đang xử lý.
- **Biểu mẫu:** nhãn, gợi ý, lỗi dưới ô, `aria-invalid`, thông báo chung.
- **Bảng:** tìm kiếm, lọc, phân trang, đổi số dòng; chuyển thành thẻ có nhãn cột ở màn hình nhỏ.
- **Phản hồi:** toast, hộp thoại xác nhận, skeleton, trạng thái rỗng, trạng thái lỗi và nút thử lại.
- **Biểu đồ:** Canvas cho đồ thị động (`js/graph.js`), hai bộ vẽ tương tác `js/viz/graph2d.js` (`CLViz2D`) và `js/viz/graph3d.js` (`CLViz3D`, chiếu 3D→2D thuần Canvas, không WebGL), bộ phân tích biểu thức dùng chung `js/viz/math.js` và `js/expr.js`; cột/thanh tiến độ bằng HTML/CSS cho thống kê.
- **Bài học 7 phần:** `js/modules/modern-lesson.js` dựng hook + bảng ánh xạ, visuals (graph2d, graph3d, simulation, steps, flashcard), định nghĩa/định lý, ví dụ gập/mở, bẫy có nút lưu Sổ tay, bài tập tự kiểm tra, tổng kết và ghi chú học tập; render qua `lesson-view.html?course=1|2&chapter=N`.
- **Thư viện đồ thị:** `gallery.html` dùng cùng `CLViz2D`/`CLViz3D`/`CLGraph`; mỗi mục trong mảng `GRAPHS` có thêm `type` (12 dạng) và `level` (`basic`/`intermediate`/`advanced`), công thức LaTeX riêng qua trường `tex` (22 mục gốc vẫn dùng `formulaDisplay`); lưới sắp theo cấp độ tăng dần rồi theo loại; modal tạo mới và hủy instance khi đóng để tránh rò rỉ animation.
- **Gia sư AI & Quiz nhanh:** nút nổi ở góc dưới bên phải trên các trang học tập; gồm luồng Nhập → Kiểm tra → Xử lý → Kết quả → Giải thích → Chấp nhận/Chỉnh sửa/Từ chối → Lưu, tab Quiz nhanh 5 câu và tab Đã lưu. Không hiển thị trên `exam-taking.html`, các trang đăng nhập và trang lỗi.
- **Studio bài học:** khối `#lesson-studio` lọc theo khóa, chỉnh dữ liệu bài học và hai biểu mẫu nguồn gốc công thức/ứng dụng đời sống, xem trước và cảnh báo thay đổi chưa lưu.
- **Lưu trữ:** `localStorage` với tiền tố `calculuslab:`; khi chạy qua HTTP, `js/modules/data-source.js` đọc `db.json` (hoặc REST API qua `?api=`) rồi gộp vào LocalStorage.

## Kiểm tra responsive

Đã kiểm tra bố cục tại các chiều rộng:

- 1440 px: bố cục đầy đủ theo ảnh.
- 1024 px: sidebar và lưới co lại, bảng quản trị vẫn cuộn ngang trong khung.
- 768 px: lưới chuyển 2 cột, bộ lọc co lại, bảng quản trị chuyển dần sang dạng thẻ.
- 390 px và 375 px: menu mở bằng nút hamburger, thẻ xếp một cột, bảng chuyển thành thẻ có nhãn, nút hành động kéo đầy chiều rộng.

## Giới hạn dữ liệu demo

- Không có máy chủ, email thật hay đồng bộ nhiều người dùng.
- `db.json` được đọc khi chạy qua HTTP và gộp vào LocalStorage. Studio bài học có thể cập nhật JSON Server nếu được cấu hình; các màn hình CRUD khác lưu cục bộ.
- Gia sư AI là bộ phân tích biểu thức chạy cục bộ, chưa gọi mô hình ngôn ngữ bên ngoài.
- Bài tập tự kiểm tra trong bài học 7 phần chỉ phản hồi ngay trên trang, không tạo bài nộp/chấm điểm; bài luyện tập ở `practice.html` mới lưu vào `submissions`.
- Thanh **Trạng thái mẫu** ở `admin-users.html` là công cụ trình diễn.
- Ngôn ngữ tiếng Anh trong Cài đặt mới lưu lựa chọn, nội dung vẫn là tiếng Việt.
