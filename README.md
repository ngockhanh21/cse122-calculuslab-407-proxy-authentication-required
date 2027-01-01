# CalculusLab

CalculusLab là website hỗ trợ dạy và học Toán cao cấp (Giải tích 1–2) bằng tiếng Việt. Giao diện được xây dựng theo bộ ảnh Figma của bài tập, gồm đầy đủ bốn vai trò: Khách, Học sinh, Giáo viên và Quản trị viên.

Toàn bộ lý thuyết và bài tập của Giải tích 1 và Giải tích 2 đã được biên soạn lại từ hai giáo trình Giải tích 1 và Giải tích 2 theo hướng trực quan, gắn với tình huống thực tế: **16 bài học 7 phần** (10 chặng Giải tích 1, 6 chặng Giải tích 2), **43 đồ thị/mô phỏng tương tác 2D–3D** trong bài học, **62 thẻ thư viện đồ thị** (12 dạng, 3 cấp độ), **61 câu luyện tập** và **80 câu ngân hàng câu hỏi**. Giáo viên có thể sửa trực tiếp nội dung bài học ngay trong trang web.

Website chỉ dùng HTML5, CSS thuần và JavaScript ES6 thuần. Không dùng framework, thư viện giao diện, `type="module"`, `eval()` hay bước build. Phần máy chủ dùng chung (`server.py`) là Python thuần, chỉ dùng thư viện chuẩn (không cần Node/npm).

## Cách chạy

### Nhiều máy dùng chung dữ liệu (Giáo viên đăng bài → máy Sinh viên nhận qua mạng)

1. Trên một máy được chọn làm máy chủ (có Python 3.8+), mở thư mục `calculuslab`.
2. Chạy `start-server.bat` (Windows) hoặc `python server.py`. Máy chủ in ra địa chỉ dạng `http://192.168.x.x:8787/`.
3. Trên **mọi máy** trong cùng mạng LAN, mở đúng địa chỉ đó bằng Chrome/Edge rồi đăng nhập như bình thường.

`server.py` là máy chủ thuần Python (không cần Node/npm): vừa phục vụ website, vừa cung cấp REST API tại `/api` để mọi máy đọc/ghi chung một `db.json`, vừa lưu tệp đính kèm trong `uploads/`. Sau mỗi thay đổi (đăng bài giảng, bài tập, đề kiểm tra, chấm bài, duyệt tài khoản…), máy kia tự nhận trong khoảng 1–2 giây mà không cần tải lại trang. Nếu máy Sinh viên đang gõ dở thì hiện dải nhắc **“Có nội dung mới”** để bấm cập nhật; trong phòng thi trang không tự vẽ lại.

Chi tiết cài đặt, firewall Windows, chế độ `?api=`/`?source=local`, sao lưu và giới hạn bảo mật: [docs/chay-qua-mang-lan.md](docs/chay-qua-mang-lan.md).

### Một máy, không cần máy chủ

1. Mở thư mục `calculuslab`.
2. Nhấp đúp vào `index.html` để mở bằng Chrome hoặc Edge.
3. Dùng thanh điều hướng hoặc đăng nhập bằng một trong các tài khoản bên dưới.

Khi nhấp đúp `index.html` (`file://`), ứng dụng dùng seed `js/mock-data.js` và lưu trạng thái trong `localStorage` với tiền tố `calculuslab:` của riêng máy đó; không có dữ liệu dùng chung giữa các máy.

Nếu chỉ muốn chạy web tĩnh với `db.json` (không chia sẻ giữa các máy):

```bash
python -m http.server 8080
# Mở http://127.0.0.1:8080/index.html
```

Khi chạy qua web server tĩnh thuần, `js/modules/data-source.js` tự đọc `db.json` rồi gộp dữ liệu mẫu vào `localStorage` mà không ghi đè dữ liệu người dùng đã tạo. Có thể trỏ tới máy chủ CalculusLab ở địa chỉ khác bằng `?api=http://192.168.x.x:8787/api` hoặc buộc dùng LocalStorage bằng `?source=local`.

Nếu trình duyệt chặn `localStorage` khi mở bằng `file://`, hãy dùng Chrome/Edge phiên bản mới hoặc chạy `python server.py`.

Xem [báo cáo bàn giao và nghiệm thu](docs/ban-giao.md) để biết các kịch bản đã kiểm tra và giới hạn môi trường.

