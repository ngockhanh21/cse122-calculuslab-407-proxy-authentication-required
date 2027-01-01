window.CLGrading = (function () {
  const PAGE_SIZE = 5;
  const STORAGE_KEY = "grading-submissions";
  const TABS = {
    pending: { label: "Chờ chấm", className: "is-pending" },
    graded: { label: "Đã chấm", className: "is-graded" },
    weak: { label: "Cảnh báo yếu", className: "is-weak" },
    disabled: { label: "Đã vô hiệu hóa", className: "is-disabled" }
  };

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function categoryOf(item) {
    if (!item || item.status === "pending") {
      return "pending";
    }
    if (item.status === "disabled") {
      return "disabled";
    }
    if (item.status === "weak") {
      return "weak";
    }
    return "graded";
  }

  function scoreText(score) {
    return Number(score).toFixed(1) + " / 10";
  }

  function escapeHtml(value) {
    return CLUI.escapeHtml(value);
  }

  function init() {
    const user = CL_AUTH.requireRole("teacher");
    if (!user) {
      return;
    }

    const loading = document.getElementById("grading-loading");
    const errorBox = document.getElementById("grading-error");
    const content = document.getElementById("grading-content");
    const retryButton = document.getElementById("grading-retry");
    const listBox = document.getElementById("submission-list");
    const listCount = document.getElementById("list-count");
    const totalBadge = document.getElementById("submission-total");
    const searchInput = document.getElementById("submission-search");
    const listRange = document.getElementById("submission-range");
    const pagerText = document.getElementById("submission-pager-text");
    const prevPage = document.getElementById("submission-prev");
    const nextPage = document.getElementById("submission-next");
    const emptyDetail = document.getElementById("detail-empty");
    const detail = document.getElementById("detail-content");
    const form = document.getElementById("grading-form");
    const scoreInput = document.getElementById("grade-score");
    const scoreError = document.getElementById("grade-score-error");
    const commentInput = document.getElementById("grade-comment");
    const warningInput = document.getElementById("grade-warning");
    const pendingIndicator = document.getElementById("pending-indicator");
    const detailName = document.getElementById("detail-name");
    const detailMeta = document.getElementById("detail-meta");
    const detailBadge = document.getElementById("detail-status");
    const questionTitle = document.getElementById("detail-question-title");
    const questionDesc = document.getElementById("detail-question-desc");
    const answerText = document.getElementById("detail-answer-text");
    const commentCounter = document.getElementById("comment-counter");
    const saveButton = document.getElementById("save-grade");
    const nextButton = document.getElementById("next-submission");
    const pendingCount = document.getElementById("tab-pending-count");
    const gradedCount = document.getElementById("tab-graded-count");
    const weakCount = document.getElementById("tab-weak-count");
    const disabledCount = document.getElementById("tab-disabled-count");
    const toggleButton = document.getElementById("disable-submission");

    let submissions = [];
    let activeTab = "pending";
    let currentId = "";
    let page = 1;
    let query = "";
    let saving = false;

    function counts() {
      return submissions.reduce(function (accumulator, item) {
        accumulator[categoryOf(item)] += 1;
        return accumulator;
      }, { pending: 0, graded: 0, weak: 0, disabled: 0 });
    }

    function updateCounts() {
      const totals = counts();
      totalBadge.textContent = submissions.length + " bài";
      pendingCount.textContent = totals.pending;
      gradedCount.textContent = totals.graded;
      weakCount.textContent = totals.weak;
      disabledCount.textContent = totals.disabled;
      document.querySelector('[data-submission-tab="pending"]').setAttribute("aria-label", "Chờ chấm, " + totals.pending + " bài");
      document.querySelector('[data-submission-tab="graded"]').setAttribute("aria-label", "Đã chấm, " + totals.graded + " bài");
      document.querySelector('[data-submission-tab="weak"]').setAttribute("aria-label", "Cảnh báo yếu, " + totals.weak + " bài");
      document.querySelector('[data-submission-tab="disabled"]').setAttribute("aria-label", "Đã vô hiệu hóa, " + totals.disabled + " bài");
    }

    function filteredItems() {
      const normalized = query.trim().toLowerCase();
      return submissions.filter(function (item) {
        const tabOk = categoryOf(item) === activeTab;
        const searchOk = !normalized || item.name.toLowerCase().indexOf(normalized) !== -1 ||
          item.studentCode.toLowerCase().indexOf(normalized) !== -1;
        return tabOk && searchOk;
      });
    }

    function currentSubmission() {
      return submissions.find(function (item) {
        return item.id === currentId;
      }) || null;
    }

    function rowMarkup(item) {
      const selected = item.id === currentId;
      const category = categoryOf(item);
      let statusMarkup = "";
      if (category === "pending") {
        statusMarkup = '<span class="submission-badge is-pending">Chờ chấm</span>';
      } else if (category === "weak") {
        statusMarkup = '<span class="submission-badge is-weak">Cảnh báo yếu</span>';
      } else if (category === "disabled") {
        statusMarkup = '<span class="submission-badge is-disabled">Đã vô hiệu hóa</span>';
      } else {
        statusMarkup = '<span class="submission-score">' + scoreText(item.score) + "</span>";
      }
      const time = CLUI.formatTime(item.submittedAt);
      return '<button class="submission-row' + (selected ? " is-selected" : "") + '" type="button" data-submission="' +
        item.id + '" aria-pressed="' + selected + '">' +
        '<span class="submission-row-main"><strong>' + escapeHtml(item.name) + "</strong>" +
        '<span class="submission-row-meta">' + escapeHtml(item.studentCode) + " • Nộp lúc " + time + "</span></span>" +
        statusMarkup + "</button>";
    }

    function renderList() {
      const items = filteredItems();
      const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
      if (page > totalPages) {
        page = totalPages;
      }
      const start = (page - 1) * PAGE_SIZE;
      const pageItems = items.slice(start, start + PAGE_SIZE);
      listCount.textContent = items.length + " bài";
      if (!items.length) {
        listBox.innerHTML = CLUI.emptyState({
          title: activeTab === "pending" ? "Đã chấm hết bài nộp" : "Chưa có bài nộp",
          description: activeTab === "pending" ?
            "Không còn bài nào đang chờ chấm trong mục này." :
            "Chưa có bài nộp phù hợp với bộ lọc hiện tại.",
          actionHtml: query ? '<button class="btn btn-outline btn-sm" type="button" data-clear-search>Xóa tìm kiếm</button>' : ""
        });
      } else {
        listBox.innerHTML = pageItems.map(rowMarkup).join("");
      }
      listRange.textContent = items.length ?
        "Hiển thị " + (start + 1) + "–" + Math.min(start + PAGE_SIZE, items.length) + " trên " + items.length + " bài nộp" :
        "Hiển thị 0 trên 0 bài nộp";
      pagerText.textContent = page + " / " + totalPages;
      prevPage.disabled = page <= 1 || !items.length;
      nextPage.disabled = page >= totalPages || !items.length;
    }

    function currentPendingIndex() {
      const pending = submissions.filter(function (item) {
        return categoryOf(item) === "pending";
      });
      const index = pending.findIndex(function (item) {
        return item.id === currentId;
      });
      return { index: index + 1, total: pending.length };
    }

    function updateDetail() {
      const item = currentSubmission();
      updateCounts();
      if (!item) {
        emptyDetail.innerHTML = CLUI.emptyState({
          title: "Chọn một bài nộp",
          description: "Chọn bài nộp ở danh sách bên trái để xem bài làm và chấm điểm.",
          actionHtml: ""
        });
        emptyDetail.hidden = false;
        detail.hidden = true;
        toggleButton.hidden = true;
        disableForm(true);
        return;
      }
      emptyDetail.hidden = true;
      detail.hidden = false;
      const category = categoryOf(item);
      disableForm(category === "disabled");
      toggleButton.hidden = false;
      toggleButton.textContent = category === "disabled" ? "Kích hoạt lại bài nộp" : "Vô hiệu hóa bài nộp";
      detailName.textContent = item.name;
      detailMeta.textContent = item.studentCode + " • " + item.classCode + " • Nộp lúc " +
        CLUI.formatTime(item.submittedAt) + ", " + CLUI.formatDate(item.submittedAt);
      detailBadge.className = "badge submission-status-badge " + TABS[category].className;
      detailBadge.textContent = TABS[category].label;
      questionTitle.textContent = item.questionTitle || "Câu 1. Tích phân từng phần";
      questionDesc.textContent = item.questionDesc || "";
      answerText.textContent = item.answerText || "Sinh viên chưa nhập nội dung bài làm.";
      if (window.renderMath) window.renderMath(detail);
      scoreInput.value = item.score == null ? "" : item.score;
      commentInput.value = item.feedback || "";
      warningInput.checked = category === "weak";
      updateCommentCounter();
      clearScoreError();
      if (category === "pending") {
        const position = currentPendingIndex();
        pendingIndicator.textContent = "Bài " + Math.max(1, position.index) + " / " + position.total + " chưa chấm";
      } else if (category === "weak") {
        pendingIndicator.textContent = "Bài đã chấm • cần hỗ trợ thêm";
      } else if (category === "disabled") {
        pendingIndicator.textContent = "Bài nộp đã bị vô hiệu hóa" +
          (item.disabledAt ? " lúc " + CLUI.formatDateTime(item.disabledAt) : "") +
          (item.disabledReason ? " • Lý do: " + item.disabledReason : "");
      } else {
        pendingIndicator.textContent = "Bài đã chấm • " + Number(item.score).toFixed(1) + "/10";
      }
      updateNextButton();
    }

    function updateNextButton() {
      const pending = submissions.filter(function (item) {
        return categoryOf(item) === "pending";
      });
      nextButton.disabled = pending.length === 0;
    }

    function disableForm(disabled) {
      scoreInput.disabled = disabled;
      commentInput.disabled = disabled;
      warningInput.disabled = disabled;
      saveButton.disabled = disabled;
      nextButton.disabled = disabled;
    }

    function clearScoreError() {
      scoreError.hidden = true;
      scoreError.textContent = "";
      scoreInput.removeAttribute("aria-invalid");
    }

    function showScoreError(message) {
      scoreError.textContent = message;
      scoreError.hidden = false;
      scoreInput.setAttribute("aria-invalid", "true");
    }

    function updateCommentCounter() {
      commentCounter.textContent = commentInput.value.length + " / 600";
    }

    function ensureCurrentVisible() {
      const items = filteredItems();
      if (!items.length) {
        currentId = "";
        page = 1;
        return;
      }
      const index = items.findIndex(function (item) {
        return item.id === currentId;
      });
      if (index === -1) {
        currentId = items[0].id;
        page = 1;
      } else {
        page = Math.floor(index / PAGE_SIZE) + 1;
      }
    }

    function renderAll() {
      ensureCurrentVisible();
      updateCounts();
      renderList();
      updateDetail();
    }

    function selectSubmission(id) {
      currentId = id;
      const items = filteredItems();
      const index = items.findIndex(function (item) {
        return item.id === id;
      });
      if (index !== -1) {
        page = Math.floor(index / PAGE_SIZE) + 1;
      }
      renderList();
      updateDetail();
    }

    function nextPending() {
      const pending = submissions.filter(function (item) {
        return categoryOf(item) === "pending";
      });
      if (!pending.length) {
        CLUI.toast("Tất cả bài nộp đã được chấm.", "info");
        return;
      }
      const currentIndex = pending.findIndex(function (item) {
        return item.id === currentId;
      });
      const target = currentIndex === -1 ? pending[0] : pending[(currentIndex + 1) % pending.length];
      activeTab = "pending";
      document.querySelectorAll("[data-submission-tab]").forEach(function (tab) {
        tab.setAttribute("aria-selected", tab.getAttribute("data-submission-tab") === "pending" ? "true" : "false");
      });
      query = "";
      searchInput.value = "";
      currentId = target.id;
      const items = filteredItems();
      const index = items.findIndex(function (item) {
        return item.id === target.id;
      });
      page = index === -1 ? 1 : Math.floor(index / PAGE_SIZE) + 1;
      renderList();
      updateDetail();
    }

    function saveGrade() {
      if (saving) {
        return;
      }
      const item = currentSubmission();
      if (!item) {
        return;
      }
      if (item.status === "disabled") {
        CLUI.toast("Bài nộp đã bị vô hiệu hóa nên không thể chấm điểm.", "warning");
        return;
      }
      const courseId = item.courseId || "c1";
      try {
        CLAPI.requireInstructor(courseId);
      } catch (error) {
        CLUI.toast(error.message, "error");
        return;
      }
      clearScoreError();
      const raw = scoreInput.value.trim();
      if (raw === "") {
        showScoreError("Vui lòng nhập điểm cho bài làm.");
        scoreInput.focus();
        return;
      }
      const score = Number(raw.replace(",", "."));
      if (!Number.isFinite(score) || score < 0 || score > 10) {
        showScoreError("Điểm số phải nằm trong khoảng 0 đến 10.");
        scoreInput.focus();
        return;
      }
      const warning = warningInput.checked;
      saving = true;
      CLUI.setButtonLoading(saveButton, "Đang lưu…");
      CLAPI.run(function () {
        return true;
      }, { min: 280, max: 520 }).then(async function () {
        item.score = score;
        item.feedback = commentInput.value.trim();
        item.warning = warning;
        item.gradedAt = new Date().toISOString();
        item.disabledAt = null;
        item.disabledReason = "";
        item.status = warning ? "weak" : "graded";
        // Chờ lưu xong (Supabase/HTTP) rồi mới báo thành công; lỗi sẽ nhảy vào .catch bên dưới.
        await CLAPI.saveOwnedCollection(STORAGE_KEY, submissions, courseId);
        saving = false;
        CLUI.resetButton(saveButton);
        const savedName = item.name;
        if (activeTab === "pending") {
          const pending = submissions.filter(function (entry) {
            return categoryOf(entry) === "pending";
          });
          if (pending.length) {
            const targetIndex = Math.min(pending.findIndex(function (entry) {
              return entry.gradedAt === item.gradedAt;
            }), pending.length - 1);
            currentId = pending[targetIndex === -1 ? 0 : targetIndex].id;
          } else {
            currentId = item.id;
          }
        }
        renderAll();
        CLUI.toast("Đã lưu và trả bài cho " + savedName + ".", "success");
      }).catch(function (error) {
        saving = false;
        CLUI.resetButton(saveButton);
        const reason = error && error.message ? " (" + error.message + ")" : "";
        CLUI.toast("Không lưu được điểm" + reason + ". Vui lòng thử lại.", "error");
      });
    }

    async function toggleDisabled() {
      const item = currentSubmission();
      if (!item) {
        return;
      }
      const courseId = item.courseId || "c1";
      try {
        CLAPI.requireInstructor(courseId);
      } catch (error) {
        CLUI.toast(error.message, "error");
        return;
      }
      if (item.status === "disabled") {
        const confirmed = await CLUI.confirmDialog({
          title: "Kích hoạt lại bài nộp?",
          message: "Bài nộp của " + item.name + " sẽ trở lại trạng thái trước khi bị vô hiệu hóa.",
          confirmLabel: "Kích hoạt lại",
          cancelLabel: "Hủy bỏ"
        });
        if (!confirmed) {
          return;
        }
        item.status = item.score == null ? "pending" : item.warning ? "weak" : "graded";
        item.disabledAt = null;
        item.disabledReason = "";
      } else {
        const reason = window.prompt("Nhập lý do vô hiệu hóa bài nộp (bắt buộc):", "");
        if (reason === null) {
          return;
        }
        if (!reason.trim()) {
          CLUI.toast("Cần nhập lý do trước khi vô hiệu hóa bài nộp.", "warning");
          return;
        }
        item.status = "disabled";
        item.disabledAt = new Date().toISOString();
        item.disabledReason = reason.trim();
      }
      try {
        await CLAPI.saveOwnedCollection(STORAGE_KEY, submissions, courseId);
      } catch (error) {
        const detail = error && error.message ? " (" + error.message + ")" : "";
        CLUI.toast("Không lưu được thay đổi" + detail + ". Vui lòng thử lại.", "error");
        return;
      }
      renderAll();
      CLUI.toast(item.status === "disabled" ? "Đã vô hiệu hóa bài nộp." : "Đã kích hoạt lại bài nộp.", "success");
    }

    function load() {
      loading.hidden = false;
      errorBox.hidden = true;
      content.hidden = true;
      CLAPI.run(function () {
        return { submissions: CLStore.getCollection(STORAGE_KEY, CL_DATA.submissions) };
      }, { min: 300, max: 620 }).then(function (data) {
        submissions = data.submissions.map(function (item) {
          if (!item.courseId) {
            item.courseId = "c1";
          }
          if (typeof item.disabledAt === "undefined") {
            item.disabledAt = null;
          }
          if (typeof item.disabledReason !== "string") {
            item.disabledReason = "";
          }
          if (typeof item.gradedAt === "number") {
            item.gradedAt = new Date(item.gradedAt).toISOString();
          }
          return item;
        });
        activeTab = "pending";
        query = "";
        searchInput.value = "";
        page = 1;
        currentId = "";
        loading.hidden = true;
        content.hidden = false;
        const first = submissions.find(function (item) {
          return categoryOf(item) === "pending";
        });
        currentId = first ? first.id : (submissions[0] ? submissions[0].id : "");
        renderAll();
      }).catch(function () {
        loading.hidden = true;
        errorBox.hidden = false;
      });
    }

    listBox.addEventListener("click", function (event) {
      const clear = event.target.closest("[data-clear-search]");
      if (clear) {
        searchInput.value = "";
        query = "";
        renderAll();
        return;
      }
      const row = event.target.closest("[data-submission]");
      if (row) {
        selectSubmission(row.getAttribute("data-submission"));
      }
    });

    document.querySelectorAll("[data-submission-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeTab = tab.getAttribute("data-submission-tab");
        document.querySelectorAll("[data-submission-tab]").forEach(function (item) {
          item.setAttribute("aria-selected", item === tab ? "true" : "false");
          item.tabIndex = item === tab ? 0 : -1;
        });
        page = 1;
        query = "";
        searchInput.value = "";
        currentId = "";
        renderAll();
      });
    });

    searchInput.addEventListener("input", CLUI.debounce(function () {
      query = searchInput.value;
      currentId = "";
      page = 1;
      renderAll();
    }, 220));

    prevPage.addEventListener("click", function () {
      if (page > 1) {
        page -= 1;
        const items = filteredItems();
        const target = items[(page - 1) * PAGE_SIZE];
        if (target) {
          currentId = target.id;
        }
        renderList();
        updateDetail();
      }
    });

    nextPage.addEventListener("click", function () {
      const items = filteredItems();
      const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
      if (page < totalPages) {
        page += 1;
        const target = items[(page - 1) * PAGE_SIZE];
        if (target) {
          currentId = target.id;
        }
        renderList();
        updateDetail();
      }
    });

    scoreInput.addEventListener("input", function () {
      if (scoreInput.getAttribute("aria-invalid") === "true") {
        clearScoreError();
      }
    });

    scoreInput.addEventListener("blur", function () {
      const raw = scoreInput.value.trim();
      if (raw === "") {
        return;
      }
      const value = Number(raw.replace(",", "."));
      if (!Number.isFinite(value) || value < 0 || value > 10) {
        showScoreError("Điểm số phải nằm trong khoảng 0 đến 10.");
      }
    });

    commentInput.addEventListener("input", updateCommentCounter);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      saveGrade();
    });
    nextButton.addEventListener("click", nextPending);
    toggleButton.addEventListener("click", toggleDisabled);
    retryButton.addEventListener("click", load);
    load();
  }

  return { init: init };
})();

document.addEventListener("DOMContentLoaded", function () {
  if (window.CLGrading) {
    CLGrading.init();
  }
});
