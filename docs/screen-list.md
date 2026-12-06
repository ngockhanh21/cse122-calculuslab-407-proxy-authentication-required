# Danh sách màn hình — CalculusLab (Mốc 1)

Tài liệu này kiểm kê màn hình của SV1 (Khách/Sinh viên), SV2 (Giảng viên) và SV3 (Quản trị/các trang dùng chung) trong Mốc 1. Các tên tệp là đường dẫn dự kiến; nội dung giao diện sẽ được triển khai ở các mốc sau.

## Quản trị viên và màn hình dùng chung — SV3 - Bùi Ngọc Khánh

### 1. `pages/admin-users.html` — Quản lý tài khoản

- **Mục tiêu:** Tra cứu và quản lý quyền truy cập của người dùng trong hệ thống.
- **Đối tượng:** Quản trị viên đã đăng nhập; cần kiểm tra quyền trước khi truy cập.
- **Nội dung chính:** Danh sách tài khoản, họ tên/email, vai trò, trạng thái, thời điểm tạo; ô tìm kiếm và bộ lọc vai trò/trạng thái; phân trang.
- **Thao tác:** Tìm kiếm/lọc, xem thông tin tài khoản, tạo hoặc cập nhật tài khoản/quyền, vô hiệu hóa hoặc kích hoạt lại tài khoản. Không xóa cứng tài khoản; dùng trạng thái `disabled`.
- **Trạng thái giao diện:** Loading dạng skeleton; Empty có thông báo và nút tạo tài khoản; Success hiển thị danh sách; Error có thông báo và nút Thử lại.

### 2. `pages/admin-courses.html` — Quản lý khóa học/chương

- **Mục tiêu:** Quản lý cấu trúc khóa học và các chương thuộc khóa học.
- **Đối tượng:** Quản trị viên đã đăng nhập.
- **Nội dung chính:** Danh sách khóa học, tên/mô tả, trạng thái, số chương; khu vực xem và quản lý chương của khóa học được chọn; tìm kiếm/lọc trạng thái.
- **Thao tác:** Tạo/cập nhật khóa học và chương, sắp xếp thứ tự chương, công bố/lưu trữ khóa học hoặc hủy chương theo quy tắc trạng thái. Không xóa cứng dữ liệu đang được tham chiếu.
- **Trạng thái giao diện:** Loading cho danh sách; Empty có hướng dẫn và nút tạo khóa học/chương; Success hiển thị dữ liệu; Error có nút Thử lại.

### 3. `pages/admin-dashboard.html` — Bảng điều khiển hệ thống

- **Mục tiêu:** Giúp quản trị viên nắm tình hình tổng quan của hệ thống.
- **Đối tượng:** Quản trị viên đã đăng nhập.
- **Nội dung chính:** Thẻ tổng số người dùng/khóa học/chương, phân bố trạng thái tài khoản, hoạt động gần đây và các lối tắt đến quản lý tài khoản/khóa học.
- **Thao tác:** Mở các màn hình quản trị liên quan; làm mới dữ liệu tổng quan.
- **Trạng thái giao diện:** Loading bằng skeleton; Empty nêu rõ chưa có dữ liệu và cung cấp lối tắt phù hợp; Success hiển thị số liệu; Error có nút Thử lại. Không hiển thị số liệu giả khi nguồn dữ liệu lỗi hoặc rỗng.

### 4. `pages/login.html` — Đăng nhập

- **Mục tiêu:** Xác thực người dùng và đưa họ đến khu vực phù hợp với vai trò.
- **Đối tượng:** Người dùng chưa đăng nhập.
- **Nội dung chính:** Trường email/tên đăng nhập, mật khẩu, thông báo lỗi xác thực và liên kết sang đăng ký.
- **Thao tác:** Gửi thông tin đăng nhập; hiển thị lỗi khi thiếu/sai dữ liệu; chuyển đến trang đích sau khi đăng nhập thành công.
- **Trạng thái giao diện:** Loading trên nút gửi khi đang xác thực; Empty không áp dụng vì đây là biểu mẫu; Success điều hướng sau xác thực; Error dùng thông báo xác thực chung, không tiết lộ tài khoản có tồn tại và cho phép thử lại.

### 5. `pages/register.html` — Đăng ký