### Triển khai nhiều máy qua Vercel + Supabase (tùy chọn)

Repo đã có sẵn cấu hình để đưa giao diện tĩnh lên **Vercel** và dùng **Supabase** (Postgres + Auth + RLS + Storage) làm nguồn dữ liệu dùng chung thay cho `server.py`/`db.json`:

- `vercel.json`: web tĩnh nhiều trang, header bảo mật và cache (không cần bước build).
- `supabase/schema.sql`, `supabase/storage-and-rls.sql`, `supabase/seed.sql`: bảng, RLS, Auth trigger/RPC, bucket private `calculuslab-files`, dữ liệu mẫu (idempotent). Dự án đã chạy SQL từ trước mà giáo viên không tạo/lưu được bản nháp bài tập/đề (RLS báo từ chối khi tạo mới): chạy thêm `supabase/fix-teacher-draft-policies.sql` — tệp này sửa cả policy INSERT (bỏ điều kiện `status = 'published'`) lẫn policy SELECT (kiểm tra trực tiếp `author_id`/`course_id`, không tra ngược bảng nên `INSERT ... RETURNING` của Supabase JS chạy đúng với bản nháp).
- `js/supabase-config.js`: **mặc định tắt** (`enabled: false`). Khi tắt/thiếu cấu hình, ứng dụng giữ nguyên hành vi cũ (`server.py` / `json-server` → `db.json` → `localStorage`). Khi bật, khung Gia sư AI hiện “Nguồn dữ liệu: Supabase”.

Hướng dẫn 5 bước (tạo dự án Supabase region Singapore `ap-southeast-1`, chạy SQL đúng thứ tự, tạo 3 tài khoản Auth demo, điền URL + anon/publishable key, deploy Vercel preset `Other` root `./`, checklist kiểm tra 2 thiết bị): [docs/vercel-supabase-deploy.md](docs/vercel-supabase-deploy.md).

## Tài khoản demo

| Vai trò | Mã đăng nhập | Email | Mật khẩu |
| --- | --- | --- | --- |
| Học sinh | `demo.sv` | `vana@example.com` | `123456` |
| Giáo viên | `demo.gv` | `thib@example.com` | `123456` |
| Quản trị viên | `demo.admin` | `minhan@example.com` | `123456` |

Có thể đăng nhập bằng mã tài khoản hoặc email. Tài khoản chờ duyệt và tài khoản đã hủy sẽ bị chặn đăng nhập để minh họa nghiệp vụ.

Ở chế độ Supabase, 3 tài khoản demo dùng email `demo.sv@calculuslab.edu.vn`, `demo.gv@calculuslab.edu.vn`, `demo.admin@calculuslab.edu.vn` (xem bước 3 trong [docs/vercel-supabase-deploy.md](docs/vercel-supabase-deploy.md)).

## Chương trình Giải tích 1 & 2

- **Giải tích 1 — 10 chặng, 10 bài học:** Tập hợp, ánh xạ và dãy số → Giới hạn và liên tục → Đạo hàm và vi phân → Các định lý về hàm khả vi, L'Hôpital, Taylor → Khảo sát hàm số và đường cong → Nguyên hàm → Tích phân xác định và ứng dụng → Tích phân suy rộng → Hàm nhiều biến và vi phân toàn phần → Cực trị và tối ưu hóa.
- **Giải tích 2 — 6 chặng, 6 bài học:** Đường cong, tiếp tuyến và độ cong → Tích phân bội hai → Tích phân bội ba và ứng dụng → Tích phân phụ thuộc tham số, Gamma và Beta → Tích phân đường và định lý Green → Tích phân mặt và lý thuyết trường.
- Mỗi bài học gồm 7 phần: **móc thực tế → hình tương tác (đồ thị 2D/3D, mô phỏng) → khái niệm và định lý → ví dụ mẫu → bẫy thường gặp → bài tập → tổng kết**. Bài tập có 3 dạng: trắc nghiệm, điền đáp số và suy luận từng bước, kèm gợi ý và lời giải.
- Sau hình tương tác có mục **Nguồn gốc công thức** nếu bài có công thức trọng tâm; cuối bài là **Ứng dụng đời sống** với bộ lọc lĩnh vực và liên kết luyện tập theo bài. Bộ dữ liệu có **46 mục nguồn gốc công thức** và **64 ứng dụng**. Mục lục theo dõi phần đang đọc và tiến độ; trên màn hình nhỏ, mở bằng nút **Mục lục**.
- Danh mục đang mở chỉ gồm ba nhóm môn: **Giải tích 1 (`c1`)**, **Giải tích 2 (`c2`)** và **Ôn tập Giải tích THPT (`c6`)**. Các khóa Giải tích 3–5 (Đại số tuyến tính, Xác suất thống kê, Phương trình vi phân) được **lưu trữ** (không xóa bản ghi, chương hay tiến độ) và không hiển thị trong danh mục đang mở.

