## Lược đồ schema 5

`CLStore.schemaVersion` là `5`; định dạng đồng bộ `file:///` vẫn dùng `#cl=` với payload `v: 2`. Hai seed `db.json` và `js/mock-data.js` có cùng nội dung JSON. HTTP dùng `db.json` để khởi tạo nếu không có JSON Server; cấu hình JSON Server qua `?api=http://localhost:3000`. Khi mở trực tiếp bằng `file:///`, trang dùng seed JavaScript và lưu cục bộ.

| Collection | Trường và quan hệ chính |
| --- | --- |
| `classLectures` | `courseId`, `chapterId`, `authorId`, `title`, `summary`, `body`, `graphs[]`, `attachments[]`, `status`, `createdAt`, `updatedAt`, `publishedAt`. |
| `assignments` | `courseId`, `authorId`, `title`, `instructions`, `graphs[]`, `attachments[]`, `hints[]`, `solutionSteps[]`, `solutionVisibility`, `dueAt`, `maxScore`, `allowedExtensions[]`, `maxFileSizeMb`, `allowLate`, `status`, các mốc lưu/đăng. |
| `assignmentSubmissions` | `assignmentId`, `studentId`, `studentName`, `files[]`, `note`, `status`, `late`, `submittedAt`, `updatedAt`, `score`, `feedback`, `gradedBy`, `gradedAt`. |
| `exams` | `courseId`, `authorId`, `title`, `description`, `durationMinutes`, `maxAttempts`, `shuffleQuestions`, `showResultMode`, `passScore`, `openAt`, `closeAt`, `questions[]` (mỗi câu có `id`, `prompt`, `options`, `correctIndex`, `points`, `explanation`), `status`, các mốc lưu/đăng. |
| `examAttempts` | `examId`, `studentId`, `questionOrder[]`, `answers`, `flags[]`, `startedAt`, `expiresAt`, `submittedAt`, `score`, `maxScore`, `correctCount`, `totalQuestions`, `status`, `autoGraded`. |
| `lectureQuestions` | `lectureId`, `courseId`, `studentId`, `studentName`, `question`, `createdAt`, `answer`, `repliedBy`, `repliedAt`. |
| `auditLogs` | `actorId`, `actorRole`, `action`, `targetType`, `targetId`, `detail`, `createdAt`. |
| `broadcasts` | `title`, `message`, `audience`, `severity`, `active`, `createdBy`, `createdAt`. |

Tệp đính kèm chỉ lưu `{id, name, mime, size, storage, uploadedAt}` trong bản ghi và bản sao JSON. Blob nằm trong IndexedDB `calculuslab_files`, hoặc RAM trong phiên nếu IndexedDB không khả dụng. Metadata đồng bộ được nhưng Blob không chuyển giữa trình duyệt/thiết bị. Khôi phục toàn bộ bằng giao diện chỉ hỗ trợ nguồn cục bộ; bản sao không chứa Blob. `floatingGraphState` lưu công thức, vị trí, kích thước và góc nhìn.

Schema 2–4 được nâng cấp tại chỗ: giữ tài khoản và ID, đổi `approved` thành `active`, giữ collection `lectures` và `submissions` cũ để tương thích. `chapters.orderIndex` dùng để sắp thứ tự chương; `courses.instructorIds` xác định phạm vi giảng viên. Đây là kiến trúc demo: phân quyền trên trình duyệt và JSON Server không phải lớp xác thực/ủy quyền cho dữ liệu sản xuất.

### 1. Quy ước chung được giữ nguyên

- `localStorage` chỉ dùng tiền tố `calculuslab:` (qua `CLStore.read/write/remove`).
- Mọi thời điểm mới đều là chuỗi ISO 8601 UTC đầy đủ (`2026-12-20T02:00:00.000Z`), `null` khi sự kiện chưa xảy ra.
- `window.CL_DATA` (`js/mock-data.js`) và `db.json` đồng bộ đủ 22 khóa gốc.
- `CLAPI` không bao giờ trả `password` khi đọc danh sách tài khoản (`publicAccount`) và ẩn `correctIndex` của câu hỏi luyện tập/đề kiểm tra khi trả cho học sinh (`safePracticeQuestion`, `safeExamQuestion`).

### 2. `accounts` — trường mới

Bản ghi mẫu dùng chung cho ba vai trò `student`, `teacher`, `admin`.

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `status` | `"pending" \| "active" \| "suspended" \| "cancelled"` | có | Trạng thái xét duyệt. Mặc định tài khoản mới chờ duyệt; có thể cho tự kích hoạt qua cấu hình. |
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

