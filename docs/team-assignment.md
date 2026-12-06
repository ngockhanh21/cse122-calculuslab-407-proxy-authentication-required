# Phân công nhóm — CalculusLab

Nhóm gồm ba sinh viên. Phân công dưới đây xác định người chịu trách nhiệm chính và các điểm phối hợp để tránh trùng lặp; các thay đổi dùng chung cần được thống nhất trên nhánh `dev`.

| Thành viên | Trách nhiệm chính | Trách nhiệm chéo |
| --- | --- | --- |
| **SV1 — Khách và Sinh viên** | Phụ trách `index.html`, `courses.html`, `gallery.html`, `lesson-view.html`, `practice.html`, `exam-taking.html`, `my-progress.html`, `flashcards.html`; đặc tả hành trình học và checklist Wireframe Desktop/Mobile. | Phối hợp SV2 về bài tập, đề kiểm tra, câu trả lời và hợp đồng lưu tiến độ/flashcard; phối hợp SV3 về xác thực, khóa học công khai, điều hướng và trạng thái giao diện. |
| **SV2 — Giảng viên, dữ liệu và Mock API** | Phụ trách `lesson-editor.html`, `assignment-manager.html`, `grading.html`, `class-stats.html`, `question-bank.html`; đặc tả 8 thực thể và điều phối dữ liệu/Mock API. | Phối hợp SV1 để nội dung và luồng học nhất quán; phối hợp SV3 về ranh giới quản trị khóa học/chương, schema tài khoản và tích hợp API dùng chung. |
| **SV3 — Quản trị, nền tảng và tích hợp** | Phụ trách `admin-users.html`, `admin-courses.html`, `admin-dashboard.html`; các trang dùng chung `login.html`, `register.html`, `profile.html`, `404.html`; khởi tạo cấu trúc, tài liệu và điều phối tích hợp. | Chốt quy ước cấu trúc thư mục, Design System/CSS dùng chung, quy tắc nhánh và tích hợp trên `dev`; rà soát điều hướng, thành phần dùng chung và trạng thái Loading/Empty/Success/Error cùng SV1, SV2. |

## Ranh giới phối hợp

- SV3 sở hữu thao tác quản trị và trạng thái vòng đời tài khoản/khóa học; SV2 sở hữu nội dung và quy trình giảng dạy. Hai bên thống nhất cấu trúc dữ liệu và luồng bàn giao trước khi nối màn hình.
- SV1 và SV2 thống nhất cách người học tiếp cận nội dung do SV2 chuẩn bị; SV3 hỗ trợ các trang xác thực/hồ sơ và thành phần giao diện dùng chung.
- SV1 sở hữu trải nghiệm học và dữ liệu tiến độ cá nhân; SV2 sở hữu nội dung/đánh giá và dữ liệu bài nộp/chấm. Các thuộc tính tiến độ/flashcard chưa có trong tám collection ban đầu phải được cả nhóm thống nhất trước khi triển khai.
- Design System gồm biến CSS, màu sắc, kiểu chữ, khoảng cách, nút, biểu mẫu, thẻ, bảng và thông báo trạng thái. SV3 đề xuất quy ước ban đầu; cả nhóm cùng áp dụng và rà soát.
- Tích hợp diễn ra qua Pull Request từ `feature/...` vào `dev`. Người phụ trách tính năng kiểm tra phần việc của mình; SV3 hỗ trợ xử lý xung đột và kiểm tra tính nhất quán toàn hệ thống. `main` chỉ nhận phiên bản ổn định đã thống nhất.
-Trang thai moc 1: Da hoan thanh kiem ke va dac ta.
