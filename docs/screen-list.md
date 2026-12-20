# Danh sách màn hình CalculusLab

Tài liệu này đối chiếu từng màn hình với tệp HTML, vai trò được phép truy cập và các trạng thái/nghiệp vụ chính. Toàn bộ giao diện dùng tiếng Việt có dấu, chạy trực tiếp bằng `file://`.

## Quy ước vai trò

- **Khách:** chưa đăng nhập.
- **Học sinh:** tài khoản `demo.sv`.
- **Giáo viên:** tài khoản `demo.gv`.
- **Quản trị viên:** tài khoản `demo.admin`.
- Các trang chỉ dành cho một vai trò sẽ chuyển khách tới `pages/login.html?next=...` và chuyển sai vai trò tới `pages/403.html`.

## Danh sách màn hình

| STT | Màn hình | Tệp | Vai trò | Chức năng chính | Trạng thái và lưu ý |
| --- | --- | --- | --- | --- | --- |
| 1 | Trang chủ | `index.html` | Khách, Học sinh | Hero, 2 khóa Giải tích 1–2, 10 thẻ chương, 3 bước học, góc tự học, banner, FAQ, footer | Skeleton khi tải dữ liệu chương; trạng thái đăng nhập thay đổi nút và navbar |
| 2 | Khóa học | `pages/courses.html` | Khách, Học sinh | Sidebar Giải tích 1/2, lưới 6 khóa học, lọc theo danh mục, thẻ Kho luyện đề | Tải, rỗng, lỗi, thử lại; navbar theo vai trò |
| 3 | Thư viện đồ thị | `pages/gallery.html` | Khách, Học sinh | Tìm kiếm, lọc hàm một biến/nhiều biến, lưới canvas nhỏ, tooltip, modal phóng to, đóng bằng Esc | Tải, rỗng, lỗi; đồ thị vẽ bằng Canvas |
| 4 | Đăng nhập | `pages/login.html` | Khách | Chọn vai trò, mã/email, mật khẩu hiện/ẩn, quên mật khẩu, đăng nhập Google demo | Lỗi từng ô, lỗi chung, tài khoản chờ duyệt/đã hủy, chuyển hướng theo vai trò và `next` |
| 5 | Đăng ký | `pages/register.html` | Khách | Họ tên, email, vai trò Học sinh/Giáo viên, mật khẩu, xác nhận mật khẩu | Tạo tài khoản Chờ duyệt; kiểm tra trùng email; thông báo thành công |
| 6 | Quên mật khẩu | `pages/forgot-password.html` | Khách | Nhập email nhận hướng dẫn đặt lại mật khẩu | Kiểm tra email; phản hồi demo, không gửi email thật |
| 7 | Học bài – chọn khóa | `pages/lesson-view.html` | Học sinh | Hai thẻ Giải tích 1/2, chuyển sang lộ trình | Tải, lỗi; lưu lựa chọn trong phiên |
| 8 | Học bài – lộ trình | `pages/lesson-view.html` | Học sinh | 5 chặng bậc thang, mô tả, mở nội dung chặng | Tải, lỗi; đánh dấu chặng đã học |
| 9 | Học bài – nội dung | `pages/lesson-view.html` | Học sinh | Lý thuyết, công thức, ví dụ, đồ thị động, thanh trượt, Bài trước/Bài sau, đánh dấu đã học | Đồ thị Canvas; lưu tiến độ vào localStorage |
| 10 | Luyện tập | `pages/practice.html` | Học sinh | Câu hỏi trắc nghiệm 4 đáp án, nhập lời giải, chèn ký hiệu, kiểm tra đáp án, xem lời giải từng bước | Phản hồi đúng/sai, lời giải Next/Prev, phím ← →, lưu bài nộp, hoàn thành buổi luyện |
| 11 | Làm bài kiểm tra | `pages/exam-taking.html` | Học sinh | 20 câu trắc nghiệm, đồng hồ đếm ngược, đánh dấu xem lại, danh sách câu, tự lưu, nộp bài | Xác nhận thoát/nộp, cảnh báo câu chưa làm, hết giờ tự nộp, bảng kết quả, chặn đóng tab |
| 12 | Tiến độ học tập | `pages/my-progress.html` | Học sinh | KPI điểm/hoàn thành/bài tập/thời gian, biểu đồ phong độ, thế mạnh chuyên đề, bảng điểm gần đây, gợi ý bước tiếp theo | Tải, rỗng, lỗi; tên lấy từ phiên đăng nhập |
| 13 | Flashcards | `pages/flashcards.html` | Học sinh | Lọc chuyên đề, thẻ lật 3D, đã thuộc/chưa thuộc, tiến độ, quiz nhanh 5 câu | Tải, rỗng; phím ← → Space; lưu trạng thái thẻ |
| 14 | Soạn bài giảng | `pages/lesson-editor.html` | Giáo viên | Danh sách bài, tab trạng thái, tìm kiếm, soạn nội dung, công cụ định dạng, cấu hình đồ thị động, lưu nháp/xuất bản/đóng bài | Kiểm tra tiêu đề, khóa, chương, hàm số; tự lưu; xác nhận đóng; lưu localStorage |
| 15 | Quản lý bài tập & đề | `pages/assignment-manager.html` | Giáo viên | 4 KPI, tab loại, tìm kiếm, lọc môn/trạng thái, sắp xếp tên, bảng, phân trang, tạo/sửa/nhân bản/lưu trữ, xuất CSV | Tải, rỗng, lỗi; kiểm tra thời gian, hạn nộp; xác nhận trước khi lưu trữ |
| 16 | Ngân hàng câu hỏi | `pages/question-bank.html` | Giáo viên | Tìm kiếm, lọc chuyên đề/loại/độ khó, bảng câu hỏi, tạo/sửa/nhân bản/lưu trữ | Kiểm tra nội dung, đáp án đúng, điểm; trạng thái lưu trữ |
| 17 | Chấm bài | `pages/grading.html` | Giáo viên | Danh sách bài nộp, tab Chờ chấm/Đã chấm/Cảnh báo yếu, xem bài làm, nhập điểm, nhận xét, cảnh báo sinh viên, lưu và trả bài | Kiểm tra điểm 0–10; cập nhật badge, danh sách và bài tiếp theo |
| 18 | Thống kê lớp | `pages/class-stats.html` | Giáo viên | KPI lớp, phổ điểm, tỷ lệ sai theo câu, danh sách sinh viên yếu, gửi cảnh báo từng bạn hoặc tất cả | Tải, lỗi; nút đổi thành Đã gửi; lưu trạng thái cảnh báo |
| 19 | Quản lý tài khoản | `pages/admin-users.html` | Quản trị viên | Tìm kiếm, lọc vai trò/trạng thái, bảng tài khoản, duyệt/hủy, phân trang, đổi số dòng | Tải, rỗng, lỗi, thử lại; xác nhận thao tác; thanh Trạng thái mẫu chỉ để demo |
| 20 | Quản lý khóa học | `pages/admin-courses.html` | Quản trị viên | Tìm kiếm, lọc danh mục/trạng thái, bảng khóa học, thêm/sửa/duyệt, liên kết xem | Tải, rỗng, lỗi; mã khóa duy nhất, tên tối thiểu 5 ký tự, mô tả tối thiểu 10 ký tự |
| 21 | Bảng điều khiển admin | `pages/admin-dashboard.html` | Quản trị viên | 4 KPI, cấu hình hệ thống, bật/tắt đăng ký và bảo trì, đổi kỳ báo cáo, biểu đồ, hiệu quả khóa học, xuất CSV | Tải, lỗi, thử lại; kiểm tra email; lưu/khôi phục cấu hình; thông báo thành công |
| 22 | Hồ sơ cá nhân | `pages/profile.html` | Đã đăng nhập | Ảnh đại diện chữ cái, thông tin vai trò/trạng thái/ngày tham gia, sửa tên/email, đổi mật khẩu | Kiểm tra email, trùng email, mật khẩu hiện tại, độ dài, xác nhận mật khẩu; cập nhật navbar |
| 23 | Cài đặt | `pages/settings.html` | Đã đăng nhập | Giao diện Sáng/Tối, ngôn ngữ, bật/tắt thông báo email/nhắc hạn/bài nộp/tin mới, khôi phục mặc định | Lưu theo từng tài khoản; đổi giao diện ngay; tiếng Anh chỉ lưu lựa chọn demo |
| 24 | Thông báo | `pages/notifications.html` | Đã đăng nhập | Tab Tất cả/Chưa đọc/Đã đọc, số lượng, đánh dấu từng thông báo hoặc tất cả, liên kết hành động | Lọc theo vai trò; tải, rỗng, lỗi; cập nhật chấm đỏ trên chuông |
| 25 | Không có quyền | `pages/403.html` | Mọi vai trò | Minh họa SVG, giải thích lỗi quyền, nút về trang phù hợp | Trang tĩnh, dùng khi sai vai trò |
| 26 | Không tìm thấy | `pages/404.html` | Mọi vai trò | Minh họa SVG, nút về trang chủ | Trang tĩnh |