- **Mục tiêu:** Cho phép người học tạo tài khoản mới.
- **Đối tượng:** Người dùng chưa đăng nhập.
- **Nội dung chính:** Họ tên, email, mật khẩu, xác nhận mật khẩu và liên kết sang đăng nhập; không có lựa chọn tự cấp vai trò Giảng viên/Quản trị viên.
- **Thao tác:** Kiểm tra dữ liệu bắt buộc, định dạng email và điều kiện mật khẩu; tạo tài khoản Người học theo quyền mặc định; thông báo kết quả và hướng dẫn bước tiếp theo.
- **Trạng thái giao diện:** Loading khi gửi; Empty không áp dụng vì đây là biểu mẫu; Success thông báo đăng ký thành công; Error nêu lỗi có thể xử lý nhưng không tiết lộ email đã đăng ký hay chưa, đồng thời cho phép thử lại.

### 6. `pages/profile.html` — Hồ sơ cá nhân

- **Mục tiêu:** Cho người dùng xem và cập nhật thông tin cá nhân của chính mình.
- **Đối tượng:** Người dùng đã đăng nhập.
- **Nội dung chính:** Họ tên, email, vai trò và các trường hồ sơ được phép chỉnh sửa; vai trò chỉ đọc, thay đổi email (nếu được hỗ trợ) cần theo bước xác minh của hệ thống.
- **Thao tác:** Tải hồ sơ, cập nhật thông tin hợp lệ và lưu thay đổi.
- **Trạng thái giao diện:** Loading bằng skeleton; Empty có thông báo và hướng dẫn tải lại/đăng nhập lại khi chưa có hồ sơ; Success hiển thị dữ liệu và xác nhận lưu; Error có nút Thử lại. Biểu mẫu vẫn hiển thị thông báo xác thực/lưu thay vì trạng thái danh sách.

### 7. `pages/404.html` — Không tìm thấy trang

- **Mục tiêu:** Thông báo đường dẫn không tồn tại và giúp người dùng tiếp tục điều hướng.
- **Đối tượng:** Mọi người dùng truy cập URL không hợp lệ.
- **Nội dung chính:** Mã 404, lời giải thích ngắn và liên kết về trang chủ hoặc đăng nhập.
- **Thao tác:** Quay về trang phù hợp; không yêu cầu tải dữ liệu.
- **Trạng thái giao diện:** Trang tĩnh có nội dung ngay khi tải; Empty/Loading/Error dữ liệu không áp dụng vì màn hình không phụ thuộc dữ liệu. Nếu tải tài nguyên giao diện thất bại, vẫn giữ thông báo 404 và liên kết điều hướng cơ bản.

## Giảng viên — SV2 - Nguyễn Minh Dương

### 8. `pages/lesson-editor.html` — Soạn bài giảng & nhúng đồ thị

- **Mục tiêu:** Soạn, xem trước và công bố bài giảng theo chương trong khóa học được phân công.
- **Đối tượng:** Giảng viên được gán vào khóa học; sinh viên chỉ có quyền xem bài đã công bố qua luồng học tập.
- **Nội dung chính:** Chọn khóa học/chương, tiêu đề/tóm tắt, danh sách khối nội dung có thể sắp xếp (văn bản, công thức, đồ thị), xem trước và trạng thái bản nháp/công bố/đóng.
- **Thao tác:** Tạo/cập nhật bản nháp, thêm/sửa/xóa khối nội dung chưa công bố, cấu hình đồ thị từ biểu thức và miền trục, xem trước, công bố hoặc đóng bài. Không nhúng mã JavaScript tùy ý; lưu cấu hình đồ thị theo schema trong `project-proposal.md`.
- **Trạng thái giao diện:** Loading khi tải khóa học/bài; Empty có hướng dẫn và nút tạo bài giảng; Success hiển thị nội dung/hoàn tất lưu; Error có thông báo và nút Thử lại. Lỗi lưu không được làm mất bản nháp đang chỉnh sửa.

### 9. `pages/assignment-manager.html` — Quản lý bài tập & đề kiểm tra

- **Mục tiêu:** Tạo và quản lý bài tập, đề kiểm tra cùng lịch mở/đóng và câu hỏi được sử dụng.
- **Đối tượng:** Giảng viên được phân công khóa học.
- **Nội dung chính:** Danh sách bài tập/đề kiểm tra, bộ lọc theo khóa học/chương/trạng thái, biểu mẫu thời gian và điểm, danh sách câu hỏi tham chiếu từ ngân hàng.
- **Thao tác:** Tạo/cập nhật bản nháp, chọn câu hỏi và điểm từng câu, công bố, đóng bài tập hoặc hủy đề kiểm tra; xem số lượng bài nộp. Giữ kết quả đã phát sinh khi đóng/hủy.
- **Trạng thái giao diện:** Loading danh sách; Empty có nút tạo bài đánh giá; Success hiển thị danh sách và xác nhận lưu; Error có nút Thử lại. Biểu mẫu hiển thị lỗi trường cụ thể và không công bố dữ liệu không hợp lệ.

