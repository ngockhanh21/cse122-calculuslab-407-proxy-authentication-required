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
  