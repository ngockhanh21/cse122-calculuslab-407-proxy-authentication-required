# CalculusLab — Lược đồ dữ liệu (data schema)

Tài liệu mô tả cấu trúc dữ liệu của website CalculusLab theo đặc tả SV2: dữ liệu mẫu tĩnh, bộ dữ liệu chuẩn `db.json`, dữ liệu runtime trong `localStorage`, quan hệ khóa ngoại, vòng đời bản ghi, quy tắc phân quyền ở tầng API và các quy tắc nghiệp vụ ảnh hưởng đến dữ liệu.

## 1. Tổng quan

CalculusLab là website tĩnh (HTML + CSS + JavaScript thuần), không có máy chủ và cơ sở dữ liệu thật. Dữ liệu được tổ chức thành ba lớp:

| Lớp | Vị trí | Vai trò |
| --- | --- | --- |
| Dữ liệu hạt giống (seed) | `js/mock-data.js` → `window.CL_DATA` | Nguồn dữ liệu gốc khi chạy trực tiếp bằng `file://`; được nạp sẵn khi tải trang |
| Dữ liệu mẫu chuẩn | `db.json` | Bộ JSON chuẩn của 8 collection chính theo đặc tả, đồng bộ với `js/mock-data.js`; dùng để tham chiếu, chạy JSON Server hoặc nạp dữ liệu ban đầu cho backend |
| Dữ liệu runtime | `localStorage`, tiền tố `calculuslab:` | Phiên đăng nhập, bản ghi người dùng tạo/sửa, tiến độ, kết quả làm bài |

Khi một tập dữ liệu được đọc lần đầu, `CLStore.getCollection(name, CL_DATA[name])` sao chép dữ liệu seed vào `localStorage` dưới khóa `calculuslab:<name>`. Từ đó mọi thao tác thêm/sửa/xóa ghi vào khóa này, không ảnh hưởng `js/mock-data.js` hay `db.json`.

```
js/mock-data.js (CL_DATA) ──── đồng bộ cấu trúc ──── db.json
        │                                             │
        │  đọc lần đầu, sao chép                      │  (json-server / seed backend)
        ▼                                             ▼
localStorage["calculuslab:<collection>"]  ◄──►  các trang HTML/JS
```

Ba quy tắc xuyên suốt:

1. **Phân quyền ở tầng API:** kiểm tra giảng viên phụ trách trong `CLAPI`, không chỉ ẩn nút trên giao diện.
2. **Không lộ đáp án:** payload dành cho học sinh không chứa `correctIndex`; việc so sánh đáp án thực hiện bên trong `CLAPI`.
3. **Vòng đời có dấu thời gian:** mọi trạng thái kết thúc (`closed`, `archived`, `cancelled`, `disabled`, `graded`) đều có trường thời điểm ISO 8601 UTC tương ứng, `null` khi chưa xảy ra.

## 2. Quy ước chung

- **Khóa lưu trữ:** mọi khóa trong `localStorage` đều có tiền tố `calculuslab:` (hằng số `CLStore.prefix`).
- **Định danh:** chuỗi, không phải UUID. Quy ước: `u-###` (tài khoản), `c#` (khóa học), `c#-ch#` (chương), `q#` / `q<timestamp>` (câu hỏi luyện tập/ngân hàng), `a#` / `a<timestamp>` (bài tập, đề), `exam-*` / `exam-<timestamp>` (đề kiểm tra), `s#` (bài nộp), `l#` / `l<timestamp>` (bài giảng), `f#` (flashcard), `n#` (thông báo), `e#` (câu hỏi trong đề), `er-<timestamp>` (kết quả kiểm tra), `p-<userId>-<questionId>` (bài luyện tập).
- **Ngày:** `joinedAt`, `updatedAt` (khóa học), `date` dùng dạng `YYYY-MM-DD`.
- **Thời điểm vòng đời:** `closedAt`, `archivedAt`, `cancelledAt`, `disabledAt`, `gradedAt`, `publishedAt`, `createdAt`, `updatedAt` (bài giảng, đề), `submittedAt`, `loginAt` dùng chuỗi ISO 8601 UTC đầy đủ, ví dụ `2026-11-24T02:33:00.000Z`. Khi sự kiện chưa xảy ra, trường có giá trị `null`.
- **`dueAt`:** chuỗi ISO 8601 UTC đầy đủ (`YYYY-MM-DDTHH:mm:00.000Z`) hoặc `null`; ô nhập `datetime-local` chỉ dùng 16 ký tự đầu khi hiển thị/chỉnh sửa.
- **`startedAt` của bài đang làm:** epoch milliseconds, chỉ tồn tại trong `exam-state:<examId>` để tính đồng hồ, không phải dữ liệu nghiệp vụ.
- **Mật khẩu:** lưu dạng văn bản thuần (dữ liệu demo, không dùng cho sản phẩm thật).
- **Kiểu số:** `score`, `points`, `average` là số thực; `percent`, `count` là số nguyên.
- **Đa ngôn ngữ:** nhãn hiển thị trong dữ liệu là tiếng Việt; mã trạng thái là tiếng Anh (xem mục 7).
- **Tham chiếu kép:** mỗi quan hệ nghiệp vụ lưu khóa ngoại (`courseId`, `studentId`, `instructorIds`, `examId`) và vẫn giữ tên hiển thị (`course`, `teacher`, `name`, `className`) để không phải tra cứu khi render.