## Chức năng chính

### Khách

- Xem trang chủ, khóa học, thư viện đồ thị 2D/3D và các trang giới thiệu.
- Đăng ký tài khoản mới; tài khoản mới ở trạng thái Chờ duyệt.
- Đăng nhập, khôi phục mật khẩu mô phỏng.
- Khi bấm vào khu vực yêu cầu đăng nhập, hệ thống chuyển tới `login.html?next=...`.

### Học sinh

- Học theo lộ trình 10 chặng Giải tích 1 hoặc 6 chặng Giải tích 2; mỗi bài là một bài học 7 phần từ giáo trình, có móc thực tế và mục tiêu rõ ràng.
- Tương tác trực tiếp trên đồ thị 2D/3D: kéo thanh trượt, xoay khối, chạy mô phỏng, rê chuột xem giá trị; lật thẻ ghi nhớ và xem suy luận từng bước.
- Làm bài tập ngay trong bài học (trắc nghiệm, điền đáp số có khoan dung sai số, xem từng bước), mở gợi ý/lời giải và lưu bẫy hay nhầm vào **Sổ tay lỗi sai**.
- Đánh dấu **Đã hiểu bản chất**; tiến độ và sổ tay được lưu riêng theo tài khoản.
- Luyện tập tổng hợp 61 câu: trắc nghiệm tự chấm và tự luận tự chấm theo đáp số/biểu thức (hỗ trợ dấu phẩy thập phân, phân số, π, √), hiển thị đáp án tham khảo và lời giải từng bước.
- Làm bài kiểm tra có đồng hồ, tự lưu, nộp bài và xem kết quả.
- Xem tiến độ, điểm, điểm yếu và lịch sử làm bài.
- Mở nhanh **Thư viện đồ thị** (62 thẻ đồ thị 2D/3D tương tác, lọc theo loại, cấp độ Cơ bản / Trung bình / Nâng cao và 12 dạng đồ thị) từ mục **Học tập** trên thanh điều hướng (cả menu máy tính lẫn ngăn kéo di động).
- Ôn công thức bằng 72 flashcard lật hai mặt, lọc theo 22 chuyên đề.
- Dùng **Gia sư AI** (bộ phân tích cục bộ, không cần Internet) để xem đạo hàm, tích phân xấp xỉ, giải thích từng bước và lưu kết quả; làm **Quiz nhanh** 5 câu.
- Quản lý hồ sơ, mật khẩu, giao diện và thông báo.

### Giáo viên

- Soạn bài giảng cũ (8 bài seed) với công thức, đồ thị động và xuất bản/đóng bài.
- Chỉnh sửa **16 bài học 7 phần** trong khối “Bài học 7 phần · Giải tích 1 & 2”, gồm biểu mẫu nguồn gốc công thức và ứng dụng đời sống. Xem trước nội dung đang soạn và mục lục; chỉ sửa được bài thuộc khóa học mình phụ trách.
- Quản lý bài tập, đề kiểm tra, trạng thái xuất bản và đóng đề.
- Tạo, lọc theo chuyên đề/chương/loại/độ khó, sửa, nhân bản, lưu trữ câu hỏi trong ngân hàng 80 câu; giữ nguyên các trường mở rộng như lời giải, gợi ý, các bước.
- Chấm bài tự luận, nhập điểm và phản hồi cho học sinh.
- Theo dõi thống kê lớp, tỷ lệ hoàn thành và mức độ cần hỗ trợ.

### Quản trị viên

