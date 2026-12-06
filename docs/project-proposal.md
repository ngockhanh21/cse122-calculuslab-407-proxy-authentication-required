# CalculusLab — Đặc tả nghiệp vụ và dữ liệu Mốc 1

## 1. Vai trò Giảng viên (SV2)

Giảng viên quản lý nội dung và hoạt động học tập trong các khóa học mình được phân công. Giảng viên có thể soạn bài giảng, gắn đồ thị minh họa, xây dựng ngân hàng câu hỏi, tạo bài tập/đề kiểm tra, xem bài nộp, chấm điểm và phản hồi, đồng thời xem thống kê tổng hợp của lớp. Giảng viên chỉ thao tác với khóa học/lớp được phân quyền; không tự cấp quyền hệ thống hoặc quản trị tài khoản toàn cục.

### Phạm vi nghiệp vụ

- **Soạn nội dung:** Tạo/cập nhật khóa học thuộc phạm vi được giao, chương và bài giảng; sắp xếp chương; lưu nháp trước khi công bố; đóng bài giảng khi không còn nhận truy cập mới.
- **Đánh giá:** Soạn câu hỏi dùng lại từ ngân hàng; tạo bài tập và đề kiểm tra từ các câu hỏi; đặt thời gian, điểm và quy tắc làm bài; đóng bài tập hoặc hủy đề kiểm tra theo vòng đời tương ứng.
- **Chấm và phản hồi:** Xem bài nộp thuộc lớp được giao, ghi điểm và nhận xét; không sửa câu trả lời gốc của sinh viên. Vô hiệu hóa bài nộp sai/hỏng phải giữ bản ghi và lý do.
- **Theo dõi lớp:** Xem số liệu tổng hợp về tiến độ, kết quả và độ khó câu hỏi; dữ liệu thống kê không thay thế quyền xem từng bài nộp.
- **Phân quyền:** Tài khoản giảng viên xác thực qua hệ thống người dùng chung. `instructorIds` trên khóa học là nguồn tham chiếu phạm vi; mọi thao tác đọc/ghi phải kiểm tra quyền ở tầng dữ liệu/API, không chỉ ẩn nút trên giao diện.

## 2. Ma trận thực thể và quy tắc CRUD

Trong ma trận, **C/R/U** lần lượt là tạo, đọc, cập nhật; thao tác cuối là chuyển trạng thái nghiệp vụ, không phải xóa cứng. SV2 thao tác trong phạm vi khóa học được phân công. SV3 quản trị danh mục và quyền toàn hệ thống; khi quản lý cùng thực thể khóa học/chương, hai vai trò dùng chung bản ghi và phải tôn trọng cùng quy tắc trạng thái.

| Thực thể | Giảng viên được phép | Quy tắc vòng đời / ràng buộc |
| --- | --- | --- |
| **Khóa học (`Course`)** | C / R / U / Lưu trữ | Tạo khóa học trong phạm vi được phép; cập nhật thông tin và giảng viên phụ trách. Lưu trữ bằng `status: "archived"` và `archivedAt`; không xóa cứng, không nhận thêm nội dung/đăng ký mới sau khi lưu trữ. |
| **Chương (`Chapter`)** | C / R / U / Hủy | Thuộc đúng một khóa học. Hủy bằng `status: "cancelled"` và `cancelledAt`; giữ lại bài giảng/bài làm tham chiếu để bảo toàn lịch sử. |
| **Bài giảng (`Lesson`)** | C / R / U / Đóng | Thuộc một chương. Đóng bằng `status: "closed"` và `closedAt`; vẫn đọc được theo quyền và không tiếp nhận chỉnh sửa/công bố mới cho tới khi được mở lại theo chính sách. |
| **Bài tập (`Assignment`)** | C / R / U / Đóng | Thuộc khóa học và chương; chỉ đóng sau khi hết hạn hoặc giảng viên chủ động chốt. Đóng bằng `status: "closed"` và `closedAt`; giữ nguyên bài nộp và điểm đã có. |
| **Đề kiểm tra (`Exam`)** | C / R / U / Hủy | Thuộc khóa học và chương; hủy bằng `status: "cancelled"` và `cancelledAt`. Không xóa kết quả đã phát sinh; việc hủy phải thông báo cho người học. |
| **Câu hỏi (`Question`)** | C / R / U / Lưu trữ | Câu hỏi đã được tham chiếu bởi bài tập/đề kiểm tra không bị xóa cứng. Lưu trữ bằng `status: "archived"`; câu hỏi lưu trữ không được thêm vào đánh giá mới. |
| **Bài nộp (`Submission`)** | C / R / U / Vô hiệu hóa | Sinh viên tạo bài nộp; giảng viên đọc và cập nhật điểm/phản hồi, không sửa câu trả lời gốc. Vô hiệu hóa bằng `status: "disabled"` và `disabledAt`, bắt buộc lưu `disabledReason`; vẫn giữ lịch sử chấm. |
| **Sinh viên (`Student`)** | C / R / U / Vô hiệu hóa | Chỉ quản lý liên kết lớp/thông tin học vụ thuộc phạm vi được giao; không sửa thông tin xác thực. Vô hiệu hóa bằng `status: "disabled"` và `disabledAt`; giữ nguyên bài nộp và lịch sử học tập. |