Ghi chú: `pages/lesson-view.html` chứa ba chế độ trong cùng một tệp nên được tách thành ba dòng 7–9 để dễ đối chiếu.

## Luồng nghiệp vụ chính

### Học sinh

1. Đăng nhập bằng `demo.sv` / `123456`.
2. Vào **Học bài**, chọn Giải tích 1, mở một chặng, xem đồ thị và đánh dấu đã học.
3. Vào **Luyện tập**, chọn đáp án, kiểm tra, xem lời giải từng bước.
4. Vào **Kiểm tra**, làm bài, đánh dấu câu, nộp bài và xem kết quả.
5. Mở **Tiến độ**, **Flashcards**, **Hồ sơ**, **Cài đặt**, **Thông báo**.

### Giáo viên

1. Đăng nhập bằng `demo.gv` / `123456`.
2. Soạn bài giảng, cấu hình đồ thị, lưu nháp hoặc xuất bản.
3. Tạo bài tập/đề, lọc, sắp xếp, nhân bản hoặc lưu trữ.
4. Thêm câu hỏi vào ngân hàng câu hỏi.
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
- **Biểu đồ:** Canvas cho đồ thị động, cột/thanh tiến độ bằng HTML/CSS cho thống kê.
- **Lưu trữ:** `localStorage` với tiền tố `calculuslab:`.

## Kiểm tra responsive

Đã kiểm tra bố cục tại các chiều rộng:

- 1440 px: bố cục đầy đủ theo ảnh.
- 1024 px: sidebar và lưới co lại, bảng quản trị vẫn cuộn ngang trong khung.
- 768 px: lưới chuyển 2 cột, bộ lọc co lại, bảng quản trị chuyển dần sang dạng thẻ.
- 390 px và 375 px: menu mở bằng nút hamburger, thẻ xếp một cột, bảng chuyển thành thẻ có nhãn, nút hành động kéo đầy chiều rộng.

## Giới hạn dữ liệu demo

- Không có máy chủ, email thật hay đồng bộ nhiều người dùng.
- `db.json` chỉ là bản dữ liệu tham khảo; ứng dụng không đọc tệp này.
- Thanh **Trạng thái mẫu** ở `pages/admin-users.html` là công cụ trình diễn.
- Ngôn ngữ tiếng Anh trong Cài đặt mới lưu lựa chọn, nội dung vẫn là tiếng Việt.
