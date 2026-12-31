window.CLClassroom = (function () {
  const rows = name => {
    const list = CLStore.getCollection(name, CL_DATA[name] || []);
    const seen = new Set();
    return list.filter(row => {
      if (!row || seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });
  };
  const find = (name, id) => rows(name).find(item => item.id === id);
  const time = () => new Date().toISOString();
  const id = prefix => prefix + '-' + (crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
  const account = role => {
    const user = CL_AUTH.currentUser();
    if (!user || user.role !== role) throw new Error('Bạn không có quyền thực hiện thao tác này.');
    return user;
  };
  function published(name) {
    const courses = new Set(rows('courses').filter(row => CLStore.isActiveCourse(row.id) && !['archived', 'cancelled'].includes(row.status)).map(row => row.id));
    return rows(name).filter(row => row.status === 'published' && row.authorId && courses.has(row.courseId));
  }
  async function saveContent(name, data, status) {
    if (!['classLectures','assignments','exams'].includes(name)) throw new Error('Loại học liệu không hợp lệ.');
    const old = find(name, data.id);
    const user = CLAPI.requireInstructor(old ? [old.courseId, data.courseId] : data.courseId);
    const record = { ...old, ...data, id: old?.id || id(name), authorId: old?.authorId || user.id, status, createdAt: old?.createdAt || time(), updatedAt: time(), publishedAt: status === 'published' ? old?.publishedAt || time() : null };
    if (!String(record.title || '').trim()) throw new Error('Hãy nhập tiêu đề.');
    if (!find('courses', record.courseId) || !CLStore.isActiveCourse(record.courseId)) throw new Error('Khóa học không tồn tại hoặc không còn trong danh mục đang mở.');
    if (record.chapterId && find('chapters', record.chapterId)?.courseId !== record.courseId) throw new Error('Chương không thuộc khóa học đã chọn.');
    if (name === 'assignments' && (!(record.maxScore > 0) || !(record.maxFileSizeMb > 0))) throw new Error('Điểm tối đa và dung lượng phải lớn hơn 0.');
    if (name === 'exams') {
      if (!Number.isInteger(record.durationMinutes) || record.durationMinutes < 1 || !Number.isInteger(record.maxAttempts) || record.maxAttempts < 1) throw new Error('Thời lượng và số lượt phải là số nguyên dương.');
      if (record.openAt && record.closeAt && record.openAt >= record.closeAt) throw new Error('Thời điểm đóng phải sau thời điểm mở.');
      if (status === 'published' && record.showResultMode === 'after_close' && !record.closeAt) throw new Error('Chọn thời điểm đóng đề để công bố kết quả sau khi đóng.');
      if (status === 'published' && (!record.questions?.length || record.questions.some(q => !q.prompt?.trim() || q.options?.length !== 4 || q.options.some(x => !x.trim()) || !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3 || !(q.points > 0)))) throw new Error('Mỗi câu cần đề bài, bốn lựa chọn, đáp án đúng và điểm dương.');
      if (old && rows('examAttempts').some(attempt => attempt.examId === old.id) && JSON.stringify(old.questions) !== JSON.stringify(record.questions)) throw new Error('Đề đã có lượt làm. Hãy nhân bản để chỉnh câu hỏi.');
    }
    return CLAPI.writeRecord(name, record);
  }
  async function removeContent(name, record) {
    CLAPI.requireInstructor(record.courseId);
    if (rows('assignmentSubmissions').some(row => name === 'assignments' && row.assignmentId === record.id) || rows('examAttempts').some(row => name === 'exams' && row.examId === record.id) || rows('lectureQuestions').some(row => name === 'classLectures' && row.lectureId === record.id)) throw new Error('Học liệu đã có hoạt động. Hãy gỡ đăng để giữ lịch sử.');
    await CLAPI.writeRecord(name, record, true);
  }
  const submissionFor = (assignmentId, studentId) => rows('assignmentSubmissions').find(row => row.assignmentId === assignmentId && row.studentId === studentId);
  async function submitWork(assignmentId, files, note) {
    const user = account('student');
    const task = published('assignments').find(row => row.id === assignmentId);
    if (!task) throw new Error('Bài tập chưa được đăng.');
    if (!files.length && !note.trim()) throw new Error('Hãy đính kèm tệp hoặc nhập bài làm.');
    const previous = submissionFor(assignmentId, user.id);
    if (previous?.status === 'graded') throw new Error('Bài đã chấm, không thể sửa.');
    const late = Boolean(task.dueAt && Date.now() > Date.parse(task.dueAt));
    if (late && !task.allowLate) throw new Error('Bài tập đã hết hạn nộp.');
    return CLAPI.writeRecord('assignmentSubmissions', { id: previous?.id || 'submission-' + assignmentId + '-' + user.id, assignmentId, studentId: user.id, studentName: user.name, files, note: note.trim(), late, status: late ? 'late' : 'submitted', submittedAt: time(), updatedAt: time(), score: null, feedback: '', gradedBy: null, gradedAt: null });
  }
  function notify(userId, role, title, description, courseId = '') {
    return CLAPI.writeRecord('notifications', { id: id('notification'), userId, role, title, description, courseId, read: false, createdAt: time(), time: 'Mới' });
  }
  async function grade(submissionId, score, feedback) {
    const row = find('assignmentSubmissions', submissionId);
    const task = row && find('assignments', row.assignmentId);
    if (!task) throw new Error('Không tìm thấy bài nộp.');
    const grader = CLAPI.requireInstructor(task.courseId);
    if (!Number.isFinite(score) || score < 0 || score > task.maxScore) throw new Error('Điểm phải nằm trong khoảng 0–' + task.maxScore + '.');
    const saved = await CLAPI.writeRecord('assignmentSubmissions', { ...row, score, feedback, status: 'graded', gradedBy: grader.id, gradedAt: time(), updatedAt: time() });
    await notify(row.studentId, 'student', 'Đã chấm: ' + task.title, score + '/' + task.maxScore + (feedback ? ' · ' + feedback : ''), task.courseId);
    return saved;
  }
  async function ask(lectureId, question) {
    const user = account('student');
    const lecture = published('classLectures').find(row => row.id === lectureId);
    if (!lecture || !question.trim()) throw new Error('Hãy nhập câu hỏi cho bài giảng.');
    return CLAPI.writeRecord('lectureQuestions', { id: id('question'), lectureId, courseId: lecture.courseId, studentId: user.id, studentName: user.name, question: question.trim(), createdAt: time() });
  }
  async function reply(questionId, answer) {
    const row = find('lectureQuestions', questionId);
    if (!row || !answer.trim()) throw new Error('Hãy nhập câu trả lời.');
    const teacher = CLAPI.requireInstructor(row.courseId);
    await CLAPI.writeRecord('lectureQuestions', { ...row, answer: answer.trim(), repliedBy: teacher.id, repliedAt: time() });
    await notify(row.studentId, 'student', 'Giảng viên đã trả lời', answer.trim(), row.courseId);
  }
  const attempts = (examId, studentId) => rows('examAttempts').filter(row => row.examId === examId && row.studentId === studentId);
  async function startExam(examId) {
    const user = account('student');
    const exam = published('exams').find(row => row.id === examId);
    if (!exam?.questions?.length) throw new Error('Đề kiểm tra không khả dụng.');
    const previous = attempts(examId, user.id);
    const active = previous.find(row => row.status === 'in_progress');
    if (active) return active;
    const now = Date.now();
    if ((exam.openAt && now < Date.parse(exam.openAt)) || (exam.closeAt && now >= Date.parse(exam.closeAt))) throw new Error('Bài kiểm tra chưa mở hoặc đã đóng.');
    if (previous.length >= (exam.maxAttempts || 1)) throw new Error('Bạn đã hết lượt làm.');
    const questionOrder = exam.questions.map(q => q.id);
    if (exam.shuffleQuestions) for (let i = questionOrder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [questionOrder[i],questionOrder[j]] = [questionOrder[j],questionOrder[i]]; }
    const expiresAt = new Date(Math.min(now + (exam.durationMinutes || 1)*60000, exam.closeAt ? Date.parse(exam.closeAt) : Infinity)).toISOString();
    return CLAPI.writeRecord('examAttempts', { id: 'attempt-' + examId + '-' + user.id + '-' + (previous.length + 1), examId, studentId: user.id, startedAt: time(), expiresAt, answers: {}, flags: [], questionOrder, status: 'in_progress', autoGraded: false });
  }
  async function updateAttempt(attemptId, answers, flags, finish = false) {
    const user = account('student');
    const row = find('examAttempts', attemptId);
    if (!row || row.studentId !== user.id) throw new Error('Không tìm thấy lượt làm.');
    if (row.status !== 'in_progress') return row;
    const expired = Date.now() >= Date.parse(row.expiresAt);
    const exam = find('exams', row.examId);
    const clean = Object.fromEntries((exam?.questions || []).filter(q => Number.isInteger(answers[q.id]) && answers[q.id] >= 0 && answers[q.id] <= 3).map(q => [q.id, answers[q.id]]));
    const next = expired ? row : { ...row, answers: clean, flags: flags.filter(key => row.questionOrder.includes(key)) };
    if (finish || expired) {
      const result = CLAPI.evaluateExam(row.examId, next.answers);
      Object.assign(next, { status: expired ? 'auto_submitted' : 'submitted', submittedAt: time(), autoGraded: true, score: result.score, maxScore: result.totalPoints, correctCount: result.correctCount, totalQuestions: result.totalQuestions });
      await CLAPI.writeRecord('examAttempts', next);
      await notify(user.id, 'student', 'Đã nộp: ' + result.title, exam.showResultMode === 'after_close' ? 'Điểm sẽ được công bố khi đóng đề.' : result.score + '/' + result.totalPoints, exam.courseId);
      return next;
    }
    return CLAPI.writeRecord('examAttempts', next);
  }
  return { rows, find, time, id, published, saveContent, removeContent, submissionFor, submitWork, grade, ask, reply, notify, attempts, startExam, updateAttempt };
})();
