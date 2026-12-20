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

  const HIDDEN_ACCOUNT_IDS = ["u-001", "u-002", "u-107"];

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
    return CL_AUTH.getAccounts().filter(function (account) {
      if (account.role === "admin") {
        return false;
      }
      return HIDDEN_ACCOUNT_IDS.indexOf(account.id) === -1;
    });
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
        const searchOk = !needle || account.name.toLowerCase().indexOf(needle) !== -1 ||
          account.email.toLowerCase().indexOf(needle) !== -1;
        return roleOk && statusOk && searchOk;
      });
    }

    function syncCount() {
      countBadge.textContent = accounts.length + " tài khoản mẫu";
    }

    function rowMarkup(account) {
      const status = USER_STATUS[account.status] || USER_STATUS.pending;
      const actions = account.status === "pending" ?
        '<button class="btn btn-sm btn-approve" type="button" data-user-action="approved" data-user-id="' + account.id + '">Duyệt</button>' +
        '<button class="btn btn-sm btn-cancel-soft" type="button" data-user-action="cancelled" data-user-id="' + account.id + '">Hủy</button>' :
        account.status === "approved" ?
          '<button class="btn btn-sm btn-cancel-soft" type="button" data-user-action="cancelled" data-user-id="' + account.id + '">Hủy</button>' :
          '<button class="btn btn-sm btn-approve" type="button" data-user-action="approved" data-user-id="' + account.id + '">Duyệt</button>';
      return '<tr>' +
        '<td data-label="Họ tên"><strong class="admin-name">' + CLUI.escapeHtml(account.name) + "</strong></td>" +
        '<td data-label="Email"><span class="admin-email">' + CLUI.escapeHtml(account.email) + "</span></td>" +
        '<td data-label="Vai trò">' + CLUI.escapeHtml(CL_AUTH.roleLabel(account.role)) + "</td>" +
        '<td data-label="Trạng thái"><span class="badge ' + status.className + '">' + status.label + "</span></td>" +
        '<td data-label="Ngày đăng ký">' + CLUI.formatDate(account.joinedAt) + "</td>" +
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

    async function changeStatus(id, status, button) {
      const account = accounts.find(function (item) {
        return item.id === id;
      });
      if (!account) {
        return;
      }
      const approving = status === "approved";
      const confirmed = await CLUI.confirmDialog({
        title: approving ? "Duyệt tài khoản?" : "Hủy tài khoản?",
        message: approving ?
          "Tài khoản của " + account.name + " sẽ được phép đăng nhập vào CalculusLab." :
          "Tài khoản của " + account.name + " sẽ bị tạm ngừng truy cập cho đến khi được duyệt lại.",
        confirmLabel: approving ? "Duyệt tài khoản" : "Hủy tài khoản",
        cancelLabel: "Giữ nguyên",
        danger: !approving
      });
      if (!confirmed) {
        return;
      }
      CLUI.setButtonLoading(button, approving ? "Đang duyệt…" : "Đang hủy…");
      CLAPI.run(function () {
        return true;
      }, { min: 260, max: 520 }).then(function () {
        const all = CL_AUTH.getAccounts();
        const target = all.find(function (item) {
          return item.id === id;
        });
        if (target) {
          target.status = status;
          CLStore.setCollection("accounts", all);
        }
        refreshAccounts();
        CLUI.toast(approving ? "Đã duyệt tài khoản " + account.name + "." : "Đã hủy quyền truy cập của " + account.name + ".", "success");
      }).catch(function () {
        CLUI.resetButton(button);
        CLUI.toast("Không cập nhật được tài khoản. Vui lòng thử lại.", "error");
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
 