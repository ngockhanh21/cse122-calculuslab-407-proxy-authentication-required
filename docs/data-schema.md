# CalculusLab — Bổ sung lược đồ dữ liệu (bản nâng cấp)

Tài liệu này chỉ mô tả **các trường, khóa và cấu trúc mới được bổ sung** trong đợt nâng cấp. Phần lược đồ nền (các collection, trường cũ, quan hệ và quy tắc chung) được giữ nguyên trong [`data-schema.md`](../data-schema.md). Mọi tên trường dưới đây khớp 100% với `js/mock-data.js`, `db.json` và mã đọc/ghi trong `js/*.js`, các trang `.html`.

## 1. Quy ước chung được giữ nguyên

- `localStorage` chỉ dùng tiền tố `calculuslab:` (qua `CLStore.read/write/remove`).
- Mọi thời điểm mới đều là chuỗi ISO 8601 UTC đầy đủ (`2026-12-20T02:00:00.000Z`), `null` khi sự kiện chưa xảy ra.
- `window.CL_DATA` (`js/mock-data.js`) và `db.json` đồng bộ cấu trúc: `db.json` được sinh trực tiếp từ `CL_DATA` với đúng 15 khóa gốc.
- `CLAPI` không bao giờ trả `password` khi đọc danh sách tài khoản (`publicAccount`) và ẩn `correctIndex` của câu hỏi luyện tập/đề kiểm tra khi trả cho học sinh (`safePracticeQuestion`, `safeExamQuestion`).

## 2. `accounts` — trường mới

Bản ghi mẫu dùng chung cho ba vai trò `student`, `teacher`, `admin`.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `status` | `"pending" \| "approved" \| "cancelled"` | có | Trạng thái xét duyệt tài khoản. Tài khoản mới đăng ký luôn là `pending`. |
| `createdAt` | ISO 8601 UTC | có | Thời điểm tạo tài khoản (suy ra từ `joinedAt` với dữ liệu seed). |
| `approvedAt` | ISO 8601 UTC \| `null` | có | Thời điểm quản trị viên duyệt; `null` khi chưa duyệt. |
| `cancelledAt` | ISO 8601 UTC \| `null` | có | Thời điểm hủy quyền truy cập; `null` khi không bị hủy. |
| `cancelledReason` | chuỗi | có | Lý do hủy do quản trị viên nhập (tối thiểu 4 ký tự khi hủy), hiển thị khi người dùng đăng nhập; chuỗi rỗng nếu không bị hủy. |

Trường riêng theo vai trò:

| Vai trò | Trường | Kiểu | Mô tả |
| --- | --- | --- | --- |
| `student` | `studentCode` | chuỗi | Mã số sinh viên (6–15 ký tự khi đăng ký), dùng làm định danh đăng nhập. |
| `student` | `className` | chuỗi | Lớp học phần/lớp sinh hoạt. |
| `student` | `targetCourseIds` | `string[]` | Danh sách khóa học mục tiêu, tham chiếu `courses.id` (ví dụ `["c1"]`, `["c1","c2"]`). |
| `student` | `learningGoal` | `"pass" \| "good" \| "excellent"` | Mục tiêu học tập do học sinh chọn khi đăng ký. |
| `student` | `learningGoalLabel` | chuỗi | Nhãn tiếng Việt của mục tiêu, chỉ có trên dữ liệu seed (`accounts` trong `mock-data.js`), dùng cho tương thích dữ liệu cũ; giao diện hiện đọc trực tiếp `learningGoal`. |
| `teacher` | `teacherCode` | chuỗi | Mã giảng viên (5–15 ký tự khi đăng ký), dùng làm định danh đăng nhập. |
| `teacher` | `department` | chuỗi | Bộ môn/khoa công tác. |
| `teacher` | `academicTitle` | `"ThS." \| "TS." \| "GV"` | Học hàm/học vị hiển thị trước tên. |
| `teacher` | `teachingSubjects` | `string[]` | Các môn dự kiến giảng dạy (tên hiển thị, ví dụ `["Giải tích 1"]`). |
| `admin` | `adminDepartment` | chuỗi | Phòng ban quản trị (ví dụ `"Phòng Đào tạo"`). |
| `admin` | `inviteVerified` | boolean | `true` khi tài khoản quản trị đăng ký bằng mã mời nội bộ hợp lệ. |

Quy tắc liên quan:

- Tài khoản mới do `register.html` tạo có `id: "u-<timestamp>"`, `code` theo vai trò (`sv.<mã SV>`, `gv.<mã GV>`, `admin.<hậu tố email>`) và luôn `status: "pending"`.
- Đăng nhập bị chặn với tài khoản `pending` (thông báo chờ duyệt theo vai trò) và `cancelled` (kèm `cancelledReason`).
- Khi quản trị viên duyệt (`approved`) hoặc duyệt lại: `approvedAt` được cập nhật, `cancelledAt = null`, `cancelledReason = ""`. Khi hủy: `cancelledAt` được cập nhật và bắt buộc có `cancelledReason`.
- Khi duyệt tài khoản `teacher`, quản trị viên có thể chọn khóa học để gán: `id` giảng viên được thêm (không trùng lặp) vào `courses[].instructorIds`.
- `CL_AUTH.getPublicAccount()` trả các trường trên cho phiên đăng nhập nhưng **không bao giờ gồm `password`**.