### 10. `pages/grading.html` — Chấm bài & phản hồi sinh viên

- **Mục tiêu:** Giúp giảng viên xem bài nộp, chấm điểm và gửi phản hồi trong phạm vi lớp được giao.
- **Đối tượng:** Giảng viên có quyền với khóa học; sinh viên chỉ xem bài nộp/điểm của chính mình ở trang học tập hoặc hồ sơ phù hợp.
- **Nội dung chính:** Bộ lọc bài đánh giá/trạng thái, danh sách sinh viên và hạn nộp, câu trả lời theo câu hỏi, điểm tối đa, điểm đạt được, phản hồi và lịch sử trạng thái chấm.
- **Thao tác:** Mở bài nộp, nhập điểm hợp lệ, lưu phản hồi, cập nhật kết quả chấm; vô hiệu hóa bài nộp chỉ khi có lý do. Không sửa câu trả lời gốc và không để lộ đáp án cho người không có quyền.
- **Trạng thái giao diện:** Loading khi lấy danh sách/chi tiết; Empty thông báo chưa có bài nộp và nêu bộ lọc đang dùng; Success hiển thị bài và trạng thái đã lưu; Error có nút Thử lại. Lỗi lưu điểm phải giữ nội dung nhập chưa lưu.

### 11. `pages/class-stats.html` — Thống kê lớp & độ khó câu hỏi

- **Mục tiêu:** Cung cấp góc nhìn tổng hợp để giảng viên phát hiện nội dung khó và điều chỉnh cách dạy/đánh giá.
- **Đối tượng:** Giảng viên phụ trách lớp/khóa học đã chọn.
- **Nội dung chính:** Chọn khóa học, chương và khoảng thời gian; số sinh viên đang học, tỷ lệ hoàn thành/nộp bài, điểm trung bình theo bài đánh giá và phân bố câu hỏi theo độ khó.
- **Thao tác:** Lọc theo phạm vi, làm mới dữ liệu, điều hướng từ chỉ số tổng hợp đến danh sách liên quan nếu người dùng có quyền.
- **Trạng thái giao diện:** Loading skeleton cho thẻ/biểu đồ; Empty nêu rõ chưa đủ dữ liệu và gợi ý chọn phạm vi khác; Success trình bày dữ liệu có nhãn; Error có nút Thử lại. Không suy diễn độ khó từ một câu trả lời; chỉ tổng hợp khi có đủ lượt làm và mẫu số được giải thích.

### 12. `pages/question-bank.html` — Ngân hàng câu hỏi

- **Mục tiêu:** Tạo, tìm kiếm, tái sử dụng và duy trì câu hỏi thuộc khóa học được phân công.
- **Đối tượng:** Giảng viên được phân công khóa học.
- **Nội dung chính:** Danh sách câu hỏi, nội dung, loại, độ khó, chủ đề/tag, trạng thái, bộ lọc và xem trước câu hỏi/đáp án theo quyền.
- **Thao tác:** Tạo/cập nhật câu hỏi và đáp án/tiêu chí chấm; tìm kiếm/lọc; chọn câu hỏi khi soạn bài đánh giá; lưu trữ câu hỏi không dùng nữa. Câu hỏi đã được tham chiếu không bị xóa cứng.
- **Trạng thái giao diện:** Loading danh sách; Empty có thông điệp và nút tạo câu hỏi; Success hiển thị kết quả; Error có nút Thử lại. Đáp án và giải thích chỉ hiển thị cho giảng viên/chủ thể có quyền.

## Khách và Sinh viên — SV1 - Phạm Minh Đức

### 13. `index.html` — Trang chủ