- Duyệt hoặc hủy tài khoản học sinh, giáo viên.
- Tìm kiếm, lọc, phân trang, đổi số dòng và xuất danh sách.
- Thêm, sửa, duyệt khóa học; kiểm tra mã khóa học duy nhất.
- Xem KPI, chuyển kỳ báo cáo, theo dõi hiệu quả khóa học.
- Lưu cấu hình hệ thống và xuất báo cáo CSV.

## Các cách truyền đạt trực quan

1. **Bài học 7 phần có đồ thị tương tác:** mỗi bài mở đầu bằng câu chuyện đời thường và bảng ánh xạ toán học – đời sống, sau đó là đồ thị/mô phỏng (thanh trượt tham số, kéo xoay 3D, chạy hoạt họa Riemann, rê chuột đọc giá trị), rồi mới tới định nghĩa, định lý, ví dụ, bẫy và bài tập.
2. **Hai bộ vẽ đồ thị thuần Canvas:** `js/viz/graph2d.js` (`CLViz2D`: hàm số, tham số, cực, dãy số, tổng Riemann, diện tích, tiếp tuyến) và `js/viz/graph3d.js` (`CLViz3D`: mặt cong, mặt tham số, vật thể tròn xoay, đường cong không gian, trường vectơ) dùng phép chiếu 3D→2D, không cần WebGL hay thư viện ngoài. `js/viz/math.js` là bộ phân tích biểu thức dùng chung.
3. **Thư viện đồ thị `gallery.html`:** 62 thẻ Canvas (22 đồ thị hàm một biến, 8 đồ thị nhiều biến dạng đường đồng mức, 16 tương tác 2D: tích phân/diện tích, tổng Riemann, cực–tham số, dãy số, tiếp tuyến; 16 không gian 3D: mặt cong, mặt tham số, vật thể tròn xoay, đường cong không gian, trường vectơ), sắp xếp từ **Cơ bản → Trung bình → Nâng cao** (17 / 27 / 18 đồ thị). Lọc kết hợp theo **Loại** (Một biến / Nhiều biến / Tương tác 2D / Không gian 3D), **Cấp độ**, **Dạng** (Đa thức, Phân thức, Căn & trị tuyệt đối, Lượng giác, Mũ & logarit, Tích phân, Cực & tham số, Dãy số, Hàm nhiều biến, Mặt không gian, Đường cong 3D, Trường vectơ) và ô tìm kiếm (tên, công thức, dạng, cấp độ); mỗi thẻ có nhãn cấp độ + dạng, dòng đếm “Hiển thị X / 62 đồ thị”, trạng thái rỗng kèm nút **Xóa bộ lọc**; mở modal phóng to để kéo xoay/đổi tham số/đóng bằng Esc.
4. **Suy luận từng bước và thẻ ghi nhớ:** điều hướng Tiếp/Trước qua từng bước biến đổi, có giải thích; lật thẻ hai mặt để nhớ công thức và ví dụ.
5. **Bài tập tự kiểm tra:** trắc nghiệm, điền đáp số có khoan dung sai số, xem từng bước; lưu bẫy vào Sổ tay lỗi sai.
6. **Quiz nhanh:** 5 câu trắc nghiệm ngẫu nhiên, phản hồi đúng/sai kèm giải thích, lưu lịch sử làm bài.
7. **Gia sư AI CalculusLab:** nút nổi ở góc dưới bên phải (trừ màn hình làm bài kiểm tra và các trang đăng nhập/lỗi). Hỗ trợ đạo hàm, tích phân xác định xấp xỉ và hỏi khái niệm; đi theo luồng Nhập → Kiểm tra → Xử lý → Kết quả → Giải thích → Chấp nhận/Chỉnh sửa/Từ chối → Lưu. Đây là bộ phân tích biểu thức chạy cục bộ bằng JavaScript thuần, không gọi dịch vụ AI bên ngoài.

## Trạng thái mẫu

Thanh **“Trạng thái mẫu: Dữ liệu | Đang xử lý | Trống | Lỗi tải”** ở cuối trang `admin-users.html` là **chức năng demo**, không phải nghiệp vụ thật. Nó dùng để trình diễn nhanh các trạng thái tải, rỗng và lỗi của bảng tài khoản. Trạng thái này chỉ thay đổi cách hiển thị trong phiên hiện tại và không xóa dữ liệu đã lưu.

Các danh sách chính khác cũng có trạng thái tải, rỗng, lỗi và thông báo thành công. Lỗi mạng mô phỏng có thể bật bằng khóa `calculuslab:demo-fail` trong `localStorage` nếu cần trình diễn.