- Tài khoản mới do `register.html` tạo có `id: "u-<timestamp>"`, `code` theo vai trò và `status: "pending"` khi `requireApproval` bật.
- Đăng nhập bị chặn với tài khoản `pending` (thông báo chờ duyệt theo vai trò) và `cancelled` (kèm `cancelledReason`).
- Khi quản trị viên duyệt hoặc duyệt lại (`active`): giữ mốc duyệt đầu tiên trong `approvedAt`, xóa `cancelledAt` và `cancelledReason`. Khi hủy: cập nhật `cancelledAt` và bắt buộc nhập lý do.
- Khi duyệt tài khoản `teacher`, quản trị viên có thể chọn khóa học để gán: `id` giảng viên được thêm (không trùng lặp) vào `courses[].instructorIds`.
- `CL_AUTH.getPublicAccount()` trả các trường trên cho phiên đăng nhập nhưng **không bao giờ gồm `password`**.

### 3. `systemConfig` — trường mới

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `adminInviteCode` | chuỗi | Mã mời nội bộ để đăng ký vai trò `admin`; so khớp không phân biệt hoa thường. Giá trị seed: `"CL-ADMIN-2026"`. |
| `requireApproval` | boolean | Cờ cấu hình yêu cầu xét duyệt tài khoản (mặc định `true`). |

`admin-classroom.js` lưu cấu hình bằng cách chỉnh trên bản đọc mới nhất từ `CLStore.getObject("systemConfig", CL_DATA.systemConfig)`. Schema 5 thêm `weakStudentScoreThreshold` (5), `weakStudentMissingLimit` (2), `inactiveDaysAlert` (7), `maxUploadSizeMb` (10), `allowFileUpload` (`true`).

### 4. `chapters[].content` — trường mới

Áp dụng cho 16 chương của Giải tích 1 (`c1-ch1` … `c1-ch10`) và Giải tích 2 (`c2-ch1` … `c2-ch6`). Chương không có dữ liệu mới (các khóa `c3`–`c6`) vẫn đọc an toàn nhờ giá trị mặc định trong `lesson-view.html`.

#### 4.1 `realWorldAnalogy`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `title` | chuỗi | Tên ví dụ đời thường. |
| `story` | chuỗi | Mẩu chuyện/tình huống thực tế dẫn vào khái niệm. |
| `mapping` | mảng | Danh sách ánh xạ toán học ↔ đời thường, mỗi phần tử `{ mathTerm: string, everydayEquivalent: string }`. |
| `whyItMatters` | chuỗi | Lý do ví dụ quan trọng với người học. |

#### 4.2 `plainExplanation`

Chuỗi văn bản giải thích khái niệm bằng lời đơn giản, không dùng ký hiệu nặng.

#### 4.3 `symbolGlossary`

Mảng đối tượng, mỗi phần tử:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `symbol` | chuỗi | Ký hiệu toán học (ví dụ `"lim"`, `"Δx"`). |
| `pronunciation` | chuỗi | Cách đọc kèm tên tiếng Anh. |
| `plainMeaning` | chuỗi | Nghĩa đơn giản. |
| `example` | chuỗi | Ví dụ minh họa ngắn. |

#### 4.4 `prerequisiteCheck`

Mảng câu hỏi kiểm tra kiến thức nền (mục “Kiểm tra kiến thức cũ”), mỗi phần tử:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `question` | chuỗi | Nội dung câu hỏi. |
| `options` | `string[]` | Các phương án trả lời. |
| `correctIndex` | số nguyên | Chỉ số đáp án đúng trong `options` (dùng ngay trong nội dung chương ở `lesson-view.html`; không thuộc payload đề thi/luyện tập của `CLAPI`). |
| `rescueTip` | chuỗi | Gợi ý ôn lại khi trả lời sai. |

#### 4.5 `commonTraps`

Mảng bẫy thường gặp, mỗi phần tử:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `myth` | chuỗi | Hiểu lầm thường gặp. |
| `whyWrong` | chuỗi | Vì sao hiểu lầm đó sai. |
| `counterExample` | chuỗi | Phản ví dụ. |
| `correctWay` | chuỗi | Cách làm đúng. |

#### 4.6 `interactiveScenario`

Đối tượng kịch bản tương tác (`null` nếu chương không có):

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `prompt` | chuỗi | Hướng dẫn thao tác thanh trượt. |
| `paramLabel` | chuỗi | Tên tham số hiển thị. |
| `unit` | chuỗi | Đơn vị của tham số. |
| `min`, `max`, `step` | số | Miền và bước của thanh trượt. |
| `defaultValue` | số | Giá trị mặc định của thanh trượt. |
| `formulaNote` | chuỗi | Ghi chú công thức hiển thị theo giá trị hiện tại. |

#### 4.7 `conceptOrigin` — Nguồn gốc phát minh & Ứng dụng vượt ngoài Toán học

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
- Nguồn dữ liệu: `conceptOriginContent` + `lectureOriginMap` trong `js/mock-data.js` gắn vào chương (`chapters.forEach`) và bài giảng (`lectures.forEach`); `db.json` sinh trực tiếp từ `CL_DATA` nên mang đúng cùng dữ liệu.
- Bài giảng `l1`, `l2`, `l4`, `l7` dùng chung nguồn gốc với chương tương ứng (`c1-ch2`, `c1-ch1`, `c1-ch3`, `c1-ch4`); `l3`, `l5`, `l6`, `l8` có `conceptOrigin` riêng.