### Quy tắc trạng thái chung

- Giá trị thời gian dùng ISO 8601 UTC, ví dụ `2026-12-06T06:00:00.000Z`; ngày kết thúc không được sớm hơn ngày bắt đầu.
- `id` là chuỗi định danh duy nhất; tham chiếu dùng đúng `id` của bản ghi liên quan. Các trường thời gian chưa phát sinh dùng `null`, không dùng chuỗi rỗng hoặc bỏ trường tùy tiện.
- Trạng thái chỉ nhận các giá trị đã liệt kê trong lược đồ. Chuyển trạng thái phải cập nhật trường thời gian tương ứng; không xóa bản ghi để biểu diễn hủy/đóng/lưu trữ/vô hiệu hóa.
- Không để lộ `answerKey` trong dữ liệu/API dành cho sinh viên. Thống kê lớp chỉ trả số liệu tổng hợp nếu người xem không có quyền xem bài làm cá nhân.

## 3. Lược đồ JSON dùng chung

> Nằm trong db.json  

## 4. Quan hệ và hợp đồng dữ liệu/Mock API

- `Course` → nhiều `Chapter`; `Chapter` → nhiều `Lesson`, `Assignment`, `Exam`; `Assignment`/`Exam` tham chiếu nhiều `Question`; `Submission` tham chiếu một `Assignment` hoặc một `Exam` và một `Student`; `Student` ghi danh nhiều `Course`.
- Trước khi lưu quan hệ, kiểm tra bản ghi được tham chiếu tồn tại, cùng phạm vi khóa học và chưa ở trạng thái không cho phép (archived/cancelled/closed/disabled tương ứng).
- `db.json` là dữ liệu mẫu theo đúng tám collection trên. Đọc/ghi qua lớp API dùng chung (`js/api.js`); trang không tự sửa trực tiếp dữ liệu seed.
- Mock API cần có giao diện hàm nhất quán theo thực thể, trả Promise cho thao tác bất đồng bộ, kiểm tra quyền/phạm vi và ràng buộc dữ liệu; lỗi phải được trả rõ để giao diện hiển thị Error/Thử lại, không trả dữ liệu giả như thành công.
- `db.json` tĩnh không tự hỗ trợ ghi bền vững qua HTTP. Trước khi triển khai ghi dữ liệu, cả nhóm thống nhất cơ chế mock persistence (ví dụ bộ nhớ phiên hoặc localStorage) và giữ cùng hợp đồng thuộc tính/trạng thái; không coi thay đổi trong bộ nhớ là đã lưu bền vững.

## 5. Đặc tả nghiệp vụ và hành trình người dùng — Khách và Sinh viên (SV1)

### Vai trò Khách

Khách là người chưa đăng nhập. Khách được đọc thông tin công khai để hiểu CalculusLab, khám phá khóa học Giải tích 1–2 và thử các đồ thị mẫu; không được truy cập bài học đầy đủ, bài kiểm tra, điểm hay dữ liệu cá nhân. Mọi CTA cần nêu rõ nội dung nào cần đăng nhập/đăng ký, không làm mất trang đang xem.

**Hành trình Khách:** vào Trang chủ → xem giới thiệu bốn công cụ học → duyệt Danh sách khóa học hoặc Gallery đồ thị → mở nội dung giới thiệu công khai → chọn Đăng ký/Đăng nhập để tiếp tục. Từ khóa học đã đăng nhập có thể tiếp tục đến trang bài học tương ứng.