## 3. Sơ đồ quan hệ

```
accounts ──(role, status)──► session
   │ id
   ├──► courses.instructorIds[]  (giảng viên phụ trách)
   ├──► submissions.studentId     (tham chiếu mềm)
   └──► exam-results.studentId    (tham chiếu mềm)

courses ◄── chapters.courseId
   ▲
   ├── lectures.courseId
   ├── assignments.courseId ──► exams.assignmentId
   ├── exams.courseId
   └── submissions.courseId

exams ──► exam-state:<examId> ──► exam-results.examId
exams.questions[] ──(correctIndex chỉ dùng nội bộ)──► CLAPI.evaluateExam()

practiceQuestions ──► CLAPI.checkPracticeAnswer() ──► submissions (type: "practice")
questionBank, flashcards, notifications: độc lập
```

Các khóa ngoại cứng đã bổ sung: `courses.instructorIds`, `lectures.courseId`, `assignments.courseId`, `assignments.examId`, `submissions.courseId`, `exams.courseId`, `exams.assignmentId`. Tên môn, tên giảng viên và họ tên sinh viên vẫn được lưu kèm như dữ liệu denormalized phục vụ hiển thị.

## 4. Thực thể tĩnh (`CL_DATA` / `db.json`)

Tám collection chính theo đặc tả: `accounts`, `courses`, `chapters`, `lectures`, `assignments`, `exams`, `submissions`, `questionBank`. Các khối bổ trợ: `practiceQuestions`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts`.

### 4.1 Account — `accounts[]`

Tài khoản người dùng thuộc ba vai trò. Mật khẩu demo: `123456`. Seed có 10 tài khoản, gồm giáo viên `u-108` (Nguyễn Hoàng Nam) phụ trách Đại số tuyến tính.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | Khóa chính, ví dụ `u-001` |
| `code` | string | có (seed) | Mã đăng nhập, ví dụ `demo.sv`; tài khoản tự đăng ký chưa có mã |
| `name` | string | có | Họ tên hiển thị |
| `email` | string | có | Email đăng nhập, kiểm tra trùng khi đăng ký/sửa hồ sơ |
| `role` | string | có | `student` \| `teacher` \| `admin` |
| `status` | string | có | `approved` \| `pending` \| `cancelled` |
| `joinedAt` | string (`YYYY-MM-DD`) | có | Ngày tham gia |
| `studentCode` | string | không | Mã sinh viên (chỉ tài khoản học sinh) |
| `className` | string | không | Lớp hành chính, ví dụ `67TTNT1` |
| `password` | string | có | Mật khẩu demo dạng thuần văn bản |

Form đăng ký tạo bản ghi mới với `id: "u-" + Date.now()`, `role` theo tab chọn, `status: "pending"`, `joinedAt` là ngày hiện tại; không có `code`, `studentCode`, `className`.

### 4.2 Course — `courses[]`

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `c1`…`c6` |
| `code` | string | có | Mã khóa học duy nhất, tối đa 6 ký tự, ví dụ `KH001` |
| `title` | string | có | Tên đầy đủ, tối thiểu 5 ký tự khi tạo mới |
| `shortTitle` | string | có | Tên ngắn dùng trên thẻ/nav |
| `category` | string | có | `Giải tích 1`, `Giải tích 2`, `Đại số tuyến tính`, `Xác suất thống kê`, `Phương trình vi phân`, `Ôn tập` |
| `teacher` | string | có | Tên giáo viên phụ trách (denormalized để hiển thị) |
| `instructorIds` | string[] | có | Danh sách `accounts.id` của giảng viên được phép sửa học liệu khóa này |
| `students` | number | có | Số học sinh đã ghi danh |
| `lessons` | number | có | Số bài học |
| `status` | string | có | `draft` \| `pending` \| `open` \| `archived` |
| `archivedAt` | string ISO \| null | có | Thời điểm lưu trữ; chỉ khác `null` khi `status = archived` |
| `closedAt` | string ISO \| null | có | Thời điểm đóng khóa học (nếu có); mặc định `null` |
| `updatedAt` | string (`YYYY-MM-DD`) | có | Ngày cập nhật hiển thị |
| `semester` | string | có | Học kỳ, ví dụ `Học kỳ II · 2025–2026` |
| `description` | string | có | Mô tả, tối thiểu 10 ký tự khi tạo mới |

Seed: `c1` gồm `[u-002, u-102]` (giảng viên demo đồng phụ trách), `c2` gồm `[u-002, u-104]`, `c3` gồm `[u-108]`, `c4` gồm `[u-106]`, `c5` gồm `[u-102]`, `c6` gồm `[u-104]`. Khi quản trị viên tạo/sửa khóa học, `instructorIds` được suy ra từ tên giảng viên chọn trong form; quyền quản trị viên bỏ qua kiểm tra này.

### 4.3 Chapter — `chapters[]`

5 chương cho mỗi khóa (30 bản ghi), dùng cho lộ trình học.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `c1-ch1`… |
| `courseId` | string | có | Khóa cha: `c1`…`c6` |
| `order` | number | có | Thứ tự chặng: 1–5 |
| `title` | string | có | Tên chương/chặng |
| `description` | string | có | Mô tả ngắn |
| `accent` | string | có | `violet` \| `teal` (màu giao diện) |
| `formulaShort` | string | có | Công thức rút gọn hiển thị trên thẻ |
| `status` | string | có | `active` \| `cancelled` |
| `cancelledAt` | string ISO \| null | có | Thời điểm hủy chương; `null` khi còn hiệu lực |
| `content` | object | có | Nội dung bài học, xem bên dưới |

`content` gồm:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `overview` | string | Tổng quan lý thuyết |
| `definition` | string | Định nghĩa trọng tâm |
| `formula` | string | Công thức chính |
| `example` | string | Ví dụ minh họa |
| `graph` | object | Cấu hình đồ thị động `{ expression, xMin, xMax, tangentAt }` |

### 4.4 PracticeQuestion — `practiceQuestions[]`

Câu hỏi cho màn Luyện tập (10 câu). Đây là dữ liệu nội bộ có đáp án; API trả cho học sinh một bản đã lược bỏ `correctIndex` và `answer`.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `q1`…`q10` |
| `topic` | string | có | Chuyên đề, ví dụ `Giới hạn` |
| `topicTag` | string | có | Nhãn hiển thị, ví dụ `GIỚI HẠN • DẠNG CƠ BẢN` |
| `difficulty` | string | có | `Dễ` \| `Trung bình` \| `Khó` |
| `type` | string | có | `Trắc nghiệm` |
| `points` | number | có | Điểm tối đa của câu |
| `prompt` | string | có | Câu dẫn |
| `formula` | string | có | Biểu thức/công thức của đề |
| `options` | string[4] | có | Bốn phương án |
| `correctIndex` | number | có | Chỉ số phương án đúng (0–3); **không trả về cho học sinh** |
| `answer` | string | có | Nhãn đáp án đúng (`A`–`D`); **không trả về cho học sinh** |
| `steps` | object[] | có | Lời giải từng bước; mỗi bước `{ title, formula, note }` |

`CLAPI.practiceQuestionsForStudent()` trả về allowlist gồm `id, topic, topicTag, difficulty, type, points, prompt, formula, options, steps`. Khi học sinh bấm kiểm tra, `CLAPI.checkPracticeAnswer(questionId, selectedIndex)` so sánh với `correctIndex` bên trong API và trả kết quả `{ questionId, selected, correct, correctIndex, points, steps }`.

### 4.5 Exam — `exams[]`

Bộ đề kiểm tra, thay cho đối tượng `exam` đơn ở phiên bản trước. Seed có 3 bản ghi minh họa vòng đời:

| `id` | `status` | Ghi chú |
| --- | --- | --- |
| `exam-gk1` | `published` | Đề giữa kỳ Giải tích 1, 20 câu, gắn với bài `a2` |
| `exam-draft-1` | `draft` | Đề Giải tích 2 đang soạn, gắn với bài `a4`, chưa có câu hỏi |
| `exam-cxl-1` | `cancelled` | Đề đã hủy, gắn với bài `a19`, có `cancelledAt` |

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `exam-gk1`, `exam-<timestamp>` |
| `title` | string | có | Tên đề |
| `course` | string | có | Tên môn (denormalized) |
| `courseId` | string | có | Khóa học chứa đề |
| `assignmentId` | string | có | Bài tập/đề tương ứng trong `assignments[]` |
| `classCode` | string | có | Lớp, ví dụ `CTK46A` |
| `semester` | string | có | Học kỳ/năm học |
| `durationSec` | number | có | Thời lượng (giây) |
| `questionCount` | number | có | Số câu |
| `totalPoints` | number | có | Tổng điểm, `10` |
| `scorePerQuestion` | number | có | Điểm mỗi câu |
| `studentName`, `studentCode`, `studentClass` | string | có | Thông tin hiển thị trên đề; có thể rỗng với đề nháp |
| `status` | string | có | `draft` \| `published` \| `cancelled` |
| `createdAt` | string ISO | có | Thời điểm tạo |
| `updatedAt` | string ISO | có | Thời điểm cập nhật gần nhất |
| `publishedAt` | string ISO \| null | có | Thời điểm xuất bản; `null` nếu chưa từng xuất bản |
| `cancelledAt` | string ISO \| null | có | Thời điểm hủy đề; chỉ khác `null` khi `status = cancelled` |
| `questions` | object[] | có | Danh sách câu hỏi |

`questions[i]`: `{ id, points, prompt, formula, options: string[4], correctIndex: number }`.

Vòng đời: `draft → published → cancelled`. Giáo viên tạo đề bằng cách tạo bài tập loại `exam` trên `assignment-manager.html`; hệ thống tạo/cập nhật bản ghi `exams` tương ứng và giữ liên kết hai chiều qua `assignmentId` / `examId`. Khi đề bị hủy, `status = cancelled` và `cancelledAt` được ghi; đề `draft`/`cancelled` không được trả cho học sinh.

### 4.6 Assignment — `assignments[]`

Bài tập tự luyện và đề kiểm tra do giáo viên quản lý (24 bản ghi).

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `a1`… hoặc `a<timestamp>` |
| `title` | string | có | Tiêu đề |
| `subtitle` | string | có | Mô tả phụ, ví dụ `Bài tập tự luyện 04 · Chương 2` |
| `type` | string | có | `assignment` \| `exam` |
| `typeLabel` | string | có | `Bài tập` \| `Đề kiểm tra` |
| `course` | string | có | Tên môn (denormalized) |
| `courseId` | string | có | Khóa học chứa bài |
| `chapter` | string | có | `Chương 1`…`Chương 5` hoặc `Toàn phần` |
| `questionCount` | number | có | Số câu hỏi |
| `minutes` | number | có | Thời lượng làm bài (phút) |
| `dueAt` | string ISO \| null | có | Hạn nộp, ISO 8601 UTC đầy đủ; kiểm tra không trước hôm nay |
| `status` | string | có | `open` \| `draft` \| `closed` |
| `closedAt` | string ISO \| null | có | Thời điểm đóng/lưu trữ; khác `null` khi `status = closed` |
| `archivedAt` | string ISO \| null | có | Thời điểm lưu trữ dài hạn; mặc định `null` |
| `examId` | string | có với `type = exam` | Liên kết tới `exams.id`; chuỗi rỗng nếu chưa tạo bản ghi đề |

Khi giáo viên đổi trạng thái sang `closed`, `closedAt` được đặt; nếu là đề kiểm tra thì bản ghi `exams` liên quan chuyển `cancelled` và nhận `cancelledAt`. Nhân bản luôn tạo bản `draft` với `examId` mới.

### 4.7 Submission — `submissions[]`

Bài nộp tự luận (seed, 40 bản ghi) được giáo viên chấm. Seed gắn tất cả với `courseId = c1` và `classCode = CTK46A`.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `s1`… |
| `name` | string | có | Tên sinh viên (denormalized) |
| `studentCode` | string | có | Mã sinh viên |
| `classCode` | string | có | Lớp |
| `courseId` | string | có | Khóa học chứa bài nộp |
| `submittedAt` | string ISO | có | Thời điểm nộp (UTC) |
| `status` | string | có | `pending` \| `graded` \| `weak` \| `disabled` |
| `score` | number \| null | có | Điểm 0–10; `null` khi chưa chấm |
| `feedback` | string | có | Nhận xét của giáo viên |
| `questionTitle` | string | có | Tiêu đề câu hỏi |
| `questionDesc` | string | có | Nội dung đề |
| `answerText` | string | có | Bài làm của sinh viên |
| `maxScore` | number | có | Điểm tối đa, `10` |
| `type` | string | có | `Tự luận` |
| `warning` | boolean | không | Được thêm khi giáo viên bật "cảnh báo sinh viên" |
| `gradedAt` | string ISO \| null | có | Thời điểm chấm; `null` khi chưa chấm |
| `disabledAt` | string ISO \| null | có | Thời điểm vô hiệu hóa bài nộp |
| `disabledReason` | string | có | Lý do vô hiệu hóa; bắt buộc khác rỗng khi `status = disabled` |

Khi lưu điểm: `score`, `feedback`, `warning`, `gradedAt = new Date().toISOString()`, `status = warning ? "weak" : "graded"`. Bài nộp bị vô hiệu hóa không thể chấm cho đến khi giáo viên kích hoạt lại.

Dữ liệu mẫu có đủ bốn trạng thái: `s40` ở trạng thái `disabled` với `disabledAt = "2026-11-24T03:00:00.000Z"` và `disabledReason = "Bài nộp lỗi định dạng ký tự"`; các bản ghi còn lại bao phủ `pending`, `graded`, `weak`.

**Lưu ý lưu trữ:** màn chấm điểm đọc/ghi bản sao tại khóa `calculuslab:grading-submissions` (seed từ `CL_DATA.submissions`), không ghi trực tiếp vào `calculuslab:submissions`. Hai khóa có cùng cấu trúc; `submissions` là nơi lưu bài luyện tập do học sinh tạo.

### 4.8 PracticeSubmission — bản ghi trong `submissions[]` với `type: "practice"`

Sinh ra từ màn Luyện tập, dùng chung mảng `submissions` với bài tự luận.

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | string | `p-<userId>-<questionId>` (cố định theo cặp người–câu) |
| `type` | string | `practice` |
| `questionId` | string | Khóa câu hỏi luyện tập |
| `questionLabel` | string | Nhãn chuyên đề |
| `topic` | string | Chuyên đề |
| `difficulty` | string | Mức độ |
| `studentId` | string | `accounts.id` (tham chiếu mềm) |
| `studentName` | string | Tên hiển thị |
| `courseId` | string | `c1` — khóa học của bộ câu hỏi luyện tập |
| `selectedIndex` | number | Phương án đã chọn |
| `written` | string | Phần trình bày tay (tối đa 400 ký tự) |
| `correct` | boolean | Đúng/sai do `CLAPI.checkPracticeAnswer()` trả về |
| `score` | number | `points` nếu đúng, ngược lại 0 |
| `maxScore` | number | Điểm tối đa của câu |
| `submittedAt` | string ISO | Thời điểm làm |
| `gradedAt` | null | Bài luyện tập chấm tự động, không có mốc chấm tay |
| `disabledAt`, `disabledReason` | null / string | Mặc định `null` và chuỗi rỗng |

### 4.9 Lecture — `lectures[]`

Bài giảng do giáo viên soạn (8 bản ghi).

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `l1`… hoặc `l<timestamp>` |
| `title` | string | có | Tiêu đề bài giảng |
| `course` | string | có | Tên môn (denormalized) |
| `courseId` | string | có | Khóa học chứa bài giảng; quyết định quyền sửa |
| `chapter` | string | có | `Chương 1`… |
| `status` | string | có | `draft` \| `published` \| `closed` |
| `content` | string | có | HTML nội dung bài giảng |
| `expression` | string | có | Hàm số cho đồ thị động, ví dụ `x^2-2*x+1` |
| `xMin`, `xMax` | number | có | Miền vẽ |
| `tangent` | boolean | có | Bật đường tiếp tuyến |
| `tangentAt` | number | có | Hoành độ tiếp điểm |
| `updatedAt` | string ISO | có | Thời điểm lưu gần nhất; hiển thị "đã lưu lúc …" |
| `closedAt` | string ISO \| null | có | Thời điểm đóng bài giảng |
| `archivedAt` | string ISO \| null | có | Thời điểm lưu trữ; mặc định `null` |

Mọi thao tác lưu nháp, tự lưu, xuất bản, đóng bài đều gọi `CLAPI.saveOwnedCollection("lectures", …, courseId)`, hàm này kiểm tra `instructorIds` trước khi ghi.

### 4.10 BankQuestion — `questionBank[]`

Ngân hàng câu hỏi của giáo viên (16 bản ghi).

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `q1`… hoặc `q<timestamp>` |
| `content` | string | có | Nội dung câu hỏi |
| `topic` | string | có | Chuyên đề, ví dụ `Giới hạn & liên tục` |
| `chapter` | string | có | `Chương 1`… |
| `type` | string | có | `mcq` (trắc nghiệm) \| `essay` (tự luận) |
| `difficulty` | string | có | `easy` \| `medium` \| `hard` |
| `points` | number | có | Điểm |
| `options` | string[4] | có | Bốn phương án; câu tự luận là bốn chuỗi rỗng |
| `correctIndex` | number | có | 0–3; `-1` với câu tự luận |
| `usage` | number | có | Số lần đã dùng (mặc định 0) |
| `status` | string | có | `active` \| `archived` (thay cho boolean `archived`) |
| `archivedAt` | string ISO \| null | có | Thời điểm lưu trữ; `null` khi `status = active` |

### 4.11 Flashcard — `flashcards[]`

24 thẻ công thức.

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | string | `f1`…`f24` |
| `topic` | string | Chuyên đề lọc |
| `front` | string | Mặt trước (câu hỏi) |
| `back` | string | Mặt sau (trả lời) |
| `example` | string | Ví dụ minh họa |

### 4.12 Progress — `progress` (object)

Số liệu tiến độ hiển thị của học sinh demo; được `CLStats.compute()` hợp nhất với bài nộp luyện tập và kết quả kiểm tra.

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `average` | number | Điểm trung bình |
| `averageDelta` | number | Chênh lệch so với kỳ trước |
| `completionPercent` | number | Tỷ lệ hoàn thành (%) |
| `completedLessons` | number | Số bài đã hoàn thành |
| `totalLessons` | number | Tổng số bài |
| `exercises` | number | Số bài tập đã làm |
| `weeklyExercises` | number | Số bài tập trong tuần |
| `studyHours` | number | Số giờ học |
| `goalPercent` | number | Mức đạt mục tiêu (%) |
| `streakDays` | number | Chuỗi ngày học liên tiếp |
| `weeklyGoal` | object | `{ done, total }` — mục tiêu tuần |
| `recentScores` | number[] | Điểm 8 lần gần nhất, dùng vẽ biểu đồ phong độ |
| `recentExams` | object[] | `{ id, title, date, score, result }` |
| `mastery` | object[] | `{ topic, percent, tone }`; `tone`: `success` \| `primary` \| `warning` \| `danger` |

### 4.13 Notification — `notifications[]`

12 thông báo mẫu, gắn với vai trò người nhận.

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | string | `n1`…`n12` |
| `role` | string | `student` \| `teacher` \| `admin` — thông báo chỉ hiển thị cho vai trò này |
| `title` | string | Tiêu đề |
| `description` | string | Nội dung ngắn |
| `time` | string | Chuỗi hiển thị, ví dụ `10 phút trước` (không phải timestamp) |
| `read` | boolean | Đã đọc hay chưa |

### 4.14 Analytics — `analytics` (object)

KPI trang bảng điều khiển quản trị (không phải dữ liệu tính động).

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `totalAccounts` | number | Tổng tài khoản |
| `accountGrowth` | string | Mô tả tăng trưởng, ví dụ `+12,5% so với tháng trước` |
| `totalCourses` | number | Tổng khóa học |
| `courseBreakdown` | string | Phân bố trạng thái khóa học |
| `totalEnrollments` | number | Tổng lượt ghi danh |
| `enrollmentsNote` | string | Ghi chú kỳ dữ liệu |
| `completionRate` | number | Tỷ lệ hoàn thành (%) |
| `completionGrowth` | string | Mô tả tăng trưởng |
| `monthlyEnrollments` | object[] | `{ label, value }` theo tháng |
| `reportRange` | string | Khoảng báo cáo hiển thị |
| `courseEffectiveness` | object[] | `{ title, enrolled, completion }` |

### 4.15 SystemConfig — `systemConfig` (object)

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `systemName` | string | Tên hệ thống |
| `supportEmail` | string | Email hỗ trợ (kiểm tra định dạng khi lưu) |
| `timezone` | string | Múi giờ, ví dụ `(UTC+07:00) Hà Nội` |
| `allowRegistration` | boolean | Cho phép đăng ký mới |
| `maintenanceMode` | boolean | Bật chế độ bảo trì |

### 4.16 DemoAccount — `demoAccounts[]`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `code` | string | Mã đăng nhập nhanh |
| `role` | string | Vai trò |
| `label` | string | Nhãn hiển thị (`Học sinh`, `Giáo viên`, `Quản trị viên`) |

## 5. Dữ liệu runtime trong `localStorage`

| Khóa (sau tiền tố `calculuslab:`) | Kiểu | Nơi ghi | Mô tả |
| --- | --- | --- | --- |
| `session` | object \| null | `js/auth.js` (đăng nhập), đăng xuất xóa | Phiên hiện tại |
| `accounts` | Account[] | `admin-users.html`, `profile.html`, `register.html` | Tài khoản (seed lần đầu từ `CL_DATA.accounts`) |
| `courses` | Course[] | `admin-courses.html`, `js/admin.js` | Khóa học và `instructorIds` |
| `assignments` | Assignment[] | `assignment-manager.html` | Bài tập/đề và liên kết `examId` |
| `exams` | Exam[] | `assignment-manager.html` | Bộ đề và vòng đời |
| `submissions` | Submission[] | `practice.html` | Bài luyện tập của học sinh |
| `grading-submissions` | Submission[] | `js/grading.js` | Bản sao bài tự luận dùng để chấm, seed từ `CL_DATA.submissions` |
| `lectures` | Lecture[] | `lesson-editor.html` | Bài giảng |
| `questionBank` | BankQuestion[] | `question-bank.html` | Ngân hàng câu hỏi |
| `notifications` | Notification[] | `notifications.html`, `nav.js` | Thông báo và trạng thái đã đọc |
| `systemConfig` | SystemConfig | `admin-dashboard.html`, `js/admin.js` | Cấu hình hệ thống |
| `exam-state:<examId>` | ExamState | `js/exam.js` | Bài kiểm tra đang làm, tự lưu |
| `exam-results` | ExamResult[] | `js/exam.js` | Kết quả các lần nộp, tối đa 20 bản ghi |
| `lesson-progress` | object | `lesson-view.html` | Bản đồ `{ chapterId: true }` chặng đã học |
| `practice-progress:<userId>` | object | `practice.html` | Tiến độ luyện tập theo người dùng |
| `flashcards-known` | string[] | `js/flashcards.js` | Id các thẻ đã thuộc |
| `class-warnings` | string[] | `class-stats.html` | Id sinh viên yếu đã gửi cảnh báo |
| `settings-<userId>` / `settings-guest` | Settings | `settings.html`, `nav.js` | Giao diện, ngôn ngữ, tùy chọn thông báo |
| `demo-fail` | boolean | `js/api.js` | Bật lỗi mạng mô phỏng để trình diễn trạng thái lỗi |

### 5.1 `session`

```json
{
  "userId": "u-001",
  "role": "student",
  "loginAt": "2026-12-10T09:15:00.000Z"
}
```

`currentUser()` đọc `session.userId`, tra bảng `accounts` và trả về bản ghi công khai (không có `password`). Đăng nhập chấp nhận `code`, `email` hoặc `studentCode` (không phân biệt hoa thường); chặn khi `status` là `pending`/`cancelled` hoặc sai vai trò đã chọn.

### 5.2 `exam-state:<examId>`

```json
{
  "examId": "exam-gk1",
  "startedAt": 1796355600000,
  "durationSec": 1800,
  "answers": { "e1": 0, "e2": 2 },
  "flags": { "e3": true },
  "index": 3,
  "submitted": false,
  "submittedAt": null,
  "reason": "",
  "updatedAt": 1796355900000
}
```

`answers` và `flags` là bản đồ theo `question.id`. `startedAt` và `updatedAt` dùng epoch milliseconds để tính đồng hồ và tự lưu. Khi hết giờ hoặc nộp tay, `submitted = true`, `submittedAt` là ISO UTC, `reason` nhận `manual` hoặc `timeout`. Bản ghi được kiểm tra hợp lệ bằng `examId`, `startedAt` và `answers` trước khi dùng lại.

### 5.3 `exam-results[]`

```json
{
  "id": "er-1796356200000",
  "examId": "exam-gk1",
  "title": "Kiểm tra Giữa kỳ: Giải tích 1",
  "studentId": "u-001",
  "studentName": "Nguyễn Văn A",
  "score": 8.5,
  "totalPoints": 10,
  "correctCount": 17,
  "totalQuestions": 20,
  "durationUsedSec": 1620,
  "submittedAt": "2026-12-10T09:45:00.000Z",
  "reason": "manual"
}
```

Bản ghi mới được chèn đầu mảng (`unshift`) và mảng bị cắt còn 20 phần tử.

### 5.4 `lesson-progress`

```json
{ "c1-ch1": true, "c1-ch2": true, "c2-ch1": true }
```

Lưu theo trình duyệt, không tách theo người dùng.

### 5.5 `practice-progress:<userId>`

```json
{
  "userId": "u-001",
  "ids": ["q1", "q3", "q7"],
  "completedAt": "2026-12-09T15:20:00.000Z"
}
```

`completedAt` là `null` khi chưa hoàn thành toàn bộ bộ lọc hiện tại.

### 5.6 `settings-<userId>` / `settings-guest`

```json
{
  "theme": "light",
  "language": "vi",
  "email": true,
  "assignments": true,
  "grading": true,
  "news": false
}
```

Giá trị mặc định khi chưa có bản ghi: `theme: "light"`, `language: "vi"`, `email/assignments/grading: true`, `news: false`. Khách dùng khóa `settings-guest`; mỗi tài khoản có cấu hình riêng.

### 5.7 Ghi chú về `class-warnings`

Mảng id sinh viên yếu (lấy từ danh sách cảnh báo của trang thống kê lớp) đã được gửi cảnh báo; dùng để đổi nút "Gửi cảnh báo" thành "Đã gửi". Dữ liệu dùng chung theo trình duyệt, không theo lớp hay giáo viên.

## 6. Nguồn dữ liệu: `mock-data.js` và `db.json`

`js/mock-data.js` định nghĩa `window.CL_DATA` gồm 15 khóa: `accounts`, `courses`, `chapters`, `practiceQuestions`, `exams`, `assignments`, `submissions`, `lectures`, `questionBank`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts`. Sau khi khai báo, seed được chuẩn hóa một lần: gắn `instructorIds` cho khóa học, `courseId`/`examId` cho học liệu, `status`/`cancelledAt` cho chương, vòng đời cho bài nộp, bài giảng và ngân hàng câu hỏi.