### 5. `lectures` — trường mới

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

### 6. `notifications` — trường mới và mẫu thông báo mới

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

### 7. Khóa `localStorage` mới

Bên cạnh các khóa đã có (`calculuslab:session`, `calculuslab:<collection>`, `calculuslab:practice-progress:<userId>`, `calculuslab:exam-state:<examId>`, `calculuslab:demo-fail`), đợt nâng cấp thêm (các khóa Mốc 3 và học liệu trực quan xem thêm ở mục 9.2, 9.3 và 10.6):

| Khóa | Kiểu giá trị | Mô tả |
| --- | --- | --- |
| `calculuslab:schemaVersion` | số nguyên | Phiên bản lược đồ dữ liệu hiện tại: `5`. Ghi sau `CLStore.migrate()`. |
| `calculuslab:lesson-progress:<userId>` | đối tượng | Đánh dấu chặng đã hiểu bản chất theo từng người dùng: `{ "<chapterId>": true, ..., "updatedAt": "<ISO 8601 UTC>" }`. Ví dụ `{ "c1-ch1": true, "updatedAt": "2026-12-20T03:10:00.000Z" }`. |
| `calculuslab:mistake-notebook:<userId>` | mảng | Sổ tay lỗi sai của học sinh; phần tử là bẫy đã lưu từ `lesson-view.html`: `{ id, source: "trap", chapterId, chapterTitle, chapterOrder, courseId, courseTitle, myth, whyWrong, counterExample, correctWay, savedAt }`. `id` là `"<chapterId>-trap-<index>"`; `savedAt` là ISO 8601 UTC. |

Ghi chú về `mistake-notebook:<userId>`:

- `practice.html` đọc cùng khóa này để hiển thị thẻ “Bẫy kinh điển đã lưu” và cho phép bỏ bẫy khỏi sổ tay.
- Danh sách “Câu làm sai gần nhất” không lưu khóa riêng mà suy ra từ collection `calculuslab:submissions` (bản ghi `type: "practice"` của chính người dùng có `correct === false`, lấy bản mới nhất theo `questionId`, sắp xếp giảm dần theo `submittedAt`); giao diện không hiển thị đáp án đúng trước khi học sinh làm lại.

### 8. Di trú dữ liệu cũ (`CLStore.migrate`)

- `CLStore` tự động gọi `migrate(window.CL_DATA)` khi tải trang. `fillMissing` bổ sung trường thiếu theo ID hoặc tên khóa; bước di trú riêng chuẩn hóa trạng thái và trường của schema cũ. Khi dùng JSON Server, tài khoản trùng ID lấy từ máy chủ và tài khoản chỉ có cục bộ vẫn được giữ.
- Dữ liệu cũ (schema 1 hoặc 2) vì vậy tự nhận `conceptOrigin` mới cho chương/bài giảng seed mà không cần xóa `localStorage`; bài giảng do giảng viên tự tạo được thêm `conceptOrigin` rỗng khi lưu và chuẩn hóa khi tải trong `lesson-editor.html`.
- Dữ liệu hợp lệ cũ không bị xóa; người dùng đã tạo mới (bài giảng, tài khoản, thông báo) được giữ nguyên.
- Khi `localStorage` trống hoặc chứa dữ liệu hỏng/không đúng kiểu, các trang quay về dữ liệu seed trong `window.CL_DATA`.

### 9. Bổ sung Mốc 3 — nguồn dữ liệu, Quiz nhanh và Gia sư AI

#### 9.1 `js/modules/data-source.js`

> Cập nhật 31/12/2026: module đã được mở rộng để đồng bộ qua mạng LAN với `server.py`; chi tiết đầy đủ ở **mục 11**. Tóm tắt hiện tại:

- Khi chạy `file://`, module giữ chế độ `local` (seed `window.CL_DATA` + LocalStorage), không gọi mạng.
- Thứ tự ưu tiên khi chạy qua HTTP:
  1. `?api=<địa chỉ>` hoặc khóa `calculuslab:api-base` → REST API chỉ định (máy chủ CalculusLab hoặc JSON Server tương thích).
  2. Tự dò máy chủ cùng nguồn: `GET api/health` (marker `calculuslab-server`) → chế độ `server`; hoặc `HEAD db.json` thấy header `X-CL-Server: calculuslab-server` → chế độ `server`.
  3. `GET db.json` tương đối → chế độ `db.json`.
  4. Lỗi/không có → LocalStorage + `mock-data.js` (`local`).
- Payload phải là object có mảng `accounts`, `courses`, `exams`. Ở chế độ `server`, máy chủ là nguồn chuẩn cho mọi collection; tài khoản chỉ có cục bộ được giữ theo danh sách `calculuslab:remote-account-ids`. Ở chế độ `db.json`, dữ liệu được gọi `CLStore.migrate(data)` để bổ sung bản ghi mẫu còn thiếu.
- Trạng thái nguồn: `CLModules.dataSource.status()` → `{ mode: "pending"|"loading"|"server"|"json-server"|"db.json"|"local", connected, label, detail, base, lastSync, rev, server, online }`, đồng thời ghi lên `<html data-cl-source="...">`.

