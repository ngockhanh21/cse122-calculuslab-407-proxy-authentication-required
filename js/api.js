window.CLAPI = (function () {
  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  function randomDelay(min, max) {
    const low = typeof min === "number" ? min : 300;
    const high = typeof max === "number" ? max : 600;
    return low + Math.round(Math.random() * (high - low));
  }

  function failureEnabled() {
    return CLStore.read("demo-fail", false) === true;
  }

  function setFailure(enabled) {
    CLStore.write("demo-fail", enabled === true);
  }

  function run(producer, options) {
    const settings = options || {};
    const min = typeof settings.min === "number" ? settings.min : 300;
    const max = typeof settings.max === "number" ? settings.max : 600;
    return wait(randomDelay(min, max)).then(function () {
      if (settings.fail === true || failureEnabled()) {
        throw new Error("Không thể tải dữ liệu. Vui lòng thử lại.");
      }
      return typeof producer === "function" ? producer() : producer;
    });
  }

  function publicAccount(account) {
    const safe = Object.assign({}, account);
    delete safe.password;
    return safe;
  }

  function collection(name) {
    return run(function () {
      const items = CLStore.getCollection(name, CL_DATA[name] || []);
      return name === "accounts" ? items.map(publicAccount) : items;
    });
  }

  function saveCollection(name, items) {
    return run(function () {
      CLStore.setCollection(name, items);
      return items;
    });
  }

  function fetchAccounts() {
    return run(function () {
      return CL_AUTH.getAccounts().map(publicAccount);
    });
  }

  function currentUser() {
    return CL_AUTH.currentUser();
  }

  function getCourses() {
    return CLStore.getCollection("courses", CL_DATA.courses);
  }

  function courseIdByName(name) {
    const needle = String(name || "").trim();
    if (!needle) {
      return "";
    }
    const course = getCourses().find(function (item) {
      return item.id === needle || item.title === needle || item.shortTitle === needle ||
        item.category === needle || item.code === needle;
    });
    return course ? course.id : "";
  }

  function canManageCourse(courseId) {
    const user = currentUser();
    if (!user || (user.role !== "teacher" && user.role !== "admin")) {
      return false;
    }
    if (!CLStore.isActiveCourse(courseId)) {
      return false;
    }
    const course = getCourses().find(function (item) {
      return item.id === courseId;
    });
    if (!course || ["archived", "cancelled"].includes(course.status)) {
      return false;
    }
    if (user.role === "admin") {
      return true;
    }
    return Array.isArray(course.instructorIds) &&
      course.instructorIds.indexOf(user.id) !== -1;
  }

  function forbidden(message) {
    const error = new Error(message || "Bạn không phụ trách môn học này nên không thể thay đổi học liệu.");
    error.status = 403;
    return error;
  }

  function requireInstructor(courseIds) {
    const ids = Array.isArray(courseIds) ? courseIds : [courseIds];
    if (!ids.length) {
      throw forbidden();
    }
    ids.forEach(function (courseId) {
      if (!canManageCourse(courseId)) {
        throw forbidden();
      }
    });
    return currentUser();
  }

  function coursesForCurrentInstructor() {
    const user = currentUser();
    if (!user) {
      return [];
    }
    const activeIds = new Set(CLStore.activeCourseIds());
    return getCourses().filter(function (course) {
      if (!activeIds.has(course.id) || ["archived", "cancelled"].includes(course.status)) {
        return false;
      }
      if (user.role === "admin") {
        return true;
      }
      return Array.isArray(course.instructorIds) && course.instructorIds.indexOf(user.id) !== -1;
    });
  }

  function supabaseModeOf(source) {
    return Boolean(source && source.mode === "supabase");
  }

  function requireSupabaseAdapter() {
    const adapter = window.CLSupabaseAdapter;
    if (!adapter || typeof adapter.enabled !== "function" || !adapter.enabled()) {
      throw new Error("Supabase chưa được bật hoặc chưa sẵn sàng. Vui lòng tải lại trang rồi thử lại.");
    }
    return adapter;
  }

  function saveOwnedCollection(name, items, courseIds) {
    requireInstructor(courseIds);
    const live = window.CLModules && window.CLModules.dataSource;
    const current = live && typeof live.status === "function" ? live.status() : null;
    if (supabaseModeOf(current)) {
      // Ghi thật lên Supabase trước, chỉ cập nhật cache khi máy chủ chấp nhận.
      return Promise.resolve().then(function () {
        return requireSupabaseAdapter().saveOwnedCollection(name, items, courseIds);
      }).then(function () {
        CLStore.setCollection(name, items);
        if (name === "submissions" || name === "grading-submissions") {
          CLStore.setCollection("submissions", items);
          CLStore.setCollection("grading-submissions", items);
        }
        return items;
      });
    }
    CLStore.setCollection(name, items);
    return items;
  }

  function lessonsSource() {
    const source = window.CLModules && window.CLModules.dataSource;
    return source ? source.ready() : Promise.resolve(null);
  }

  // Ghi nhận rev máy chủ trả về (header X-CL-Rev) để vòng polling không tải lại
  // dữ liệu do chính máy này vừa ghi.
  function noteServerWrite(source, response) {
    // Lưu ý: source ở đây là bản chụp trạng thái (ready() trả về status), không có noteWrite;
    // phải gọi qua đối tượng dataSource sống.
    const live = window.CLModules && window.CLModules.dataSource;
    if (live && typeof live.noteWrite === "function" && response && response.headers) {
      const rev = Number(response.headers.get("X-CL-Rev"));
      if (Number.isFinite(rev) && rev > 0) {
        live.noteWrite(rev);
      }
    }
  }

  async function serverFetch(url, init, actionLabel) {
    try {
      return await fetch(url, init);
    } catch (error) {
      throw new Error("Không kết nối được máy chủ để " + actionLabel + ". Kiểm tra mạng rồi thử lại.");
    }
  }

  function saveLesson(updated) {
    return run(function () {
      return lessonsSource().then(function (source) {
        const lessons = CLStore.getCollection("lessons", CL_DATA.lessons || []);
        const current = lessons.find(function (item) { return item.id === updated.id; });
        if (!current) {
          throw new Error("Không tìm thấy bài học cần lưu.");
        }
        requireInstructor([current.courseId, updated.courseId]);
        const supabaseMode = supabaseModeOf(source);
        const endpoint = !supabaseMode && source && source.connected && source.base;
        const saved = supabaseMode ? Promise.resolve().then(function () {
          return requireSupabaseAdapter().saveRecord("lessons", updated);
        }) : endpoint ? serverFetch(endpoint + "/lessons/" + encodeURIComponent(current.id), {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(updated)
        }, "lưu bài học").then(function (response) {
          if (!response.ok) {
            throw new Error("Máy chủ không lưu được bài học (HTTP " + response.status + ").");
          }
          noteServerWrite(source, response);
        }) : Promise.resolve();
        return saved.then(function () {
          const latest = CLStore.getCollection("lessons", CL_DATA.lessons || []);
          const next = latest.map(function (item) {
            return item.id === updated.id ? Object.assign({}, item, updated) : item;
          });
          if (!CLStore.setCollection("lessons", next)) {
            throw new Error("Trình duyệt không lưu được bài học.");
          }
          return next;
        });
      });
    });
  }

  function safePracticeQuestion(question) {
    return {
      id: question.id,
      topic: question.topic,
      topicTag: question.topicTag,
      difficulty: question.difficulty,
      type: question.type,
      points: question.points,
      prompt: question.prompt,
      formula: question.formula,
      options: (question.options || []).slice(),
      steps: (question.steps || []).slice(),
      answer: typeof question.answer === "string" ? question.answer : "",
      tolerance: typeof question.tolerance === "number" ? question.tolerance : null
    };
  }

  function practiceQuestionsForStudent() {
    return run(function () {
      return CL_DATA.practiceQuestions.map(safePracticeQuestion);
    }, { min: 320, max: 620 });
  }

  function normalizeShortAnswer(value) {
    return String(value == null ? "" : value).trim().toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/−/g, "-")
      .replace(/,/g, ".");
  }

  function numericShortAnswer(value) {
    let text = normalizeShortAnswer(value);
    if (!text) {
      return null;
    }
    text = text.split(/≈|~/)[0].trim();
    text = text.replace(/^[a-z]+:\s*/, "");
    text = text.replace(/^[^0-9π√+\-(.]+/, "");
    if (!text || !/^[0-9+\-*/().^√π\s]+$/.test(text)) {
      return null;
    }
    text = text.replace(/√\s*(\d+(?:\.\d+)?)/g, "sqrt($1)");
    text = text.replace(/√\s*\(/g, "sqrt(");
    if (window.CLExpr && typeof window.CLExpr.parse === "function") {
      const parsed = window.CLExpr.parse(text);
      if (!parsed.ok) {
        return null;
      }
      const number = parsed.fn(0);
      return Number.isFinite(number) ? number : null;
    }
    const direct = Number(text);
    return Number.isFinite(direct) ? direct : null;
  }

  function checkWrittenAnswer(question, writtenText) {
    if (typeof question.answer !== "string" || !String(writtenText || "").trim()) {
      return null;
    }
    const typedNumber = numericShortAnswer(writtenText);
    const refNumber = numericShortAnswer(question.answer);
    if (typedNumber !== null && refNumber !== null) {
      const custom = Number(question.tolerance);
      const tolerance = Number.isFinite(custom) && custom > 0 ? custom : 0.01;
      return Math.abs(typedNumber - refNumber) <= tolerance + 1e-9;
    }
    const typedText = normalizeShortAnswer(writtenText).replace(/\s+/g, "").replace(/[*×]/g, "");
    const refText = normalizeShortAnswer(question.answer).replace(/\s+/g, "").replace(/[*×]/g, "");
    if (typedText && typedText === refText) {
      return true;
    }
    return null;
  }

  function checkPracticeAnswer(questionId, selectedIndex, writtenText) {
    const question = CL_DATA.practiceQuestions.find(function (item) {
      return item.id === questionId;
    });
    if (!question) {
      return null;
    }
    const chosen = typeof selectedIndex === "number" && Number.isFinite(selectedIndex) ? selectedIndex : null;
    let correct = null;
    if (chosen !== null) {
      correct = chosen === question.correctIndex;
    } else if (question.type === "Tự luận" || !question.options || question.options.length === 0) {
      correct = checkWrittenAnswer(question, writtenText);
    }
    return {
      questionId: question.id,
      selected: chosen,
      correct: correct,
      correctIndex: question.correctIndex,
      answer: typeof question.answer === "string" ? question.answer : "",
      points: question.points,
      steps: (question.steps || []).slice()
    };
  }

  function examsCollection() {
    return CLStore.getCollection("exams", CL_DATA.exams || []);
  }

  function safeExamQuestion(question) {
    return {
      id: question.id,
      points: question.points,
      prompt: question.prompt,
      formula: question.formula,
      options: (question.options || []).slice()
    };
  }

  function fetchExamForStudent(examId) {
    return run(function () {
      const list = examsCollection();
      const selected = examId ? list.find(function (item) {
        return item.id === examId;
      }) : list.find(function (item) {
        return item.status === "published";
      });
      if (!selected || selected.status !== "published") {
        const error = new Error("Đề kiểm tra không tồn tại hoặc chưa được xuất bản.");
        error.status = 404;
        throw error;
      }
      return Object.assign({}, selected, {
        questions: (selected.questions || []).map(safeExamQuestion)
      });
    }, { min: 280, max: 560 });
  }

  function evaluateExam(examId, answers) {
    const exam = examsCollection().find(function (item) {
      return item.id === examId;
    });
    if (!exam) {
      const error = new Error("Không tìm thấy đề kiểm tra để chấm.");
      error.status = 404;
      throw error;
    }
    let correctCount = 0;
    let answered = 0;
    let score = 0;
    let totalPoints = 0;
    const rows = (exam.questions || []).map(function (question, position) {
      const points = Number(question.points ?? exam.scorePerQuestion) || 1;
      const chosen = answers && typeof answers[question.id] === "number" ? answers[question.id] : null;
      const correct = chosen !== null && chosen === question.correctIndex;
      totalPoints += points;
      if (chosen !== null) {
        answered += 1;
      }
      if (correct) {
        correctCount += 1;
        score += points;
      }
      return {
        position: position,
        id: question.id,
        prompt: question.prompt,
        formula: question.formula,
        options: question.options,
        chosen: chosen,
        correctIndex: question.correctIndex,
        correct: correct,
        explanation: question.explanation,
        points: points
      };
    });
    return {
      examId: exam.id,
      title: exam.title,
      score: Math.round(score * 10) / 10,
      totalPoints: Math.round(totalPoints * 10) / 10,
      correctCount: correctCount,
      totalQuestions: (exam.questions || []).length,
      answered: answered,
      rows: rows
    };
  }

  async function writeRecord(name, record, remove = false) {
    const source = await lessonsSource();
    const supabaseMode = supabaseModeOf(source);
    const shared = !supabaseMode && Boolean(source && source.connected && source.base);
    const list = CLStore.getCollection(name, CL_DATA[name] || []);
    const exists = name === 'accounts' && shared
      ? CLStore.read('remote-account-ids', []).map(String).includes(String(record.id))
      : list.some(item => item.id === record.id);
    let saved = record;
    if (supabaseMode) {
      // Ghi thật lên Supabase (RLS + trigger quyết định); không lưu cục bộ giả nếu bị từ chối.
      const adapter = requireSupabaseAdapter();
      if (remove) {
        await adapter.saveRecord(name, record, true);
        saved = record;
      } else {
        const result = await adapter.saveRecord(name, record, false);
        saved = result && typeof result === "object" ? result : record;
      }
    } else if (shared) {
      // Ghi lên máy chủ trước; nếu máy chủ không nhận thì báo lỗi luôn, KHÔNG lưu cục bộ giả.
      const url = source.base + '/' + name + (remove || exists ? '/' + encodeURIComponent(record.id) : '');
      const response = await serverFetch(url, {
        method: remove ? 'DELETE' : exists ? 'PATCH' : 'POST',
        headers: remove ? { Accept: 'application/json' } : { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: remove ? undefined : JSON.stringify(record)
      }, remove ? 'xóa dữ liệu' : 'lưu dữ liệu');
      // DELETE idempotent: bản ghi đã bị máy khác xóa (404) vẫn coi như thành công.
      if (!response.ok && !(remove && response.status === 404)) {
        throw new Error('Máy chủ không lưu được dữ liệu (HTTP ' + response.status + ').');
      }
      if (!remove) {
        const payload = await response.json().catch(() => null);
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) saved = payload;
      }
      noteServerWrite(source, response);
      if (name === 'accounts') {
        const ids = new Set(CLStore.read('remote-account-ids', []).map(String));
        if (remove) ids.delete(String(record.id));
        else ids.add(String(saved.id));
        CLStore.write('remote-account-ids', [...ids]);
      }
    }
    const current = CLStore.getCollection(name, CL_DATA[name] || []);
    let next;
    if (remove) {
      next = current.filter(item => item.id !== saved.id);
    } else if (current.some(item => item.id === saved.id)) {
      // Replace in place and collapse any accidental duplicate IDs into one row.
      let replaced = false;
      next = current.reduce((list, item) => {
        if (item.id === saved.id) {
          if (!replaced) {
            list.push(saved);
            replaced = true;
          }
        } else {
          list.push(item);
        }
        return list;
      }, []);
    } else {
      next = [...current, saved];
    }
    if (!CLStore.setCollection(name, next)) throw new Error('Không thể lưu dữ liệu trong trình duyệt.');
    if (name === 'submissions' || name === 'grading-submissions') {
      CLStore.setCollection('submissions', next);
      CLStore.setCollection('grading-submissions', next);
    }
    return saved;
  }

  async function updateSystemConfig(patch) {
    const source = await lessonsSource();
    if (CL_AUTH.currentUser()?.role !== 'admin') throw new Error('Chỉ quản trị viên được lưu cấu hình hệ thống.');
    if (supabaseModeOf(source)) {
      const adapter = requireSupabaseAdapter();
      const latest = CLStore.getObject('systemConfig', CL_DATA.systemConfig);
      const merged = { ...latest, ...patch };
      const saved = await adapter.saveRecord('systemConfig', merged);
      const next = { ...merged, ...(saved && typeof saved === 'object' ? saved : {}), adminInviteCode: merged.adminInviteCode || '' };
      if (!CLStore.write('systemConfig', next)) throw new Error('Không lưu được cấu hình.');
      return next;
    }
    if (source?.base && source.connected) {
      const response = await serverFetch(source.base + '/systemConfig', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(patch)
      }, 'lưu cấu hình');
      if (!response.ok) throw new Error('Không lưu được cấu hình trên máy chủ (HTTP ' + response.status + ').');
      noteServerWrite(source, response);
    }
    const latest = CLStore.getObject('systemConfig', CL_DATA.systemConfig);
    if (!CLStore.write('systemConfig', { ...latest, ...patch })) throw new Error('Không lưu được cấu hình.');
    return { ...latest, ...patch };
  }

  return {
    run: run,
    wait: wait,
    randomDelay: randomDelay,
    failureEnabled: failureEnabled,
    setFailure: setFailure,
    collection: collection,
    saveCollection: saveCollection,
    fetchAccounts: fetchAccounts,
    currentUser: currentUser,
    courseIdByName: courseIdByName,
    canManageCourse: canManageCourse,
    requireInstructor: requireInstructor,
    coursesForCurrentInstructor: coursesForCurrentInstructor,
    saveOwnedCollection: saveOwnedCollection,
    saveLesson: saveLesson,
    writeRecord: writeRecord,
    updateSystemConfig: updateSystemConfig,
    practiceQuestionsForStudent: practiceQuestionsForStudent,
    checkPracticeAnswer: checkPracticeAnswer,
    examsCollection: examsCollection,
    fetchExamForStudent: fetchExamForStudent,
    evaluateExam: evaluateExam
  };
})();