`db.json` là **bộ dữ liệu mẫu chuẩn (canonical)** của bài, gồm 8 collection chính theo đặc tả — `accounts`, `courses`, `chapters`, `lectures`, `assignments`, `exams`, `submissions`, `questionBank` — cùng các khối bổ trợ. Tệp được đồng bộ cùng cấu trúc và giá trị với `js/mock-data.js`, dùng để:

- tham chiếu cấu trúc dữ liệu khi đọc đặc tả;
- chạy `npx json-server db.json --port 3000` để xem dữ liệu thô;
- nạp dữ liệu ban đầu (seeding) khi chuyển sang backend thật.

Khi chạy `file://`, website đọc trực tiếp `window.CL_DATA` trong `js/mock-data.js`; `db.json` không phải nguồn thực thi nhưng phải được cập nhật đồng bộ mỗi khi sửa dữ liệu mẫu.

## 7. Danh mục enum

| Nhóm | Giá trị | Nhãn hiển thị |
| --- | --- | --- |
| `account.role` | `student` / `teacher` / `admin` | Học sinh / Giáo viên / Quản trị viên |
| `account.status` | `approved` / `pending` / `cancelled` | Đã duyệt / Chờ duyệt / Đã hủy |
| `course.status` | `open` / `pending` / `draft` / `archived` | Đang mở / Chờ duyệt / Bản nháp / Đã lưu trữ |
| `chapter.status` | `active` / `cancelled` | Đang dạy / Đã hủy |
| `assignment.type` | `assignment` / `exam` | Bài tập / Đề kiểm tra |
| `assignment.status` | `open` / `draft` / `closed` | Đang mở / Bản nháp / Đã đóng |
| `exam.status` | `draft` / `published` / `cancelled` | Bản nháp / Đã xuất bản / Đã hủy |
| `submission.status` | `pending` / `graded` / `weak` / `disabled` | Chờ chấm / Đã chấm / Cảnh báo yếu / Đã vô hiệu hóa |
| `submission.type` | `Tự luận` / `practice` | Tự luận / bài luyện tập (bản ghi kỹ thuật) |
| `lecture.status` | `draft` / `published` / `closed` | Bản nháp / Đã xuất bản / Đã đóng |
| `questionBank.type` | `mcq` / `essay` | Trắc nghiệm / Tự luận |
| `questionBank.difficulty` | `easy` / `medium` / `hard` | Dễ / Trung bình / Khó |
| `questionBank.status` | `active` / `archived` | Đang dùng / Đã lưu trữ |
| `practiceQuestion.difficulty` | `Dễ` / `Trung bình` / `Khó` | (dùng trực tiếp làm nhãn) |
| `chapter.accent` | `violet` / `teal` | Tông màu tím / xanh ngọc |
| `mastery.tone` | `success` / `primary` / `warning` / `danger` | Màu thanh tiến độ |
| `settings.theme` | `light` / `dark` | Sáng / Tối |
| `settings.language` | `vi` / `en` | Tiếng Việt / Tiếng Anh (demo chỉ đổi nhãn đã lưu) |
| `exam-state.reason` | `manual` / `timeout` | Nộp tay / Hết giờ tự nộp |

