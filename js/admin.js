window.CLAdmin = (function () {
  const USER_STATUS = {
    pending: { label: "Chờ duyệt", className: "badge-warning" },
    approved: { label: "Đã duyệt", className: "badge-success" },
    cancelled: { label: "Đã hủy", className: "badge-danger" }
  };

  const COURSE_STATUS = {
    open: { label: "Đang mở", className: "badge-success" },
    pending: { label: "Chờ duyệt", className: "badge-warning" },
    draft: { label: "Bản nháp", className: "badge-primary" },
    archived: { label: "Đã lưu trữ", className: "badge-muted" }
  };

  const HIDDEN_ACCOUNT_IDS = ["u-001", "u-002", "u-003", "u-107"];

  const PENCIL_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4.5 16.5 9.8-9.8 3 3-9.8 9.8-4.2 1.2z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m12.8 8.2 3 3" stroke="currentColor" stroke-width="1.7"/></svg>';

  function todayIso() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  function paginationHtml(page, totalPages) {
    if (totalPages <= 1) {
      return '<button class="page-btn page-arrow" type="button" disabled aria-label="Trang trước">‹</button>' +
        '<button class="page-btn" type="button" aria-current="page">1</button>' +
        '<button class="page-btn page-arrow" type="button" disabled aria-label="Trang sau">›</button>';
    }
    let html = '<button class="page-btn page-arrow" type="button" data-page="' + (page - 1) + '" aria-label="Trang trước"' + (page === 1 ? " disabled" : "") + ">‹</button>";
    for (let number = 1; number <= totalPages; number += 1) {
      html += '<button class="page-btn" type="button" data-page="' + number + '"' +
        (number === page ? ' aria-current="page"' : "") + ">" + number + "</button>";
    }
    html += '<button class="page-btn page-arrow" type="button" data-page="' + (page + 1) + '" aria-label="Trang sau"' + (page === totalPages ? " disabled" : "") + ">›</button>";
    return html;
  }

  function downloadCsv(filename, rows) {
    const content = rows.map(function (row) {
      return row.map(function (cell) {
        const text = String(cell == null ? "" : cell).replace(/"/g, '""');
        return '"' + text + '"';
      }).join(",");
    }).join("\r\n");
    const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1200);
  }

  function managedAccounts() {
    const list = CL_AUTH.getAccounts().filter(function (account) {
      return HIDDEN_ACCOUNT_IDS.indexOf(account.id) === -1;
    });
    const pending = list.filter(function (account) {
      return account.status === "pending";
    }).sort(function (a, b) {
      return String(b.createdAt || b.joinedAt || "").localeCompare(String(a.createdAt || a.joinedAt || ""));
    });
    const rest = list.filter(function (account) {
      return account.status !== "pending";
    });
    return pending.concat(rest);
  }

  function courseTitleMap() {
    const titles = {};
    CLStore.getCollection("courses", CL_DATA.courses || []).forEach(function (course) {
      titles[course.id] = course.shortTitle || course.title || course.id;
    });
    return titles;
  }

  function roleDetailHtml(account) {
    const titles = courseTitleMap();
    const goals = { pass: "Đạt qua môn", good: "Đạt điểm khá", excellent: "Điểm giỏi – xuất sắc" };
    if (account.role === "student") {
      const courseText = (account.targetCourseIds || []).map(function (id) {
        return titles[id] || id;
      }).join(", ") || "Chưa chọn";
      return '<div class="role-detail">' +
        "<strong>Mã SV: " + CLUI.escapeHtml(account.studentCode || "Chưa có") + " · Lớp " + CLUI.escapeHtml(account.className || "Chưa có") + "</strong>" +
        "<span>Môn học: " + CLUI.escapeHtml(courseText) + " · Mục tiêu: " + CLUI.escapeHtml(goals[account.learningGoal] || "Chưa chọn") + "</span>" +
        "</div>";
    }
    if (account.role === "teacher") {
      const subjects = Array.isArray(account.teachingSubjects) && account.teachingSubjects.length ?
        account.teachingSubjects.join(", ") : "Chưa chọn";
      return '<div class="role-detail">' +
        "<strong>Mã GV: " + CLUI.escapeHtml(account.teacherCode || "Chưa có") + " · " + CLUI.escapeHtml((account.academicTitle || "") + " " + (account.department || "")) + "</strong>" +
        "<span>Môn dự kiến: " + CLUI.escapeHtml(subjects) + "</span>" +
        "</div>";
    }
    return '<div class="role-detail">' +
      "<strong>Phòng ban: " + CLUI.escapeHtml(account.adminDepartment || "Chưa có") + "</strong>" +
      "<span>Mã mời nội bộ: " + (account.inviteVerified === true ? "Đã xác thực" : "Chưa xác thực") + "</span>" +
      "</div>";
  }

  function initUsers() {
    const table = document.getElementById("users-table");
    const rowsBox = document.getElementById("users-rows");
    const emptyBox = document.getElementById("users-empty");
    const loadingBox = document.getElementById("users-loading");
    const errorBox = document.getElementById("users-error");
    const retryButton = document.getElementById("users-retry");
    const foot = document.getElementById("users-foot");
    const rangeLabel = document.getElementById("users-range");
    const pagination = document.getElementById("users-pagination");
    const pageSizeSelect = document.getElementById("users-page-size");
    const searchInput = document.getElementById("users-search");
    const roleSelect = document.getElementById("users-role");
    const statusSelect = document.getElementById("users-status");
    const resultLabel = document.getElementById("users-result");
    const countBadge = document.getElementById("users-count-badge");
    let accounts = managedAccounts();
    let mode = "data";
    let query = "";
    let page = 1;
    let pageSize = 6;

    function filteredItems() {
      const needle = query.trim().toLowerCase();
      return accounts.filter(function (account) {
        const roleOk = roleSelect.value === "all" || account.role === roleSelect.value;
        const statusOk = statusSelect.value === "all" || account.status === statusSelect.value;
        const haystack = [
          account.name, account.email, account.code, account.studentCode,
          account.teacherCode, account.className
        ].join(" ").toLowerCase();
        const searchOk = !needle || haystack.indexOf(needle) !== -1;
        return roleOk && statusOk && searchOk;
      });
    }

    function syncCount() {
      countBadge.textContent = accounts.length + " tài khoản";
    }

    function rowMarkup(account) {
      const status = USER_STATUS[account.status] || USER_STATUS.pending;
      const actions = account.status === "pending" ?
        '<button class="btn btn-sm btn-approve" type="button" data-user-action="approved" data-user-id="' + account.id + '">Duyệt</button>' +
        '<button class="btn btn-sm btn-cancel-soft" type="button" data-user-action="cancelled" data-user-id="' + account.id + '">Hủy</button>' :
        account.status === "approved" ?
          '<button class="btn btn-sm btn-cancel-soft" type="button" data-user-action="cancelled" data-user-id="' + account.id + '">Hủy</button>' :
          '<button class="btn btn-sm btn-approve" type="button" data-user-action="approved" data-user-id="' + account.id + '">Duyệt lại</button>';
      const reasonNote = account.status === "cancelled" && account.cancelledReason ?
        '<span class="admin-row-sub admin-cancel-reason">Lý do: ' + CLUI.escapeHtml(account.cancelledReason) + "</span>" : "";
      const approvedNote = account.status === "approved" && account.approvedAt ?
        '<span class="admin-row-sub">Duyệt lúc ' + CLUI.formatDateTime(account.approvedAt) + "</span>" : "";
      return '<tr>' +
        '<td data-label="Họ tên"><strong class="admin-name">' + CLUI.escapeHtml(account.name) + "</strong>" +
          '<span class="admin-row-sub admin-code">' + CLUI.escapeHtml(account.code || "") + "</span></td>" +
        '<td data-label="Email"><span class="admin-email">' + CLUI.escapeHtml(account.email) + "</span></td>" +
        '<td data-label="Vai trò">' + CLUI.escapeHtml(CL_AUTH.roleLabel(account.role)) + "</td>" +
        '<td data-label="Thông tin vai trò">' + roleDetailHtml(account) + "</td>" +
        '<td data-label="Trạng thái"><span class="badge ' + status.className + '">' + status.label + "</span>" + reasonNote + approvedNote + "</td>" +
        '<td data-label="Ngày đăng ký">' + CLUI.formatDate(account.createdAt || account.joinedAt) + "</td>" +
        '<td data-label="Thao tác"><div class="admin-row-actions">' + actions + "</div></td></tr>";
    }

    function renderData() {
      const items = filteredItems();
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (page > totalPages) {
        page = totalPages;
      }
      const start = (page - 1) * pageSize;
      const pageItems = items.slice(start, start + pageSize);
      rowsBox.innerHTML = pageItems.map(rowMarkup).join("");
      table.hidden = total === 0;
      emptyBox.hidden = total !== 0;
      if (total === 0) {
        const filtered = query.trim() !== "" || roleSelect.value !== "all" || statusSelect.value !== "all";
        emptyBox.innerHTML = CLUI.emptyState({
          title: filtered ? "Không tìm thấy tài khoản" : "Chưa có tài khoản",
          description: filtered ? "Thử thay đổi từ khóa, vai trò hoặc trạng thái để xem thêm tài khoản." : "Tài khoản mới đăng ký sẽ xuất hiện tại đây để chờ duyệt.",
          actionHtml: filtered ? '<button class="btn btn-outline btn-sm" type="button" data-clear-users>Xóa bộ lọc</button>' : ""
        });
      }
      resultLabel.textContent = total + " kết quả";
      rangeLabel.textContent = total ?
        "Hiển thị " + (start + 1) + "–" + Math.min(start + pageSize, total) + " trong " + total + " tài khoản" :
        "Hiển thị 0 trong 0 tài khoản";
      pagination.innerHTML = paginationHtml(page, totalPages);
    }

    function renderMode() {
      document.querySelectorAll("[data-demo-mode]").forEach(function (button) {
        const active = button.getAttribute("data-demo-mode") === mode;
        button.setAttribute("aria-pressed", active ? "true" : "false");
        button.classList.toggle("is-active", active);
      });
      [searchInput, roleSelect, statusSelect].forEach(function (control) {
        control.disabled = mode !== "data";
      });
      loadingBox.hidden = mode !== "processing";
      errorBox.hidden = mode !== "error";
      foot.hidden = mode !== "data";
      resultLabel.hidden = mode !== "data";
      if (mode === "processing") {
        table.hidden = true;
        emptyBox.hidden = true;
        return;
      }
      if (mode === "error") {
        table.hidden = true;
        emptyBox.hidden = true;
        return;
      }
      if (mode === "empty") {
        table.hidden = true;
        emptyBox.hidden = false;
        emptyBox.innerHTML = CLUI.emptyState({
          title: "Danh sách tài khoản đang trống",
          description: "Chưa có tài khoản nào trong hệ thống. Tải dữ liệu mẫu để tiếp tục trải nghiệm quản trị.",
          actionHtml: '<button class="btn btn-primary btn-sm" type="button" data-load-sample>Dữ liệu mẫu</button>'
        });
        return;
      }
      renderData();
    }

    function refreshAccounts() {
      accounts = managedAccounts();
      syncCount();
      renderMode();
    }

    function decisionDialog(options) {
      const account = options.account;
      const approving = options.approving;
      const courses = options.courses || [];
      return new Promise(function (resolve) {
        const dialog = document.createElement("dialog");
        dialog.className = "modal account-decision-modal";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "decision-title");
        const teacherAssign = approving && account.role === "teacher";
        const cancelMode = !approving;
        const roleText = CL_AUTH.roleLabel(account.role) + " · " + account.email;
        let courseListHtml = "";
        if (teacherAssign) {
          if (courses.length) {
            courseListHtml = courses.map(function (course) {
              const assigned = Array.isArray(course.instructorIds) && course.instructorIds.indexOf(account.id) !== -1;
              return '<label class="course-check">' +
                '<input type="checkbox" value="' + CLUI.escapeHtml(course.id) + '"' + (assigned ? " checked" : "") + ">" +
                '<span class="course-check-text"><strong>' + CLUI.escapeHtml(course.title) + "</strong>" +
                "<span>" + CLUI.escapeHtml(course.code || course.id) + " · " + CLUI.escapeHtml(course.teacher || "Chưa phân công") + "</span></span>" +
                "</label>";
            }).join("");
          } else {
            courseListHtml = '<p class="decision-empty">Chưa có khóa học nào để gán. Bạn có thể phân công sau.</p>';
          }
        }
        dialog.innerHTML = '<div class="modal-body decision-body">' +
          '<h2 class="modal-title" id="decision-title"></h2>' +
          '<p class="modal-text" id="decision-text"></p>' +
          '<div class="decision-summary">' +
            '<span class="decision-avatar" aria-hidden="true">' + CLUI.escapeHtml(account.name.charAt(0).toUpperCase()) + "</span>" +
            "<div><strong></strong><span></span></div>" +
          "</div>" +
          (!teacherAssign ? "" :
            '<div class="decision-block">' +
              '<span class="field-label">Gán khóa học phụ trách</span>' +
              '<p class="decision-hint">Khóa học được chọn sẽ tự động thêm tài khoản này vào danh sách giảng viên phụ trách (instructorIds).</p>' +
              '<div class="course-check-list">' + courseListHtml + "</div>" +
            "</div>") +
          (!cancelMode ? "" :
            '<div class="decision-block">' +
              '<label class="field-label" for="account-cancel-reason">Lý do hủy / từ chối</label>' +
              '<textarea class="textarea" id="account-cancel-reason" rows="3" maxlength="240" placeholder="Ví dụ: Mã giảng viên chưa khớp hồ sơ nhân sự của bộ môn."></textarea>' +
              '<p class="decision-hint">Lý do này sẽ hiển thị cho người dùng khi họ đăng nhập.</p>' +
              '<p class="field-error" id="account-cancel-error" hidden></p>' +
            "</div>") +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-outline" data-cancel>' + (cancelMode ? "Giữ nguyên" : "Hủy bỏ") + "</button>" +
            '<button type="button" class="' + (cancelMode ? "btn btn-danger" : "btn btn-primary") + '" data-confirm></button>' +
          "</div>" +
        "</div>";
        dialog.querySelector(".decision-summary strong").textContent = account.name;
        dialog.querySelector(".decision-summary div span").textContent = roleText;
        dialog.querySelector(".modal-title").textContent = cancelMode ? "Hủy tài khoản?" : (teacherAssign ? "Duyệt tài khoản giáo viên" : "Duyệt tài khoản?");
        dialog.querySelector(".modal-text").textContent = cancelMode ?
          "Tài khoản của " + account.name + " sẽ bị tạm ngừng truy cập cho đến khi được duyệt lại. Hãy ghi rõ lý do để người dùng biết khi đăng nhập." :
          "Tài khoản của " + account.name + " sẽ được phép đăng nhập vào CalculusLab." +
            (teacherAssign ? " Chọn khóa học để tự động thêm vào danh sách phụ trách." : "");
        const cancelButton = dialog.querySelector("[data-cancel]");
        const confirmButton = dialog.querySelector("[data-confirm]");
        confirmButton.textContent = cancelMode ? "Xác nhận hủy" : (teacherAssign ? "Duyệt và gán khóa học" : "Duyệt tài khoản");
        const reasonInput = dialog.querySelector("#account-cancel-reason");
        const reasonError = dialog.querySelector("#account-cancel-error");
        document.body.appendChild(dialog);
        let finished = false;
        function finish(value) {
          if (finished) {
            return;
          }
          finished = true;
          dialog.close();
          resolve(value);
        }
        cancelButton.addEventListener("click", function () {
          finish(null);
        });
        confirmButton.addEventListener("click", function () {
          if (cancelMode) {
            const reason = reasonInput.value.trim();
            if (reason.length < 4) {
              reasonError.textContent = "Vui lòng nhập lý do hủy tối thiểu 4 ký tự.";
              reasonError.hidden = false;
              reasonInput.setAttribute("aria-invalid", "true");
              reasonInput.focus();
              return;
            }
            finish({ confirmed: true, reason: reason, courseIds: [] });
            return;
          }
          const courseIds = teacherAssign ? Array.prototype.slice.call(dialog.querySelectorAll(".course-check input:checked")).map(function (input) {
            return input.value;
          }) : [];
          finish({ confirmed: true, reason: "", courseIds: courseIds });
        });
        if (reasonInput) {
          reasonInput.addEventListener("input", function () {
            if (reasonError.hidden) {
              return;
            }
            reasonError.hidden = true;
            reasonInput.removeAttribute("aria-invalid");
          });
        }
        dialog.addEventListener("cancel", function (event) {
          event.preventDefault();
          finish(null);
        });
        dialog.addEventListener("close", function () {
          if (!finished) {
            finished = true;
            resolve(null);
          }
          dialog.remove();
        });
        dialog.addEventListener("click", function (event) {
          if (event.target === dialog) {
            finish(null);
          }
        });
        dialog.showModal();
        if (reasonInput) {
          reasonInput.focus();
        } else {
          cancelButton.focus();
        }
      });
    }

    async function changeStatus(id, status, button) {
      const account = accounts.find(function (item) {
        return item.id === id;
      });
      if (!account) {
        return;
      }
      const approving = status === "approved";
      const courses = approving && account.role === "teacher" ?
        CLStore.getCollection("courses", CL_DATA.courses || []).filter(function (course) {
          return course.status !== "archived";
        }) : [];
      const decision = await decisionDialog({ account: account, approving: approving, courses: courses });
      if (!decision || !decision.confirmed) {
        return;
      }
      CLUI.setButtonLoading(button, approving ? "Đang duyệt…" : "Đang hủy…");
      CLAPI.run(function () {
        return true;
      }, { min: 260, max: 520 }).then(async function () {
        const all = CL_AUTH.getAccounts();
        const target = all.find(function (item) {
          return item.id === id;
        });
        let assignedCount = 0;
        if (target) {
          const nowIso = new Date().toISOString();
          const updated = Object.assign({}, target, { status: status });
          if (approving) {
            updated.approvedAt = nowIso;
            updated.cancelledAt = null;
            updated.cancelledReason = "";
          } else {
            updated.cancelledAt = nowIso;
            updated.cancelledReason = decision.reason;
          }
          // Ghi lên nguồn dữ liệu thật (Supabase/HTTP) trước khi cập nhật giao diện.
          const savedAccount = await CLAPI.writeRecord("accounts", updated);
          Object.assign(target, savedAccount && typeof savedAccount === "object" ? savedAccount : updated);
          CLStore.setCollection("accounts", all);
          if (approving && target.role === "teacher" && decision.courseIds.length) {
            const storedCourses = CLStore.getCollection("courses", CL_DATA.courses || []);
            for (const course of storedCourses) {
              if (decision.courseIds.indexOf(course.id) === -1) {
                continue;
              }
              const ids = Array.isArray(course.instructorIds) ? course.instructorIds.slice() : [];
              if (ids.indexOf(target.id) === -1) {
                ids.push(target.id);
                const savedCourse = await CLAPI.writeRecord("courses", Object.assign({}, course, { instructorIds: ids }));
                course.instructorIds = savedCourse && Array.isArray(savedCourse.instructorIds) ? savedCourse.instructorIds : ids;
                assignedCount += 1;
              }
            }
            CLStore.setCollection("courses", storedCourses);
          }
        }
        refreshAccounts();
        if (approving) {
          CLUI.toast(assignedCount ?
            "Đã duyệt tài khoản " + account.name + " và gán " + assignedCount + " khóa học." :
            "Đã duyệt tài khoản " + account.name + ".", "success");
        } else {
          CLUI.toast("Đã hủy quyền truy cập của " + account.name + ".", "success");
        }
      }).catch(function (error) {
        CLUI.resetButton(button);
        const reason = error && error.message ? " (" + error.message + ")" : "";
        CLUI.toast("Không cập nhật được tài khoản" + reason + ". Vui lòng thử lại.", "error");
      });
    }

    function clearFilters() {
      searchInput.value = "";
      roleSelect.value = "all";
      statusSelect.value = "all";
      query = "";
      page = 1;
      renderMode();
    }

    document.querySelectorAll("[data-demo-mode]").forEach(function (button) {
      button.addEventListener("click", function () {
        mode = button.getAttribute("data-demo-mode");
        page = 1;
        renderMode();
      });
    });
    searchInput.addEventListener("input", CLUI.debounce(function () {
      query = searchInput.value;
      page = 1;
      renderMode();
    }, 220));
    [roleSelect, statusSelect].forEach(function (select) {
      select.addEventListener("change", function () {
        page = 1;
        renderMode();
      });
    });
    pageSizeSelect.addEventListener("change", function () {
      pageSize = Number(pageSizeSelect.value);
      page = 1;
      renderMode();
    });
    pagination.addEventListener("click", function (event) {
      const button = event.target.closest("[data-page]");
      if (!button || button.disabled) {
        return;
      }
      page = Number(button.getAttribute("data-page"));
      renderMode();
    });
    rowsBox.addEventListener("click", function (event) {
      const button = event.target.closest("[data-user-action]");
      if (!button) {
        return;
      }
      changeStatus(button.getAttribute("data-user-id"), button.getAttribute("data-user-action"), button);
    });
    emptyBox.addEventListener("click", function (event) {
      if (event.target.closest("[data-clear-users]")) {
        clearFilters();
        return;
      }
      if (event.target.closest("[data-load-sample]")) {
        mode = "data";
        renderMode();
      }
    });
    retryButton.addEventListener("click", function () {
      mode = "data";
      renderMode();
    });
    syncCount();
    renderMode();
  }

  function initCourses() {
    const loadingBox = document.getElementById("courses-loading");
    const errorBox = document.getElementById("courses-error");
    const content = document.getElementById("courses-content");
    const retryButton = document.getElementById("courses-retry");
    const table = document.getElementById("courses-table");
    const rowsBox = document.getElementById("courses-rows");
    const emptyBox = document.getElementById("courses-empty");
    const foot = document.getElementById("courses-foot");
    const rangeLabel = document.getElementById("courses-range");
    const pagination = document.getElementById("courses-pagination");
    const pageSizeSelect = document.getElementById("courses-page-size");
    const searchInput = document.getElementById("courses-search");
    const categorySelect = document.getElementById("courses-category");
    const statusSelect = document.getElementById("courses-status");
    const resultLabel = document.getElementById("courses-result");
    const countBadge = document.getElementById("courses-count-badge");
    const modal = document.getElementById("course-modal");
    const form = document.getElementById("course-form");
    const submitButton = document.getElementById("submit-course");
    let courses = [];
    let query = "";
    let page = 1;
    let pageSize = 6;
    let editingId = "";

    function filteredItems() {
      const needle = query.trim().toLowerCase();
      return courses.filter(function (course) {
        const categoryOk = categorySelect.value === "all" || course.category === categorySelect.value;
        const statusOk = statusSelect.value === "all" || course.status === statusSelect.value;
        const searchOk = !needle || course.title.toLowerCase().indexOf(needle) !== -1 ||
          course.code.toLowerCase().indexOf(needle) !== -1;
        return categoryOk && statusOk && searchOk;
      });
    }

    function rowMarkup(course) {
      const status = COURSE_STATUS[course.status] || COURSE_STATUS.draft;
      const action = course.status === "pending" ?
        '<button class="btn btn-sm btn-primary" type="button" data-approve-course="' + course.id + '">Duyệt</button>' :
        '<button class="btn btn-sm btn-outline" type="button" data-edit-course="' + course.id + '">' + PENCIL_ICON + "Chỉnh sửa</button>";
      return '<tr>' +
        '<td data-label="Khóa học"><div class="course-cell"><strong>' + CLUI.escapeHtml(course.title) + "</strong>" +
          '<span class="admin-row-sub">Mã ' + CLUI.escapeHtml(course.code) + " • " + course.lessons + " bài học</span></div></td>" +
        '<td data-label="Giáo viên">' + CLUI.escapeHtml(course.teacher) + "</td>" +
        '<td data-label="Học viên"><strong class="course-students">' + CLUI.formatNumber(course.students) + "</strong></td>" +
        '<td data-label="Trạng thái"><span class="badge ' + status.className + '">' + status.label + "</span></td>" +
        '<td data-label="Cập nhật">' + CLUI.formatDate(course.updatedAt) + "</td>" +
        '<td data-label="Thao tác"><div class="admin-row-actions">' + action +
          '<a class="row-link" href="courses.html" target="_blank" rel="noopener">Xem</a></div></td></tr>';
    }

    function renderTable() {
      const items = filteredItems();
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (page > totalPages) {
        page = totalPages;
      }
      const start = (page - 1) * pageSize;
      const pageItems = items.slice(start, start + pageSize);
      rowsBox.innerHTML = pageItems.map(rowMarkup).join("");
      table.hidden = total === 0;
      emptyBox.hidden = total !== 0;
      if (total === 0) {
        const filtered = query.trim() !== "" || categorySelect.value !== "all" || statusSelect.value !== "all";
        emptyBox.innerHTML = CLUI.emptyState({
          title: filtered ? "Không tìm thấy khóa học" : "Chưa có khóa học",
          description: filtered ? "Thử thay đổi từ khóa, danh mục hoặc trạng thái để xem thêm khóa học." : "Thêm khóa học đầu tiên để bắt đầu xây dựng nội dung.",
          actionHtml: filtered ? '<button class="btn btn-outline btn-sm" type="button" data-clear-courses>Xóa bộ lọc</button>' : '<button class="btn btn-primary btn-sm" type="button" data-add-course>Thêm khóa học</button>'
        });
      }
      resultLabel.textContent = total + " kết quả";
      rangeLabel.textContent = total ?
        "Hiển thị " + (start + 1) + "–" + Math.min(start + pageSize, total) + " trong " + total + " khóa học" :
        "Hiển thị 0 trong 0 khóa học";
      pagination.innerHTML = paginationHtml(page, totalPages);
    }

    function renderCategoryOptions() {
      const current = categorySelect.value;
      const categories = [];
      courses.forEach(function (course) {
        if (course.category && categories.indexOf(course.category) === -1) {
          categories.push(course.category);
        }
      });
      categorySelect.innerHTML = '<option value="all">Tất cả danh mục</option>' + categories.map(function (category) {
        return '<option value="' + CLUI.escapeHtml(category) + '">' + CLUI.escapeHtml(category) + "</option>";
      }).join("");
      categorySelect.value = current === "all" || categories.indexOf(current) !== -1 ? current : "all";
    }

    function renderAll() {
      countBadge.textContent = courses.length + " khóa học mẫu";
      renderCategoryOptions();
      renderTable();
    }

    function clearErrors() {
      ["code", "name", "teacher", "semester", "description"].forEach(function (key) {
        const input = document.getElementById("c-" + key);
        const error = document.getElementById("c-" + key + "-error");
        if (input) {
          input.removeAttribute("aria-invalid");
        }
        if (error) {
          error.hidden = true;
          error.textContent = "";
        }
      });
      document.getElementById("c-code").removeAttribute("aria-invalid");
    }

    function setError(key, message) {
      const input = document.getElementById("c-" + key);
      const error = document.getElementById("c-" + key + "-error");
      if (input) {
        input.setAttribute("aria-invalid", "true");
      }
      if (error) {
        error.textContent = message;
        error.hidden = false;
      }
    }

    function openModal(course) {
      clearErrors();
      editingId = course ? course.id : "";
      document.getElementById("course-modal-title").textContent = course ? "Chỉnh sửa khóa học" : "Thêm khóa học";
      document.getElementById("course-eyebrow").textContent = course ? "Mã " + course.code : "Khóa học mới";
      submitButton.textContent = course ? "Lưu thay đổi" : "Tạo khóa học";
      document.getElementById("c-code").value = course ? course.code : "";
      document.getElementById("c-name").value = course ? course.title : "";
      document.getElementById("c-teacher").value = course ? course.teacher : "Trần Khánh Linh";
      document.getElementById("c-semester").value = course ? course.semester : "Học kỳ II · 2025–2026";
      document.getElementById("c-description").value = course ? course.description : "";
      document.getElementById("c-status").value = course ? course.status : "draft";
      modal.showModal();
      window.setTimeout(function () {
        document.getElementById("c-code").focus();
      }, 40);
    }

    function validateForm() {
      clearErrors();
      let ok = true;
      const code = document.getElementById("c-code").value.trim().toUpperCase();
      const name = document.getElementById("c-name").value.trim();
      const teacher = document.getElementById("c-teacher").value;
      const semester = document.getElementById("c-semester").value.trim();
      const description = document.getElementById("c-description").value.trim();
      if (!code) {
        setError("code", "Vui lòng nhập mã khóa học.");
        ok = false;
      } else if (!/^KH\d{3}$/.test(code)) {
        setError("code", "Mã khóa học có dạng KH001.");
        ok = false;
      } else {
        const duplicate = courses.some(function (course) {
          return course.code.toLowerCase() === code.toLowerCase() && course.id !== editingId;
        });
        if (duplicate) {
          setError("code", "Mã khóa học này đã tồn tại. Vui lòng chọn mã khác.");
          ok = false;
        }
      }
      if (!name) {
        setError("name", "Vui lòng nhập tên khóa học.");
        ok = false;
      } else if (name.length < 5) {
        setError("name", "Tên khóa học cần tối thiểu 5 ký tự.");
        ok = false;
      }
      if (!teacher) {
        setError("teacher", "Vui lòng chọn giáo viên phụ trách.");
        ok = false;
      }
      if (!semester) {
        setError("semester", "Vui lòng nhập học kỳ.");
        ok = false;
      }
      if (!description) {
        setError("description", "Vui lòng nhập mô tả ngắn cho khóa học.");
        ok = false;
      } else if (description.length < 10) {
        setError("description", "Mô tả cần tối thiểu 10 ký tự.");
        ok = false;
      }
      return ok;
    }

    function saveCourse() {
      if (!validateForm()) {
        return;
      }
      CLUI.setButtonLoading(submitButton, "Đang lưu…");
      CLAPI.run(function () {
        return true;
      }, { min: 280, max: 540 }).then(async function () {
        const code = document.getElementById("c-code").value.trim().toUpperCase();
        const name = document.getElementById("c-name").value.trim();
        const teacher = document.getElementById("c-teacher").value;
        const semester = document.getElementById("c-semester").value.trim();
        const description = document.getElementById("c-description").value.trim();
        const status = document.getElementById("c-status").value;
        const instructorIds = CL_AUTH.getAccounts().filter(function (account) {
          return account.role === "teacher" && account.name === teacher;
        }).map(function (account) {
          return account.id;
        });
        if (editingId) {
          const course = courses.find(function (item) {
            return item.id === editingId;
          });
          if (course) {
            const mergedIds = instructorIds.slice();
            if ((course.instructorIds || []).indexOf("u-002") !== -1) {
              mergedIds.push("u-002");
            }
            Object.assign(course, {
              code: code,
              title: name,
              shortTitle: name,
              category: course.category || name,
              teacher: teacher,
              instructorIds: mergedIds.filter(function (id, index, list) {
                return list.indexOf(id) === index;
              }),
              semester: semester,
              description: description,
              status: status,
              archivedAt: status === "archived" ? (course.archivedAt || new Date().toISOString()) : null,
              closedAt: course.closedAt || null,
              updatedAt: todayIso()
            });
            const saved = await CLAPI.writeRecord("courses", course);
            if (saved && typeof saved === "object") Object.assign(course, saved);
          }
          CLStore.setCollection("courses", courses);
          CLUI.toast("Đã cập nhật khóa học " + name + ".", "success");
        } else {
          const created = {
            id: "c" + Date.now(),
            code: code,
            title: name,
            shortTitle: name,
            category: name,
            teacher: teacher,
            instructorIds: instructorIds,
            students: 0,
            lessons: 0,
            status: status,
            semester: semester,
            description: description,
            archivedAt: status === "archived" ? new Date().toISOString() : null,
            closedAt: null,
            updatedAt: todayIso()
          };
          const saved = await CLAPI.writeRecord("courses", created);
          courses.unshift(saved && typeof saved === "object" ? saved : created);
          CLStore.setCollection("courses", courses);
          page = 1;
          CLUI.toast("Đã thêm khóa học " + name + ".", "success");
        }
        CLUI.resetButton(submitButton);
        modal.close();
        renderAll();
      }).catch(function (error) {
        CLUI.resetButton(submitButton);
        const reason = error && error.message ? " (" + error.message + ")" : "";
        CLUI.toast("Không lưu được khóa học" + reason + ". Vui lòng thử lại.", "error");
      });
    }

    async function approveCourse(id, button) {
      const course = courses.find(function (item) {
        return item.id === id;
      });
      if (!course) {
        return;
      }
      const confirmed = await CLUI.confirmDialog({
        title: "Duyệt và xuất bản khóa học?",
        message: "Khóa học " + course.title + " sẽ chuyển sang trạng thái Đang mở và hiển thị cho học sinh.",
        confirmLabel: "Duyệt khóa học",
        cancelLabel: "Hủy bỏ"
      });
      if (!confirmed) {
        return;
      }
      CLUI.setButtonLoading(button, "Đang duyệt…");
      CLAPI.run(function () {
        return true;
      }, { min: 260, max: 520 }).then(async function () {
        const updated = Object.assign({}, course, { status: "open", updatedAt: todayIso() });
        const saved = await CLAPI.writeRecord("courses", updated);
        Object.assign(course, saved && typeof saved === "object" ? saved : updated);
        CLStore.setCollection("courses", courses);
        CLUI.resetButton(button);
        renderAll();
        CLUI.toast("Đã duyệt và xuất bản khóa học " + course.title + ".", "success");
      }).catch(function (error) {
        CLUI.resetButton(button);
        const reason = error && error.message ? " (" + error.message + ")" : "";
        CLUI.toast("Không duyệt được khóa học" + reason + ". Vui lòng thử lại.", "error");
      });
    }

    function clearFilters() {
      searchInput.value = "";
      categorySelect.value = "all";
      statusSelect.value = "all";
      query = "";
      page = 1;
      renderTable();
    }

    function load() {
      loadingBox.hidden = false;
      errorBox.hidden = true;
      content.hidden = true;
      CLAPI.run(function () {
        return CLStore.getCollection("courses", CL_DATA.courses);
      }, { min: 280, max: 620 }).then(function (items) {
        courses = items;
        loadingBox.hidden = true;
        content.hidden = false;
        renderAll();
      }).catch(function () {
        loadingBox.hidden = true;
        errorBox.hidden = false;
      });
    }

    document.getElementById("create-course").addEventListener("click", function () {
      openModal(null);
    });
    document.getElementById("close-course-modal").addEventListener("click", function () {
      modal.close();
    });
    document.getElementById("cancel-course").addEventListener("click", function () {
      modal.close();
    });
    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        modal.close();
      }
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      saveCourse();
    });
    searchInput.addEventListener("input", CLUI.debounce(function () {
      query = searchInput.value;
      page = 1;
      renderTable();
    }, 220));
    [categorySelect, statusSelect].forEach(function (select) {
      select.addEventListener("change", function () {
        page = 1;
        renderTable();
      });
    });
    pageSizeSelect.addEventListener("change", function () {
      pageSize = Number(pageSizeSelect.value);
      page = 1;
      renderTable();
    });
    pagination.addEventListener("click", function (event) {
      const button = event.target.closest("[data-page]");
      if (!button || button.disabled) {
        return;
      }
      page = Number(button.getAttribute("data-page"));
      renderTable();
    });
    rowsBox.addEventListener("click", function (event) {
      const edit = event.target.closest("[data-edit-course]");
      if (edit) {
        const course = courses.find(function (item) {
          return item.id === edit.getAttribute("data-edit-course");
        });
        if (course) {
          openModal(course);
        }
        return;
      }
      const approve = event.target.closest("[data-approve-course]");
      if (approve) {
        approveCourse(approve.getAttribute("data-approve-course"), approve);
      }
    });
    emptyBox.addEventListener("click", function (event) {
      if (event.target.closest("[data-clear-courses]")) {
        clearFilters();
        return;
      }
      if (event.target.closest("[data-add-course]")) {
        openModal(null);
      }
    });
    retryButton.addEventListener("click", load);
    load();
  }

  function initDashboard() {
    const loadingBox = document.getElementById("dashboard-loading");
    const errorBox = document.getElementById("dashboard-error");
    const content = document.getElementById("dashboard-content");
    const retryButton = document.getElementById("dashboard-retry");
    const periodSelect = document.getElementById("report-period");
    const barsBox = document.getElementById("enrollment-bars");
    const chart = document.getElementById("enrollment-chart");
    const reportCaption = document.getElementById("report-caption");
    const performanceBody = document.getElementById("performance-rows");
    const saveButton = document.getElementById("save-config");
    const resetButton = document.getElementById("reset-config");
    const exportButton = document.getElementById("export-report");
    let analytics = null;
    let config = null;
    let period = "h1";
    const PERIODS = {
      h1: { label: "01/01/2026 – 30/06/2026", months: 6, caption: "Báo cáo tổng quan • 6 tháng đầu năm 2026" },
      q1: { label: "01/01/2026 – 31/03/2026", months: 3, caption: "Báo cáo tổng quan • Quý I năm 2026" }
    };

    function mergedConfig(value) {
      return Object.assign({}, CL_DATA.systemConfig, value || {});
    }

    function renderKpis() {
      document.getElementById("kpi-accounts").textContent = CLUI.formatNumber(analytics.totalAccounts);
      document.getElementById("kpi-account-growth").textContent = analytics.accountGrowth;
      document.getElementById("kpi-courses").textContent = analytics.totalCourses;
      document.getElementById("kpi-course-breakdown").textContent = analytics.courseBreakdown;
      document.getElementById("kpi-enrollments").textContent = CLUI.formatNumber(analytics.totalEnrollments);
      document.getElementById("kpi-enrollments-note").textContent = analytics.enrollmentsNote;
      document.getElementById("kpi-completion").textContent = analytics.completionRate + "%";
      document.getElementById("kpi-completion-growth").textContent = analytics.completionGrowth;
    }

    function renderChart() {
      const settings = PERIODS[period];
      const months = analytics.monthlyEnrollments.slice(0, settings.months);
      const max = 150;
      barsBox.innerHTML = months.map(function (item, index) {
        const height = Math.max(10, Math.round(item.value / max * 180));
        const last = index === months.length - 1;
        return '<div class="enrollment-bar">' +
          '<span class="bar-value">' + item.value + "</span>" +
          '<span class="bar-fill' + (last ? " is-last" : "") + '" data-bar-height="' + height + '"></span>' +
          '<span class="bar-label">' + CLUI.escapeHtml(item.label) + "</span></div>";
      }).join("");
      barsBox.querySelectorAll("[data-bar-height]").forEach(function (bar) {
        bar.style.height = bar.getAttribute("data-bar-height") + "px";
      });
      barsBox.style.gridTemplateColumns = "repeat(" + months.length + ", minmax(0, 1fr))";
      const summary = months.map(function (item) {
        return item.label + ": " + item.value + " lượt";
      }).join(", ");
      chart.setAttribute("aria-label", "Lượt ghi danh theo tháng. " + summary + ".");
      reportCaption.textContent = settings.caption;
    }

    function renderPerformance() {
      performanceBody.innerHTML = analytics.courseEffectiveness.map(function (course) {
        return '<div class="performance-row">' +
          '<span class="performance-course">' + CLUI.escapeHtml(course.title) + "</span>" +
          '<span class="performance-enrolled">' + CLUI.formatNumber(course.enrolled) + "</span>" +
          '<div class="performance-progress"><div class="progress" role="img" aria-label="Tỷ lệ hoàn thành ' + course.completion + '%"><div class="progress-bar" data-progress="' + course.completion + '"></div></div><span>' + course.completion + "%</span></div></div>";
      }).join("");
      performanceBody.querySelectorAll("[data-progress]").forEach(function (bar) {
        bar.style.width = bar.getAttribute("data-progress") + "%";
      });
    }

    function fillConfig() {
      document.getElementById("config-name").value = config.systemName;
      document.getElementById("config-email").value = config.supportEmail;
      document.getElementById("config-timezone").value = config.timezone;
      document.getElementById("config-registration").checked = config.allowRegistration === true;
      document.getElementById("config-maintenance").checked = config.maintenanceMode === true;
      document.getElementById("config-name-error").hidden = true;
      document.getElementById("config-email-error").hidden = true;
      document.getElementById("config-name").removeAttribute("aria-invalid");
      document.getElementById("config-email").removeAttribute("aria-invalid");
    }

    function renderAll() {
      renderKpis();
      renderChart();
      renderPerformance();
      fillConfig();
    }

    function saveConfig() {
      const nameInput = document.getElementById("config-name");
      const emailInput = document.getElementById("config-email");
      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      let ok = true;
      document.getElementById("config-name-error").hidden = true;
      document.getElementById("config-email-error").hidden = true;
      nameInput.removeAttribute("aria-invalid");
      emailInput.removeAttribute("aria-invalid");
      if (!name) {
        document.getElementById("config-name-error").textContent = "Vui lòng nhập tên hệ thống.";
        document.getElementById("config-name-error").hidden = false;
        nameInput.setAttribute("aria-invalid", "true");
        ok = false;
      }
      if (!email) {
        document.getElementById("config-email-error").textContent = "Vui lòng nhập email hỗ trợ.";
        document.getElementById("config-email-error").hidden = false;
        emailInput.setAttribute("aria-invalid", "true");
        ok = false;
      } else if (!CLValidate.emailPattern.test(email)) {
        document.getElementById("config-email-error").textContent = "Email hỗ trợ chưa đúng định dạng.";
        document.getElementById("config-email-error").hidden = false;
        emailInput.setAttribute("aria-invalid", "true");
        ok = false;
      }
      if (!ok) {
        return;
      }
      CLUI.setButtonLoading(saveButton, "Đang lưu…");
      CLAPI.run(function () {
        return true;
      }, { min: 260, max: 520 }).then(async function () {
        const patch = {
          systemName: name,
          supportEmail: email,
          timezone: document.getElementById("config-timezone").value,
          allowRegistration: document.getElementById("config-registration").checked,
          maintenanceMode: document.getElementById("config-maintenance").checked
        };
        config = mergedConfig(await CLAPI.updateSystemConfig(patch));
        CLUI.resetButton(saveButton);
        CLUI.toast("Đã lưu cấu hình hệ thống.", "success");
      }).catch(function (error) {
        CLUI.resetButton(saveButton);
        const reason = error && error.message ? " (" + error.message + ")" : "";
        CLUI.toast("Không lưu được cấu hình" + reason + ". Vui lòng thử lại.", "error");
      });
    }

    async function resetConfig() {
      const confirmed = await CLUI.confirmDialog({
        title: "Khôi phục cấu hình mặc định?",
        message: "Các thay đổi chưa lưu sẽ trở về giá trị gốc của CalculusLab. Bấm Lưu cấu hình để áp dụng.",
        confirmLabel: "Khôi phục",
        cancelLabel: "Hủy bỏ"
      });
      if (!confirmed) {
        return;
      }
      config = mergedConfig(CL_DATA.systemConfig);
      fillConfig();
      CLUI.toast("Đã khôi phục giá trị mặc định. Bấm Lưu cấu hình để áp dụng.", "info");
    }

    function exportReport() {
      if (!analytics) {
        CLUI.toast("Báo cáo chưa sẵn sàng để xuất.", "error");
        return;
      }
      const settings = PERIODS[period];
      const months = analytics.monthlyEnrollments.slice(0, settings.months);
      const rows = [
        ["CalculusLab – Báo cáo tổng quan"],
        ["Khoảng thời gian", settings.label],
        [],
        ["Chỉ số", "Giá trị"],
        ["Tổng tài khoản", analytics.totalAccounts],
        ["Tăng trưởng tài khoản", analytics.accountGrowth],
        ["Tổng khóa học", analytics.totalCourses],
        ["Phân bổ khóa học", analytics.courseBreakdown],
        ["Lượt ghi danh", analytics.totalEnrollments],
        ["Tỷ lệ hoàn thành", analytics.completionRate + "%"],
        [],
        ["Tháng", "Lượt ghi danh"]
      ];
      months.forEach(function (item) {
        rows.push([item.label, item.value]);
      });
      rows.push([]);
      rows.push(["Khóa học nổi bật", "Ghi danh", "Hoàn thành (%)"]);
      analytics.courseEffectiveness.forEach(function (course) {
        rows.push([course.title, course.enrolled, course.completion]);
      });
      rows.push([]);
      rows.push(["Cấu hình", "Giá trị"]);
      rows.push(["Tên hệ thống", config.systemName]);
      rows.push(["Email hỗ trợ", config.supportEmail]);
      rows.push(["Múi giờ", config.timezone]);
      rows.push(["Cho phép đăng ký mới", config.allowRegistration ? "Có" : "Không"]);
      rows.push(["Chế độ bảo trì", config.maintenanceMode ? "Bật" : "Tắt"]);
      downloadCsv("calculuslab-bao-cao-2026.csv", rows);
      CLUI.toast("Đã xuất báo cáo CSV.", "success");
    }

    function load() {
      loadingBox.hidden = false;
      errorBox.hidden = true;
      content.hidden = true;
      CLAPI.run(function () {
        return {
          analytics: CL_DATA.analytics,
          config: mergedConfig(CLStore.getObject("systemConfig", CL_DATA.systemConfig))
        };
      }, { min: 300, max: 650 }).then(function (data) {
        analytics = data.analytics;
        config = data.config;
        loadingBox.hidden = true;
        content.hidden = false;
        renderAll();
      }).catch(function () {
        loadingBox.hidden = true;
        errorBox.hidden = false;
      });
    }

    periodSelect.addEventListener("change", function () {
      period = periodSelect.value;
      renderChart();
    });
    saveButton.addEventListener("click", saveConfig);
    resetButton.addEventListener("click", resetConfig);
    exportButton.addEventListener("click", exportReport);
    retryButton.addEventListener("click", load);
    load();
  }

  return {
    initUsers: initUsers,
    initCourses: initCourses,
    initDashboard: initDashboard
  };
})();
