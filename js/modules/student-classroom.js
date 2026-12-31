(function () {
  const U = CLClassUI, C = CLClassroom;
  const { el, button, field, block, actions } = U;
  const page = document.body.dataset.classPage;
  const choices = () => [['','Tất cả khóa học'], ...CLStore.activeCourses().map(row => [row.id, row.shortTitle || row.title])];
  function browse(root, user, name, heading, detail, subtitle = () => '') {
    const [list, panel] = U.columns(root);
    const course = field(list, 'Khóa học', '', { choices: choices() });
    const search = field(list, 'Tìm theo từ khóa', '');
    const extra = name === 'assignments' ? field(list, 'Trạng thái nộp', '', { choices: [['','Tất cả'],['none','Chưa nộp'],['submitted','Đã nộp'],['late','Nộp muộn'],['graded','Đã chấm']] }) : null;
    const nav = el('div', null, { class: 'cl-select' }); list.append(nav);
    const query = new URLSearchParams(location.search);
    const lessonId = query.get('lessonId');
    const lesson = lessonId && C.find('lessons', lessonId);
    const chapter = C.find('chapters', query.get('chapterId') || lesson?.chapterId || lessonId);
    let selected = query.get('id') || C.published(name).find(row => (lessonId && row.lessonId === lessonId) || (chapter && row.chapterId === chapter.id))?.id;
    let userPicked = query.has('id');
    let lastIds = null;
    if (chapter) course.value = chapter.courseId;
    const state = row => C.submissionFor(row.id, user.id)?.status || 'none';
    // remote = true khi máy chủ báo có thay đổi từ máy khác: nếu sinh viên chưa tự chọn bài
    // thì tự mở nội dung mới được giảng viên đăng thay vì giữ nguyên bài cũ.
    function update(remote = false) {
      const items = C.published(name).filter(row => (!course.value || row.courseId === course.value) && (!query.has('chapterId') || course.value !== chapter?.courseId || row.chapterId === chapter.id) && (!extra?.value || state(row) === extra.value) && (row.title + ' ' + (row.summary || '')).toLocaleLowerCase('vi').includes(search.value.toLocaleLowerCase('vi')));
      if (name === 'classLectures') items.sort((a,b) => (C.find('chapters', a.chapterId)?.orderIndex || 0) - (C.find('chapters', b.chapterId)?.orderIndex || 0));
      if (remote && !userPicked && Array.isArray(lastIds)) {
        const fresh = items.find(row => !lastIds.includes(row.id));
        if (fresh) selected = fresh.id;
      }
      lastIds = items.map(row => row.id);
      if (!items.some(row => row.id === selected)) selected = items[0]?.id;
      nav.replaceChildren(...items.map(row => {
        const label = subtitle(row);
        const control = button(row.title + (label ? ' · ' + label : ''), () => { if (selected !== row.id) { userPicked = true; selected = row.id; update(); panel.querySelector('h2')?.focus(); } });
        control.setAttribute('aria-current', row.id === selected); return control;
      }));
      const chosen = items.find(row => row.id === selected);
      panel.replaceChildren();
      if (chosen) {
        panel.append(el('h2', chosen.title, { tabindex: '-1', id: 'class-detail' }), el('p', U.courseName(chosen.courseId)));
        detail(panel, chosen, update);
      } else if (chapter && (!course.value || course.value === chapter.courseId)) {
        const box = el('div', null, { class: 'cl-empty-state', role: 'status' });
        box.append(el('strong', chapter.title), el('p', 'Chương này chưa có nội dung đã đăng. Hãy quay lại sau hoặc chọn nội dung khác trong danh sách.'));
        panel.append(box);
      } else panel.append(el('p', 'Không tìm thấy nội dung đã đăng.'));
    }
    course.onchange = () => update(false);
    search.oninput = () => update(false);
    if (extra) extra.onchange = () => update(false);
    update(false);
    return () => update(true);
  }
  function lectures(root, user) {
    return browse(root, user, 'classLectures', lectures, (panel, lecture) => {
      const author = C.find('accounts', lecture.authorId)?.name || 'Giảng viên';
      const chapter = C.find('chapters', lecture.chapterId);
      panel.append(el('p', [author, U.date(lecture.publishedAt), chapter?.title].filter(Boolean).join(' · ')), block(lecture.summary), block(lecture.body));
      for (const graph of lecture.graphs || []) U.graphPanel(panel, graph);
      if (lecture.attachments?.length) U.filesPanel(panel, () => lecture.attachments);
      const key = 'lecture-marks-' + user.id;
      const mark = field(panel, 'Trạng thái đọc', CLStore.read(key, {})[lecture.id] || '', { choices: [['','Chưa đọc'],['read','Đã đọc'],['review','Cần ôn lại']] });
      mark.onchange = () => CLStore.write(key, { ...CLStore.read(key, {}), [lecture.id]: mark.value });
      const ask = el('details'); ask.append(el('summary', 'Đoạn này em chưa hiểu'));
      const question = field(ask, 'Câu hỏi gửi giảng viên', '', { area: true, math: true });
      ask.append(button('Gửi câu hỏi', async () => { await C.ask(lecture.id, question.value); question.value = ''; U.status('Đã gửi câu hỏi.'); }, 'primary')); panel.append(ask);
      for (const item of C.rows('lectureQuestions').filter(row => row.lectureId === lecture.id && row.studentId === user.id)) panel.append(block('Bạn hỏi: ' + item.question + '\n' + (item.answer ? 'Giảng viên: ' + item.answer : 'Đang chờ trả lời')));
    });
  }
  const submissionLabels = { submitted:'Đã nộp', late:'Nộp muộn', graded:'Đã chấm' };
  function practice(root, user) {
    return browse(root, user, 'assignments', practice, (panel, task, again) => {
      const work = C.submissionFor(task.id, user.id);
      panel.append(el('p', 'Hạn nộp: ' + U.date(task.dueAt) + ' · Điểm tối đa: ' + task.maxScore), block(task.instructions));
      for (const graph of task.graphs || []) U.graphPanel(panel, graph);
      if (task.attachments?.length) U.filesPanel(panel, () => task.attachments);
      if (task.solutionSteps?.length && (task.solutionVisibility === 'on_click' || (task.solutionVisibility === 'after_submit' && work))) {
        let count = 0;
        const solution = el('section', null, { class: 'cl-subsection', id: 'class-solution', hidden: '' });
        const toggle = button('Xem lời giải từng bước', () => display(count ? 0 : 1));
        toggle.setAttribute('aria-controls', solution.id);
        function display(next) {
          count = next; solution.hidden = !count; toggle.setAttribute('aria-expanded', Boolean(count));
          toggle.textContent = count ? 'Ẩn lời giải' : 'Xem lời giải từng bước';
          solution.replaceChildren();
          if (!count) return;
          solution.append(el('h3', 'Lời giải từng bước'));
          task.solutionSteps.slice(0,count).forEach((step, i) => {
            const text = typeof step === 'string' ? step : [step.title,step.formula,step.body || step.text || step.explanation].filter(Boolean).join('\n');
            solution.append(el('strong','Bước ' + (i+1) + '/' + task.solutionSteps.length), block(text));
          });
          if (count < task.solutionSteps.length) actions(solution, button('Xem bước tiếp theo', () => display(count+1)), button('Hiện tất cả', () => display(task.solutionSteps.length)));
          solution.append(button('Ẩn lời giải', () => { display(0); toggle.focus(); }));
        }
        display(0); panel.append(toggle, solution);
      }
      panel.append(el('h3', 'Bài làm của bạn'), el('p', submissionLabels[work?.status] || 'Chưa nộp'));
      if (work?.status === 'graded') {
        panel.append(el('strong', work.score + ' / ' + task.maxScore), block(work.feedback), el('p', U.date(work.gradedAt)));
        U.filesPanel(panel, () => work.files || []); return;
      }
      if (task.dueAt && Date.now() > Date.parse(task.dueAt)) panel.append(el('p', task.allowLate ? 'Đã quá hạn; bài nộp sẽ được đánh dấu muộn.' : 'Đã đóng nộp bài.'));
      const note = field(panel, 'Trình bày bài làm', work?.note, { area: true, math: true });
      const files = [...(work?.files || [])];
      const clean = U.upload(panel, files, task);
      panel.append(button(work ? 'Nộp lại / Chỉnh sửa bài nộp' : 'Nộp bài', async () => {
        await C.submitWork(task.id, files, note.value); await clean(); again(); U.status('Đã lưu bài nộp.');
      }, 'primary'));
    }, task => submissionLabels[C.submissionFor(task.id,user.id)?.status] || 'Chưa nộp');
  }
  function examRoom(root, user, exam, attempt) {
    root.replaceChildren();
    const body = el('section', null, { class: 'card cl-panel' });
    body.append(el('h2', exam.title)); root.append(body);
    const clock = el('strong', '', { class: 'cl-clock' });
    const controls = el('div', null, { class: 'cl-actions' });
    const content = el('div', null, { class: 'cl-panel' });
    const questions = (attempt.questionOrder || exam.questions.map(q => q.id)).map(id => exam.questions.find(q => q.id === id)).filter(Boolean);
    let selected = 0, queue = Promise.resolve(), finished = false;
    const answers = { ...attempt.answers }, flags = new Set(attempt.flags || []);
    function update(finish = false) {
      const snapshot = { ...answers }, marked = [...flags];
      const operation = queue.catch(() => {}).then(() => C.updateAttempt(attempt.id, snapshot, marked, finish));
      queue = operation;
      operation.then(row => {
        if (row.status !== 'in_progress' && !finished) { finished = true; clearInterval(timer); result(root,user,exam,row); }
      }).catch(error => U.status(error.message, true));
      return operation;
    }
    function draw() {
      const question = questions[selected];
      controls.replaceChildren(...questions.map((q,i) => {
        const key = button(String(i+1) + (Object.hasOwn(answers,q.id) ? ' ✓' : '') + (flags.has(q.id) ? ' ⚑' : ''), () => { selected=i; draw(); });
        key.setAttribute('aria-current', i === selected); return key;
      }));
      content.replaceChildren(el('h3','Câu ' + (selected+1)), block(question.prompt), block(question.formula));
      for (const [i, option] of question.options.entries()) {
        const label = el('label', null, { class: 'cl-question-option' });
        const radio = el('input',null,{type:'radio',name:'exam-choice',value:i});
        radio.checked = answers[question.id] === i;
        radio.onchange = () => { answers[question.id]=i; update(); [...controls.children][selected].textContent = String(selected+1) + ' ✓' + (flags.has(question.id) ? ' ⚑' : ''); };
        label.append(radio, block('ABCD'[i] + '. ' + option)); content.append(label);
      }
      content.append(button(flags.has(question.id) ? 'Bỏ cờ xem lại' : 'Gắn cờ xem lại', () => { if (flags.has(question.id)) flags.delete(question.id); else flags.add(question.id); update(); draw(); }));
    }
    body.append(clock, controls, content, button('Nộp bài kiểm tra', () => { if (confirm('Nộp bài và kết thúc lượt làm?')) return update(true); }, 'primary'));
    function tick() {
      const remaining = Math.max(0, Math.ceil((Date.parse(attempt.expiresAt)-Date.now())/1000));
      clock.textContent = 'Còn lại: ' + String(Math.floor(remaining/60)).padStart(2,'0') + ':' + String(remaining%60).padStart(2,'0');
      clock.classList.toggle('is-urgent', remaining < 60 || remaining < exam.durationMinutes*12);
      if (!remaining && !finished) { clearInterval(timer); update(true); }
    }
    const timer = setInterval(tick,250); draw(); tick();
  }
  function result(root,user,exam,attempt) {
    const allowed = exam.showResultMode !== 'after_close' || (exam.closeAt && Date.now() >= Date.parse(exam.closeAt));
    root.replaceChildren();
    const panel = el('section', null, { class: 'card cl-panel' }); root.append(panel);
    panel.append(el('h2','Đã nộp: ' + exam.title), el('p', allowed ? 'Điểm: ' + attempt.score + '/' + attempt.maxScore + ' · ' + attempt.correctCount + '/' + attempt.totalQuestions + ' câu đúng' : 'Điểm sẽ hiện sau khi đóng đề.'));
    if (allowed && exam.showResultMode !== 'score_only') for (const question of exam.questions) panel.append(block(question.prompt + '\nĐáp án đúng: ' + question.options[question.correctIndex] + (question.explanation ? '\n' + question.explanation : '')));
    panel.append(button('Về danh sách đề', () => { root.replaceChildren(); exams(root,user,false); }));
  }
  function exams(root,user,resume = true) {
    if (resume) for (const exam of C.published('exams')) {
      const active = C.attempts(exam.id,user.id).find(row => row.status === 'in_progress');
      if (active) { examRoom(root,user,exam,active); return null; }
    }
    return browse(root,user,'exams',exams,(panel,exam) => {
      const attempts = C.attempts(exam.id,user.id), completed = attempts.filter(row => row.status !== 'in_progress');
      const canSee = exam.showResultMode !== 'after_close' || (exam.closeAt && Date.now() >= Date.parse(exam.closeAt));
      panel.append(block(exam.description), el('p', `${exam.durationMinutes} phút · ${exam.questions.length} câu · ${attempts.length}/${exam.maxAttempts} lượt`), el('p', 'Mở: ' + U.date(exam.openAt) + ' · Đóng: ' + U.date(exam.closeAt)));
      if (completed.length && canSee) panel.append(el('p','Điểm cao nhất: ' + Math.max(...completed.map(row => row.score))));
      panel.append(button('Bắt đầu làm bài', async () => examRoom(root,user,exam,await C.startExam(exam.id)), 'primary'));
      for (const [i, attempt] of completed.entries()) panel.append(button('Xem lượt ' + (i + 1), () => result(root,user,exam,attempt)));
    });
  }
  document.addEventListener('DOMContentLoaded', () => U.boot('student', { lectures, practice, exams }[page]));
})();
