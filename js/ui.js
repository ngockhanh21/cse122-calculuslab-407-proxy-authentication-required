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
    if (tone === "amber") {
      return { main: "#B45309", soft: "#FDF5E7", grid: "#F1E3C8", accent: "#0F766E" };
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

  const ICON_PATHS = {
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    brain: '<path d="M12 4.5a3 3 0 0 0-3 3v.6a3.2 3.2 0 0 0-1.6 5.6 3.4 3.4 0 0 0 4.6 4.6 3.4 3.4 0 0 0 4.6-4.6 3.2 3.2 0 0 0-1.6-5.6v-.6a3 3 0 0 0-3-3Z"/><path d="M12 4.5v13.8M9 9.5h2M13 12.5h2.2M9.4 15h2"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-4.5-4.5L7 20"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M4 12h16"/><circle cx="12" cy="12" r="2.2"/>',
    bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 2h6"/><circle cx="9" cy="13.5" r="1.2"/><circle cx="15" cy="13.5" r="1.2"/><path d="M2 13v2M22 13v2"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="M12 12l6-6"/>',
    "map-pin": '<path d="M12 21s-6.5-5.4-6.5-10.2A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.8C18.5 15.6 12 21 12 21Z"/><circle cx="12" cy="10.8" r="2.2"/>',
    satellite: '<path d="M10.5 13.5l-3 3M13.5 10.5l3-3M5 13l6 6M13 5l6 6"/><rect x="9" y="9" width="6" height="6" rx="1" transform="rotate(45 12 12)"/>',
    activity: '<path d="M3 12h4l2.5-7 5 14 2.5-7h4"/>',
    thermometer: '<path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0Z"/><path d="M12 16.5v-6"/>',
    waves: '<path d="M2 8c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 18c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5"/>',
    calculator: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/>',
    route: '<circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="5" r="2.2"/><path d="M7 19h7a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h8"/>',
    dna: '<path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9M8.5 6h7M8.5 18h7M10 9.5h4M10 14.5h4"/>',
    "heart-pulse": '<path d="M12 20s-7.5-4.5-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10Z"/><path d="M5 12.5h3.5l1.5-3 2 5.5 1.5-2.5H19"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="2.8"/><path d="M3 7v4c0 1.5 2.7 2.8 6 2.8s6-1.3 6-2.8V7"/><path d="M9 13.8V18c0 1.5 2.7 2.8 6 2.8s6-1.3 6-2.8v-8"/><ellipse cx="15" cy="10" rx="6" ry="2.8"/>',
    "pie-chart": '<path d="M21 12A9 9 0 1 1 12 3v9Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15Z"/>',
    "trending-up": '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    "line-chart": '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    lightbulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.6 1.5 1.4 1.5 2.1h4c0-.7.8-1.5 1.5-2.1A6 6 0 0 0 12 3Z"/>',
    sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5Z"/><path d="M3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5Z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
    "arrow-right": '<path d="M4 12h15M13 6l6 6-6 6"/>',
    "chevron-down": '<path d="M6 9l6 6 6-6"/>',
    alert: '<path d="M12 3.5l9.5 16.5h-19Z"/><path d="M12 9.5v4.5"/><circle cx="12" cy="17" r=".9"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".9"/>',
    zap: '<path d="M13 2.5L4.5 13.5H11L10 21.5l8.5-11H12Z"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>'
  };

  function icon(name, className) {
    const body = ICON_PATHS[name] || ICON_PATHS.info;
    return '<svg class="ui-icon' + (className ? " " + className : "") + '" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
  }

  const ORIGIN_FIELDS = [
    { label: "AI & Data Science", tone: "ai", icon: "cpu" },
    { label: "Vật lý & Kỹ thuật", tone: "physics", icon: "activity" },
    { label: "Kinh tế & Tài chính", tone: "econ", icon: "trending-up" },
    { label: "Đời sống & Y sinh", tone: "life", icon: "heart-pulse" }
  ];

  function fieldMeta(field, index) {
    const value = String(field || "").toLowerCase();
    if (value.indexOf("ai") === 0 || value.indexOf("data") >= 0 || value.indexOf("dữ liệu") >= 0 || value.indexOf("trí tuệ") >= 0) {
      return ORIGIN_FIELDS[0];
    }
    if (value.indexOf("vật lý") >= 0 || value.indexOf("kỹ thuật") >= 0 || value.indexOf("physics") >= 0) {
      return ORIGIN_FIELDS[1];
    }
    if (value.indexOf("kinh tế") >= 0 || value.indexOf("tài chính") >= 0 || value.indexOf("econ") >= 0 || value.indexOf("finance") >= 0) {
      return ORIGIN_FIELDS[2];
    }
    if (value.indexOf("đời sống") >= 0 || value.indexOf("y sinh") >= 0 || value.indexOf("y tế") >= 0 || value.indexOf("life") >= 0 || value.indexOf("bio") >= 0) {
      return ORIGIN_FIELDS[3];
    }
    const slot = ((index || 0) % ORIGIN_FIELDS.length + ORIGIN_FIELDS.length) % ORIGIN_FIELDS.length;
    return ORIGIN_FIELDS[slot];
  }

  function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function normalizeOrigin(origin) {
    if (!origin || typeof origin !== "object") {
      return null;
    }
    const crisisSource = origin.crisis && typeof origin.crisis === "object" ? origin.crisis : {};
    const inventionSource = origin.invention && typeof origin.invention === "object" ? origin.invention : {};
    const crisis = {
      title: cleanText(crisisSource.title),
      story: cleanText(crisisSource.story),
      failedAttempt: cleanText(crisisSource.failedAttempt)
    };
    const anatomy = (Array.isArray(inventionSource.formulaAnatomy) ? inventionSource.formulaAnatomy : [])
      .map(function (item) {
        return {
          symbol: cleanText(item && item.symbol),
          meaning: cleanText(item && item.meaning),
          ifMissing: cleanText(item && item.ifMissing)
        };
      })
      .filter(function (item) {
        return item.symbol || item.meaning;
      });
    const invention = {
      title: cleanText(inventionSource.title),
      ahaMoment: cleanText(inventionSource.ahaMoment),
      era: cleanText(inventionSource.era),
      formulaAnatomy: anatomy
    };
    const applications = (Array.isArray(origin.applications) ? origin.applications : [])
      .map(function (item) {
        return {
          field: cleanText(item && item.field),
          icon: cleanText(item && item.icon),
          useCase: cleanText(item && item.useCase),
          howItWorks: cleanText(item && item.howItWorks),
          example: cleanText(item && item.example)
        };
      })
      .filter(function (item) {
        return item.useCase || item.howItWorks;
      })
      .slice(0, 4);
    const thoughtSource = origin.interactiveThought && typeof origin.interactiveThought === "object" ? origin.interactiveThought : {};
    let thought = null;
    const prompt = cleanText(thoughtSource.prompt);
    const options = (Array.isArray(thoughtSource.options) ? thoughtSource.options : []).map(cleanText).filter(Boolean);
    if (prompt && options.length >= 2) {
      let correct = parseInt(thoughtSource.correctIndex, 10);
      if (!isFinite(correct) || correct < 0 || correct >= options.length) {
        correct = 0;
      }
      thought = {
        prompt: prompt,
        options: options,
        correctIndex: correct,
        explanation: cleanText(thoughtSource.explanation)
      };
    }
    const hasContent = crisis.title || crisis.story || crisis.failedAttempt || invention.title || invention.ahaMoment || invention.era || anatomy.length || applications.length || thought;
    if (!hasContent) {
      return null;
    }
    return {
      crisis: crisis,
      invention: invention,
      applications: applications,
      interactiveThought: thought
    };
  }

  const ORIGIN_STEPS = [
    { label: "Bế tắc", hint: "Bài toán chưa có lối ra" },
    { label: "Ý tưởng phát minh", hint: "Khoảnh khắc “à, ra rồi!”" },
    { label: "Giải phẫu công thức", hint: "Soi nghĩa từng ký hiệu" },
    { label: "Ngoài toán học", hint: "AI, kỹ thuật, kinh tế, đời sống" }
  ];

  function journeyHtml(origin, settings) {
    const data = normalizeOrigin(origin);
    const config = settings || {};
    const prefix = String(config.idPrefix || "origin").replace(/[^a-zA-Z0-9_-]/g, "") || "origin";
    if (!data) {
      return '<div class="origin-empty">' + emptyState({
        icon: ICONS.info,
        title: "Chưa có hành trình khám phá",
        description: "Nội dung nguồn gốc phát minh của chương này sẽ xuất hiện tại đây."
      }) + "</div>";
    }
    const formula = cleanText(config.formula) || "Công thức trung tâm";
    const crisis = data.crisis;
    const invention = data.invention;
    const apps = data.applications;
    const thought = data.interactiveThought;

    let stepsHtml = "";
    ORIGIN_STEPS.forEach(function (step, index) {
      const active = index === 0;
      stepsHtml += '<button type="button" class="origin-step' + (active ? " is-active" : "") + '" role="tab" id="' + prefix + '-step-' + index + '" aria-controls="' + prefix + '-panel-' + index + '" aria-selected="' + (active ? "true" : "false") + '" tabindex="' + (active ? "0" : "-1") + '" data-origin-step="' + index + '">' +
        '<span class="origin-step-num">' + (index + 1) + "</span>" +
        '<span class="origin-step-text">' +
          '<span class="origin-step-label">' + escapeHtml(step.label) + "</span>" +
          '<span class="origin-step-hint">' + escapeHtml(step.hint) + "</span>" +
        "</span>" +
      "</button>";
    });

    let panelCrisis = '<p class="origin-kicker-line">' + icon("alert") + " Chặng 1 · Bài toán bế tắc</p>" +
      '<h3 class="origin-title">' + escapeHtml(crisis.title || "Bài toán chưa có lối ra") + "</h3>" +
      (crisis.story ? '<p class="origin-lede">' + escapeHtml(crisis.story) + "</p>" : "") +
      (crisis.failedAttempt ? '<div class="origin-wall"><span class="origin-wall-tag">' + icon("x") + " Vì sao cách cũ bế tắc</span><p>" + escapeHtml(crisis.failedAttempt) + "</p></div>" : "");

    const beforeText = crisis.failedAttempt || crisis.title || "Chưa có công cụ toán học nào xử lý nổi bài toán này.";
    const afterText = invention.ahaMoment || invention.title || "Một công thức mới biến bế tắc thành quy trình.";
    const panelInvention = '<p class="origin-kicker-line">' + icon("lightbulb") + " Chặng 2 · Ý tưởng phát minh</p>" +
      '<h3 class="origin-title">' + escapeHtml(invention.title || "Ý tưởng phá vỡ bế tắc") + "</h3>" +
      (invention.ahaMoment ? '<p class="origin-lede">' + escapeHtml(invention.ahaMoment) + "</p>" : "") +
      (invention.era ? '<div class="origin-era">' + icon("compass") + '<span class="origin-era-label">Dấu mốc lịch sử</span><span class="origin-era-value">' + escapeHtml(invention.era) + "</span></div>" : "") +
      '<div class="origin-split">' +
        '<div class="origin-split-side is-before">' +
          '<span class="origin-split-tag">' + icon("x") + " Trước khi có công thức</span>" +
          "<h4>Mắc kẹt trong bế tắc</h4>" +
          "<p>" + escapeHtml(beforeText) + "</p>" +
        "</div>" +
        '<div class="origin-split-arrow" aria-hidden="true">' + icon("arrow-right") + "</div>" +
        '<div class="origin-split-side is-after">' +
          '<span class="origin-split-tag">' + icon("check") + " Khi có công thức</span>" +
          '<h4 class="origin-split-formula">' + escapeHtml(formula) + "</h4>" +
          "<p>" + escapeHtml(afterText) + "</p>" +
        "</div>" +
      "</div>";

    let panelAnatomy = '<p class="origin-kicker-line">' + icon("layers") + " Chặng 3 · Giải phẫu công thức</p>" +
      '<h3 class="origin-title">Mổ xẻ từng ký hiệu — bỏ đi thì công thức hỏng ở đâu?</h3>' +
      '<div class="origin-formula-board">' +
        '<span class="origin-formula-caption">' + icon("sparkles") + " Công thức trung tâm</span>" +
        '<div class="origin-formula-display">' + escapeHtml(formula) + "</div>" +
      "</div>";
    if (invention.formulaAnatomy.length) {
      let chips = "";
      let inspectors = "";
      invention.formulaAnatomy.forEach(function (item, index) {
        const active = index === 0;
        const label = item.symbol || "Ký hiệu " + (index + 1);
        chips += '<button type="button" class="origin-chip' + (active ? " is-active" : "") + '" data-origin-chip="' + index + '" aria-pressed="' + (active ? "true" : "false") + '" aria-controls="' + prefix + '-chip-' + index + '">' +
          '<span class="origin-chip-symbol">' + escapeHtml(label) + "</span>" +
        "</button>";
        inspectors += '<div class="origin-inspector' + (active ? " is-active" : "") + '" id="' + prefix + '-chip-' + index + '" data-origin-chip-panel="' + index + '"' + (active ? "" : " hidden") + ">" +
          '<div class="origin-inspector-head">' +
            '<span class="origin-inspector-symbol">' + escapeHtml(label) + "</span>" +
            '<span class="origin-inspector-badge">Ký hiệu ' + (index + 1) + " / " + invention.formulaAnatomy.length + "</span>" +
          "</div>" +
          '<div class="origin-inspector-grid">' +
            '<div class="origin-inspector-cell">' +
              '<span class="origin-inspector-label">Nó đang làm gì?</span>' +
              "<p>" + escapeHtml(item.meaning || "Góp phần giữ đúng ý nghĩa cho công thức.") + "</p>" +
            "</div>" +
            '<div class="origin-inspector-cell is-danger">' +
              '<span class="origin-inspector-label">' + icon("alert") + " Bỏ nó đi thì…</span>" +
              "<p>" + escapeHtml(item.ifMissing || "Công thức mất chính phần ý nghĩa mà ký hiệu này gánh.") + "</p>" +
            "</div>" +
          "</div>" +
        "</div>";
      });
      panelAnatomy += '<p class="origin-anatomy-hint">Chạm hoặc rê chuột lên từng ký hiệu để xem nó làm gì — và công thức sẽ hỏng ra sao nếu thiếu nó.</p>' +
        '<div class="origin-chips" role="group" aria-label="Các ký hiệu trong công thức">' + chips + "</div>" +
        '<div class="origin-inspectors">' + inspectors + "</div>";
    } else {
      panelAnatomy += '<p class="origin-empty-line">Chưa có chú giải ký hiệu cho công thức này.</p>';
    }

    let panelBeyond = '<p class="origin-kicker-line">' + icon("globe") + " Chặng 4 · Ngoài toán học</p>" +
      '<h3 class="origin-title">Cùng một công thức, nhiều thế giới đang vận hành</h3>';
    if (apps.length) {
      let cards = "";
      apps.forEach(function (app, index) {
        const meta = fieldMeta(app.field, index);
        const iconName = app.icon && ICON_PATHS[app.icon] ? app.icon : meta.icon;
        const open = index === 0;
        cards += '<article class="origin-bento-card' + (open ? " is-open" : "") + '" data-origin-app="' + index + '" data-tone="' + meta.tone + '">' +
          '<div class="origin-bento-top">' +
            '<span class="origin-bento-icon">' + icon(iconName) + "</span>" +
            '<span class="origin-bento-field">' + escapeHtml(app.field || meta.label) + "</span>" +
          "</div>" +
          '<h4 class="origin-bento-title">' + escapeHtml(app.useCase || meta.label) + "</h4>" +
          '<p class="origin-bento-how"><span class="origin-bento-q">Công thức này làm gì ở đây?</span> ' + escapeHtml(app.howItWorks || "") + "</p>" +
          '<div class="origin-bento-example" id="' + prefix + '-ex-' + index + '">' +
            '<span class="origin-bento-example-tag">' + icon("zap") + " Ví dụ áp dụng</span>" +
            "<p>" + escapeHtml(app.example || app.howItWorks || "") + "</p>" +
          "</div>" +
          '<button type="button" class="origin-bento-toggle" data-origin-app-toggle="' + index + '" aria-expanded="' + (open ? "true" : "false") + '" aria-controls="' + prefix + '-ex-' + index + '">' +
            '<span class="origin-bento-toggle-text">' + (open ? "Thu gọn ví dụ" : "Xem ví dụ thực tế") + "</span>" + icon("chevron-down") +
          "</button>" +
        "</article>";
      });
      panelBeyond += '<div class="origin-bento">' + cards + "</div>";
    }
    if (thought) {
      let optionsHtml = "";
      thought.options.forEach(function (option, index) {
        optionsHtml += '<button type="button" class="origin-quiz-option" data-origin-option="' + index + '">' +
          '<span class="origin-quiz-key">' + "ABCDEFGH".charAt(index) + "</span>" +
          '<span class="origin-quiz-text">' + escapeHtml(option) + "</span>" +
          '<span class="origin-quiz-mark" aria-hidden="true"></span>' +
        "</button>";
      });
      panelBeyond += '<div class="origin-quiz" data-origin-quiz>' +
        '<div class="origin-quiz-head">' +
          '<span class="origin-quiz-kicker">' + icon("target") + " Thử thách nhỏ</span>" +
          '<span class="origin-quiz-title">Nếu thiếu công thức này…</span>' +
        "</div>" +
        '<h4 class="origin-quiz-prompt">' + escapeHtml(thought.prompt) + "</h4>" +
        '<div class="origin-quiz-options" role="group" aria-label="Các phương án">' + optionsHtml + "</div>" +
        '<div class="origin-quiz-feedback" data-origin-feedback hidden></div>' +
      "</div>";
    }

    let panelsHtml = "";
    [panelCrisis, panelInvention, panelAnatomy, panelBeyond].forEach(function (body, index) {
      const active = index === 0;
      panelsHtml += '<section class="origin-panel' + (active ? " is-active" : "") + '" id="' + prefix + '-panel-' + index + '" role="tabpanel" aria-labelledby="' + prefix + '-step-' + index + '" data-origin-panel="' + index + '" tabindex="-1"' + (active ? "" : " hidden") + ">" + body + "</section>";
    });

    return '<div class="origin-journey-inner" data-origin-root>' +
      '<header class="origin-head">' +
        '<div class="origin-head-copy">' +
          '<p class="origin-kicker">' + icon("compass") + " Hành trình khám phá</p>" +
          '<h2 class="origin-heading">Nguồn gốc phát minh &amp; Ứng dụng vượt ngoài Toán học</h2>' +
          '<p class="origin-sub">Đi từ bài toán bế tắc → ý tưởng phát minh → giải phẫu công thức → nơi nó đang vận hành trong đời thật.</p>' +
        "</div>" +
        '<div class="origin-meter" data-origin-meter data-progress="1" aria-hidden="true"><span></span></div>' +
      "</header>" +
      '<div class="origin-steps" role="tablist" aria-label="Các chặng khám phá">' + stepsHtml + "</div>" +
      '<div class="origin-stage">' + panelsHtml + "</div>" +
      '<div class="origin-nav">' +
        '<button type="button" class="btn btn-outline btn-sm origin-nav-btn" data-origin-prev disabled>' + icon("arrow-right", "is-flip") + " Bước trước</button>" +
        '<span class="origin-nav-count" data-origin-count>Bước 1 / ' + ORIGIN_STEPS.length + "</span>" +
        '<button type="button" class="btn btn-primary btn-sm origin-nav-btn" data-origin-next>Bước tiếp theo ' + icon("arrow-right") + "</button>" +
      "</div>" +
    "</div>";
  }

  function bindJourney(root, origin, settings) {
    if (!root || typeof root.querySelector !== "function") {
      return null;
    }
    const host = root.querySelector("[data-origin-root]") || root;
    const data = normalizeOrigin(origin);
    const stepButtons = Array.prototype.slice.call(host.querySelectorAll("[data-origin-step]"));
    const panels = Array.prototype.slice.call(host.querySelectorAll("[data-origin-panel]"));
    const meter = host.querySelector("[data-origin-meter]");
    const prevButton = host.querySelector("[data-origin-prev]");
    const nextButton = host.querySelector("[data-origin-next]");
    const counter = host.querySelector("[data-origin-count]");
    const chipButtons = Array.prototype.slice.call(host.querySelectorAll("[data-origin-chip]"));
    const chipPanels = Array.prototype.slice.call(host.querySelectorAll("[data-origin-chip-panel]"));
    const appCards = Array.prototype.slice.call(host.querySelectorAll("[data-origin-app]"));
    const quiz = host.querySelector("[data-origin-quiz]");
    const total = stepButtons.length || 1;
    const state = { step: 0, chip: 0, solved: false };

    function paintSteps() {
      stepButtons.forEach(function (button, index) {
        const active = index === state.step;
        button.classList.toggle("is-active", active);
        button.classList.toggle("is-done", index < state.step);
        button.setAttribute("aria-selected", active ? "true" : "false");
        button.setAttribute("tabindex", active ? "0" : "-1");
      });
      panels.forEach(function (panel, index) {
        const active = index === state.step;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
        if (active) {
          panel.classList.remove("is-entering");
          void panel.offsetWidth;
          panel.classList.add("is-entering");
        }
      });
      if (meter) {
        meter.setAttribute("data-progress", String(state.step + 1));
      }
      if (counter) {
        counter.textContent = "Bước " + (state.step + 1) + " / " + total;
      }
      if (prevButton) {
        prevButton.disabled = state.step === 0;
      }
      if (nextButton) {
        nextButton.disabled = state.step >= total - 1;
      }
    }

    function goStep(index, focus) {
      const target = Math.max(0, Math.min(total - 1, index));
      state.step = target;
      paintSteps();
      if (focus) {
        const button = stepButtons[target];
        if (button && typeof button.focus === "function") {
          try {
            button.focus({ preventScroll: true });
          } catch (error) {
            button.focus();
          }
        }
      }
    }

    function paintChip(index) {
      if (!chipButtons.length) {
        return;
      }
      const target = Math.max(0, Math.min(chipButtons.length - 1, index));
      state.chip = target;
      chipButtons.forEach(function (button, position) {
        const active = position === target;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      chipPanels.forEach(function (panel, position) {
        const active = position === target;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });
    }

    stepButtons.forEach(function (button, index) {
      button.addEventListener("click", function () {
        goStep(index, false);
      });
      button.addEventListener("keydown", function (event) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          goStep(state.step + 1, true);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          goStep(state.step - 1, true);
        } else if (event.key === "Home") {
          event.preventDefault();
          goStep(0, true);
        } else if (event.key === "End") {
          event.preventDefault();
          goStep(total - 1, true);
        }
      });
    });
    if (prevButton) {
      prevButton.addEventListener("click", function () {
        goStep(state.step - 1, false);
      });
    }
    if (nextButton) {
      nextButton.addEventListener("click", function () {
        goStep(state.step + 1, false);
      });
    }
    chipButtons.forEach(function (button, index) {
      button.addEventListener("click", function () {
        paintChip(index);
      });
      button.addEventListener("mouseenter", function () {
        paintChip(index);
      });
      button.addEventListener("focus", function () {
        paintChip(index);
      });
    });
    appCards.forEach(function (card) {
      const toggle = card.querySelector("[data-origin-app-toggle]");
      if (!toggle) {
        return;
      }
      toggle.addEventListener("click", function () {
        const open = card.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        const label = toggle.querySelector(".origin-bento-toggle-text");
        if (label) {
          label.textContent = open ? "Thu gọn ví dụ" : "Xem ví dụ thực tế";
        }
      });
    });
    if (quiz && data && data.interactiveThought) {
      const thought = data.interactiveThought;
      const feedback = quiz.querySelector("[data-origin-feedback]");
      const optionButtons = Array.prototype.slice.call(quiz.querySelectorAll("[data-origin-option]"));
      optionButtons.forEach(function (button, index) {
        button.addEventListener("click", function () {
          if (state.solved) {
            return;
          }
          if (index === thought.correctIndex) {
            state.solved = true;
            optionButtons.forEach(function (other, position) {
              other.disabled = true;
              other.classList.remove("is-wrong");
              other.classList.toggle("is-correct", position === thought.correctIndex);
            });
            if (feedback) {
              feedback.hidden = false;
              feedback.className = "origin-quiz-feedback is-correct";
              feedback.innerHTML = '<span class="origin-quiz-feedback-icon">' + ICONS.success + "</span>" +
                "<div><strong>Chính xác!</strong><p>" + escapeHtml(thought.explanation || "Bạn đã chỉ đúng chỗ công thức sẽ hỏng nếu thiếu ký hiệu ấy.") + "</p></div>";
            }
          } else {
            button.classList.remove("is-wrong");
            void button.offsetWidth;
            button.classList.add("is-wrong");
            if (feedback) {
              feedback.hidden = false;
              feedback.className = "origin-quiz-feedback is-wrong";
              feedback.innerHTML = '<span class="origin-quiz-feedback-icon">' + ICONS.warning + "</span>" +
                "<div><strong>Chưa khớp…</strong><p>Thử nghĩ xem ký hiệu ấy đang gánh phần nào của công thức — rồi chọn lại nhé.</p></div>";
            }
          }
        });
      });
    }

    paintSteps();
    paintChip(0);

    return {
      go: function (index, focus) {
        goStep(index, focus);
      },
      step: function () {
        return state.step;
      }
    };
  }

  return {
    escapeHtml: escapeHtml,
    icon: icon,
    origin: {
      fields: ORIGIN_FIELDS,
      fieldMeta: fieldMeta,
      normalize: normalizeOrigin,
      journeyHtml: journeyHtml,
      bind: bindJourney
    },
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