## Cấu trúc thư mục

```text
calculuslab/
├── assets/
│   └── favicon.svg
├── css/
│   ├── base.css
│   ├── components.css
│   ├── layout.css
│   ├── lesson-toc.css
│   └── responsive.css
├── docs/
│   ├── ban-giao.md
│   ├── chay-qua-mang-lan.md
│   ├── data-schema.md
│   └── screen-list.md
├── js/
│   ├── modules/
│   │   ├── data-source.js
│   │   ├── mini-quiz.js
│   │   ├── modern-lesson.js
│   │   └── tutor.js
│   ├── viz/
│   │   ├── graph2d.js
│   │   ├── graph3d.js
│   │   └── math.js
│   ├── admin.js
│   ├── api.js
│   ├── auth.js
│   ├── exam.js
│   ├── expr.js
│   ├── flashcards.js
│   ├── grading.js
│   ├── graph.js
│   ├── lesson-toc.js
│   ├── main.js
│   ├── mock-data.js
│   ├── nav.js
│   ├── stats.js
│   ├── steps.js
│   ├── store.js
│   ├── ui.js
│   └── validate.js
├── # Trang chung & Xác thực
├── index.html
├── courses.html
├── gallery.html
├── login.html
├── register.html
├── forgot-password.html
├── profile.html
├── settings.html
├── notifications.html
├── 403.html
├── 404.html
├── # Học tập (Học sinh)
├── lesson-view.html
├── practice.html
├── exam-taking.html
├── my-progress.html
├── flashcards.html
├── # Giảng dạy (Giáo viên)
├── lesson-editor.html
├── assignment-manager.html
├── question-bank.html
├── grading.html
├── class-stats.html
├── # Quản trị (Admin)
├── admin-dashboard.html
├── admin-users.html
├── admin-courses.html
├── # Dữ liệu, Server & Tài liệu
├── data-schema.md
├── db.json
├── server.py
├── start-server.bat
└── README.md
```

## Dữ liệu và localStorage

Các khóa chính:

- `calculuslab:session`: phiên đăng nhập hiện tại.
- `calculuslab:accounts`: tài khoản và trạng thái duyệt.
- `calculuslab:courses`: khóa học, danh sách giảng viên phụ trách và trạng thái xuất bản.
- `calculuslab:chapters`: 36 chương (10 chặng Giải tích 1, 6 chặng Giải tích 2, 20 chặng của 4 khóa còn lại) kèm `lessonId` liên kết bài học.
- `calculuslab:lessons`: 16 bài học 7 phần (10 bài Giải tích 1, 6 bài Giải tích 2) với lý thuyết, visuals, ví dụ, bẫy, bài tập, tổng kết; giáo viên sửa được qua `lesson-editor.html`.
- `calculuslab:practiceQuestions`: 61 câu luyện tập (45 trắc nghiệm, 16 tự luận có đáp án/biểu thức và khoan dung sai số).
- `calculuslab:exams`: bộ đề kiểm tra (`exams[]`) với vòng đời draft → published → cancelled.
- `calculuslab:assignments`: bài tập, đề kiểm tra và liên kết `examId`.
- `calculuslab:submissions`: bài luyện tập do học sinh nộp.
- `calculuslab:grading-submissions`: bản sao bài tự luận dùng cho màn chấm điểm.
- `calculuslab:lectures`, `calculuslab:questionBank`: 8 bài giảng cũ và ngân hàng 80 câu hỏi.
- `calculuslab:flashcards`: 72 thẻ công thức.
- `calculuslab:notifications`: thông báo và trạng thái đã đọc.
- `calculuslab:systemConfig`: cấu hình hệ thống của quản trị viên.
- `calculuslab:settings-<userId>`: giao diện, ngôn ngữ và tùy chọn thông báo.
- `calculuslab:exam-state:<examId>`: bài kiểm tra đang làm, tự lưu.
- `calculuslab:lesson-progress:<userId>`: các chặng học sinh đã đánh dấu “Đã hiểu bản chất”.
- `calculuslab:mistake-notebook:<userId>`: Sổ tay lỗi sai — các bẫy học sinh lưu từ bài học, dùng chung với trang Luyện tập.
- `calculuslab:quizAttempts`: lịch sử làm Quiz nhanh (tối đa 50 lần).
- `calculuslab:aiTutorSessions`: các kết quả Gia sư AI đã chấp nhận và lưu (tối đa 50 mục).
- `calculuslab:data-source-meta`, `calculuslab:api-base`: trạng thái kết nối và địa chỉ REST API tùy chọn.
- `calculuslab:remote-account-ids`: danh sách id tài khoản từng có trên máy chủ dùng chung (để tài khoản bị xóa trên máy chủ không “sống lại” từ bản cục bộ); tài khoản chỉ tạo cục bộ khi chưa nối máy chủ vẫn được giữ.
- `calculuslab:notification-read-<userId>`: danh sách id thông báo đã đọc trên máy này (dùng cho thông báo broadcast; thông báo gửi riêng cho tài khoản còn được ghi `read: true` lên máy chủ).
- Các khóa tiến độ luyện tập, flashcard đã thuộc và kết quả kiểm tra được tạo khi sử dụng.

