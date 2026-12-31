# CalculusLab — Lược đồ dữ liệu (data schema)

Tài liệu mô tả cấu trúc dữ liệu của website CalculusLab theo đặc tả SV2: dữ liệu mẫu tĩnh, bộ dữ liệu chuẩn `db.json`, dữ liệu runtime trong `localStorage`, quan hệ khóa ngoại, vòng đời bản ghi, quy tắc phân quyền ở tầng API và các quy tắc nghiệp vụ ảnh hưởng đến dữ liệu.

## 1. Tổng quan

CalculusLab là website tĩnh (HTML + CSS + JavaScript thuần), không có máy chủ và cơ sở dữ liệu thật. Dữ liệu được tổ chức thành ba lớp:

| Lớp | Vị trí | Vai trò |
| --- | --- | --- |
| Dữ liệu hạt giống (seed) | `js/mock-data.js` → `window.CL_DATA` | Nguồn dự phòng và nguồn chính khi chạy trực tiếp bằng `file://`; được nạp sẵn khi tải trang |
| Dữ liệu mẫu chuẩn | `db.json` | Bộ JSON chuẩn gồm 8 collection chính theo đặc tả cùng 8 khóa bổ trợ (`lessons`, `practiceQuestions`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts`), đồng bộ với `js/mock-data.js`; khi chạy qua HTTP được `js/modules/data-source.js` đọc và gộp vào `localStorage`, đồng thời dùng được với JSON Server / REST API tương thích |
| Dữ liệu runtime | `localStorage`, tiền tố `calculuslab:` | Phiên đăng nhập, bản ghi người dùng tạo/sửa, tiến độ, kết quả làm bài, lịch sử Quiz nhanh và Gia sư AI |

Khi một tập dữ liệu được đọc lần đầu, `CLStore.getCollection(name, CL_DATA[name])` sao chép dữ liệu seed vào `localStorage` dưới khóa `calculuslab:<name>`. Từ đó mọi thao tác thêm/sửa/xóa ghi vào khóa này, không ảnh hưởng `js/mock-data.js` hay `db.json`. Khi chạy qua HTTP, `CLModules.dataSource.connect()` thử đọc `db.json` (hoặc REST API nếu có `?api=` / `calculuslab:api-base`) rồi gọi `CLStore.migrate()` để bổ sung bản ghi mẫu còn thiếu mà không ghi đè dữ liệu người dùng.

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
- **Định danh:** chuỗi, không phải UUID. Quy ước: `u-###` (tài khoản), `c#` (khóa học), `c#-ch#` (chương), `lesson-c#-#` (bài học 7 phần), `q#` / `q<timestamp>` / `qb-*` (câu hỏi luyện tập/ngân hàng), `pq-*` (câu luyện tập soạn mới), `a#` / `a<timestamp>` (bài tập, đề), `exam-*` / `exam-<timestamp>` (đề kiểm tra), `s#` (bài nộp), `l#` / `l<timestamp>` (bài giảng), `f#` / `f-*` (flashcard), `n#` (thông báo), `e#` (câu hỏi trong đề), `er-<timestamp>` (kết quả kiểm tra), `p-<userId>-<questionId>` (bài luyện tập).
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

courses ◄── chapters.courseId ──► lessons.chapterId
   ▲                              │
   ├── lectures.courseId          └──► lessons.courseId
   ├── lessons.courseId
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

Tám collection chính theo đặc tả: `accounts`, `courses`, `chapters`, `lectures`, `assignments`, `exams`, `submissions`, `questionBank`. Các khóa bổ trợ: `lessons`, `practiceQuestions`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts` (tổng 16 khóa gốc).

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

Seed: `c1` gồm `[u-002, u-102]` (giảng viên demo đồng phụ trách), `c2` gồm `[u-002, u-104]`, `c3` gồm `[u-108]`, `c4` gồm `[u-106]`, `c5` gồm `[u-102]`, `c6` gồm `[u-104]`. Khi quản trị viên tạo/sửa khóa học, `instructorIds` được suy ra từ tên giảng viên chọn trong form; quyền quản trị viên bỏ qua kiểm tra này. `courses[].lessons` hiện là `10` với `c1` và `6` với `c2`; các khóa `c3`–`c6` giữ số cũ.

### 4.3 Chapter — `chapters[]`

36 chương: Giải tích 1 có 10 chặng (`c1-ch1` … `c1-ch10`), Giải tích 2 có 6 chặng (`c2-ch1` … `c2-ch6`), bốn khóa `c3`–`c6` mỗi khóa 5 chặng như cũ. Dùng cho lộ trình học.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `c1-ch1`… |
| `courseId` | string | có | Khóa cha: `c1`…`c6` |
| `order` | number | có | Thứ tự chặng: 1–10 (`c1`), 1–6 (`c2`) hoặc 1–5 (`c3`–`c6`) |
| `title` | string | có | Tên chương/chặng |
| `description` | string | có | Mô tả ngắn |
| `accent` | string | có | `violet` \| `teal` (màu giao diện) |
| `formulaShort` | string | có | Công thức rút gọn hiển thị trên thẻ |
| `status` | string | có | `active` \| `cancelled` |
| `cancelledAt` | string ISO \| null | có | Thời điểm hủy chương; `null` khi còn hiệu lực |
| `content` | object | có | Nội dung bài học, xem bên dưới; 16 chương `c1`/`c2` có thêm các khối mở rộng ở `docs/data-schema.md` mục 4 |
| `lessonId` | string | có với `c1`/`c2` | Liên kết tới `lessons[].id`, ví dụ `lesson-c1-7` |
| `topic` | string | có với `c1`/`c2` | Nhãn chuyên đề của chặng, dùng cho bài học và ngân hàng câu hỏi |

`content` gồm:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `overview` | string | Tổng quan lý thuyết |
| `definition` | string | Định nghĩa trọng tâm |
| `formula` | string | Công thức chính |
| `example` | string | Ví dụ minh họa |
| `graph` | object | Cấu hình đồ thị động `{ expression, xMin, xMax, tangentAt }` |

### 4.4 PracticeQuestion — `practiceQuestions[]`

Câu hỏi cho màn Luyện tập: 61 câu (45 câu `Trắc nghiệm` và 16 câu `Tự luận`). Đây là dữ liệu nội bộ có đáp án; API trả cho học sinh bản đã lược bỏ `correctIndex` nhưng giữ `answer` và `tolerance` để hiển thị đáp án tham khảo sau khi kiểm tra.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `q1`… và các câu soạn mới dạng `pq-*` |
| `topic` | string | có | Chuyên đề, ví dụ `Giới hạn`, `Tích phân & ứng dụng` |
| `topicTag` | string | có | Nhãn hiển thị, ví dụ `GIỚI HẠN • DẠNG CƠ BẢN` |
| `difficulty` | string | có | `Dễ` \| `Trung bình` \| `Khó` |
| `type` | string | có | `Trắc nghiệm` \| `Tự luận` |
| `points` | number | có | Điểm tối đa của câu |
| `prompt` | string | có | Câu dẫn |
| `formula` | string | có | Biểu thức/công thức của đề |
| `options` | string[] | có | Bốn phương án với câu trắc nghiệm; mảng rỗng với câu tự luận |
| `correctIndex` | number | có | Chỉ số phương án đúng (0–3); `-1` với câu tự luận; **không trả về cho học sinh** |
| `answer` | string | có | Nhãn đáp án đúng (`A`–`D`) với câu trắc nghiệm; đáp án/biểu thức tham chiếu (ví dụ `1/2`, `π/4`) với câu tự luận |
| `tolerance` | number | không | Khoan dung sai số cho câu tự luận dạng số; mặc định khi chấm là `0.01` |
| `steps` | object[] | có | Lời giải từng bước; mỗi bước `{ title, formula, note }` |

`CLAPI.practiceQuestionsForStudent()` trả về allowlist gồm `id, topic, topicTag, difficulty, type, points, prompt, formula, options, steps, answer, tolerance`. Khi học sinh kiểm tra, `CLAPI.checkPracticeAnswer(questionId, selectedIndex, writtenText)` so sánh với dữ liệu bên trong API và trả `{ questionId, selected, correct, correctIndex, answer, points, steps }`. Với câu tự luận, `selectedIndex` là `null`, `writtenText` được chuẩn hóa (dấu phẩy thập phân, phân số, `π`, `√`, biểu thức số học đơn giản qua `js/expr.js`) rồi so theo `tolerance`; nếu không so được theo số sẽ thử so chuỗi đã chuẩn hóa và trả `correct: null` khi chưa xác định được.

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
| `courseId` | string | `c1` hoặc `c2` — khóa học của câu hỏi luyện tập (lấy từ `question.courseId`, câu cũ suy ra từ tiền tố `pq-c2-`) |
| `selectedIndex` | number \| null | Phương án đã chọn; `null` với câu tự luận |
| `written` | string | Phần trình bày tay (tối đa 400 ký tự) hoặc đáp án/biểu thức học sinh nhập |
| `correct` | boolean \| null | Đúng/sai do `CLAPI.checkPracticeAnswer()` trả về (`null` nếu chưa chấm được) |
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

Ngân hàng câu hỏi của giáo viên (80 bản ghi: 64 câu mới soạn từ giáo trình Giải tích 1 & 2 và 16 câu cũ).

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `q1`… hoặc `q<timestamp>`, `qb-*` với câu soạn mới |
| `content` | string | có | Nội dung câu hỏi (có thể nhiều dòng, hiển thị bằng `<br>`) |
| `topic` | string | có | Chuyên đề; bộ lọc và ô chọn sinh động theo dữ liệu |
| `chapter` | string | có | `Chương 1` … `Chương 10` hoặc nhãn khác |
| `type` | string | có | `mcq` (trắc nghiệm) \| `essay` (tự luận) |
| `difficulty` | string | có | `easy` \| `medium` \| `hard` |
| `points` | number | có | Điểm |
| `options` | string[] | có | Bốn phương án với câu trắc nghiệm; câu tự luận là một chuỗi rỗng hoặc bốn chuỗi rỗng |
| `correctIndex` | number | có | 0–3; `-1` với câu tự luận |
| `usage` | number | có | Số lần đã dùng (mặc định 0) |
| `status` | string | có | `active` \| `archived` (thay cho boolean `archived`) |
| `archivedAt` | string ISO \| null | có | Thời điểm lưu trữ; `null` khi `status = active` |
| `solution` | string | không | Lời giải chi tiết |
| `answer` | string | không | Đáp án tham chiếu dạng chuỗi |
| `hints` | string[] | không | Gợi ý từng mức |
| `steps` | object[] | không | Các bước giải `{ title, formula, note }` |
| `courseId` | string | không | Khóa học liên quan (`c1`, `c2`) |
| `lessonId` | string | không | Bài học nguồn (`lesson-c1-7`, …) |

`question-bank.html` sinh danh sách chuyên đề, chương và bộ lọc từ dữ liệu đang có; khi sửa một câu, form dùng `Object.assign` để giữ nguyên các trường mở rộng không có trên giao diện. Nội dung nhiều dòng được render bằng `<br>`.

### 4.11 Flashcard — `flashcards[]`

72 thẻ công thức thuộc 22 chuyên đề (48 thẻ mới soạn thêm bên cạnh 24 thẻ cũ).

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | string | `f1`…`f24`, các thẻ mới dạng `f-c#-#` |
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

### 4.17 Lesson — `lessons[]` (bài học 7 phần)

16 bài học mới biên soạn từ giáo trình Giải tích 1 & 2: 10 bài `lesson-c1-1` … `lesson-c1-10` và 6 bài `lesson-c2-1` … `lesson-c2-6`. Mỗi bài gắn một chương qua `chapterId`; `lesson-view.html` dùng `CLModules.modernLesson` để dựng 7 phần, còn `lesson-editor.html` có studio sửa trực tiếp (lưu vào `calculuslab:lessons`).

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `id` | string | `lesson-c1-1` … `lesson-c2-6` |
| `courseId` | string | `c1` hoặc `c2` |
| `chapterId` | string | Trỏ tới `chapters[].id` |
| `order` | number | Thứ tự bài trong khóa |
| `topic` | string | Chuyên đề |
| `title`, `description`, `eyebrow`, `goal`, `formulaShort` | string | Thông tin hiển thị đầu bài và thẻ |
| `hook` | object | `{ title, story, question, whyItMatters, mapping: [[math, everyday], …] }` |
| `concept` | object | `{ body, plain, definitions: [{ term, statement, plain }], theorems: [{ name, statement, intuition }] }` |
| `visuals` | array | Mỗi phần tử `{ id, type, title, caption, learningGoal, config }`; `type` là `graph2d`, `graph3d`, `simulation`, `steps` hoặc `flashcard` |
| `examples` | array | `{ title, problem, steps: [{ text, formula, note }], answer, takeaway }` |
| `pitfalls` | array | `{ myth, whyWrong, fix }` |
| `exercises` | array | `type` là `mcq` (`options[4]`, `answer` là chỉ số), `input` (`answer` chuỗi, `tolerance`, `unit`) hoặc `steps` (`steps[]`, `answer`); kèm `level`, `prompt`, `formula`, `hints[]`, `solution`, `context` |
| `summary` | object | `{ points: string[], formulas: [{ name, formula, note }], next }` |

Tổng cộng 50 khối `visuals` (21 `graph2d`, 19 `graph3d`, 3 `simulation`, 5 `steps`, 2 `flashcard`) và 99 bài tập tự kiểm tra (48 `mcq`, 35 `input`, 16 `steps`). Cấu trúc chi tiết của từng loại `config` và quy tắc kiểm tra khi lưu studio nằm ở [`docs/data-schema.md`](docs/data-schema.md) mục 10.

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
| `lectures` | Lecture[] | `lesson-editor.html` | Bài giảng cũ (8 bản ghi) |
| `lessons` | Lesson[] | `lesson-editor.html` (studio 7 phần) | 16 bài học 7 phần; đọc bởi `lesson-view.html` |
| `questionBank` | BankQuestion[] | `question-bank.html` | Ngân hàng 80 câu hỏi |
| `notifications` | Notification[] | `notifications.html`, `nav.js` | Thông báo và trạng thái đã đọc |
| `systemConfig` | SystemConfig | `admin-dashboard.html`, `js/admin.js` | Cấu hình hệ thống |
| `exam-state:<examId>` | ExamState | `js/exam.js` | Bài kiểm tra đang làm, tự lưu |
| `exam-results` | ExamResult[] | `js/exam.js` | Kết quả các lần nộp, tối đa 20 bản ghi |
| `lesson-progress:<userId>` | object | `lesson-view.html` | Bản đồ `{ "<chapterId>": true, "updatedAt": "<ISO UTC>" }` các chặng đã đánh dấu “Đã hiểu bản chất” |
| `mistake-notebook:<userId>` | object[] | `lesson-view.html` (bài học mới và giao diện cũ), `practice.html` (xóa bẫy) | Sổ tay lỗi sai; phần tử `{ id, source: "trap", chapterId, chapterTitle, chapterOrder, courseId, courseTitle, myth, whyWrong, counterExample, correctWay, savedAt }`, `id` dạng `<chapterId>-trap-<index>` |
| `practice-progress:<userId>` | object | `practice.html` | Tiến độ luyện tập theo người dùng |
| `flashcards-known` | string[] | `js/flashcards.js` | Id các thẻ đã thuộc |
| `class-warnings` | string[] | `class-stats.html` | Id sinh viên yếu đã gửi cảnh báo |
| `settings-<userId>` / `settings-guest` | Settings | `settings.html`, `nav.js` | Giao diện, ngôn ngữ, tùy chọn thông báo |
| `demo-fail` | boolean | `js/api.js` | Bật lỗi mạng mô phỏng để trình diễn trạng thái lỗi |
| `quizAttempts` | QuizAttempt[] | `js/modules/mini-quiz.js` | Lịch sử Quiz nhanh, tối đa 50 bản ghi `{ id, userId, score, total, percent, createdAt }` |
| `aiTutorSessions` | AiTutorSession[] | `js/modules/tutor.js` | Kết quả Gia sư AI đã chấp nhận, tối đa 50 bản ghi `{ id, userId, userName, role, input, mode, label, resultText, explanation, decision, createdAt }` |
| `data-source-meta` | object | `js/modules/data-source.js` | Trạng thái kết nối gần nhất `{ mode, label, base, lastSync }` |
| `api-base` | string | `js/modules/data-source.js` | Địa chỉ JSON Server / REST API tùy chọn |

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

### 5.4 `lesson-progress:<userId>`

```json
{ "c1-ch7": true, "c2-ch1": true, "updatedAt": "2026-12-27T03:15:00.000Z" }
```

Khóa tách theo `session.userId`; mỗi lần đánh dấu/bỏ đánh dấu ghi lại `updatedAt` ISO UTC. Khóa cũ không có hậu tố `<userId>` không còn được dùng.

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

`js/mock-data.js` định nghĩa `window.CL_DATA` gồm 16 khóa: `accounts`, `courses`, `chapters`, `practiceQuestions`, `exams`, `assignments`, `submissions`, `lectures`, `questionBank`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts`, `lessons`. Sau khi khai báo, seed được chuẩn hóa một lần: gắn `instructorIds` cho khóa học, `courseId`/`examId` cho học liệu, `status`/`cancelledAt` cho chương, `lessonId`/`topic` cho chương Giải tích 1 & 2, vòng đời cho bài nộp, bài giảng và ngân hàng câu hỏi. Số lượng hiện tại: 36 chương, 16 bài học 7 phần, 61 câu luyện tập, 80 câu ngân hàng, 72 flashcard.

`db.json` là **bộ dữ liệu mẫu chuẩn (canonical)** của bài, gồm 8 collection chính theo đặc tả — `accounts`, `courses`, `chapters`, `lectures`, `assignments`, `exams`, `submissions`, `questionBank` — cùng `lessons` và các khối bổ trợ (`practiceQuestions`, `flashcards`, `progress`, `notifications`, `analytics`, `systemConfig`, `demoAccounts`), tổng 16 khóa gốc. Tệp được đồng bộ cùng cấu trúc và giá trị với `js/mock-data.js`, dùng để:

- tham chiếu cấu trúc dữ liệu khi đọc đặc tả;
- được ứng dụng đọc trực tiếp khi chạy qua web server tĩnh thuần và gộp vào `localStorage` (không ghi đè dữ liệu đã có);
- làm **dữ liệu dùng chung** cho `server.py` (máy chủ LAN, cổng mặc định 8787) — mọi máy đọc/ghi qua `/api`, tệp đính kèm lưu trong `uploads/`; xem [docs/chay-qua-mang-lan.md](docs/chay-qua-mang-lan.md);
- chạy `npx json-server db.json --port 3000` rồi kết nối bằng `?api=http://127.0.0.1:3000` (chế độ cũ);
- nạp dữ liệu ban đầu (seeding) khi chuyển sang backend thật.

Khi chạy `file://`, website đọc trực tiếp `window.CL_DATA` trong `js/mock-data.js`. Khi chạy qua HTTP, `js/modules/data-source.js` ưu tiên `?api=`/`calculuslab:api-base`, rồi tự dò máy chủ CalculusLab cùng nguồn (`GET api/health` hoặc header `X-CL-Server` khi `HEAD db.json`) → chế độ `server`, tiếp đó tới `db.json` tĩnh, và quay về LocalStorage + `mock-data.js` nếu mọi nguồn mạng lỗi. Ở chế độ `server`, máy chủ là nguồn chuẩn cho mọi collection và mọi màn hình CRUD ghi qua `CLAPI.writeRecord`/`updateSystemConfig`/`saveLesson` lên `/api` trước khi cập nhật bản sao cục bộ; máy khác nhận thay đổi nhờ polling `/api/meta` mỗi 2 giây. Ở chế độ cục bộ (không có máy chủ), các thao tác ghi chỉ lưu trong `localStorage`. Chi tiết API, giao thức đồng bộ và khóa lưu trữ mới ở [docs/data-schema.md](docs/data-schema.md) mục 11. `db.json` phải được cập nhật đồng bộ mỗi khi sửa dữ liệu mẫu.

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
| `practiceQuestion.type` | `Trắc nghiệm` / `Tự luận` | Trắc nghiệm / Tự luận (tự chấm theo đáp án/biểu thức) |
| `lesson.visualType` | `graph2d` / `graph3d` / `simulation` / `steps` / `flashcard` | Đồ thị 2D / Hình 3D / Mô phỏng / Các bước / Thẻ ghi nhớ |
| `lesson.exerciseType` | `mcq` / `input` / `steps` | Trắc nghiệm / Điền đáp số / Suy luận từng bước |
| `lesson.exercise.level` | `Dễ` / `Trung bình` / `Khó` | Mức độ bài tập trong bài học |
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
9. **Không lộ chỉ số đáp án:** `CLAPI.fetchExamForStudent()` lược bỏ `correctIndex`; `CLAPI.practiceQuestionsForStudent()` lược bỏ `correctIndex` nhưng trả `answer`/`tolerance` để hiển thị đáp án tham khảo sau khi kiểm tra. Việc so sánh đáp án nằm trong `CLAPI.checkPracticeAnswer()` (cả trắc nghiệm và tự luận) và `CLAPI.evaluateExam()`.
10. **Chấm bài:** điểm bắt buộc trong khoảng 0–10, chấp nhận dấu phẩy thập phân; bật cảnh báo đặt `status = weak`, ngược lại `graded`; lưu `gradedAt` ISO UTC. Giáo viên phải phụ trách `courseId` của bài nộp.
11. **Vô hiệu hóa bài nộp:** chuyển `status = disabled`, ghi `disabledAt` và bắt buộc nhập `disabledReason`; bài bị vô hiệu hóa không chấm được cho đến khi kích hoạt lại (trạng thái quay về `pending`, `weak` hoặc `graded` theo điểm đã có).
12. **Ngân hàng câu hỏi:** câu `mcq` phải có đủ bốn đáp án và một đáp án đúng; câu `essay` dùng `correctIndex = -1`, `options` gồm chuỗi rỗng; lưu trữ đặt `status = archived`, `archivedAt` ISO thay vì xóa; khôi phục đặt `status = active`, `archivedAt = null`. Khi sửa, giữ nguyên các trường mở rộng `solution`, `answer`, `hints`, `steps`, `courseId`, `lessonId`; bộ lọc chuyên đề/chương sinh từ dữ liệu hiện có.
13. **Luyện tập:** mỗi cặp (người dùng, câu hỏi) chỉ có một bản ghi; làm lại sẽ ghi đè bản ghi cũ thay vì tạo mới. Câu trắc nghiệm chấm theo `correctIndex`; câu tự luận (`type = "Tự luận"` hoặc không có `options`) chấm trong `CLAPI` theo `tolerance` (dùng `question.tolerance` nếu là số dương, ngược lại `0.01`), trả `correct: null` nếu không xác định được; `submissions[].selectedIndex = null` với câu tự luận và `courseId` lấy từ `question.courseId` hoặc tiền tố `pq-c2-`.
14. **Kiểm tra:** trạng thái làm bài tự lưu sau ~300 ms mỗi thay đổi; nộp bài tạo bản ghi trong `exam-results` và giữ tối đa 20 kết quả gần nhất; hết giờ tự nộp với `reason = timeout`.
15. **Tiến độ:** `CLStats.compute()` cộng bài luyện tập vào `exercises`/`studyHours`, tính lại điểm trung bình từ `exam-results`, không ghi đè dữ liệu seed.
16. **Thông báo:** lọc theo `role` của người đang đăng nhập; trạng thái `read` lưu trên từng bản ghi trong collection dùng chung.
17. **Cài đặt:** giao diện và tùy chọn thông báo lưu riêng theo `settings-<userId>`; `nav.js` đọc cấu hình này để áp dụng theme trước khi trang hiển thị.
18. **Trạng thái lỗi demo:** bật `calculuslab:demo-fail = true` khiến mọi lời gọi `CLAPI.run()` ném lỗi để trình diễn trạng thái lỗi tải.
19. **Bài học 7 phần:** `lesson-view.html` chọn bài theo `chapterId` (`lesson.id === chapter.lessonId` hoặc `lesson.chapterId === chapter.id`); với `c1`/`c2` dùng `CLModules.modernLesson`, các khóa khác giữ giao diện cũ. Bài tập tự kiểm tra trong bài không tạo `submissions`.
20. **Studio bài học:** chỉ ghi khi JSON hợp lệ và giáo viên có quyền với `courseId` của bài (`CLAPI.saveOwnedCollection("lessons", …, courseId)`); khóa học không phụ trách bị vô hiệu hóa biểu mẫu; lưu vào `calculuslab:lessons`, không ghi ngược seed.
21. **Thư viện đồ thị:** `gallery.html` dùng `CLViz2D`/`CLViz3D`/`CLGraph`; 62 thẻ (22 hàm một biến, 8 nhiều biến, 16 tương tác 2D, 16 không gian 3D) phân theo 12 dạng và 3 cấp độ; modal tạo instance mới khi mở và gọi `destroy()` khi đóng để dừng animation; không cần WebGL.

## 9. Ghi chú khi mở rộng lên backend

- Các khóa ngoại `courses.instructorIds`, `lectures.courseId`, `lessons.courseId`, `lessons.chapterId`, `chapters.lessonId`, `assignments.courseId`, `assignments.examId`, `submissions.courseId`, `exams.courseId`, `exams.assignmentId`, `chapters.courseId` đã sẵn sàng chuyển thành khóa ngoại thật trong cơ sở dữ liệu quan hệ.
- Các tham chiếu mềm còn lại (`submissions.name`, `submissions.studentCode`, `exam-results.studentId`, `notifications.role`, `progress`) nên chuẩn hóa tiếp thành `studentId → accounts.id`, `userId → accounts.id`.
- `exams[]` đã tách khỏi `assignments[]`; khi lên backend nên tách thêm bảng `exam_questions` và không bao giờ trả `correctIndex` trong endpoint dành cho học sinh.
- Quy tắc 403 theo `instructorIds` và quy tắc kiểm tra đáp án phía server phải được cài đặt lại ở backend; kiểm tra phía client hiện tại chỉ mô phỏng.
- `exam-state` dùng epoch milliseconds nội bộ; khi đồng bộ nhiều thiết bị nên lưu `startedAt`/`updatedAt` dạng ISO UTC và khóa theo `(examId, studentId)`.
- `flashcards-known`, `class-warnings` hiện dùng chung theo trình duyệt; cần khóa theo `userId` nếu nhiều người dùng cùng thiết bị. `lesson-progress:<userId>` và `mistake-notebook:<userId>` đã tách theo người dùng.
- `progress` là số liệu mẫu; nên tính động từ dữ liệu bài nộp và kết quả kiểm tra thay vì lưu cứng.
- Mật khẩu đang lưu thuần văn bản; backend cần băm (bcrypt/argon2) và không trả về trường `password`.
- `time` của thông báo là chuỗi hiển thị; nên thay bằng `createdAt` ISO để sắp xếp và định dạng động.
