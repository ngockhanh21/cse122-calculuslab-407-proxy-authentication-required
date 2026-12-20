window.CLUI = (function () {
  const ICONS = {
    success: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#E8F7EE"/><path d="M6 10.4l2.6 2.6L14 7.4" stroke="#16A34A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    error: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#FDECEC"/><path d="M7 7l6 6M13 7l-6 6" stroke="#DC2626" stroke-width="2" stroke-linecap="round"/></svg>',
    warning: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#FEF3C7"/><path d="M10 6v5" stroke="#B45309" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14" r="1.1" fill="#B45309"/></svg>',
    info: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#EEEAFD"/><path d="M10 9v5" stroke="#5B3DE0" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="6.2" r="1.1" fill="#5B3DE0"/></svg>'
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toastRegion() {
    let region = document.getElementById("toast-region");
    if (!region) {
      region = document.createElement("div");
      region.id = "toast-region";
      region.className = "toast-region";
      region.setAttribute("aria-live", "polite");
      document.body.appendChild(region);
    }
    return region;
  }

  function toast(message, type, duration) {
    const region = toastRegion();
    const kind = type || "success";
    const item = document.createElement("div");
    item.className = "toast toast-" + kind;
    item.setAttribute("role", "status");
    item.innerHTML = '<span class="toast-icon" aria-hidden="true">' + (ICONS[kind] || ICONS.info) + "</span>" +
      '<div class="toast-text"></div>' +
      '<button class="toast-close" type="button" aria-label="Đóng thông báo">×</button>';
    item.querySelector(".toast-text").textContent = message;
    const close = function () {
      if (item.parentNode) {
        item.parentNode.removeChild(item);
      }
    };
    item.querySelector(".toast-close").addEventListener("click", close);
    region.appendChild(item);
    window.setTimeout(close, duration || 4200);
    return item;
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("vi-VN").format(value);
  }

  function formatDate(value) {
    if (!value) {
      return "—";
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const parts = value.split("-");
      return parts[2] + "/" + parts[1] + "/" + parts[0];
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "—";
    }
    return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function formatTime(value) {
    if (!value) {
      return "—";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "—";
    }
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }

  function formatDateTime(value) {
    if (!value) {
      return "—";
    }
    return formatDate(value) + " " + formatTime(value);
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments;
      const context = this;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        fn.apply(context, args);
      }, wait || 300);
    };
  }

  function setButtonLoading(button, label) {
    if (!button) {
      return;
    }
    if (!button.dataset.originalHtml) {
      button.dataset.originalHtml = button.innerHTML;
    }
    button.disabled = true;
    button.innerHTML = '<span class="spinner" aria-hidden="true"></span> ' + escapeHtml(label || "Đang xử lý…");
  }

  function resetButton(button) {
    if (!button || !button.dataset.originalHtml) {
      return;
    }
    button.disabled = false;
    button.innerHTML = button.dataset.originalHtml;
    delete button.dataset.originalHtml;
  }

  function emptyState(options) {
    const settings = options || {};
    return '<div class="empty-state">' +
      '<div class="empty-icon">' + (settings.icon || ICONS.info) + "</div>" +
      "<h3>" + escapeHtml(settings.title || "Chưa có dữ liệu") + "</h3>" +
      "<p>" + escapeHtml(settings.description || "") + "</p>" +
      (settings.actionHtml || "") +
      "</div>";
  }

  function errorState(options) {
    const settings = options || {};
    return '<div class="error-state" role="alert">' +
      "<div><strong>" + escapeHtml(settings.title || "Không tải được dữ liệu") + "</strong>" +
      "<p>" + escapeHtml(settings.message || "Đã có lỗi xảy ra. Vui lòng thử lại.") + "</p></div>" +
      '<button class="btn btn-outline btn-sm" type="button" data-retry>' + escapeHtml(settings.retryLabel || "Thử lại") + "</button>" +
      "</div>";
  }

  function skeletonLines(count) {
    let html = "";
    for (let index = 0; index < (count || 3); index += 1) {
      html += '<div class="skeleton skeleton-line"></div>';
    }
    return html;
  }

  function toneColors(tone) {
    if (tone === "teal") {
      return { main: "#0F766E", soft: "#EAF5F2", grid: "#D6EAE5", accent: "#D97706" };
    }
    return { main: "#5B3DE0", soft: "#F3F0FC", grid: "#E5DFF7", accent: "#FF7A00" };
  }

  function artFrame(colors, inner) {
    return '<svg viewBox="0 0 200 110" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">' +
      '<rect width="200" height="110" rx="8" fill="' + colors.soft + '"/>' + inner + "</svg>";
  }

  function artGrid(colors) {
    return '<g stroke="' + colors.grid + '" stroke-width="1" fill="none">' +
      '<path d="M50 14v82M100 14v82M150 14v82"/>' +
      '<path d="M20 36h160M20 62h160M20 88h160"/>' +
      "</g>";
  }

  function artAxes(colors) {
    return '<g stroke="rgba(31,26,61,0.32)" stroke-width="1.1" fill="none">' +
      '<path d="M20 88h160"/>' +
      '<path d="M20 88V16"/>' +
      "</g>";
  }

  const ART = {
    limits: function (colors) {
      return artFrame(colors, artGrid(colors) + artAxes(colors) +
        '<path d="M20 80C42 79 60 62 78 47c7-6 13-10 20-13" stroke="' + colors.main + '" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
        '<path d="M98 34c8-3 26-8 50-10 12-1 22-2 32-2" stroke="' + colors.main + '" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
        '<path d="M98 18v62" stroke="' + colors.main + '" stroke-width="1.2" stroke-dasharray="4 4" opacity=".55" fill="none"/>' +
        '<circle cx="98" cy="34" r="3.6" fill="#FFFFFF" stroke="' + colors.main + '" stroke-width="2"/>' +
        '<text x="106" y="30" font-size="8" font-weight="600" fill="' + colors.main + '" font-family="Inter, sans-serif">L</text>');
    },
    derivatives: function (colors) {
      return artFrame(colors, artGrid(colors) + artAxes(colors) +
        '<path d="M26 34Q100 158 174 34" stroke="' + colors.main + '" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
        '<path d="M64 104 156 26" stroke="' + colors.accent + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="123" cy="56" r="3.8" fill="' + colors.accent + '" stroke="#FFFFFF" stroke-width="1.6"/>');
    },
    integrals: function (colors) {
      const curve = "M20 76C44 76 54 38 90 35c34-3 52 22 90 30";
      return artFrame(colors, artGrid(colors) + artAxes(colors) +
        '<path d="' + curve + 'L180 88H20Z" fill="' + colors.main + '" opacity=".14"/>' +
        '<path d="' + curve + '" stroke="' + colors.main + '" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
        '<g stroke="' + colors.main + '" stroke-width="1" opacity=".38" fill="none">' +
        '<path d="M90 35v53M120 44v44M150 55v33"/>' +
        "</g>");
    },
    polar: function (colors) {
      return artFrame(colors, artGrid(colors) +
        '<g stroke="rgba(31,26,61,0.28)" stroke-width="1" stroke-dasharray="3 4" fill="none">' +
        '<path d="M20 55h160M100 14v82"/>' +
        "</g>" +
        '<g stroke="' + colors.main + '" stroke-width="2" fill="none" stroke-linejoin="round">' +
        '<path d="M100 55C86 40 86 18 100 12c14 6 14 28 0 43Z"/>' +
        '<path d="M100 55c15-15 37-15 43 0-6 15-28 15-43 0Z"/>' +
        '<path d="M100 55c14 15 14 37 0 43-14-6-14-28 0-43Z"/>' +
        '<path d="M100 55c-15 15-37 15-43 0 6-15 28-15 43 0Z"/>' +
        "</g>" +
        '<circle cx="100" cy="55" r="2.4" fill="' + colors.main + '"/>');
    },
    series: function (colors) {
      return artFrame(colors, artGrid(colors) + artAxes(colors) +
        '<path d="M22 55c11-28 22-28 33 0s22 28 33 0 22-28 33 0 22 28 33 0 16-18 24-10" stroke="' + colors.main + '" stroke-width="2.3" fill="none" stroke-linecap="round"/>' +
        '<g fill="' + colors.main + '">' +
        '<circle cx="55" cy="55" r="2.6"/><circle cx="88" cy="55" r="2.6"/>' +
        '<circle cx="121" cy="55" r="2.6"/><circle cx="154" cy="55" r="2.6"/>' +
        "</g>" +
        '<text x="22" y="26" font-size="13" font-weight="700" fill="' + colors.main + '" font-family="Inter, sans-serif">Σ</text>');
    },
    quadric: function (colors) {
      return artFrame(colors, artGrid(colors) +
        '<g stroke="' + colors.main + '" fill="none" stroke-width="1.5">' +
        '<ellipse cx="100" cy="55" rx="62" ry="31"/>' +
        '<ellipse cx="100" cy="55" rx="62" ry="16"/>' +
        '<ellipse cx="100" cy="55" rx="62" ry="4" opacity=".65"/>' +
        '<ellipse cx="100" cy="55" rx="46" ry="31" opacity=".55"/>' +
        '<ellipse cx="100" cy="55" rx="22" ry="31" opacity=".8"/>' +
        '<path d="M62 31c12 16 64 16 76 0" opacity=".55"/>' +
        '<path d="M62 79c12-16 64-16 76 0" opacity=".55"/>' +
        "</g>");
    },
    contours: function (colors) {
      return artFrame(colors, artGrid(colors) +
        '<g stroke="' + colors.main + '" fill="none">' +
        '<ellipse cx="92" cy="58" rx="18" ry="10" stroke-width="1.6"/>' +
        '<ellipse cx="92" cy="58" rx="34" ry="20" stroke-width="1.4" opacity=".85"/>' +
        '<ellipse cx="92" cy="58" rx="52" ry="31" stroke-width="1.2" opacity=".7"/>' +
        '<ellipse cx="92" cy="58" rx="70" ry="42" stroke-width="1" opacity=".5"/>' +
        "</g>" +
        '<circle cx="92" cy="58" r="3" fill="' + colors.main + '"/>' +
        '<path d="M92 58 150 30" stroke="' + colors.accent + '" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M150 30l-8 1M150 30l-2 8" stroke="' + colors.accent + '" stroke-width="2" stroke-linecap="round" fill="none"/>' +
        '<path d="M92 58 48 76" stroke="' + colors.accent + '" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>');
    },
    multiple: function (colors) {
      let mesh = "";
      for (let index = 0; index < 5; index += 1) {
        const y = 80 - index * 12;
        mesh += '<path d="M38 ' + y + 'Q100 ' + (y - 18) + ' 162 ' + y + '"/>';
      }
      for (let index = 0; index < 8; index += 1) {
        const x = 38 + index * 17.7;
        const bend = (x - 100) * 0.3;
        mesh += '<path d="M' + x + ' 80Q' + (x + bend) + ' 50 ' + (x + bend * 1.2) + ' 32"/>';
      }
      return artFrame(colors, artGrid(colors) +
        '<g stroke="' + colors.main + '" stroke-width="1.1" fill="none" opacity=".8">' + mesh + "</g>" +
        '<path d="M168 74V28" stroke="rgba(31,26,61,0.32)" stroke-width="1.2"/>' +
        '<path d="M168 28l-3 6M168 28l3 6" stroke="rgba(31,26,61,0.32)" stroke-width="1.2" fill="none"/>');
    },
    vector: function (colors) {
      let arrows = "";
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 6; col += 1) {
          const x = 28 + col * 26;
          const y = 26 + row * 18;
          const dy = Math.round(Math.sin(col * 0.8 + row * 0.6) * 3);
          const endX = x + 8;
          const endY = y + dy;
          arrows += '<path d="M' + x + " " + y + "L" + endX + " " + endY + '"/>' +
            '<path d="M' + endX + " " + endY + "l-3 -1M" + endX + " " + endY + 'l0 3"/>';
        }
      }
      return artFrame(colors, artGrid(colors) +
        '<g stroke="' + colors.main + '" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".85">' +
        arrows + "</g>");
    },
    spacecurve: function (colors) {
      return artFrame(colors, artGrid(colors) +
        '<path d="M24 84c15-58 30-58 47-18s30 40 47 0 29-40 46 0 18 20 24 12" stroke="' + colors.main + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M32 80c13-48 27-48 43-14s29 36 45 0 27-36 43 0" stroke="' + colors.main + '" stroke-width="1" stroke-dasharray="3 4" fill="none" opacity=".45"/>' +
        '<g fill="' + colors.main + '"><circle cx="71" cy="66" r="2.4"/><circle cx="118" cy="66" r="2.4"/><circle cx="165" cy="66" r="2.4"/></g>');
    },
    practice: function (colors) {
      return artFrame(colors,
        '<g transform="rotate(-6 90 60)">' +
        '<rect x="44" y="26" width="68" height="60" rx="8" fill="#FFFFFF" stroke="' + colors.grid + '"/>' +
        '<path d="M56 40h44M56 50h34M56 60h40M56 70h26" stroke="' + colors.grid + '" stroke-width="3" stroke-linecap="round"/>' +
        "</g>" +
        '<g transform="rotate(5 118 60)">' +
        '<rect x="86" y="24" width="68" height="62" rx="8" fill="#FFFFFF" stroke="' + colors.main + '" stroke-width="1.4"/>' +
        '<path d="M98 38h44M98 48h34M98 58h40M98 68h26" stroke="' + colors.main + '" stroke-width="3" stroke-linecap="round" opacity=".3"/>' +
        "</g>" +
        '<circle cx="144" cy="74" r="15" fill="' + colors.main + '"/>' +
        '<path d="M137 74l5 5 9-10" stroke="#FFFFFF" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
    }
  };

  function chapterArt(kind, tone) {
    const colors = toneColors(tone);
    const painter = ART[kind] || ART.limits;
    return painter(colors);
  }

  function confirmDialog(options) {
    const settings = options || {};
    return new Promise(function (resolve) {
      const dialog = document.createElement("dialog");
      dialog.className = "modal";
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-labelledby", "confirm-title");
      dialog.setAttribute("aria-describedby", "confirm-text");
      dialog.innerHTML = '<div class="modal-body">' +
        '<h2 class="modal-title" id="confirm-title"></h2>' +
        '<p class="modal-text" id="confirm-text"></p>' +
        '<div class="modal-actions">' +
        '<button type="button" class="btn btn-outline" data-cancel></button>' +
        '<button type="button" class="' + (settings.danger ? "btn btn-danger" : "btn btn-primary") + '" data-confirm></button>' +
        "</div></div>";
      dialog.querySelector(".modal-title").textContent = settings.title || "Xác nhận thao tác";
      dialog.querySelector(".modal-text").textContent = settings.message || "";
      const cancelButton = dialog.querySelector("[data-cancel]");
      const confirmButton = dialog.querySelector("[data-confirm]");
      cancelButton.textContent = settings.cancelLabel || "Hủy bỏ";
      confirmButton.textContent = settings.confirmLabel || "Đồng ý";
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
        finish(false);
      });
      confirmButton.addEventListener("click", function () {
        finish(true);
      });
      dialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        finish(false);
      });
      dialog.addEventListener("close", function () {
        if (!finished) {
          finished = true;
          resolve(false);
        }
        dialog.remove();
      });
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) {
          finish(false);
        }
      });
      dialog.showModal();
      cancelButton.focus();
    });
  }

  return {
    escapeHtml: escapeHtml,
    toast: toast,
    formatNumber: formatNumber,
    formatDate: formatDate,
    formatTime: formatTime,
    formatDateTime: formatDateTime,
    debounce: debounce,
    setButtonLoading: setButtonLoading,
    resetButton: resetButton,
    emptyState: emptyState,
    errorState: errorState,
    skeletonLines: skeletonLines,
    confirmDialog: confirmDialog,
    art: {
      chapter: chapterArt
    }
  };
})();