**Quyền dữ liệu:** chỉ `R` (đọc) các khóa học, nội dung và đồ thị được công khai; không `C/U` nội dung học thuật, không xóa dữ liệu. Khách có thể thay đổi bộ lọc hoặc tham số đồ thị trong phiên xem, nhưng các thay đổi đó không cập nhật dữ liệu nguồn. Tạo tài khoản là luồng riêng do hệ thống xử lý, không cấp quyền sửa hồ sơ/tài khoản từ các trang khách.

### Vai trò Sinh viên

Sinh viên đã đăng nhập xem nội dung khóa học đã ghi danh, học bài có trực quan hóa, luyện bài theo từng bước, làm đề kiểm tra trong thời gian quy định, xem tiến độ/điểm của chính mình và ôn thẻ công thức. Sinh viên không được sửa bài giảng, đáp án chuẩn, điểm đã chấm hoặc dữ liệu của người học khác.

**Hành trình Sinh viên:** đăng nhập → chọn khóa học/tiếp tục bài đang học → học bài và tương tác với đồ thị → luyện câu hỏi, nhận gợi ý từng bước → làm đề kiểm tra khi đến thời gian mở → xem điểm/tiến độ cá nhân → ôn các thẻ công thức còn yếu → quay lại nội dung phù hợp.

**Quyền dữ liệu:** `R` nội dung đã công bố và dữ liệu cá nhân; `C/R/U` câu trả lời/bài nộp của chính mình trong thời gian còn mở; không xóa cứng bài nộp. Sau khi nộp/hết giờ, câu trả lời bị khóa theo quy định của đánh giá. Sinh viên không thể cập nhật điểm, phản hồi giảng viên, `answerKey` hoặc dữ liệu sinh viên khác. Thẻ công thức nguồn là chỉ đọc; tiến độ ôn thẻ là dữ liệu cá nhân.

> **Ranh giới dữ liệu cần chốt trước khi lập trình:** tám collection trong `db.json` hiện mô tả nghiệp vụ Giảng viên. Lịch sử hoàn thành bài, trạng thái ôn flashcard và tiến độ theo bước của Sinh viên chưa là thuộc tính chuẩn trong tám thực thể đó. SV1 đề xuất; SV2/SV3 thống nhất bổ sung hợp đồng lưu trữ/API riêng trước khi triển khai, không tự ghi các trường tùy ý vào bản ghi bài giảng hoặc điểm.

### Giải quyết bốn vấn đề học Giải tích 1–2

1. **Khó hình dung giới hạn, đạo hàm và tích phân:** đồ thị tương tác cho phép phóng to/thu nhỏ, dịch chuyển miền quan sát, thay đổi tham số; minh họa giới hạn tiến tới điểm, tiếp tuyến/hệ số góc của đạo hàm và diện tích tích lũy của tích phân. Luôn kèm công thức, nhãn trục và mô tả thay thế để người học không phụ thuộc riêng vào hình ảnh.
2. **Khó tự tìm lỗi khi giải:** chế độ luyện tập chia lời giải thành các bước nhỏ, đưa gợi ý tăng dần và phản hồi cho từng bước. Chỉ mở lời giải hoàn chỉnh sau khi người học đã thử hoặc chọn xem lời giải; lưu câu trả lời của sinh viên, không ghi đè đáp án gốc.
3. **Khó nhớ công thức và từ khóa:** flashcard tách mặt gợi nhớ (tên/điều kiện/câu hỏi) khỏi mặt trả lời (công thức, giải thích, ví dụ ngắn). Sinh viên tự đánh giá mức nhớ sau mỗi thẻ; hệ thống ưu tiên ôn lại nội dung chưa nhớ và giữ trạng thái ôn riêng theo người dùng.
4. **Khó nhận biết tiến độ:** trang cá nhân tổng hợp bài đã học, bài tập/đề đã nộp, điểm đã công bố và tình trạng ôn flashcard; bộ lọc theo khóa/chương giúp xác định nội dung cần quay lại. Chỉ hiển thị dữ liệu của chính sinh viên, giải thích rõ khi chưa có dữ liệu và không suy diễn điểm từ hoạt động chưa chấm.

## 6. Đặc tả nghiệp vụ và hành trình người dùng — Quản trị viên và trang dùng chung (SV3)

### Vai trò Quản trị viên