#### 9.2 `calculuslab:quizAttempts`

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

#### 9.3 `calculuslab:aiTutorSessions`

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

### 10. Bổ sung học liệu Giải tích 1 & 2 trực quan

#### 10.1 Quy mô dữ liệu hiện tại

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

#### 10.2 `lessons[]` — bài học 7 phần

| Trường | Kiểu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| `id` | string | có | `lesson-c1-1` … `lesson-c2-6` |
| `courseId` | string | có | `c1` hoặc `c2` |
| `chapterId` | string | có | Trỏ tới `chapters[].id`; quyết định lộ trình, URL `lesson-view.html?course=1\|2&chapter=<order>` và tiến độ |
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

##### 10.2.1 `hook`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `title` | string | Tiêu đề câu chuyện |
| `story` | string | Tình huống thực tế |
| `question` | string | Câu hỏi dẫn dắt |
| `whyItMatters` | string | Vì sao quan trọng |
| `mapping` | `[string, string][]` | Mỗi phần tử là cặp `[khái niệm toán học, hình ảnh đời thường]`; `modern-lesson.js` cũng đọc được dạng object `{ mathTerm, everydayEquivalent }` của chương cũ |

##### 10.2.2 `concept`

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `body` | string | Lý thuyết cô đọng |
| `plain` | string | Cách hiểu đơn giản bằng lời |
| `definitions` | `{ term, statement, plain }[]` | Danh sách định nghĩa |
| `theorems` | `{ name, statement, intuition }[]` | Định lý, công thức và trực giác |

##### 10.2.3 `examples`

Mảng `{ title, problem, steps: [{ text, formula, note }], answer, takeaway }`. Trang hiển thị dạng mục gập/mở, từng bước có thể mở dần.

##### 10.2.4 `pitfalls`

Mảng `{ myth, whyWrong, fix }`. Nút “Lưu vào Sổ tay lỗi sai” lưu bản ghi vào `mistake-notebook:<userId>` (xem 10.6); nếu chương cũ dùng `commonTraps` thì `fix` tương đương `correctWay`.

##### 10.2.5 `exercises`

Mọi câu đều có `type`, `level` (`"Dễ" | "Trung bình" | "Khó"`), `prompt`, `formula`, `hints: string[]`, `solution`, `context`.

| `type` | Trường riêng | Ghi chú |
| --- | --- | --- |
| `mcq` | `options: string[4]`, `answer: number` | `answer` là chỉ số 0–3 của đáp án đúng |
| `input` | `answer: string`, `tolerance: number`, `unit: string` | Học sinh nhập số thập phân dấu phẩy/chấm hoặc phân số; so khớp với `answer` theo `tolerance` |
| `steps` | `steps: { title, formula, note }[]`, `answer: string` | Học sinh mở lần lượt từng bước; đánh dấu hoàn thành khi xem hết |

Bài tập trong bài học được tự kiểm tra cục bộ bởi `js/modules/modern-lesson.js`, không gọi `CLAPI` và không tạo bản ghi `submissions`. Trạng thái làm bài chỉ tồn tại trong phiên trang; riêng đánh dấu đã hiểu và bẫy đã lưu thì được ghi vào `localStorage`.

##### 10.2.6 `summary`

`{ points: string[], formulas: { name, formula, note }[], next: string }` — danh sách ý chính, bảng công thức và hướng học tiếp.

#### 10.3 `visuals[]` và hai bộ vẽ đồ thị

Mỗi phần tử: `{ id, type, title, caption, learningGoal, config }`.

| `type` | `config` | Cách dựng |
| --- | --- | --- |
| `graph2d` | Cấu hình `CLViz2D`: `mode`, `expression`/`xExpr`/`yExpr`, `params`, `sliders`, miền `xMin/xMax/yMin/yMax`, `color`, `animation` | `CLViz2D.create(canvas, config)`; `mode`: `function`, `parametric`, `polar`, `sequence`, `riemann`, `area` |
| `graph3d` | Cấu hình `CLViz3D`: `kind`, biểu thức, miền, `camera`, `slices`, `animation` | `CLViz3D.create(canvas, config)`; `kind`: `surface`, `parametricSurface`, `revolution`, `spacecurve`, `vectorfield` |
| `simulation` | Dùng cấu hình kiểu `CLViz2D`; bài hiện tại dùng `mode: "riemann"` với `a`, `b`, `n`, `riemannMode`, `animation: { duration }` | `CLViz2D.create(canvas, config)` |
| `steps` | `steps: { title, formula, note }[]` | Khối bước có nút Tiếp/Trước/“Hiện tất cả” |
| `flashcard` | `cards: { front, back, example }[]` | Bộ thẻ lật tuần tự có nút Trước/Sau |

