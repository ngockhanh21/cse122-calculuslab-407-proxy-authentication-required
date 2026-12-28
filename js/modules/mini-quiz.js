window.CLModules = window.CLModules || {};

window.CLModules.miniQuiz = (function () {
  const BANK = [
    { topic: "derivative", prompt: "Đạo hàm của f(x) = x³ − 3x là gì?", options: ["3x² − 3", "x² − 3", "3x² − 3x", "3x − 3"], correct: 0, explanation: "Đạo hàm của x³ là 3x², đạo hàm của −3x là −3." },
    { topic: "derivative", prompt: "Đạo hàm của f(x) = sin(x) là gì?", options: ["cos(x)", "−cos(x)", "−sin(x)", "1/cos(x)"], correct: 0, explanation: "Quy tắc cơ bản: (sin x)' = cos x." },
    { topic: "derivative", prompt: "Đạo hàm của f(x) = ln(x) với x > 0 là gì?", options: ["1/x", "x", "ln(x)/x", "−1/x²"], correct: 0, explanation: "(ln x)' = 1/x trên miền x > 0." },
    { topic: "integral", prompt: "∫₀² 2x dx bằng bao nhiêu?", options: ["4", "2", "8", "0"], correct: 0, explanation: "Nguyên hàm của 2x là x²; x² tại 2 trừ tại 0 bằng 4." },
    { topic: "derivative", prompt: "Đạo hàm của f(x) = e^x là gì?", options: ["e^x", "x·e^(x−1)", "e^x / x", "ln(x)"], correct: 0, explanation: "Hàm e^x có đạo hàm bằng chính nó." },
    { topic: "integral", prompt: "∫₀¹ x² dx bằng bao nhiêu?", options: ["1/3", "1/2", "1", "2/3"], correct: 0, explanation: "Nguyên hàm là x³/3; thay 1 và 0 được 1/3." },
    { topic: "derivative", prompt: "Đạo hàm của f(x) = cos(x) là gì?", options: ["−sin(x)", "sin(x)", "−cos(x)", "1/sin(x)"], correct: 0, explanation: "(cos x)' = −sin x." },
    { topic: "derivative", prompt: "Đạo hàm của f(x) = x² + 3x là gì?", options: ["2x + 3", "x + 3", "2x + 3x", "2x² + 3"], correct: 0, explanation: "Đạo hàm x² là 2x, đạo hàm 3x là 3." },
    { topic: "integral", prompt: "∫₁³ 2x dx bằng bao nhiêu?", options: ["8", "4", "6", "9"], correct: 0, explanation: "x² tại 3 là 9, tại 1 là 1; hiệu bằng 8." },
    { topic: "derivative", prompt: "Đạo hàm của f(x) = √x với x > 0 là gì?", options: ["1/(2√x)", "2√x", "1/√x", "√x/2"], correct: 0, explanation: "Viết √x = x^(1/2), đạo hàm là (1/2)x^(−1/2)." },
    { topic: "limit", prompt: "lim(x→0) sin(x)/x bằng bao nhiêu?", options: ["1", "0", "Không tồn tại", "∞"], correct: 0, explanation: "Đây là giới hạn lượng giác cơ bản khi x tính bằng radian." },
    { topic: "limit", prompt: "lim(x→2) (x² − 4)/(x − 2) bằng bao nhiêu?", options: ["4", "2", "0", "Không tồn tại"], correct: 0, explanation: "Phân tích x² − 4 = (x − 2)(x + 2), rồi lấy giới hạn của x + 2." },
    { topic: "extrema", prompt: "Hàm f(x) = x² đạt giá trị nhỏ nhất tại đâu?", options: ["x = 0", "x = 1", "x = −1", "Không có"], correct: 0, explanation: "f′(x) = 2x đổi dấu từ âm sang dương tại x = 0." },
    { topic: "extrema", prompt: "Các điểm tới hạn của f(x) = x³ − 3x là gì?", options: ["x = −1 và x = 1", "x = 0", "x = −3 và x = 3", "Không có"], correct: 0, explanation: "Giải f′(x) = 3x² − 3 = 0 để được x = ±1." }
  ];

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function shuffled(list) {
    const copy = list.slice();
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
    }
    return copy;
  }

  function prepareQuestions(count, topic) {
    const topicKey = String(topic || "").toLowerCase();
    const matching = BANK.filter(function (item) {
      return item.topic === topicKey;
    });
    const source = matching.length ? matching : BANK;
    return shuffled(source).slice(0, count || 5).map(function (item) {
      const correctText = item.options[item.correct];
      const options = shuffled(item.options);
      return {
        prompt: item.prompt,
        explanation: item.explanation,
        options: options,
        correctIndex: options.indexOf(correctText)
      };
    });
  }

  function saveAttempt(record) {
    try {
      const list = CLStore.getCollection("quizAttempts", []);
      list.push(record);
      while (list.length > 50) {
        list.shift();
      }
      CLStore.setCollection("quizAttempts", list);
    } catch (error) {
      return false;
    }
    return true;
  }

  function mount(container, options) {
    if (!container) {
      return null;
    }
    const settings = options || {};
    const letters = ["A", "B", "C", "D"];
    let questions = [];
    let index = 0;
    let score = 0;
    let answered = false;
    let finished = false;
    let activeTopic = "";

    function start(topic) {
      activeTopic = String(topic || "").toLowerCase();
      questions = prepareQuestions(5, activeTopic);
      index = 0;
      score = 0;
      answered = false;
      finished = false;
      render();
    }

    function renderQuestion() {
      const question = questions[index];
      const progress = Math.round(((index) / questions.length) * 100);
      const topicLabels = {
        derivative: "Đạo hàm",
        integral: "Tích phân",
        limit: "Giới hạn",
        extrema: "Cực trị"
      };
      container.innerHTML =
        '<div class="cl-quiz-top"><span class="cl-quiz-kicker">' +
        escapeHtml(topicLabels[activeTopic] ? "Quiz tương tự · " + topicLabels[activeTopic] : "Thử thách nhanh") + '</span>' +
        '<span class="cl-quiz-counter">Câu ' + (index + 1) + '/' + questions.length + '</span></div>' +
        '<div class="cl-quiz-bar" aria-hidden="true"><span style="width:' + progress + '%"></span></div>' +
        '<p class="cl-quiz-prompt">' + escapeHtml(question.prompt) + '</p>' +
        '<div class="cl-quiz-options" role="group" aria-label="Đáp án">' +
        question.options.map(function (option, position) {
          return '<button type="button" class="cl-quiz-option" data-position="' + position + '">' +
            '<span class="cl-quiz-letter">' + letters[position] + '</span>' +
            '<span>' + escapeHtml(option) + '</span></button>';
        }).join("") +
        '</div>' +
        '<div class="cl-quiz-feedback" role="status" hidden></div>' +
        '<div class="cl-quiz-actions"><button type="button" class="cl-btn cl-btn-primary cl-quiz-next" hidden>' +
        (index === questions.length - 1 ? "Xem kết quả" : "Câu tiếp") + '</button></div>';
      if (window.renderMath) window.renderMath(container);

      container.querySelectorAll(".cl-quiz-option").forEach(function (button) {
        button.addEventListener("click", function () {
          choose(Number(button.getAttribute("data-position")));
        });
      });
      const next = container.querySelector(".cl-quiz-next");
      if (next) {
        next.addEventListener("click", nextQuestion);
      }
    }

    function choose(position) {
      if (answered || finished) {
        return;
      }
      answered = true;
      const question = questions[index];
      const correct = position === question.correctIndex;
      if (correct) {
        score += 1;
      }
      container.querySelectorAll(".cl-quiz-option").forEach(function (button, order) {
        button.disabled = true;
        if (order === question.correctIndex) {
          button.classList.add("is-correct");
        } else if (order === position) {
          button.classList.add("is-wrong");
        }
      });
      const feedback = container.querySelector(".cl-quiz-feedback");
      if (feedback) {
        feedback.hidden = false;
        feedback.className = "cl-quiz-feedback " + (correct ? "is-correct" : "is-wrong");
        feedback.innerHTML = (correct ? "<strong>Chính xác!</strong> " : "<strong>Chưa đúng.</strong> ") +
          escapeHtml(question.explanation);
        if (window.renderMath) window.renderMath(feedback);
      }
      const next = container.querySelector(".cl-quiz-next");
      if (next) {
        next.hidden = false;
      }
    }

    function nextQuestion() {
      if (!answered) {
        return;
      }
      if (index < questions.length - 1) {
        index += 1;
        answered = false;
        renderQuestion();
        return;
      }
      finished = true;
      renderResult();
    }

    function renderResult() {
      const total = questions.length;
      const percent = Math.round(score / total * 100);
      const message = percent >= 80 ? "Xuất sắc! Bạn nắm quy tắc rất chắc." :
        percent >= 50 ? "Ổn rồi! Ôn thêm vài quy tắc là vững hơn." :
        "Đừng lo, xem lại công thức rồi thử lần nữa nhé.";
      const user = CL_AUTH && typeof CL_AUTH.currentUser === "function" ? CL_AUTH.currentUser() : null;
      saveAttempt({
        id: "quiz-" + Date.now(),
        userId: user ? user.id : "guest",
        score: score,
        total: total,
        percent: percent,
        createdAt: new Date().toISOString()
      });
      container.innerHTML =
        '<div class="cl-quiz-result">' +
        '<span class="cl-quiz-kicker">Kết quả thử thách</span>' +
        '<strong class="cl-quiz-score">' + score + '/' + total + '</strong>' +
        '<p>' + escapeHtml(message) + '</p>' +
        '<div class="cl-quiz-actions">' +
        '<button type="button" class="cl-btn cl-btn-primary cl-quiz-restart">Làm lại 5 câu mới</button>' +
        '</div></div>';
      if (window.renderMath) window.renderMath(container);
      const restart = container.querySelector(".cl-quiz-restart");
      if (restart) {
        restart.addEventListener("click", function () {
          start(activeTopic);
        });
      }
      if (typeof settings.onFinish === "function") {
        settings.onFinish({ score: score, total: total, percent: percent });
      }
    }

    function render() {
      if (finished) {
        renderResult();
        return;
      }
      renderQuestion();
    }

    start();

    return {
      start: start,
      getState: function () {
        return { index: index, score: score, answered: answered, finished: finished };
      }
    };
  }

  return {
    mount: mount,
    bankSize: BANK.length
  };
})();