- **Mục tiêu:** Giới thiệu CalculusLab và dẫn khách tới khóa học, đồ thị mẫu hoặc đăng ký.
- **Đối tượng:** Khách; sinh viên đã đăng nhập vẫn có thể xem và đi tiếp tới khóa học của mình.
- **Nội dung chính:** Giá trị học tập, lối tắt tới khóa học/Gallery, bản xem trước tương tác cho giới hạn–đạo hàm–tích phân, mô tả luyện từng bước/flashcard/tiến độ, CTA đăng ký/đăng nhập.
- **Quyền CRUD:** Khách và sinh viên chỉ `R` nội dung công khai; không `C/U/D` nội dung hay tài khoản tại trang này. Thay đổi tham số đồ thị chỉ là tương tác xem tại chỗ.
- **Điểm nhấn tương tác:** Đồ thị xem trước có điều khiển miền/zoom; CTA giữ ngữ cảnh khi chuyển sang đăng nhập/đăng ký.
- **Trạng thái UI:** Loading skeleton cho nội dung nổi bật; Empty khi chưa có khóa học/đồ thị công khai kèm CTA xem hướng dẫn; Success hiển thị nội dung; Error có thông báo và nút Thử lại.

### 14. `pages/courses.html` — Danh sách khóa học

- **Mục tiêu:** Giúp khách khám phá khóa Giải tích công khai; sinh viên tìm khóa đã ghi danh.
- **Đối tượng:** Khách và sinh viên; dữ liệu riêng/khóa chưa công bố không hiển thị cho khách.
- **Nội dung chính:** Tìm kiếm, lọc theo môn/chủ đề/cấp độ, thẻ khóa học với mô tả, chương, trạng thái công khai và hành động xem chi tiết/đăng nhập.
- **Quyền CRUD:** `R` khóa học công khai; không `C/U/D`. Ghi danh (nếu được hỗ trợ) là hành động riêng có xác thực, không sửa trực tiếp dữ liệu khóa học.
- **Điểm nhấn tương tác:** Tìm kiếm/lọc có thể kết hợp; xóa lọc dễ thấy; khóa học yêu cầu tài khoản dẫn tới đăng nhập và quay lại đúng khóa.
- **Trạng thái UI:** Loading skeleton các thẻ; Empty có thông báo và nút xóa bộ lọc/đi tới Gallery; Success hiển thị danh sách; Error có nút Thử lại.

### 15. `pages/gallery.html` — Gallery đồ thị công khai

- **Mục tiêu:** Cho khách và sinh viên khám phá trực quan các khái niệm Giải tích qua đồ thị mẫu.
- **Đối tượng:** Mọi người dùng; chỉ đồ thị được công khai.
- **Nội dung chính:** Thẻ đồ thị gắn nhãn giới hạn/đạo hàm/tích phân, biểu thức, mô tả, bộ lọc và khu vực xem lớn hơn.
- **Quyền CRUD:** `R` đồ thị công khai; không `C/U/D` cấu hình nguồn. Khách/sinh viên được tương tác cục bộ với miền và tham số được cho phép.
- **Điểm nhấn tương tác:** Chọn đồ thị, thay đổi tham số/miền trục, khôi phục mặc định; kèm alt text, nhãn trục và công thức.
- **Trạng thái UI:** Loading skeleton; Empty nêu chưa có đồ thị theo bộ lọc và nút xóa lọc; Success hiển thị đồ thị; Error có nút Thử lại.

### 16. `pages/lesson-view.html` — Học bài tương tác

- **Mục tiêu:** Giúp sinh viên học nội dung đã công bố và nối khái niệm với hình ảnh/công thức.
- **Đối tượng:** Sinh viên đã đăng nhập và có quyền với khóa học.
- **Nội dung chính:** Điều hướng khóa/chương, nội dung bài theo khối, công thức, đồ thị tương tác, tiến độ bài và liên kết sang luyện tập/thẻ ôn.
- **Quyền CRUD:** `R` bài giảng đã công bố; `C/R/U` trạng thái hoàn thành cá nhân nếu API tiến độ được thống nhất; không sửa/xóa bài giảng hoặc đáp án chuẩn.
- **Điểm nhấn tương tác:** Đồ thị cho phép khảo sát giới hạn, tiếp tuyến hoặc diện tích tích lũy; điều khiển có nhãn; đánh dấu hoàn thành không làm thay đổi nội dung bài.
- **Trạng thái UI:** Loading skeleton bài/đồ thị; Empty nếu chưa có bài được công bố kèm liên kết về danh sách khóa; Success hiển thị bài và tiến độ; Error có nút Thử lại, giữ lựa chọn đọc nếu có thể.

### 17. `pages/practice.html` — Làm bài tập từng bước