Quy ước biến trong biểu thức: `graph2d` dùng `x` cho `function`/`riemann`, `t` cho `parametric`/`polar`, `n` cho `sequence`; `graph3d` dùng `x,y` cho `surface`, `u,v` cho `parametricSurface`, `t` cho `spacecurve`, `x,y,z` cho `vectorfield`, `expression` theo `x` cho `revolution`. `js/viz/math.js` (`CLVizMath`) cung cấp bộ phân tích biểu thức an toàn dùng chung.

`CLViz2D.create()`/`CLViz3D.create()` trả về đối tượng có `destroy()`. Tùy chọn `interactive: false`, `animation: null`, `readout: false`, `compact: true` dùng cho thumbnail thư viện; `gallery.html` có 62 thẻ (22 hàm một biến, 8 nhiều biến, 16 tương tác 2D, 16 không gian 3D), mỗi mục mang thêm `type`/`level`/`tex` để lọc theo 12 dạng và 3 cấp độ; modal phóng to tạo instance mới và gọi `destroy()` khi đóng hoặc nhấn Esc. Không dùng WebGL.

#### 10.4 Luyện tập, tự luận và ngân hàng câu hỏi

- `practiceQuestions[]` có thêm các câu `type: "Tự luận"`: `options: []`, `correctIndex: -1`, `answer` (đáp án/biểu thức tham chiếu), `tolerance` (tùy chọn), `steps` là lời giải từng bước. Câu trắc nghiệm cũ và mới vẫn dùng `options[4]`, `correctIndex`, `answer` là nhãn đáp án.
- `CLAPI.safePracticeQuestion()` trả về allowlist gồm `id, topic, topicTag, difficulty, type, points, prompt, formula, options, steps, answer, tolerance`; `correctIndex` vẫn bị ẩn khỏi payload học sinh.
- `CLAPI.checkPracticeAnswer(questionId, selectedIndex, writtenText)`:
  - Nếu `selectedIndex` là số: so với `correctIndex` (trắc nghiệm).
  - Nếu `selectedIndex` là `null` và câu là `Tự luận` (hoặc không có `options`): chuẩn hóa dấu phẩy thành dấu chấm, phân số, `π`, `√`, biểu thức số học đơn giản qua `CLExpr.parse` rồi so với `numericShortAnswer(answer)`. Sai số cho phép là `tolerance` nếu là số dương, mặc định `0.01`. Nếu không so được theo số, thử so khớp chuỗi đã chuẩn hóa (bỏ khoảng trắng, `*`, `×`); không xác định được thì `correct: null`.
  - Trả `{ questionId, selected, correct, correctIndex, answer, points, steps }`; `practice.html` hiển thị phản hồi đúng/sai hoặc “chưa chấm được”, kèm “Đáp án tham khảo: …” khi có `answer`.
- `practice.html` nạp thêm `js/expr.js`; bộ lọc chuyên đề được sinh động từ dữ liệu (20 chuyên đề), ẩn vùng chọn đáp án với câu tự luận, bài nộp ghi `selectedIndex: null` cho câu tự luận và `courseId` suy ra từ `question.courseId` hoặc tiền tố `pq-c2-`.
- `questionBank[]` mở rộng thêm các trường `solution`, `answer`, `hints: string[]`, `steps: { title, formula, note }[]`, `courseId`, `lessonId`; câu `essay` có `correctIndex: -1`, `options` có thể gồm 1 chuỗi rỗng hoặc 4 chuỗi rỗng. `question-bank.html` sinh bộ lọc chuyên đề/chương từ dữ liệu thực tế, hiển thị nội dung xuống dòng bằng `<br>`, và khi sửa dùng `Object.assign` để giữ nguyên các trường mở rộng không có trên form.

#### 10.5 Studio bài học trong `lesson-editor.html`

- Khối `#lesson-studio` đọc `lessons` qua `CLStore.getCollection("lessons", CL_DATA.lessons)` và `chapters`; lọc theo khóa Tất cả / Giải tích 1 (`c1`) / Giải tích 2 (`c2`), hiển thị 16 bài.
- Trường vô hướng: `ls-order`, `ls-chapter` (`chapterId`), `ls-topic`, `ls-title`, `ls-eyebrow`, `ls-formula` (`formulaShort`), `ls-description`, `ls-goal`. Bảy textarea JSON: `ls-json-hook`, `-concept`, `-visuals`, `-examples`, `-pitfalls`, `-exercises`, `-summary`.
- Kiểm tra trước khi lưu: `title` ≥ 4 ký tự, `topic` không rỗng, `order` là số nguyên 1–99, `chapterId` hợp lệ; JSON phải phân tích được và đúng kiểu object/array; `visuals[].type` thuộc `graph2d|graph3d|steps|simulation|flashcard` và `config` là object; `exercises[].type` thuộc `mcq|input|steps` và có `prompt`. Ô lỗi có `aria-invalid`.
- Quyền: `CLAPI.canManageCourse(lesson.courseId || courseId(chapter))`; khóa học không phụ trách bị vô hiệu hóa biểu mẫu. Lưu bằng `CLAPI.saveOwnedCollection("lessons", nextLessons, courseId)`, nên chỉ giáo viên phụ trách khóa mới ghi được; quản trị viên được bỏ qua kiểm tra theo `requireInstructor`.
- Có nút xem trước mở `lesson-view.html?course=1|2&chapter=<order>`, nút đặt lại có xác nhận, theo dõi thay đổi chưa lưu và cảnh báo `beforeunload`.