Có thể xóa dữ liệu thử nghiệm bằng cách xóa các khóa bắt đầu bằng `calculuslab:` trong DevTools hoặc dùng nút đăng xuất rồi xóa dữ liệu trang.

## db.json

`db.json` là **bộ dữ liệu mẫu chuẩn (canonical)** của bài, gồm 16 khóa gốc: 8 collection chính theo đặc tả (`accounts`, `courses`, `chapters`, `lectures`, `assignments`, `exams`, `submissions`, `questionBank`) cùng `lessons` và các khối bổ trợ (`practiceQuestions`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts`). Số lượng hiện tại: 36 chương, 16 bài học, 61 câu luyện tập, 80 câu ngân hàng, 72 flashcard. Tệp được đồng bộ cùng cấu trúc và cùng giá trị với `js/mock-data.js`; khi sửa dữ liệu mẫu cần cập nhật cả hai.

Cách hoạt động của lớp dữ liệu (`js/main.js` + `js/modules/data-source.js` + `js/api.js` + `js/store.js`):

- **Chạy qua `server.py` (`http://<IP>:8787/`):** tự nhận diện máy chủ CalculusLab, chuyển sang chế độ `server`; mọi collection lấy từ `/api/db`, mọi thao tác ghi đi qua `/api/<collection>[/<id>]` trước rồi mới cập nhật `localStorage`, tệp đính kèm tải lên `/api/files`. Vòng polling 2 giây gọi `/api/meta` để phát hiện thay đổi từ máy khác; nếu ghi lỗi (mất mạng) thì báo lỗi và không lưu cục bộ giả. Xem [docs/chay-qua-mang-lan.md](docs/chay-qua-mang-lan.md).
- **Chạy bằng `file://`:** đọc seed `window.CL_DATA` trong `js/mock-data.js`, ghi trạng thái vào `localStorage` (`calculuslab:`); không gọi mạng.
- **Chạy qua web server tĩnh thuần:** tự `GET db.json`; sau khi kiểm tra cấu trúc, gộp các bản ghi mẫu còn thiếu vào `localStorage` mà không ghi đè dữ liệu người dùng đã tạo. Trạng thái nguồn nằm ở `<html data-cl-source="server|db.json|local">` và trong `CLModules.dataSource.status()`.
- **Trỏ tới máy chủ ở địa chỉ khác:** thêm `?api=http://<IP>:8787/api` (hoặc khóa `calculuslab:api-base`, hoặc JSON Server tương thích). Nếu API lỗi, tự quay về `db.json` rồi LocalStorage.
- **CRUD:** ở chế độ `server`, mọi màn hình (bài giảng, bài tập, đề, bài nộp, chấm điểm, ngân hàng câu hỏi, hồ sơ, duyệt tài khoản, cấu hình hệ thống, thông báo, bài học…) đều ghi qua `CLAPI.writeRecord`/`updateSystemConfig`/`saveLesson` lên máy chủ dùng chung. Ở chế độ cục bộ, các thao tác này chỉ lưu trong trình duyệt.

Ví dụ chạy JSON Server để xem dữ liệu thô:

```bash
npx json-server db.json --port 3000
# Mở http://127.0.0.1:8080/index.html?api=http://127.0.0.1:3000
```

## Phần đã làm

- Đủ 24 trang HTML, gồm 17 màn hình theo ảnh và các màn hình dùng chung.
- Đầy đủ bốn vai trò, phân quyền và chuyển hướng khi chưa đăng nhập hoặc sai vai trò.
- Khóa học lưu `instructorIds`; thao tác soạn bài giảng, quản lý đề và chấm bài được kiểm tra ở `CLAPI` và trả lỗi 403 nếu giáo viên không phụ trách môn.
- Đề kiểm tra tách thành `exams[]` với vòng đời `draft → published → cancelled`; giáo viên có thể tạo mới, xuất bản hoặc hủy đề ngay trên trang quản lý.
- Đáp án đúng (`correctIndex`) không được trả về cho học sinh; việc so sánh đáp án thực hiện bên trong `CLAPI`.
- Bài nộp và học liệu có trường vòng đời (`closedAt`, `archivedAt`, `disabledAt`, `disabledReason`, `gradedAt`) dùng chuỗi ISO 8601 UTC.
- Luồng học sinh, giáo viên và quản trị viên chạy được từ đầu đến cuối với dữ liệu mẫu.
- Tìm kiếm, lọc, phân trang, đổi số dòng, sắp xếp ở các bảng chính.
- Biểu mẫu có kiểm tra hợp lệ, thông báo lỗi tiếng Việt và trạng thái đang xử lý.
- Trạng thái tải, rỗng, lỗi, thành công, vô hiệu hóa cho các danh sách và biểu mẫu chính.
- Responsive tại 1440, 1024, 768, 390 và 375 px.
- Giao diện sáng/tối, lưu tùy chọn theo tài khoản.
- Sáu cơ chế trực quan: đồ thị/mô phỏng 2D–3D, lời giải từng bước, flashcard, bài tập tự kiểm tra, quiz nhanh và Gia sư AI cục bộ.
- Lớp khởi động `js/main.js` và các module trong `js/modules/` (nguồn dữ liệu, quiz nhanh, gia sư AI, bài học 7 phần), hỗ trợ `file://`, HTTP + `db.json`, JSON Server/REST và máy chủ dùng chung.
- **Máy chủ dùng chung `server.py`** (Python thuần, không cần Node/npm): phục vụ website, REST API `/api` trên một `db.json`, lưu tệp đính kèm `/api/files`, ghi atomic, có `rev` và `db.backup.json`. Giáo viên đăng bài giảng/bài tập/đề ở máy này thì máy Sinh viên tự nhận sau ~1–2 giây (polling 2 giây, không cần F5); dải nhắc “Có nội dung mới” khi đang gõ dở; phòng thi không tự vẽ lại. Hướng dẫn: [docs/chay-qua-mang-lan.md](docs/chay-qua-mang-lan.md).
- **Lớp học thống nhất**: `class-lectures.html`, `practice.html`, `exam-taking.html` (Sinh viên) và `lesson-editor.html`, `assignment-manager.html`, `exam-manager.html`, `grading.html`, `teacher-dashboard.html`, `class-stats.html` (Giáo viên), `admin-users.html`, `admin-courses.html`, `admin-dashboard.html` (Quản trị viên) cùng `profile.html`, `question-bank.html`, `lesson-view.html`, `settings.html`, `notifications.html` ghi dữ liệu qua API dùng chung; thống kê Giáo viên/Quản trị dùng số liệu thực và biểu đồ SVG.
- 16 bài học 7 phần được biên soạn mới từ giáo trình Giải tích 1 & 2, mỗi bài có 2–4 hình trực quan (tổng 50 khối visual, trong đó 43 đồ thị/mô phỏng tương tác 2D–3D), 6–7 bài tập tự kiểm tra, kèm ví dụ, bẫy và tổng kết; giáo viên sửa trực tiếp qua studio trong `lesson-editor.html`.
- Thư viện 62 thẻ đồ thị 2D/3D (12 dạng, 3 cấp độ), luyện tập 61 câu có tự chấm phần tự luận (biểu thức số học, phân số, π, √, khoan dung sai số), ngân hàng câu hỏi 80 câu với bộ lọc động theo chuyên đề/chương; giữ nguyên nội dung 4 khóa Giải tích 3–6.
- Không dùng framework, ảnh watermark hay `eval()`; các đoạn mã mới chỉ thêm chú thích ngắn ở những chỗ xử lý đồng bộ dễ nhầm.

## Phần chưa làm và giới hạn

- **Máy chủ dùng chung là máy chủ mô phỏng phục vụ đồ án, không có bảo mật thật:** không xác thực/ủy quyền phía máy chủ (ai vào được cổng 8787 cũng gọi được `/api` để đọc/ghi/xóa), `/api/db` trả toàn bộ dữ liệu kể cả bản nháp (việc “ẩn nháp” chỉ đúng ở giao diện), mật khẩu lưu dạng rõ trong `db.json`, không HTTPS, CORS mở `*`. Chỉ dùng trong mạng LAN tin cậy, không mở ra Internet.
- Đồng bộ giữa các máy là **gần thời gian thực bằng polling 2 giây** (nhận sau ~1–2 giây), không phải WebSocket; chưa có xử lý xung đột nhiều máy sửa cùng một bản ghi đồng thời (bản ghi ghi sau thắng). Gửi email vẫn chỉ mô phỏng.
- Nếu không chạy qua `server.py` (mở `file://`, web server tĩnh thuần hoặc `?source=local`), dữ liệu vẫn nằm riêng trong `localStorage` từng máy như trước; khi đó không có đồng bộ giữa các máy.
- Tùy chọn ngôn ngữ tiếng Anh đã lưu được lựa chọn nhưng nội dung demo vẫn hiển thị tiếng Việt.
- Đánh dấu “đã đọc” chỉ đồng bộ lên máy chủ với thông báo gửi riêng cho từng tài khoản; thông báo phát cho cả vai trò (broadcast) được đánh dấu đã đọc riêng trên từng máy.
- Máy chủ chưa được kiểm thử với hàng chục kết nối đồng thời, chưa có giới hạn tần suất hay nhật ký luân chuyển; sao lưu `db.backup.json` chỉ tạo một lần lúc khởi động đầu và không tự sao lưu định kỳ.
- Gia sư AI là bộ phân tích biểu thức và giải thích theo luật, chạy hoàn toàn trong trình duyệt; chưa kết nối mô hình ngôn ngữ hay dịch vụ AI bên ngoài.
- Nội dung bài học, câu hỏi và thống kê là dữ liệu mẫu phục vụ trình diễn; bài tập trong bài học tự kiểm tra ngay trên trang, không tạo bài nộp/bản ghi chấm điểm (bài luyện tập tổng hợp mới lưu vào `submissions`).
- Giáo viên sửa bài học qua các khối JSON có kiểm tra cấu trúc; chưa có trình soạn kéo-thả cho từng phần tử của mảng visuals/exercises.

## Kiểm tra nhanh

1. Mở `index.html`, vào **Đăng nhập**, chọn vai trò **Quản trị viên** và dùng `demo.admin` / `123456`.
2. Vào **Quản lý tài khoản**, thử tìm kiếm, duyệt một tài khoản đang chờ và chuyển các trạng thái mẫu.
3. Vào **Quản lý khóa học** để thêm khóa mới, sau đó mở **Bảng điều khiển admin** để đổi kỳ báo cáo, lưu cấu hình và xuất CSV.
4. Đăng xuất, đăng nhập **Học sinh** bằng `demo.sv` / `123456`, mở **Học bài → Giải tích 1 → Chặng 07**, kéo tham số/bấm Chạy mô phỏng, làm bài tập tự kiểm tra và thử **Luyện tập** với một câu tự luận (ví dụ nhập `0,5`).
5. Đăng nhập **Giáo viên** bằng `demo.gv` / `123456`, mở **Soạn bài giảng**, cuộn tới khối **Bài học 7 phần · Giải tích 1 & 2**, sửa thử tiêu đề rồi lưu.
6. Muốn thử đồng bộ nhiều máy: chạy `start-server.bat` (hoặc `python server.py`) trên máy chủ, mở `http://<IP>:8787/` trên hai máy, đăng nhập Giáo viên ở máy này và Sinh viên ở máy kia, rồi đăng một bài giảng — máy Sinh viên nhận sau khoảng 1–2 giây mà không cần tải lại trang.

Danh sách chi tiết từng màn hình nằm trong [docs/screen-list.md](docs/screen-list.md); lược đồ dữ liệu chi tiết ở [data-schema.md](data-schema.md) và [docs/data-schema.md](docs/data-schema.md).