## 3. `systemConfig` — trường mới

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `adminInviteCode` | chuỗi | Mã mời nội bộ để đăng ký vai trò `admin`; so khớp không phân biệt hoa thường. Giá trị seed: `"CL-ADMIN-2026"`. |
| `requireApproval` | boolean | Cờ cấu hình yêu cầu xét duyệt tài khoản (mặc định `true`). |

Ghi chú: `admin.js` lưu cấu hình bằng cách gộp các trường hiển thị trên form (`systemName`, `supportEmail`, `timezone`, `allowRegistration`, `maintenanceMode`) vào đối tượng đã đọc từ `CLStore.getObject("systemConfig", CL_DATA.systemConfig)`, nhờ đó giữ nguyên `adminInviteCode` và `requireApproval`.

## 4. `chapters[].content` — trường mới

Áp dụng cho 10 chương lõi `c1-ch1` … `c1-ch5`, `c2-ch1` … `c2-ch5`. Chương không có dữ liệu mới vẫn đọc an toàn nhờ giá trị mặc định trong `lesson-view.html`.

### 4.1 `realWorldAnalogy`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `title` | chuỗi | Tên ví dụ đời thường. |
| `story` | chuỗi | Mẩu chuyện/tình huống thực tế dẫn vào khái niệm. |
| `mapping` | mảng | Danh sách ánh xạ toán học ↔ đời thường, mỗi phần tử `{ mathTerm: string, everydayEquivalent: string }`. |
| `whyItMatters` | chuỗi | Lý do ví dụ quan trọng với người học. |

### 4.2 `plainExplanation`

Chuỗi văn bản giải thích khái niệm bằng lời đơn giản, không dùng ký hiệu nặng.

### 4.3 `symbolGlossary`

Mảng đối tượng, mỗi phần tử:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `symbol` | chuỗi | Ký hiệu toán học (ví dụ `"lim"`, `"Δx"`). |
| `pronunciation` | chuỗi | Cách đọc kèm tên tiếng Anh. |
| `plainMeaning` | chuỗi | Nghĩa đơn giản. |
| `example` | chuỗi | Ví dụ minh họa ngắn. |

### 4.4 `prerequisiteCheck`

Mảng câu hỏi kiểm tra kiến thức nền (mục “Kiểm tra kiến thức cũ”), mỗi phần tử:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `question` | chuỗi | Nội dung câu hỏi. |
| `options` | `string[]` | Các phương án trả lời. |
| `correctIndex` | số nguyên | Chỉ số đáp án đúng trong `options` (dùng ngay trong nội dung chương ở `lesson-view.html`; không thuộc payload đề thi/luyện tập của `CLAPI`). |
| `rescueTip` | chuỗi | Gợi ý ôn lại khi trả lời sai. |

### 4.5 `commonTraps`

Mảng bẫy thường gặp, mỗi phần tử:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `myth` | chuỗi | Hiểu lầm thường gặp. |
| `whyWrong` | chuỗi | Vì sao hiểu lầm đó sai. |
| `counterExample` | chuỗi | Phản ví dụ. |
| `correctWay` | chuỗi | Cách làm đúng. |

### 4.6 `interactiveScenario`

Đối tượng kịch bản tương tác (null nếu chương không có):

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `prompt` | chuỗi | Hướng dẫn thao tác thanh trượt. |
| `paramLabel` | chuỗi | Tên tham số hiển thị. |
| `unit` | chuỗi | Đơn vị của tham số. |
| `min`, `max`, `step` | số | Miền và bước của thanh trượt. |
| `defaultValue` | số | Giá trị mặc định của thanh trượt. |
| `formulaNote` | chuỗi | Ghi chú công thức hiển thị theo giá trị hiện tại. |

## 5. `lectures` — trường mới

Áp dụng cho 8 bài giảng seed `l1`–`l8` và mọi bài giảng tạo mới trong `lesson-editor.html`.

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `realWorldAnalogy` | đối tượng \| `null` | Cùng cấu trúc với `chapters[].content.realWorldAnalogy` (`title`, `story`, `mapping[{ mathTerm, everydayEquivalent }]`, `whyItMatters`). `null` khi giảng viên để trống toàn bộ. |
| `commonTraps` | mảng | Mỗi phần tử `{ myth, whyWrong, counterExample, correctWay }`; mảng rỗng khi không có bẫy. |

Quy tắc lưu trong `lesson-editor.html`:

- `fillForm(lecture)` đổ dữ liệu vào phần “Ví dụ đời thường & bẫy thường gặp”; `captureForm()` ghi ngược vào `lecture.realWorldAnalogy` và `lecture.commonTraps`, đồng thời cập nhật `lecture.updatedAt`.
- Trước khi lưu (`saveCurrent`) hoặc tự lưu nháp, `CLAPI.requireInstructor(guardIds)` được kiểm tra với **cả** khóa học gốc của bài giảng (`lecture.courseId || CLAPI.courseIdByName(lecture.course)`) **và** khóa học đích đang chọn; thiếu quyền trong `courses[].instructorIds` sẽ nhận lỗi 403 và không ghi dữ liệu.
- `closeLecture` cũng kiểm tra `CLAPI.canManageCourse` trước khi đổi trạng thái; `createLecture` mặc định chọn khóa học đầu tiên mà giảng viên phụ trách.
- Khi bài giảng thuộc khóa học giảng viên không phụ trách, giao diện hiển thị khối cảnh báo `#editor-permission` và vô hiệu hóa nút lưu/xuất bản/đóng bài.

## 6. `notifications` — trường mới và mẫu thông báo mới

Trường bổ sung cho mọi thông báo:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `createdAt` | ISO 8601 UTC | Thời điểm tạo thông báo. |
| `courseId` | chuỗi | Khóa học liên quan (`courses.id`) hoặc chuỗi rỗng. |
| `userId` | chuỗi | Người nhận/người liên quan (`accounts.id`) hoặc chuỗi rỗng. |
| `read` | boolean | Đã đọc hay chưa. |

Hai mẫu thông báo do người dùng tạo thêm (được `unshift` vào đầu collection `notifications`):

1. **Học sinh báo khó hiểu** (`lesson-view.html`, khi gửi form “Đoạn này em chưa hiểu”):
   - `id`: `"n-confused-<chapterId>-<timestamp>"`
   - `role`: `"teacher"`
   - `courseId`, `userId`, `read: false`
   - `studentId`, `studentName`, `studentCode`, `className`
   - `chapterId`, `chapterTitle`, `part` (tên phần học sinh chọn)
   - `title`, `description`, `time`, `createdAt`

2. **Đăng ký mới chờ duyệt** (`register.html`, sau khi tạo tài khoản `pending`):
   - `id`: `"n-register-<timestamp>"`
   - `role`: `"admin"`
   - `courseId`: `""`, `userId`: `id` của tài khoản vừa tạo
   - `title`: `"Đăng ký mới chờ duyệt: <họ tên>"`
   - `description`: mô tả vai trò, thông tin vai trò và mã định danh
   - `time`: `"Vừa xong"`, `createdAt`, `read: false`

## 7. Khóa `localStorage` mới

Bên cạnh các khóa đã có (`calculuslab:session`, `calculuslab:<collection>`, `calculuslab:practice-progress:<userId>`, `calculuslab:exam-state:<examId>`, `calculuslab:demo-fail`), đợt nâng cấp thêm:

| Khóa | Kiểu giá trị | Mô tả |
| --- | --- | --- |
| `calculuslab:schemaVersion` | số nguyên | Phiên bản lược đồ dữ liệu runtime; `CLStore.SCHEMA_VERSION = 2`. Ghi sau mỗi lần `CLStore.migrate()`. |
| `calculuslab:lesson-progress:<userId>` | đối tượng | Đánh dấu chặng đã hiểu bản chất theo từng người dùng: `{ "<chapterId>": true, ..., "updatedAt": "<ISO 8601 UTC>" }`. Ví dụ `{ "c1-ch1": true, "updatedAt": "2026-12-20T03:10:00.000Z" }`. |
| `calculuslab:mistake-notebook:<userId>` | mảng | Sổ tay lỗi sai của học sinh; phần tử là bẫy đã lưu từ `lesson-view.html`: `{ id, source: "trap", chapterId, chapterTitle, chapterOrder, courseId, courseTitle, myth, whyWrong, counterExample, correctWay, savedAt }`. `id` là `"<chapterId>-trap-<index>"`; `savedAt` là ISO 8601 UTC. |

Ghi chú về `mistake-notebook:<userId>`:

- `practice.html` đọc cùng khóa này để hiển thị thẻ “Bẫy kinh điển đã lưu” và cho phép bỏ bẫy khỏi sổ tay.
- Danh sách “Câu làm sai gần nhất” không lưu khóa riêng mà suy ra từ collection `calculuslab:submissions` (bản ghi `type: "practice"` của chính người dùng có `correct === false`, lấy bản mới nhất theo `questionId`, sắp xếp giảm dần theo `submittedAt`); giao diện không hiển thị đáp án đúng trước khi học sinh làm lại.

## 8. Di trú dữ liệu cũ (`CLStore.migrate`)

- `CLStore` nâng `schemaVersion` lên `2` và tự động gọi `migrate(window.CL_DATA)` khi tải trang: với từng collection/đối tượng đã lưu trong `localStorage`, hàm `fillMissing` bổ sung đệ quy các trường/khóa còn thiếu từ dữ liệu seed (khớp theo `id` với mảng đối tượng, theo tên khóa với đối tượng) mà **không ghi đè** giá trị người dùng đã có.
- Dữ liệu hợp lệ cũ không bị xóa; người dùng đã tạo mới (bài giảng, tài khoản, thông báo) được giữ nguyên.
- Khi `localStorage` trống hoặc chứa dữ liệu hỏng/không đúng kiểu, các trang quay về dữ liệu seed trong `window.CL_DATA`.