#### 10.6 Khóa `localStorage` mới/cập nhật

| Khóa (sau `calculuslab:`) | Kiểu | Mô tả |
| --- | --- | --- |
| `lessons` | `Lesson[]` | 16 bài học 7 phần; sửa bởi studio trong `lesson-editor.html`; đọc bởi `lesson-view.html` |
| `lesson-progress:<userId>` | object | `{ "<chapterId>": true, "updatedAt": "<ISO UTC>" }` — các chặng đã đánh dấu “Đã hiểu bản chất”; dùng chung cho bài học mới và giao diện cũ |
| `mistake-notebook:<userId>` | array | Sổ tay lỗi sai; bản ghi bẫy từ bài học mới có `id: "<chapterId>-trap-<index>"`, `source: "trap"`, `chapterId`, `chapterTitle`, `chapterOrder`, `courseId`, `courseTitle`, `myth`, `whyWrong`, `counterExample`, `correctWay` (lấy từ `pitfall.fix`), `savedAt` ISO UTC. `practice.html` đọc cùng khóa này để hiển thị/xóa bẫy đã lưu |
| `chapters` | `Chapter[]` | 36 chương; `lesson-view.html` đọc danh sách chương từ `CL_DATA`, còn `CLStore.migrate()` gộp bản ghi seed vào LocalStorage khi chạy |
| `practiceQuestions` | `PracticeQuestion[]` | 61 câu luyện tập; `CLAPI` đọc từ seed `CL_DATA.practiceQuestions` (chưa có màn hình sửa trực tiếp) |

Lưu ý: studio bài học ghi vào `calculuslab:lessons` của trình duyệt hiện tại, không tự ghi ngược `db.json`/`js/mock-data.js`; khi phát hành dữ liệu mẫu mới cần cập nhật cả hai tệp seed.

### 11. Bổ sung 31/12/2026 — máy chủ dùng chung, đồng bộ qua mạng LAN và tệp đính kèm

#### 11.1 Kiến trúc

- `server.py` (Python 3.8+, chỉ thư viện chuẩn, không cần Node/npm) chạy `ThreadingHTTPServer`:
  - Phục vụ tệp tĩnh trong thư mục chứa `server.py` (HTML/CSS/JS/ảnh/font), gửi `Cache-Control: no-cache, must-revalidate` và header `X-CL-Server: calculuslab-server` trên mọi phản hồi.
  - REST API tại `/api` đọc/ghi **một tệp JSON** (`--db`, mặc định `db.json` cạnh `server.py`).
  - Kho tệp tại `/api/files` (thư mục `--uploads`, mặc định `uploads/` cạnh tệp dữ liệu).
  - Không có xác thực/ủy quyền phía máy chủ; đây là máy chủ mô phỏng trong mạng LAN tin cậy (xem `docs/chay-qua-mang-lan.md`).
- Ghi dữ liệu: khóa `threading.RLock`; ghi ra tệp tạm cùng thư mục rồi `os.replace` (atomic); mỗi lần ghi làm thay đổi dữ liệu tăng `rev = max(now_ms, prev_rev + 1)`; lần khởi động đầu tiên (nếu chưa có) tự sao `db.json` → `db.backup.json` (tắt bằng `--no-backup`).
- Mọi phản hồi API gửi kèm `X-CL-Rev`; CORS mở (`Access-Control-Allow-Origin: *`, expose `X-CL-Rev`, `X-CL-Updated`, `X-CL-Server`, `Content-Disposition`); giới hạn thân request 40 MB; id tệp hợp lệ `^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$`.
- Các hằng số phía client (`js/modules/data-source.js`): `POLL_INTERVAL = 2000` ms, `PROBE_TIMEOUT = 2500` ms, `DB_TIMEOUT = 15000` ms, marker `SERVER_MARKER = "calculuslab-server"`.

#### 11.2 REST API