- **Mục tiêu:** Cho sinh viên luyện giải và hiểu sai ở bước nào trước khi xem lời giải đầy đủ.
- **Đối tượng:** Sinh viên đã đăng nhập, trong khóa học có quyền truy cập.
- **Nội dung chính:** Câu hỏi hiện tại, ô nhập lời giải/bước, tiến độ câu, điểm tối đa, gợi ý và phần giải thích.
- **Quyền CRUD:** `R` bài tập/câu hỏi được giao; `C/R/U` câu trả lời và bài nộp của chính mình khi bài còn mở; không `D` bài nộp đã nộp, không sửa câu hỏi/đáp án chuẩn.
- **Điểm nhấn tương tác:** Gửi từng bước để nhận phản hồi; gợi ý mở theo cấp độ; hiển thị đáp án/lời giải đầy đủ sau khi đã thử hoặc chủ động yêu cầu theo chính sách bài.
- **Trạng thái UI:** Loading khi tải câu hỏi/lưu câu trả lời; Empty có hướng dẫn và lối quay về bài học; Success xác nhận lưu/nộp và hiện phản hồi được phép; Error có nút Thử lại, giữ nội dung nhập chưa lưu.

### 18. `pages/exam-taking.html` — Làm đề kiểm tra tính giờ

- **Mục tiêu:** Cho sinh viên làm bài kiểm tra trong thời gian, số lượt và quy định của đề.
- **Đối tượng:** Sinh viên đủ điều kiện; đề đang trong khoảng thời gian được phép làm.
- **Nội dung chính:** Đồng hồ đếm ngược, chỉ báo tiến độ câu, nội dung câu hỏi, lựa chọn/ô trả lời, lưu trạng thái và xác nhận nộp.
- **Quyền CRUD:** `R` đề và câu hỏi không gồm `answerKey`; `C/R/U` bài nộp của chính mình trước khi nộp/hết giờ; sau khi nộp hoặc hết giờ không sửa/xóa bài nộp.
- **Điểm nhấn tương tác:** Tự lưu câu trả lời, cảnh báo trước khi hết giờ, xác nhận nộp; khi hết giờ khóa chỉnh sửa và gửi trạng thái theo quy định, tránh nộp trùng khi tải lại.
- **Trạng thái UI:** Loading khi xác minh đề/lượt làm; Empty nếu đề chưa mở/đã đóng hoặc không có lượt hợp lệ, nêu thời điểm và lối quay lại; Success xác nhận đã nộp hoặc hiển thị kết quả khi được phép; Error có thao tác thử lại an toàn và giữ bản nháp cục bộ nếu có.

### 19. `pages/my-progress.html` — Bảng điểm & tiến độ

- **Mục tiêu:** Giúp sinh viên tự đánh giá tiến độ và biết bước học tiếp theo.
- **Đối tượng:** Sinh viên đã đăng nhập; chỉ xem dữ liệu cá nhân.
- **Nội dung chính:** Bộ lọc khóa/chương, bài đã hoàn thành, bài tập/đề đã nộp, điểm đã công bố, phần nội dung cần ôn và tiến độ flashcard.
- **Quyền CRUD:** `R` điểm/tiến độ cá nhân; không `C/U/D` điểm, kết quả chấm hoặc dữ liệu người khác. Bộ lọc chỉ thay đổi cách xem.
- **Điểm nhấn tương tác:** Chọn chỉ số để quay lại bài học/luyện tập liên quan; phân biệt rõ chưa nộp, đang chấm và đã có điểm.
- **Trạng thái UI:** Loading skeleton; Empty giải thích chưa có hoạt động và CTA bắt đầu khóa học; Success hiển thị số liệu/điều hướng; Error có nút Thử lại, không hiện dữ liệu giả hoặc dữ liệu của người khác.

### 20. `pages/flashcards.html` — Thẻ công thức/từ khóa