Quản trị viên chịu trách nhiệm vận hành CalculusLab ở cấp hệ thống: quản lý tài khoản/vai trò, duy trì danh mục khóa học/chương toàn cục, theo dõi tình trạng hoạt động qua dashboard và phối hợp tích hợp. Quản trị viên không thay giảng viên soạn nội dung bài giảng, câu hỏi hay chấm bài; các nội dung học thuật vẫn thuộc luồng SV2. Tài khoản và quyền phải được kiểm tra ở tầng API/dữ liệu, không chỉ ẩn thao tác trên giao diện.

#### Phạm vi nghiệp vụ và quyền

- **Tài khoản:** `C/R/U` tài khoản và vai trò; vô hiệu hóa/kích hoạt lại bằng trạng thái, không xóa cứng. Không xem/lưu mật khẩu người dùng dạng rõ. Đăng ký công khai chỉ tạo tài khoản người học thông thường; không cho phép tự chọn vai trò Giảng viên/Quản trị viên.
- **Danh mục khóa học/chương:** `C/R/U` trên phạm vi toàn hệ thống; lưu trữ khóa học và hủy chương theo quy tắc trạng thái ở ma trận thực thể. Có thể phân công giảng viên bằng `instructorIds`. SV2 vẫn quản lý nội dung học thuật trong khóa học được giao; hai vai trò cập nhật cùng bản ghi `Course`/`Chapter`, không tạo bản sao riêng.
- **Dashboard:** chỉ `R` số liệu tổng hợp và hoạt động hệ thống; thao tác trên thẻ/chỉ số chỉ điều hướng đến màn hình có quyền, không sửa dữ liệu trực tiếp từ biểu đồ.
- **Phân quyền:** chỉ Quản trị viên truy cập các màn hình `admin-*`; người dùng khác chỉ truy cập dữ liệu theo vai trò và quyền của chính mình. Mọi thay đổi trạng thái quan trọng cần thể hiện kết quả rõ ràng và giữ lịch sử bản ghi.

**Hành trình Quản trị viên:** đăng nhập → được đưa tới Dashboard theo vai trò → kiểm tra số liệu/cảnh báo → mở Quản lý tài khoản để tìm tài khoản, cập nhật vai trò hoặc vô hiệu hóa/kích hoạt → mở Quản lý khóa học/chương để tạo/cập nhật/lưu trữ/hủy đúng trạng thái → quay lại dashboard để kiểm tra kết quả. Từ chối truy cập trái quyền và không làm lộ dữ liệu quản trị trong phản hồi lỗi.

### Các luồng dùng chung

- **Đăng nhập:** người dùng gửi thông tin xác thực → hệ thống kiểm tra → tạo phiên đăng nhập → điều hướng theo vai trò tới khu vực phù hợp. Lỗi xác thực không tiết lộ tài khoản có tồn tại hay không; có thể thử lại mà không mất dữ liệu nhập phù hợp.
- **Đăng ký:** khách tạo tài khoản người học bằng thông tin bắt buộc → hệ thống kiểm tra dữ liệu/trùng email → tạo tài khoản với quyền mặc định Người học → thông báo kết quả và hướng dẫn đăng nhập. Không cho phép nâng quyền từ biểu mẫu này.
- **Hồ sơ cá nhân:** người dùng đã đăng nhập chỉ đọc/cập nhật hồ sơ của chính mình; vai trò và quyền là chỉ đọc, thay đổi email (nếu được hỗ trợ) phải theo xác minh của hệ thống. Không cho phép đọc hồ sơ người khác qua sửa ID/URL.
- **404:** URL không tồn tại hiển thị trang tĩnh có đường dẫn quay về trang chủ/đăng nhập; không truy vấn hay tiết lộ dữ liệu của tài nguyên không có quyền truy cập.

### Ranh giới dữ liệu và phối hợp

- Thực thể tài khoản/xác thực/vai trò là miền dùng chung do SV3 phụ trách, không nằm trong tám collection học thuật của `db.json` hiện tại. Cả nhóm cần thống nhất ID người dùng và cách ánh xạ với `instructorIds`, `Student.userId`, `createdBy`, `gradedBy` trước khi nối API.
- SV3 sở hữu danh mục và quyền toàn cục; SV2 sở hữu quy trình nội dung/đánh giá trong phạm vi được phân công; SV1 sở hữu trải nghiệm học và dữ liệu tiến độ cá nhân. Mọi thay đổi lược đồ dùng chung cần được thống nhất trước khi tích hợp.
