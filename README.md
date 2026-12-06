# CalculusLab

> **Mốc 1 — Đề xuất và thiết kế.** CalculusLab là sản phẩm học phần Phát triển ứng dụng web cơ bản (CSE122), được xây dựng theo nhóm 3 sinh viên. Các màn hình và chức năng trong tài liệu là phạm vi dự kiến cho những mốc tiếp theo.

## 1. Giới thiệu

CalculusLab là hệ thống hỗ trợ giảng dạy và học tập **Giải tích 1 & 2**, hướng đến sinh viên khối kỹ thuật. Dự án tập trung giải quyết ba khó khăn thường gặp: khái niệm đạo hàm và tích phân khó hình dung qua công thức tĩnh; người học thiếu phản hồi khi tự luyện tập; và lời giải mẫu thường chưa thể hiện rõ mối liên hệ giữa các bước.

Hệ thống dự kiến kết hợp bài học ngắn, đồ thị tương tác và lời giải tự luận theo từng bước. Người học có thể quan sát đồ thị hàm số, tiếp tuyến thay đổi theo điểm khảo sát, tổng Riemann khi thay đổi số khoảng chia, luyện tập theo chủ đề và ôn tập bằng Flashcard.

## 2. Mục tiêu

- Hỗ trợ người học ôn tập kiến thức Giải tích 1 & 2 theo chương và bài học.
- Trực quan hóa các khái niệm trừu tượng như đạo hàm, tiếp tuyến và tích phân xác định.
- Khuyến khích tự học thông qua câu hỏi luyện tập, bài kiểm tra và Flashcard.
- Hỗ trợ giảng viên soạn nội dung, quản lý câu hỏi/bài tập và theo dõi kết quả.
- Cung cấp các chức năng quản lý người dùng, khóa học và dữ liệu ở mức phù hợp với đồ án môn học.

## 3. Thành viên và phân công sơ bộ

| Thành viên | Mã nhóm | Trách nhiệm chính |
| --- | --- | --- |
| Phạm Minh Đức | SV1 | Khách + Sinh viên |
| Nguyễn Minh Dương | SV2 | Giảng viên + Mock API |
| Bùi Ngọc Khánh | SV3 | Admin + Kiến trúc |

Phân công theo đầu việc, nhánh Git và hạn bàn giao được ghi tại [docs/team-assignment.md](docs/team-assignment.md). Người phụ trách chịu trách nhiệm tạo Pull Request vào `dev`; việc hỗ trợ hoặc review chéo không làm thay đổi người chịu trách nhiệm chính.

## 4. Cấu trúc dự án

```text
.
├── index.html                 # Trang chủ; hiện là khung khởi đầu của Mốc 1
├── data/
│   └── db.json                # Dữ liệu mẫu cho JSON Server
├── docs/
│   ├── project-proposal.md    # Đề xuất dự án, người dùng, luồng nghiệp vụ và dữ liệu
│   ├── screen-list.md        # Danh mục 20 màn hình
│   └── team-assignment.md    # Thẻ công việc và kế hoạch theo mốc
└── design/
    ├── figma-link.txt         # Liên kết thiết kế và danh sách wireframe
    └── mockups/               # Ảnh/mockup xuất từ công cụ thiết kế
```

Danh mục 20 màn hình là mục tiêu thiết kế/triển khai của dự án; các trang trong `pages/` sẽ được bổ sung theo kế hoạch ở Mốc 2 và Mốc 3. `index.html` hiện chỉ là trang chào tối giản để kiểm tra cấu trúc. `data/db.json` chứa các collection rỗng ban đầu, sẵn sàng nhận dữ liệu mẫu.

## 7. Liên kết và minh chứng

Các liên kết sẽ được cập nhật khi nhóm tạo sản phẩm tương ứng:

- **Figma/Canva:** xem [design/figma-link.txt](design/figma-link.txt).
- **Demo trực tuyến:** Chưa có — cập nhật URL sau khi triển khai.
- **Video OBS:** Chưa có — cập nhật URL video minh chứng sau khi ghi hình.

Khi chia sẻ thiết kế, bật quyền **Anyone with the link can view** và kiểm tra liên kết bằng cửa sổ trình duyệt riêng tư.

## 8. Tài liệu Mốc 1

- [Đề xuất dự án](docs/project-proposal.md)
- [Danh mục màn hình](docs/screen-list.md)
- [Phân công nhóm](docs/team-assignment.md)
- [Liên kết thiết kế và wireframe](design/figma-link.txt)