- **Mục tiêu:** Hỗ trợ ghi nhớ công thức, định nghĩa và điều kiện áp dụng qua ôn tập chủ động.
- **Đối tượng:** Khách có thể xem một số thẻ mẫu công khai; sinh viên đăng nhập có thể lưu tiến độ ôn cá nhân.
- **Nội dung chính:** Bộ thẻ theo chủ đề, mặt gợi nhớ, mặt công thức/giải thích/ví dụ, bộ lọc mức độ và tiến độ ôn.
- **Quyền CRUD:** `R` thẻ công thức nguồn; `C/R/U` trạng thái ôn tập cá nhân của sinh viên nếu API học tập được thống nhất; không sửa/xóa thẻ nguồn. Khách chỉ `R`, không lưu trạng thái cá nhân.
- **Điểm nhấn tương tác:** Lật thẻ, tự đánh giá mức nhớ, ưu tiên thẻ chưa nhớ; hỗ trợ bàn phím và trạng thái không phụ thuộc màu sắc.
- **Trạng thái UI:** Loading skeleton thẻ; Empty có gợi ý chọn chủ đề/khóa; Success hiển thị thẻ và tiến độ; Error có nút Thử lại và giữ vị trí ôn hiện tại.

## Checklist Wireframe/Mockup SV1 — Desktop + Mobile

Dùng hai frame khởi điểm cho mỗi trang (Desktop 1440 × 900 và Mobile 390 × 844); có thể điều chỉnh theo yêu cầu lớp. Mỗi frame cần thể hiện cấu trúc, phân cấp nội dung, tương tác chính, điểm chuyển trang và biến thể trạng thái quan trọng. Đây là checklist thiết kế, chưa phải mã giao diện.

| Trang | Desktop — checklist khung | Mobile — checklist khung |
| --- | --- | --- |
| `index.html` | Header/nav; hero và CTA; preview đồ thị có chú giải; 4 lợi ích; khóa học nổi bật; footer. | Header gọn/menu; hero và CTA xếp dọc; đồ thị vừa khung; lợi ích dạng card cuộn; CTA không che nội dung. |
| `pages/courses.html` | Header; tiêu đề; sidebar/bộ lọc; tìm kiếm; lưới thẻ khóa học; phân trang; Empty/Error. | Header/menu; tìm kiếm đầu trang; bộ lọc dạng drawer/chip; thẻ một cột; nút xóa lọc; phân trang dễ chạm. |
| `pages/gallery.html` | Header; thanh lọc chủ đề; lưới preview; khu vực đồ thị lớn; công thức, chú giải và điều khiển cạnh đồ thị. | Bộ lọc dạng chip; đồ thị toàn chiều rộng; điều khiển xếp dọc, vùng chạm lớn; thông tin/alt text đọc được không cần cuộn ngang. |
| `pages/lesson-view.html` | Header; breadcrumb; mục lục chương; cột nội dung; đồ thị cạnh phần giải thích; tiến độ và next/previous. | Header gọn; breadcrumb rút gọn; mục lục mở/đóng; nội dung một cột; đồ thị/điều khiển vừa viewport; next/previous cuối bài. |
| `pages/practice.html` | Header; tiến độ câu; vùng đề và nhập bước; bảng gợi ý/phản hồi; điều hướng câu; CTA xem lời giải/nộp. | Tiến độ gọn; đề và ô nhập xếp dọc; gợi ý mở theo accordion; nút hành động cố định nhưng không che bàn phím/nội dung. |
| `pages/exam-taking.html` | Thanh đề có timer/trạng thái lưu; điều hướng câu; vùng câu hỏi; khu vực trả lời; xác nhận nộp; cảnh báo thời gian. | Timer và trạng thái luôn thấy; câu hỏi một cột; điều hướng câu cuộn ngang hoặc drawer; nút nộp lớn; modal xác nhận phù hợp màn hình nhỏ. |
| `pages/my-progress.html` | Header; chọn khóa/khoảng xem; thẻ KPI; biểu đồ tiến độ/điểm; danh sách việc cần ôn; Empty/Error. | Bộ lọc dạng drawer; KPI 1–2 cột; biểu đồ đơn giản không tràn; danh sách ưu tiên dọc; nhãn trạng thái rõ. |
| `pages/flashcards.html` | Header; chọn chủ đề; thẻ ở trung tâm; điều khiển lật/đánh giá; tiến độ và danh sách thẻ cần ôn. | Thẻ chiếm chiều rộng hữu dụng; nút lật/đánh giá lớn; thao tác bàn phím thay bằng nút chạm; tiến độ và chủ đề dễ truy cập. |

**Kiểm tra chung trên cả 16 frame:** header và điều hướng nhất quán; có vùng Loading/Empty/Success/Error hoặc ghi chú vị trí hiển thị; chữ/đồ thị không tràn ở Mobile; nút có nhãn và trạng thái; phân biệt nội dung công khai với nội dung yêu cầu đăng nhập; có chú giải cho timer, điểm và dữ liệu cá nhân.
