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
    if (user.role === "admin") {
      return true;
    }
    const course = getCourses().find(function (item) {
      return item.id === courseId;
    });
    return Boolean(course) && Array.isArray(course.instructorIds) &&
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
    return getCourses().filter(function (course) {
      if (!user) {
        return false;
      }
      if (user.role === "admin") {
        return true;
      }
      return Array.isArray(course.instructorIds) && course.instructorIds.indexOf(user.id) !== -1;
    });
  }

  function saveOwnedCollection(name, items, courseIds) {
    requireInstructor(courseIds);
    CLStore.setCollection(name, items);
    return items;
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
      steps: (question.steps || []).slice()
    };
  }

  function practiceQuestionsForStudent() {
    return run(function () {
      return CL_DATA.practiceQuestions.map(safePracticeQuestion);
    }, { min: 320, max: 620 });
  }

  function checkPracticeAnswer(questionId, selectedIndex) {
    const question = CL_DATA.practiceQuestions.find(function (item) {
      return item.id === questionId;
    });
    if (!question) {
      return null;
    }
    const chosen = typeof selectedIndex === "number" && Number.isFinite(selectedIndex) ? selectedIndex : null;
    return {
      questionId: question.id,
      selected: chosen,
      correct: chosen === null ? null : chosen === question.correctIndex,
      correctIndex: question.correctIndex,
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
      const points = typeof question.points === "number" ? question.points : exam.scorePerQuestion;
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
    practiceQuestionsForStudent: practiceQuestionsForStudent,
    checkPracticeAnswer: checkPracticeAnswer,
    examsCollection: examsCollection,
    fetchExamForStudent: fetchExamForStudent,
    evaluateExam: evaluateExam
  };
})();