| Phương thức & đường dẫn | Hành vi |
| --- | --- |
| `GET /api` | Thông tin máy chủ (`name`, `version`, `rev`, danh sách `endpoints`) |
| `GET /api/health` | `{ name, version, rev, updatedAt, collections, counts }` — dùng để nhận diện máy chủ |
| `GET /api/meta` | `{ name, rev, updatedAt }` — vòng polling gọi mỗi 2 giây |
| `GET /api/db` | Toàn bộ `db.json` kèm `X-CL-Updated` (trả cả bản nháp) |
| `GET /api/<collection>` | Toàn bộ mảng/object của collection |
| `GET /api/<collection>/<id>` | Một bản ghi theo `id` (404 nếu không có) |
| `POST /api/<collection>` | Upsert theo `id` trong payload (nếu thiếu `id` thì máy chủ sinh id); không nhân bản id đã tồn tại; trả 201 bản ghi đã lưu |
| `PUT /api/<collection>/<id>` | Upsert với `id` lấy từ đường dẫn (ghi đè toàn bộ bản ghi, giữ `id`) |
| `PATCH /api/<collection>/<id>` | Gộp trường vào bản ghi hiện có; nếu chưa có thì tạo mới |
| `PATCH /api/<collection>` (collection dạng object như `systemConfig`) | Gộp khóa vào object, không xóa khóa khác |
| `DELETE /api/<collection>/<id>` | Xóa idempotent, trả `{ ok: true, id, removed: 0|1 }` (kể cả khi không còn bản ghi) |
| `POST /api/files` | Nhận bytes thô (≤ 40 MB), header `X-CL-File-Id`, `X-CL-File-Name` (URL-encoded), `X-CL-File-Mime`; trả meta `{ id, name, mime, size, uploadedAt }` (201) |
| `GET /api/files/<id>` | Trả nội dung tệp kèm `Content-Type` và `Content-Disposition: inline; filename*=UTF-8''...` |
| `DELETE /api/files/<id>` | Xóa `<id>.bin` và `<id>.json` (idempotent) |

- Lỗi trả JSON `{ "ok": false, "error": "..." }` với mã 400/404/405/413/500; không hỗ trợ ghi ngoài `/api` (trả 404).
- `POST`/`PUT` không thay đổi dữ liệu thực tế (payload giống hệt bản ghi hiện có) thì `rev` không tăng.
- Tệp đính kèm lưu thành `uploads/<id>.bin` và `uploads/<id>.json` (metadata: `id`, `name`, `mime`, `size`, `storage: "server"`, `uploadedAt`).

#### 11.3 Giao thức đồng bộ phía client (`js/modules/data-source.js`)

- **Nhận diện nguồn:** `?api=` / `calculuslab:api-base` → REST chỉ định; nếu không có, thử `GET api/health` (marker) rồi `HEAD db.json` (header `X-CL-Server`); nếu không thấy máy chủ CalculusLab thì đọc `db.json` như chế độ tĩnh; `file://` → `local`. `?source=local` luôn buộc `local`.
- **Tải lần đầu:** `GET /api/db` → `applyRemote()`: ở chế độ `server`/`json-server`, máy chủ là nguồn chuẩn cho **mọi** collection trong `db` (kể cả `lessons`, `questionBank`, `notifications`, `systemConfig`, `classLectures`, `assignments`, `exams`, `assignmentSubmissions`, `examAttempts`, `lectureQuestions`, `submissions`, `auditLogs`, `broadcasts`…). Ngoại lệ: `accounts` được gộp qua `remote-account-ids` (tài khoản từng có trên máy chủ mà nay bị xóa thì xóa khỏi máy; tài khoản chỉ tạo cục bộ được giữ).
- **Polling:** cứ 2000 ms gọi `GET /api/meta`; chỉ khi `rev > knownRev` mới gọi `GET /api/db` và áp dụng. Phản hồi cũ (generation cũ) bị bỏ qua; nhiều yêu cầu không chồng lên nhau (`pollBusy`). Sự kiện `focus`, `online`, `visibilitychange` đánh thức vòng poll sớm.
- **Sau khi chính máy này ghi:** `CLAPI` đọc `X-CL-Rev` của phản hồi và gọi `dataSource.noteWrite(rev)`; `knownRev` được nâng lên để vòng poll kế tiếp không tải lại `db` thừa và không phát sự kiện cho chính thay đổi của mình.
- **Khi có thay đổi từ máy khác:** phát `CustomEvent("cl:data-changed")` trên `document` và gọi các listener đăng ký qua `dataSource.onChange(fn)`; không phát cho lần tải đầu.
- **Mất kết nối:** lỗi poll → `online: false`, giữ `connected: true`, `detail` báo “Mất kết nối tới máy chủ…”; máy chủ trở lại → poll tự đặt `online: true` và tiếp tục nhận thay đổi.
- **API công khai:** `ready()`, `connect()`, `setBase(base)`, `refresh()`, `revision()`, `status()`, `subscribe(fn)`, `onChange(fn)`, `noteWrite(rev)`.

#### 11.4 Ghi dữ liệu qua API (`js/api.js`)

