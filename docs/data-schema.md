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
- được ứng dụng đọc trực tiếp khi chạy qua HTTP và gộp vào `localStorage` (không ghi đè dữ liệu đã có);
- chạy `npx json-server db.json --port 3000` rồi kết nối bằng `?api=http://127.0.0.1:3000`;
- nạp dữ liệu ban đầu (seeding) khi chuyển sang backend thật.

Khi chạy `file://`, website đọc trực tiếp `window.CL_DATA` trong `js/mock-data.js`. Khi chạy qua HTTP, `js/modules/data-source.js` ưu tiên REST API nếu được cấu hình, sau đó tới `db.json`, và quay về LocalStorage + `mock-data.js` nếu mọi nguồn mạng lỗi. Studio bài học gửi `PATCH /lessons/:id` khi kết nối JSON Server và cập nhật bản sao cục bộ; các màn hình CRUD khác ghi vào `localStorage`. `db.json` phải được cập nhật đồng bộ mỗi khi sửa dữ liệu mẫu. Xem [lược đồ nguồn gốc công thức và ứng dụng đời sống](docs/data-schema.md#11-nguồn-gốc-công-thức-ứng-dụng-đời-sống-và-mục-lục).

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
21. **Thư viện đồ thị:** `gallery.html` dùng `CLViz2D`/`CLViz3D`/`CLGraph`; modal tạo instance mới khi mở và gọi `destroy()` khi đóng để dừng animation; không cần WebGL.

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

---

# CalculusLab — Bổ sung lược đồ dữ liệu (bản nâng cấp)

Tài liệu này chỉ mô tả **các trường, khóa và cấu trúc mới được bổ sung** trong đợt nâng cấp. Phần lược đồ nền (các collection, trường cũ, quan hệ và quy tắc chung) được giữ nguyên trong [`data-schema.md`](../data-schema.md). Mọi tên trường dưới đây khớp 100% với `js/mock-data.js`, `db.json` và mã đọc/ghi trong `js/*.js`, các trang `.html`.

## 1. Quy ước chung được giữ nguyên

- `localStorage` chỉ dùng tiền tố `calculuslab:` (qua `CLStore.read/write/remove`).
- Mọi thời điểm mới đều là chuỗi ISO 8601 UTC đầy đủ (`2026-12-20T02:00:00.000Z`), `null` khi sự kiện chưa xảy ra.
- `window.CL_DATA` (`js/mock-data.js`) và `db.json` đồng bộ cấu trúc: `db.json` được sinh trực tiếp từ `CL_DATA` với đúng 16 khóa gốc.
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

Áp dụng cho 16 chương của Giải tích 1 (`c1-ch1` … `c1-ch10`) và Giải tích 2 (`c2-ch1` … `c2-ch6`). Chương không có dữ liệu mới (các khóa `c3`–`c6`) vẫn đọc an toàn nhờ giá trị mặc định trong `lesson-view.html`.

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

### 4.7 `conceptOrigin` — Nguồn gốc phát minh & Ứng dụng vượt ngoài Toán học

Đối tượng mô tả hành trình khám phá của khái niệm chính trong chương. Có mặt trên cả 16 chương Giải tích 1 & 2 (`content.conceptOrigin`) và 8 bài giảng seed (`lectures[].conceptOrigin`). Cấu trúc:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `crisis` | đối tượng | Bài toán bế tắc ban đầu: `{ title: string, story: string, failedAttempt: string }`. |
| `invention` | đối tượng | Ý tưởng phát minh: `{ title: string, ahaMoment: string, era: string, formulaAnatomy: FormulaSymbol[] }`. |
| `applications` | mảng | 3–4 ứng dụng thực tế, mỗi phần tử `{ field, icon, useCase, howItWorks, example? }`. |
| `interactiveThought` | đối tượng | Câu hỏi tương tác “Nếu thiếu công thức này…”: `{ prompt: string, options: string[], correctIndex: number, explanation: string }`. |

`FormulaSymbol` trong `invention.formulaAnatomy`:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `symbol` | chuỗi | Ký hiệu/cụm ký hiệu hiển thị trong “Giải phẫu công thức” (ví dụ `"lim h→0"`, `"f'(x₀)"`, `"∫"`, `"dx"`, `"∇f"`, `"∬"`). |
| `meaning` | chuỗi | Ý nghĩa của ký hiệu trong công thức. |
| `ifMissing` | chuỗi \| không có | Trả lời “Nếu bỏ ký hiệu này thì công thức hỏng ở đâu?”. Trường mở rộng, không bắt buộc; giao diện bỏ qua nếu thiếu. |

`applications[]` — trường `field` dùng bộ nhãn chuẩn (giao diện ánh xạ màu/icon theo nhãn):

- `"AI & Data Science"`
- `"Vật lý & Kỹ thuật"`
- `"Kinh tế & Tài chính"`
- `"Đời sống & Y sinh"`

Trường `icon` là tên icon trong `CLUI.icon(name)` (ví dụ `cpu`, `brain`, `activity`, `heart-pulse`, `trending-up`, `map-pin`, `calculator`, `dna`). Trường `example` (chuỗi, không bắt buộc) là ví dụ số/thí nghiệm ngắn hiển thị khi mở rộng thẻ; nếu thiếu, giao diện dùng `howItWorks`.

Ghi chú:

- `correctIndex` của `interactiveThought` chỉ dùng cục bộ ở `lesson-view.html`, không đi qua `CLAPI` và không thuộc luồng ẩn đáp án của đề luyện tập/đề thi.
- `js/mock-data.js` và `db.json` chứa cùng dữ liệu `conceptOrigin` trong các bản ghi chương và bài giảng cũ.
- Bài giảng `l1`, `l2`, `l4`, `l7` dùng chung nguồn gốc với chương tương ứng (`c1-ch2`, `c1-ch1`, `c1-ch3`, `c1-ch4`); `l3`, `l5`, `l6`, `l8` có `conceptOrigin` riêng.

## 5. `lectures` — trường mới

Áp dụng cho 8 bài giảng seed `l1`–`l8` và mọi bài giảng tạo mới trong `lesson-editor.html`.

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `realWorldAnalogy` | đối tượng \| `null` | Cùng cấu trúc với `chapters[].content.realWorldAnalogy` (`title`, `story`, `mapping[{ mathTerm, everydayEquivalent }]`, `whyItMatters`). `null` khi giảng viên để trống toàn bộ. |
| `commonTraps` | mảng | Mỗi phần tử `{ myth, whyWrong, counterExample, correctWay }`; mảng rỗng khi không có bẫy. |
| `conceptOrigin` | đối tượng \| `null` | Cùng cấu trúc với `chapters[].content.conceptOrigin` (mục 4.7). `null` khi giảng viên chưa nhập nội dung; `lesson-editor.html` chuẩn hóa về đối tượng rỗng hợp lệ trước khi lưu. |

Quy tắc lưu trong `lesson-editor.html`:

- `fillForm(lecture)` đổ dữ liệu vào phần “Ví dụ đời thường & bẫy thường gặp” và khối thu gọn “Nguồn gốc phát minh & Ứng dụng thực tiễn”; `captureForm()` ghi ngược vào `lecture.realWorldAnalogy`, `lecture.commonTraps` và `lecture.conceptOrigin`, đồng thời cập nhật `lecture.updatedAt`.
- Khối “Nguồn gốc phát minh & Ứng dụng thực tiễn” cho phép sửa `crisis` (`title`, `story`, `failedAttempt`), `invention` (`title`, `ahaMoment`, `era`, danh sách `formulaAnatomy` thêm/xóa dòng), tối đa 4 thẻ `applications` (chọn `field` từ bộ nhãn chuẩn, `icon`, `useCase`, `howItWorks`, `example`) và `interactiveThought` (`prompt`, các phương án, chọn đáp án đúng, `explanation`). Nút “Xem trước như học sinh” mở hộp thoại `#origin-preview-modal`, dựng đúng `CLUI.origin.journeyHtml` mà `lesson-view.html` dùng.
- Trước khi lưu (`saveCurrent`) hoặc tự lưu nháp, `CLAPI.requireInstructor(guardIds)` được kiểm tra với **cả** khóa học gốc của bài giảng (`lecture.courseId || CLAPI.courseIdByName(lecture.course)`) **và** khóa học đích đang chọn; thiếu quyền trong `courses[].instructorIds` sẽ nhận lỗi 403 và không ghi dữ liệu.
- `closeLecture` cũng kiểm tra `CLAPI.canManageCourse` trước khi đổi trạng thái; `createLecture` mặc định chọn khóa học đầu tiên mà giảng viên phụ trách.
- Khi bài giảng thuộc khóa học giảng viên không phụ trách, giao diện hiển thị khối cảnh báo `#editor-permission` và vô hiệu hóa nút lưu/xuất bản/đóng bài (kể cả nút xem trước nguồn gốc).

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
| `calculuslab:schemaVersion` | số nguyên | Phiên bản di trú trong trình duyệt, hiện là `4`. Ghi sau mỗi lần `CLStore.migrate()`. |
| `calculuslab:lesson-toc-collapsed` | `"0"` hoặc `"1"` | Trạng thái thu gọn mục lục trên máy tính. |
| `calculuslab:lesson-progress:<userId>` | đối tượng | Đánh dấu chặng đã hiểu bản chất theo từng người dùng: `{ "<chapterId>": true, ..., "updatedAt": "<ISO 8601 UTC>" }`. Ví dụ `{ "c1-ch1": true, "updatedAt": "2026-12-20T03:10:00.000Z" }`. |
| `calculuslab:mistake-notebook:<userId>` | mảng | Sổ tay lỗi sai của học sinh; phần tử là bẫy đã lưu từ `lesson-view.html`: `{ id, source: "trap", chapterId, chapterTitle, chapterOrder, courseId, courseTitle, myth, whyWrong, counterExample, correctWay, savedAt }`. `id` là `"<chapterId>-trap-<index>"`; `savedAt` là ISO 8601 UTC. |

Ghi chú về `mistake-notebook:<userId>`:

- `practice.html` đọc cùng khóa này để hiển thị thẻ “Bẫy kinh điển đã lưu” và cho phép bỏ bẫy khỏi sổ tay.
- Danh sách “Câu làm sai gần nhất” không lưu khóa riêng mà suy ra từ collection `calculuslab:submissions` (bản ghi `type: "practice"` của chính người dùng có `correct === false`, lấy bản mới nhất theo `questionId`, sắp xếp giảm dần theo `submittedAt`); giao diện không hiển thị đáp án đúng trước khi học sinh làm lại.

## 8. Di trú dữ liệu cũ (`CLStore.migrate`)

- `CLStore` tự động gọi `migrate(window.CL_DATA)` khi tải trang. Các bản ghi collection được ghép theo `id`; `fillMissing` bổ sung khóa còn thiếu mà không ghi đè giá trị đã có.
- Dữ liệu cũ (schema 1 hoặc 2) vì vậy tự nhận `conceptOrigin` mới cho chương/bài giảng seed mà không cần xóa `localStorage`; bài giảng do giảng viên tự tạo được thêm `conceptOrigin` rỗng khi lưu và chuẩn hóa khi tải trong `lesson-editor.html`.
- Dữ liệu hợp lệ cũ không bị xóa; người dùng đã tạo mới (bài giảng, tài khoản, thông báo) được giữ nguyên.
- Khi `localStorage` trống hoặc chứa dữ liệu hỏng/không đúng kiểu, các trang quay về dữ liệu seed trong `window.CL_DATA`.

## 9. Bổ sung Mốc 3 — nguồn dữ liệu, Quiz nhanh và Gia sư AI

### 9.1 `js/modules/data-source.js`

- Khi chạy `file://`, module giữ chế độ `local` (seed `window.CL_DATA` + LocalStorage), không gọi mạng.
- Khi chạy qua HTTP, module thử theo thứ tự: REST API (nếu có `?api=` hoặc khóa `calculuslab:api-base`), rồi `db.json` tương đối. Payload phải là object và có mảng `accounts`, `courses`, `exams`.
- Dữ liệu lấy được gọi `CLStore.migrate(data)` để bổ sung bản ghi mẫu còn thiếu, không ghi đè dữ liệu người dùng. Nếu lỗi, tự quay về LocalStorage + `mock-data.js`.
- Trạng thái nguồn: `CLModules.dataSource.status()` → `{ mode: "pending"|"loading"|"db.json"|"local", connected, label, detail, base, lastSync }`, đồng thời ghi lên `<html data-cl-source="...">`.

### 9.2 `calculuslab:quizAttempts`

Mảng tối đa 50 phần tử do `CLModules.miniQuiz` ghi khi hoàn thành 5 câu:

```json
{
  "id": "quiz-1798099346964",
  "userId": "u-001",
  "score": 4,
  "total": 5,
  "percent": 80,
  "createdAt": "2026-12-24T08:02:26.964Z"
}
```

### 9.3 `calculuslab:aiTutorSessions`

Mảng tối đa 50 phần tử do `CLModules.tutor` ghi khi người dùng chọn **Chấp nhận & lưu**:

```json
{
  "id": "ai-1798099400000-ab12",
  "userId": "u-001",
  "userName": "Nguyễn Văn A",
  "role": "student",
  "input": "đạo hàm của sin(x)*x",
  "mode": "derivative",
  "label": "Đạo hàm",
  "resultText": "f'(x) = cos(x) * x + sin(x)",
  "explanation": ["Bước 1 — ...", "Quy tắc tích: ...", "Bước cuối — ..."],
  "decision": "accepted",
  "createdAt": "2026-12-24T08:03:20.000Z"
}
```

`mode` nhận `derivative`, `integral` hoặc `concept`. Gia sư AI không gửi dữ liệu ra ngoài; toàn bộ phân tích và lưu trữ diễn ra trong trình duyệt.

## 10. Bổ sung học liệu Giải tích 1 & 2 trực quan

### 10.1 Quy mô dữ liệu hiện tại

| Khối dữ liệu | Số lượng | Ghi chú |
| --- | --- | --- |
| `chapters` | 36 | `c1`: 10 chặng (`c1-ch1` … `c1-ch10`); `c2`: 6 chặng (`c2-ch1` … `c2-ch6`); `c3`–`c6`: mỗi khóa 5 chặng như cũ |
| `lessons` | 16 | `lesson-c1-1` … `lesson-c1-10`, `lesson-c2-1` … `lesson-c2-6`; mỗi bài gắn một chương qua `chapterId` |
| `visuals` (trong 16 bài) | 50 khối | 21 `graph2d`, 19 `graph3d`, 3 `simulation`, 5 `steps`, 2 `flashcard`; mỗi bài 3 khối, trừ `lesson-c2-4` và `lesson-c2-6` có 4 khối |
| `exercises` (trong 16 bài) | 99 câu | 48 `mcq`, 35 `input`, 16 `steps`; mỗi bài 6–7 câu |
| `practiceQuestions` | 61 | 45 `Trắc nghiệm`, 16 `Tự luận` (51 câu mới soạn từ giáo trình) |
| `questionBank` | 80 | 64 câu mới kèm lời giải/gợi ý/các bước, bên cạnh 16 câu cũ |
| `flashcards` | 72 | 48 thẻ mới, tổng cộng 22 chuyên đề |
| `courses[].lessons` | `c1: 10`, `c2: 6` | Các khóa `c3`–`c6` giữ số cũ |

Mỗi chương thuộc `c1`/`c2` có thêm `lessonId` (trỏ tới `lessons[].id`) và `topic` (nhãn chuyên đề dùng cho ngân hàng câu hỏi); `content` của 16 chương này có đầy đủ các khối mới ở mục 4 (`realWorldAnalogy`, `plainExplanation`, `symbolGlossary`, `prerequisiteCheck`, `commonTraps`, `interactiveScenario`, `conceptOrigin`). Các chương `c3`–`c6` không có `lessonId` và giữ `content` 5 trường cũ.

### 10.2 `lessons[]` — bài học 7 phần

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `lesson-c1-1` … `lesson-c2-6` |
| `courseId` | string | có | `c1` hoặc `c2` |
| `chapterId` | string | có | Trỏ tới `chapters[].id`; quyết định lộ trình, URL `lesson-view.html?course=1|2&chapter=<order>` và tiến độ |
| `order` | number | có | Thứ tự bài trong khóa (1–10 với `c1`, 1–6 với `c2`) |
| `topic` | string | có | Chuyên đề hiển thị và dùng cho bộ lọc ngân hàng câu hỏi |
| `title` | string | có | Tiêu đề bài học |
| `description` | string | có | Mô tả ngắn dưới tiêu đề |
| `eyebrow` | string | có | Nhãn nhỏ phía trên tiêu đề |
| `goal` | string | có | Mục tiêu bài học trong khung “Mục tiêu bài học” |
| `formulaShort` | string | có | Công thức rút gọn |
| `hook` | object | có | Phần 1 — móc thực tế, xem 10.2.1 |
| `concept` | object | có | Phần 3 — khái niệm/định lý, xem 10.2.2 |
| `visuals` | array | có | Phần 2 — hình tương tác, xem 10.3 |
| `examples` | array | có | Phần 4 — ví dụ mẫu, xem 10.2.3 |
| `pitfalls` | array | có | Phần 5 — bẫy cần tránh, xem 10.2.4 |
| `exercises` | array | có | Phần 6 — bài tập tự kiểm tra, xem 10.2.5 |
| `summary` | object | có | Phần 7 — tổng kết, xem 10.2.6 |

Thứ tự hiển thị trên trang là: hook → visuals → concept → examples → pitfalls → exercises → summary.

#### 10.2.1 `hook`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `title` | string | Tiêu đề câu chuyện |
| `story` | string | Tình huống thực tế |
| `question` | string | Câu hỏi dẫn dắt |
| `whyItMatters` | string | Vì sao quan trọng |
| `mapping` | `[string, string][]` | Mỗi phần tử là cặp `[khái niệm toán học, hình ảnh đời thường]`; `modern-lesson.js` cũng đọc được dạng object `{ mathTerm, everydayEquivalent }` của chương cũ |

#### 10.2.2 `concept`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `body` | string | Lý thuyết cô đọng |
| `plain` | string | Cách hiểu đơn giản bằng lời |
| `definitions` | `{ term, statement, plain }[]` | Danh sách định nghĩa |
| `theorems` | `{ name, statement, intuition }[]` | Định lý, công thức và trực giác |

#### 10.2.3 `examples`

Mảng `{ title, problem, steps: [{ text, formula, note }], answer, takeaway }`. Trang hiển thị dạng mục gập/mở, từng bước có thể mở dần.

#### 10.2.4 `pitfalls`

Mảng `{ myth, whyWrong, fix }`. Nút “Lưu vào Sổ tay lỗi sai” lưu bản ghi vào `mistake-notebook:<userId>` (xem 10.6); nếu chương cũ dùng `commonTraps` thì `fix` tương đương `correctWay`.

#### 10.2.5 `exercises`

Mọi câu đều có `type`, `level` (`"Dễ" | "Trung bình" | "Khó"`), `prompt`, `formula`, `hints: string[]`, `solution`, `context`.

| `type` | Trường riêng | Ghi chú |
| --- | --- | --- |
| `mcq` | `options: string[4]`, `answer: number` | `answer` là chỉ số 0–3 của đáp án đúng |
| `input` | `answer: string`, `tolerance: number`, `unit: string` | Học sinh nhập số thập phân dấu phẩy/chấm hoặc phân số; so khớp với `answer` theo `tolerance` |
| `steps` | `steps: { title, formula, note }[]`, `answer: string` | Học sinh mở lần lượt từng bước; đánh dấu hoàn thành khi xem hết |

Bài tập trong bài học được tự kiểm tra cục bộ bởi `js/modules/modern-lesson.js`, không gọi `CLAPI` và không tạo bản ghi `submissions`. Trạng thái làm bài chỉ tồn tại trong phiên trang; riêng đánh dấu đã hiểu và bẫy đã lưu thì được ghi vào `localStorage`.

#### 10.2.6 `summary`

`{ points: string[], formulas: { name, formula, note }[], next: string }` — danh sách ý chính, bảng công thức và hướng học tiếp.

### 10.3 `visuals[]` và hai bộ vẽ đồ thị

Mỗi phần tử: `{ id, type, title, caption, learningGoal, config }`.

| `type` | `config` | Cách dựng |
| --- | --- | --- |
| `graph2d` | Cấu hình `CLViz2D`: `mode`, `expression`/`xExpr`/`yExpr`, `params`, `sliders`, miền `xMin/xMax/yMin/yMax`, `color`, `animation` | `CLViz2D.create(canvas, config)`; `mode`: `function`, `parametric`, `polar`, `sequence`, `riemann`, `area` |
| `graph3d` | Cấu hình `CLViz3D`: `kind`, biểu thức, miền, `camera`, `slices`, `animation` | `CLViz3D.create(canvas, config)`; `kind`: `surface`, `parametricSurface`, `revolution`, `spacecurve`, `vectorfield` |
| `simulation` | Dùng cấu hình kiểu `CLViz2D`; bài hiện tại dùng `mode: "riemann"` với `a`, `b`, `n`, `riemannMode`, `animation: { duration }` | `CLViz2D.create(canvas, config)` |
| `steps` | `steps: { title, formula, note }[]` | Khối bước có nút Tiếp/Trước/“Hiện tất cả” |
| `flashcard` | `cards: { front, back, example }[]` | Bộ thẻ lật tuần tự có nút Trước/Sau |

Quy ước biến trong biểu thức: `graph2d` dùng `x` cho `function`/`riemann`, `t` cho `parametric`/`polar`, `n` cho `sequence`; `graph3d` dùng `x,y` cho `surface`, `u,v` cho `parametricSurface`, `t` cho `spacecurve`, `x,y,z` cho `vectorfield`, `expression` theo `x` cho `revolution`. `js/viz/math.js` (`CLVizMath`) cung cấp bộ phân tích biểu thức an toàn dùng chung.

`CLViz2D.create()`/`CLViz3D.create()` trả về đối tượng có `destroy()`. Tùy chọn `interactive: false`, `animation: null`, `readout: false`, `compact: true` dùng cho thumbnail thư viện; `gallery.html` có 22 thẻ (8 hàm một biến, 4 nhiều biến, 4 tương tác 2D, 6 không gian 3D), modal phóng to tạo instance mới và gọi `destroy()` khi đóng hoặc nhấn Esc. Không dùng WebGL.

### 10.4 Luyện tập, tự luận và ngân hàng câu hỏi

- `practiceQuestions[]` có thêm các câu `type: "Tự luận"`: `options: []`, `correctIndex: -1`, `answer` (đáp án/biểu thức tham chiếu), `tolerance` (tùy chọn), `steps` là lời giải từng bước. Câu trắc nghiệm cũ và mới vẫn dùng `options[4]`, `correctIndex`, `answer` là nhãn đáp án.
- `CLAPI.safePracticeQuestion()` trả về allowlist gồm `id, topic, topicTag, difficulty, type, points, prompt, formula, options, steps, answer, tolerance`; `correctIndex` vẫn bị ẩn khỏi payload học sinh.
- `CLAPI.checkPracticeAnswer(questionId, selectedIndex, writtenText)`:
  - Nếu `selectedIndex` là số: so với `correctIndex` (trắc nghiệm).
  - Nếu `selectedIndex` là `null` và câu là `Tự luận` (hoặc không có `options`): chuẩn hóa dấu phẩy thành dấu chấm, phân số, `π`, `√`, biểu thức số học đơn giản qua `CLExpr.parse` rồi so với `numericShortAnswer(answer)`. Sai số cho phép là `tolerance` nếu là số dương, mặc định `0.01`. Nếu không so được theo số, thử so khớp chuỗi đã chuẩn hóa (bỏ khoảng trắng, `*`, `×`); không xác định được thì `correct: null`.
  - Trả `{ questionId, selected, correct, correctIndex, answer, points, steps }`; `practice.html` hiển thị phản hồi đúng/sai hoặc “chưa chấm được”, kèm “Đáp án tham khảo: …” khi có `answer`.
- `practice.html` nạp thêm `js/expr.js`; bộ lọc chuyên đề được sinh động từ dữ liệu (20 chuyên đề), ẩn vùng chọn đáp án với câu tự luận, bài nộp ghi `selectedIndex: null` cho câu tự luận và `courseId` suy ra từ `question.courseId` hoặc tiền tố `pq-c2-`.
- `questionBank[]` mở rộng thêm các trường `solution`, `answer`, `hints: string[]`, `steps: { title, formula, note }[]`, `courseId`, `lessonId`; câu `essay` có `correctIndex: -1`, `options` có thể gồm 1 chuỗi rỗng hoặc 4 chuỗi rỗng. `question-bank.html` sinh bộ lọc chuyên đề/chương từ dữ liệu thực tế, hiển thị nội dung xuống dòng bằng `<br>`, và khi sửa dùng `Object.assign` để giữ nguyên các trường mở rộng không có trên form.

### 10.5 Studio bài học trong `lesson-editor.html`

- Khối `#lesson-studio` đọc `lessons` qua `CLStore.getCollection("lessons", CL_DATA.lessons)` và `chapters`; lọc theo khóa Tất cả / Giải tích 1 (`c1`) / Giải tích 2 (`c2`), hiển thị 16 bài.
- Trường vô hướng: `ls-order`, `ls-chapter` (`chapterId`), `ls-topic`, `ls-title`, `ls-eyebrow`, `ls-formula` (`formulaShort`), `ls-description`, `ls-goal`. Bảy textarea JSON: `ls-json-hook`, `-concept`, `-visuals`, `-examples`, `-pitfalls`, `-exercises`, `-summary`.
- Kiểm tra trước khi lưu: `title` ≥ 4 ký tự, `topic` không rỗng, `order` là số nguyên 1–99, `chapterId` hợp lệ; JSON phải phân tích được và đúng kiểu object/array; `visuals[].type` thuộc `graph2d|graph3d|steps|simulation|flashcard` và `config` là object; `exercises[].type` thuộc `mcq|input|steps` và có `prompt`. Ô lỗi có `aria-invalid`.
- Studio chỉ mở cho giáo viên; các bài ngoài khóa phụ trách hiển thị ở chế độ chỉ đọc. `CLAPI.saveLesson` kiểm tra quyền trên khóa học của bài hiện tại và khóa học khi lưu.
- Nút **Xem trước như học sinh** dựng nội dung đang soạn và mục lục thu nhỏ trong hộp thoại. Nút **Mở trang học** mở bản đã lưu; nút hoàn tác có xác nhận và trang cảnh báo khi rời đi với thay đổi chưa lưu.

### 10.6 Khóa `localStorage` mới/cập nhật

| Khóa (sau `calculuslab:`) | Kiểu | Mô tả |
| --- | --- | --- |
| `lessons` | `Lesson[]` | 16 bài học 7 phần; sửa bởi studio trong `lesson-editor.html`; đọc bởi `lesson-view.html` |
| `lesson-progress:<userId>` | object | `{ "<chapterId>": true, "updatedAt": "<ISO UTC>" }` — các chặng đã đánh dấu “Đã hiểu bản chất”; dùng chung cho bài học mới và giao diện cũ |
| `mistake-notebook:<userId>` | array | Sổ tay lỗi sai; bản ghi bẫy từ bài học mới có `id: "<chapterId>-trap-<index>"`, `source: "trap"`, `chapterId`, `chapterTitle`, `chapterOrder`, `courseId`, `courseTitle`, `myth`, `whyWrong`, `counterExample`, `correctWay` (lấy từ `pitfall.fix`), `savedAt` ISO UTC. `practice.html` đọc cùng khóa này để hiển thị/xóa bẫy đã lưu |
| `chapters` | `Chapter[]` | 36 chương; `lesson-view.html` đọc danh sách chương từ `CL_DATA`, còn `CLStore.migrate()` gộp bản ghi seed vào LocalStorage khi chạy |
| `practiceQuestions` | `PracticeQuestion[]` | 61 câu luyện tập; `CLAPI` đọc từ seed `CL_DATA.practiceQuestions` (chưa có màn hình sửa trực tiếp) |

## 11. Nguồn gốc công thức, ứng dụng đời sống và mục lục

| Trường trên `lessons[]` | Kiểu | Quy tắc |
| --- | --- | --- |
| `hasFormula` | boolean | Chỉ dựng mục nguồn gốc khi giá trị là `true` và `formulaOrigins` có dữ liệu. |
| `formulaOrigins` | `FormulaOrigin[]` | Dữ liệu mẫu có 1–3 công thức trọng tâm mỗi bài. |
| `realLifeApplications` | `RealLifeApplication[]` | Dữ liệu mẫu có 4 ứng dụng mỗi bài, thuộc nhiều lĩnh vực. Mảng rỗng vẫn có mục ứng dụng với trạng thái trống. |

- `FormulaOrigin`: các chuỗi `id`, `formulaLabel`, `formulaDisplay`, `whyItExists`, `problemSolved`, `derivationBridge`, `ifMissing`, `eraContext`; `priorDifficulties: string[]`; `symbolAnatomy: { symbol, name, meaning, whyNeeded }[]` với các giá trị dạng chuỗi. `id` ổn định và duy nhất trong bài để tạo neo `#fo-…`.
- `RealLifeApplication`: các chuỗi `id`, `field`, `icon`, `title`, `purpose`, `howItConnects`, `concreteExample`; `tags: string[]`. Bộ lọc lấy nhãn từ `field` của các thẻ hiện có. Hai bộ seed chứa cùng 16 bài, 46 mục nguồn gốc và 64 ứng dụng.
- Di trú phiên bản 4: `CLStore` chuyển `lessons[].conceptOrigin` sang các trường mới còn thiếu trước khi bù dữ liệu seed. `crisis`/`invention` cung cấp câu chuyện và giải phẫu ký hiệu; `interactiveThought.explanation` bổ sung hệ quả khi thiếu công thức; `applications` cung cấp thẻ ứng dụng. Trường cũ, giá trị `false` và mảng rỗng được giữ nguyên.
- Studio có hai khối thu gọn để sửa nguồn gốc và ứng dụng. Tắt `hasFormula` sẽ ẩn, vô hiệu hóa và bỏ kiểm tra phần nguồn gốc, đồng thời giữ nội dung đã nhập. Ứng dụng cần ít nhất một mục hợp lệ khi lưu.
- Mục lục quét phần tử có `id` và `data-toc-title` theo thứ tự hiển thị. `#section-formula-origin` đứng sau trực quan; `#section-real-life-apps` đứng ngay trước điều hướng bài trước/sau. `window.rebuildLessonTOC()` ngắt observer cũ trước khi quét lại. Nút luyện tập mở `practice.html?lessonId=…`; trang luyện tập lọc theo `lessons[].topic` nếu có chuyên đề tương ứng.
- Studio lưu vào `calculuslab:lessons`; nếu kết nối JSON Server qua `?api=http://localhost:3000`, `CLAPI.saveLesson` gửi `PATCH /lessons/:id` rồi cập nhật bản sao cục bộ. Chế độ `file://` và khi không kết nối được JSON Server vẫn dùng LocalStorage. Khi phát hành seed mới, cập nhật đồng thời `db.json` và `js/mock-data.js`.

**Thử `hasFormula: false`:** mở bài `lesson-c1-1` trong studio, tắt công tắc và xem trước. Lưu rồi mở trang học: mục nguồn gốc biến mất, mục lục đánh số liền `01`–`09` và mục ứng dụng vẫn ở cuối bài. Bật lại và lưu để khôi phục.

