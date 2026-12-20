window.CLExam = (function () {
  const RESULTS_KEY = "exam-results";

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  function create(exam, options) {
    const settings = options || {};
    const user = settings.user || null;
    const key = "exam-state:" + exam.id;
    const questions = exam.questions || [];
    let saveTimer = null;
    let state = CLStore.read(key, null);

    function isValid(candidate) {
      return candidate && candidate.examId === exam.id &&
        typeof candidate.startedAt === "number" &&
        candidate.answers && typeof candidate.answers === "object";
    }

    if (!isValid(state)) {
      state = {
        examId: exam.id,
        startedAt: Date.now(),
        durationSec: exam.durationSec,
        answers: {},
        flags: {},
        index: 0,
        submitted: false,
        submittedAt: null,
        reason: ""
      };
      CLStore.write(key, state);
    }

    if (state.durationSec !== exam.durationSec) {
      state.durationSec = exam.durationSec;
    }
    state.index = Math.max(0, Math.min(questions.length - 1, Number(state.index) || 0));

    function saveNow() {
      state.updatedAt = Date.now();
      CLStore.write(key, state);
      if (settings.onSave) {
        settings.onSave(new Date(state.updatedAt), state);
      }
    }

    function scheduleSave() {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveNow, 300);
      if (settings.onChange) {
        settings.onChange(state);
      }
    }

    function saveImmediate() {
      window.clearTimeout(saveTimer);
      saveTimer = null;
      saveNow();
      if (settings.onChange) {
        settings.onChange(state);
      }
    }

    function remaining() {
      const end = state.startedAt + state.durationSec * 1000;
      return Math.max(0, Math.floor((end - Date.now()) / 1000));
    }

    function answeredCount() {
      return questions.filter(function (question) {
        return typeof state.answers[question.id] === "number";
      }).length;
    }

    function setAnswer(questionId, optionIndex) {
      if (state.submitted) {
        return;
      }
      state.answers[questionId] = Number(optionIndex);
      scheduleSave();
    }

    function toggleFlag(questionId) {
      if (state.submitted) {
        return;
      }
      if (state.flags[questionId]) {
        delete state.flags[questionId];
      } else {
        state.flags[questionId] = true;
      }
      scheduleSave();
    }

    function setIndex(value) {
      state.index = Math.max(0, Math.min(questions.length - 1, Number(value) || 0));
      scheduleSave();
    }

    function summary() {
      const graded = CLAPI.evaluateExam(exam.id, state.answers);
      return Object.assign({}, graded, {
        submittedAt: state.submittedAt,
        durationUsedSec: state.submittedAt ?
          Math.max(0, Math.floor((new Date(state.submittedAt).getTime() - state.startedAt) / 1000)) :
          Math.max(0, exam.durationSec - remaining()),
        reason: state.reason
      });
    }

    function submit(reason) {
      if (state.submitted) {
        return summary();
      }
      state.submitted = true;
      state.submittedAt = new Date().toISOString();
      state.reason = reason || "manual";
      const result = summary();
      saveImmediate();
      const list = CLStore.read(RESULTS_KEY, []);
      list.unshift({
        id: "er-" + Date.now(),
        examId: exam.id,
        title: exam.title,
        studentId: user ? user.id : "",
        studentName: user ? user.name : exam.studentName,
        score: result.score,
        totalPoints: result.totalPoints,
        correctCount: result.correctCount,
        totalQuestions: result.totalQuestions,
        durationUsedSec: result.durationUsedSec,
        submittedAt: state.submittedAt,
        reason: state.reason
      });
      CLStore.write(RESULTS_KEY, list.slice(0, 20));
      return result;
    }

    function reset() {
      CLStore.remove(key);
      state = {
        examId: exam.id,
        startedAt: Date.now(),
        durationSec: exam.durationSec,
        answers: {},
        flags: {},
        index: 0,
        submitted: false,
        submittedAt: null,
        reason: ""
      };
      saveImmediate();
    }

    function getState() {
      return state;
    }

    return {
      exam: exam,
      questions: questions,
      state: getState,
      remaining: remaining,
      answeredCount: answeredCount,
      setAnswer: setAnswer,
      toggleFlag: toggleFlag,
      setIndex: setIndex,
      submit: submit,
      summary: summary,
      reset: reset,
      save: saveNow,
      submitted: function () {
        return state.submitted === true;
      }
    };
  }

  return {
    create: create,
    formatClock: formatClock
  };
})();