## 8. Quy tắc nghiệp vụ ảnh hưởng dữ liệu

1. **Đăng nhập:** tìm tài khoản theo `code`/`email`/`studentCode`; chỉ cho vào khi `status = approved`; chuyển hướng theo `role` (`student` → `index.html`, `teacher` → `lesson-editor.html`, `admin` → `admin-dashboard.html`).
2. **Đăng ký:** tạo tài khoản `pending`, không cho đăng nhập đến khi quản trị viên duyệt; email phải chưa tồn tại.
3. **Duyệt tài khoản:** quản trị viên đổi `status` giữa `approved`, `pending`, `cancelled`.
4. **Khóa học:** mã khóa học (`code`) duy nhất; tên tối thiểu 5 ký tự; mô tả tối thiểu 10 ký tự; trạng thái `pending` cần quản trị viên duyệt trước khi `open`; chuyển `archived` ghi `archivedAt`, rời `archived` đặt lại `null`.
5. **Quyền giảng viên:** mọi thao tác ghi học liệu gọi `CLAPI.requireInstructor(courseId)` hoặc `CLAPI.saveOwnedCollection(...)`. Giáo viên chỉ được sửa khóa có `id` trong `courses.instructorIds`; nếu không, API ném lỗi `status = 403` và giao diện hiển thị thông báo. Quản trị viên bỏ qua kiểm tra. Việc ẩn nút chỉ là lớp bảo vệ bổ sung, không thay thế kiểm tra API.
6. **Chương:** có `status` (`active`/`cancelled`) và `cancelledAt`; chương bị hủy không hiển thị trong lộ trình đang dạy.
7. **Bài tập:** `dueAt` dùng ISO 8601 UTC đầy đủ (có hậu tố `.000Z`); không được trước ngày hiện tại; `status` chuyển `draft` → `open` → `closed`; đóng bài ghi `closedAt`; nhân bản luôn tạo bản `draft`; `archivedAt` dành cho lưu trữ dài hạn. Bài loại `exam` giữ `questionCount` và `minutes` khớp với `questionCount` và `durationSec / 60` của bản ghi `exams` tương ứng.
8. **Đề kiểm tra:** tạo bài loại `exam` sẽ tạo/cập nhật bản ghi trong `exams`; xuất bản ghi `publishedAt`; hủy đề đặt `status = cancelled` và `cancelledAt`. Đề `draft`/`cancelled` không được trả cho học sinh.
9. **Không lộ đáp án:** `CLAPI.practiceQuestionsForStudent()` và `CLAPI.fetchExamForStudent()` lược bỏ `correctIndex` (và `answer` với câu luyện tập). Việc so sánh đáp án nằm trong `CLAPI.checkPracticeAnswer()` và `CLAPI.evaluateExam()`.
10. **Chấm bài:** điểm bắt buộc trong khoảng 0–10, chấp nhận dấu phẩy thập phân; bật cảnh báo đặt `status = weak`, ngược lại `graded`; lưu `gradedAt` ISO UTC. Giáo viên phải phụ trách `courseId` của bài nộp.
11. **Vô hiệu hóa bài nộp:** chuyển `status = disabled`, ghi `disabledAt` và bắt buộc nhập `disabledReason`; bài bị vô hiệu hóa không chấm được cho đến khi kích hoạt lại (trạng thái quay về `pending`, `weak` hoặc `graded` theo điểm đã có).
12. **Ngân hàng câu hỏi:** câu `mcq` phải có đủ bốn đáp án và một đáp án đúng; câu `essay` dùng `correctIndex = -1`, `options` toàn chuỗi rỗng; lưu trữ đặt `status = archived`, `archivedAt` ISO thay vì xóa; khôi phục đặt `status = active`, `archivedAt = null`.
13. **Luyện tập:** mỗi cặp (người dùng, câu hỏi) chỉ có một bản ghi; làm lại sẽ ghi đè bản ghi cũ thay vì tạo mới.
14. **Kiểm tra:** trạng thái làm bài tự lưu sau ~300 ms mỗi thay đổi; nộp bài tạo bản ghi trong `exam-results` và giữ tối đa 20 kết quả gần nhất; hết giờ tự nộp với `reason = timeout`.
15. **Tiến độ:** `CLStats.compute()` cộng bài luyện tập vào `exercises`/`studyHours`, tính lại điểm trung bình từ `exam-results`, không ghi đè dữ liệu seed.
16. **Thông báo:** lọc theo `role` của người đang đăng nhập; trạng thái `read` lưu trên từng bản ghi trong collection dùng chung.
17. **Cài đặt:** giao diện và tùy chọn thông báo lưu riêng theo `settings-<userId>`; `nav.js` đọc cấu hình này để áp dụng theme trước khi trang hiển thị.
18. **Trạng thái lỗi demo:** bật `calculuslab:demo-fail = true` khiến mọi lời gọi `CLAPI.run()` ném lỗi để trình diễn trạng thái lỗi tải.