- `CLAPI.writeRecord(name, record, remove?)`:
  - Ở chế độ dùng chung (`connected && base`): luôn gửi `POST`/`PATCH`/`DELETE` lên máy chủ **trước**; lỗi mạng hoặc HTTP khác 2xx (trừ `DELETE` 404 được coi là thành công) thì `throw` lỗi tiếng Việt — **không** ghi LocalStorage giả. Bản ghi server trả về mới là bản ghi được ghi vào LocalStorage (thay tại chỗ theo `id`, gộp bản ghi trùng `id`); `DELETE` xóa đúng `id`.
  - `accounts`: theo dõi `remote-account-ids` ở trên.
- `CLAPI.saveLesson(updated)`: `PATCH /lessons/<id>` khi có máy chủ (giữ kiểm tra quyền giảng viên), lỗi thì báo, không ghi cục bộ.
- `CLAPI.updateSystemConfig(patch)`: `PATCH /systemConfig` (chỉ Quản trị viên), ghi xong mới cập nhật LocalStorage.
- Các màn hình đã chuyển sang `CLAPI.writeRecord` (thay vì ghi LocalStorage trực tiếp): lớp học (`classroom.js`: đăng/gỡ học liệu, nộp bài, chấm điểm, hỏi đáp bài giảng, bắt đầu/cập nhật lượt thi, thông báo), `profile.html` (tên/email/mật khẩu), `question-bank.html` (thêm/sửa/nhân bản/lưu trữ–khôi phục), `lesson-view.html` (“Đoạn này em chưa hiểu” → `notifications`), `settings.html` (cấu hình hệ thống + `auditLogs`), `admin-classroom.js` (duyệt tài khoản, khóa học, chương, audit…), `notifications.html` (đánh dấu đã đọc).
- **Thông báo đã đọc:** `notifications.html` vẫn ghi danh sách đã đọc cục bộ (`calculuslab:notification-read-<userId>`) cho mọi thông báo; riêng thông báo gửi đích danh tài khoản (`notifications[].userId === user.id`) còn được `PATCH` với `read: true` lên máy chủ để máy khác thấy trạng thái đã đọc (thông báo broadcast chỉ đánh dấu đọc trên từng máy).

#### 11.5 Tệp đính kèm (`js/modules/file-vault.js`)

- `CLFileVault` xác định `serverBase()` = `status.connected && status.server && status.base`; khi có máy chủ:
  - Lưu tệp: `POST /api/files` với bytes thô + header `X-CL-File-Id/Name/Mime`; thành công thì lưu meta với `storage: "server"`; lỗi thì không lưu cục bộ và báo lỗi.
  - Đọc tệp: cache trong bộ nhớ → IndexedDB → `GET /api/files/<id>` rồi lưu đệm vào IndexedDB.
  - Xóa tệp: gọi `DELETE /api/files/<id>` (best-effort) và xóa bản đệm cục bộ.
- Nhờ vậy bài giảng/bài tập có tệp đính kèm được tạo ở máy Giáo viên vẫn xem trước và tải được ở máy Sinh viên.

#### 11.6 Khóa `localStorage` mới/cập nhật

| Khóa (sau `calculuslab:`) | Kiểu | Mô tả |
| --- | --- | --- |
| `remote-account-ids` | `string[]` | Id các tài khoản nhận từ máy chủ dùng chung; dùng để phát hiện tài khoản bị xóa trên máy chủ |
| `notification-read-<userId>` | `string[]` | Id thông báo đã đọc trên máy này (vẫn dùng cho broadcast) |
| `api-base` | `string` | Địa chỉ REST API chỉ định (tùy chọn, như trước) |
| `data-source-meta` | object | Trạng thái nguồn gần nhất (như trước) |

#### 11.7 Hành vi giao diện lớp học khi có cập nhật từ máy khác (`js/modules/classroom-ui.js`)

- `boot(role, render, options)`: `render()` có thể trả về một hàm refresh tại chỗ. Khi `role === "student"` và không tắt `autoRefresh`:
  - Nếu sinh viên không gõ dở ô nhập nào (`!dirty`) và không ở trong phòng thi → tự gọi hàm refresh tại chỗ (không tải lại trang, không mất lựa chọn hiện tại của sinh viên).
  - Nếu đang gõ dở → hiện dải nhắc `#class-live` (“Có nội dung mới” + nút **Cập nhật nội dung**), giữ nguyên nội dung đang gõ; bấm nút mới vẽ lại.
  - Khi đang trong phòng thi (tồn tại `.cl-clock`) → **không** vẽ lại và **không** hiện dải nhắc.
- Giáo viên/Quản trị viên: chỉ hiện dải nhắc, bấm mới vẽ lại (`studio` chỉ vẽ lại danh sách, không đụng biểu mẫu đang soạn; `grading` vẽ lại danh sách chấm).
- Trang bài giảng của Sinh viên (`student-classroom.js`): nếu sinh viên chưa tự chọn bài nào thì tự mở bài mới được đăng; nếu đã tự chọn thì giữ nguyên bài đang xem khi dữ liệu cập nhật.
- CSS `.cl-live` nằm cuối `css/classroom.css`, dùng biến theme và `flex-wrap` để không tràn ngang ở 375 px.