## 9. Ghi chú khi mở rộng lên backend

- Các khóa ngoại `courses.instructorIds`, `lectures.courseId`, `assignments.courseId`, `assignments.examId`, `submissions.courseId`, `exams.courseId`, `exams.assignmentId`, `chapters.courseId` đã sẵn sàng chuyển thành khóa ngoại thật trong cơ sở dữ liệu quan hệ.
- Các tham chiếu mềm còn lại (`submissions.name`, `submissions.studentCode`, `exam-results.studentId`, `notifications.role`, `progress`) nên chuẩn hóa tiếp thành `studentId → accounts.id`, `userId → accounts.id`.
- `exams[]` đã tách khỏi `assignments[]`; khi lên backend nên tách thêm bảng `exam_questions` và không bao giờ trả `correctIndex` trong endpoint dành cho học sinh.
- Quy tắc 403 theo `instructorIds` và quy tắc ẩn đáp án phải được cài đặt lại ở server; kiểm tra phía client hiện tại chỉ mô phỏng.
- `exam-state` dùng epoch milliseconds nội bộ; khi đồng bộ nhiều thiết bị nên lưu `startedAt`/`updatedAt` dạng ISO UTC và khóa theo `(examId, studentId)`.
- `lesson-progress`, `flashcards-known`, `class-warnings` hiện dùng chung theo trình duyệt; cần khóa theo `userId` nếu nhiều người dùng cùng thiết bị.
- `progress` là số liệu mẫu; nên tính động từ dữ liệu bài nộp và kết quả kiểm tra thay vì lưu cứng.
- Mật khẩu đang lưu thuần văn bản; backend cần băm (bcrypt/argon2) và không trả về trường `password`.
- `time` của thông báo là chuỗi hiển thị; nên thay bằng `createdAt` ISO để sắp xếp và định dạng động.
