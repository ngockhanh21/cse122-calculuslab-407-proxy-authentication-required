window.CLModules = window.CLModules || {};

window.CLModules.modernLesson = (function () {
  "use strict";

  const LETTERS = ["A", "B", "C", "D", "E", "F"];
  const LEVEL_TONE = { "Dễ": "badge-success", "Trung bình": "badge-warning", "Khó": "badge-danger" };
  const TYPE_LABEL = {
    graph2d: "Đồ thị 2D tương tác",
    graph3d: "Hình 3D tương tác",
    simulation: "Mô phỏng tương tác",
    steps: "Suy luận từng bước",
    flashcard: "Thẻ ghi nhớ"
  };
  const RL_ICONS = {
    cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3"/><rect x="10.2" y="10.2" width="3.6" height="3.6" rx="0.8"/>',
    coins: '<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/><path d="M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
    signal: '<path d="M5 20v-4M9.5 20V11M14 20V7M18.5 20V4"/><path d="M3.5 9.5c4-4.5 12-4.5 17 0"/>',
    pill: '<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m8.8 8.8 6.4 6.4"/>',
    thermometer: '<path d="M10 14.5V5.5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0Z"/><path d="M12 10v6.5"/><circle cx="12" cy="17.5" r="1.2" fill="currentColor" stroke="none"/>',
    trending: '<path d="M3.5 17.5 9 12l3.5 3.5L20 7.5"/><path d="M15.5 7.5H20V12"/>',
    droplet: '<path d="M12 3.5c3.4 4 6 7 6 10.2a6 6 0 0 1-12 0c0-3.2 2.6-6.2 6-10.2Z"/><path d="M9.2 14.4a3 3 0 0 0 2.8 2.8"/>',
    activity: '<path d="M2.5 12h4l2.5-6 4 12 2.5-6h6"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    car: '<path d="M4 15.5v-2l2-5h12l2 5v2"/><path d="M3.5 15.5h17v3h-2.5a2 2 0 0 1-4 0h-4a2 2 0 0 1-4 0H3.5v-3Z"/><path d="M7 13.5h10"/>',
    chart: '<path d="M4 20V4M4 20h16"/><rect x="7.5" y="12" width="3" height="5" rx="0.6"/><rect x="12.5" y="8.5" width="3" height="8.5" rx="0.6"/><rect x="17" y="6" width="2.5" height="11" rx="0.6"/>',
    gamepad: '<path d="M7.5 8.5h9a4.5 4.5 0 0 1 4.4 5.4l-.6 3a2.5 2.5 0 0 1-4.3 1.2L14.5 16h-5L8 18.1a2.5 2.5 0 0 1-4.3-1.2l-.6-3A4.5 4.5 0 0 1 7.5 8.5Z"/><path d="M8 11.5v3M6.5 13h3"/><circle cx="16" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="14" r="1" fill="currentColor" stroke="none"/>',
    atom: '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)"/>',
    building: '<path d="M5 21V5.5L12 3l7 2.5V21"/><path d="M3.5 21h17M9 8.5h1.5M13.5 8.5H15M9 12h1.5M13.5 12H15M9 15.5h1.5M13.5 15.5H15M11 21v-2.5h2V21"/>',
    leaf: '<path d="M20 4c-8 .2-14 3.3-14 10a5 5 0 0 0 5 5c6.8 0 9.2-6.5 9-15Z"/><path d="M4 21c2.5-5 6.5-8.5 11.5-11"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.3l3.5 2"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3 7.8 7.5 9.5 4.5-1.7 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    wind: '<path d="M3 8h10.5a2.5 2.5 0 1 0-2.4-3.2M3 12h15a2.5 2.5 0 1 1-2.4 3.2M3 16h7.5a2.3 2.3 0 1 1-2.2 3"/>',
    waves: '<path d="M3 8c2.2 0 2.2 2 4.5 2s2.3-2 4.5-2 2.2 2 4.5 2 2.3-2 4.5-2M3 13c2.2 0 2.2 2 4.5 2s2.3-2 4.5-2 2.2 2 4.5 2 2.3-2 4.5-2M3 18c2.2 0 2.2 2 4.5 2s2.3-2 4.5-2 2.2 2 4.5 2 2.3-2 4.5-2"/>',
    spark: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>',
    rocket: '<path d="M14 4.5c3 .5 5 2.5 5.5 5.5l-6.2 6.2-3-3L14 4.5Z"/><path d="m10.3 13.2-2.8-.5-2.2 2.5 4 .3M10.8 13.7l.5 2.8-2.5 2.2-.3-4"/><circle cx="15" cy="9" r="1.3"/><path d="M7 18c-1.2.4-2 1.2-2.5 2.5 1.3-.5 2.1-1.3 2.5-2.5Z"/>',
    heart: '<path d="M12 20s-7.5-4.4-7.5-10A4.5 4.5 0 0 1 12 7.3 4.5 4.5 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z"/>',
    wrench: '<path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L4 17l3 3 4.7-4.7a4.5 4.5 0 0 0 5.8-5.8l-2.7 2.7-2.5-2.5 2.2-3.2Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>'
  };

  function safeId(value, fallback) {
    const clean = String(value === null || value === undefined ? "" : value)
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return clean || fallback;
  }

  function iconMarkup(name) {
    const inner = Object.prototype.hasOwnProperty.call(RL_ICONS, name) ? RL_ICONS[name] : RL_ICONS.spark;
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  }

  function formulaList(lesson) {
    if (!lesson || lesson.hasFormula !== true) {
      return [];
    }
    return list(lesson.formulaOrigins).filter(function (item) {
      return item && typeof item === "object";
    });
  }

  function formulaItems(lesson) {
    const used = new Set();
    return formulaList(lesson).map(function (origin, index) {
      const base = safeId(origin.id, "formula-" + (index + 1));
      let key = base;
      let suffix = 2;
      while (used.has(key)) {
        key = base + "-" + suffix;
        suffix += 1;
      }
      used.add(key);
      return {
        origin: origin,
        index: index,
        panelId: "fo-" + key,
        label: String(origin.formulaLabel || ("Công thức " + (index + 1))).trim()
      };
    });
  }

  function beginSection(seq, title) {
    seq.n += 1;
    return {
      num: pad2(seq.n),
      order: seq.n,
      attrs: ' data-toc-title="' + esc(title) + '" data-toc-order="' + seq.n + '"'
    };
  }

  function esc(value) {
    return CLUI.escapeHtml(value === null || value === undefined ? "" : String(value));
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function pad2(value) {
    return String(Number(value) || 0).padStart(2, "0");
  }

  function parseNumeric(input) {
    const clean = String(input === null || input === undefined ? "" : input)
      .replace(/[−–—]/g, "-")
      .replace(/\s+/g, "")
      .replace(/,/g, ".");
    if (!clean) {
      return null;
    }
    const fraction = clean.match(/^([+-]?\d*\.?\d+)\/([+-]?\d*\.?\d+)/);
    if (fraction) {
      const top = Number(fraction[1]);
      const bottom = Number(fraction[2]);
      if (Number.isFinite(top) && Number.isFinite(bottom) && bottom !== 0) {
        return top / bottom;
      }
    }
    const plain = clean.match(/^[+-]?(?:\d+\.?\d*|\.\d+)/);
    if (!plain) {
      return null;
    }
    const value = Number(plain[0]);
    return Number.isFinite(value) ? value : null;
  }

  function mappingMarkup(hook) {
    const rows = list(hook && hook.mapping).map(function (row) {
      if (Array.isArray(row)) {
        return { math: row[0], everyday: row[1] };
      }
      return {
        math: row && (row.mathTerm || row.term || row.math),
        everyday: row && (row.everydayEquivalent || row.everyday || row.plain)
      };
    }).filter(function (row) {
      return row.math || row.everyday;
    });
    if (!rows.length) {
      return "";
    }
    return '<div class="ml-mapping-wrap"><table class="ml-mapping"><thead><tr><th scope="col">Khái niệm Toán học</th><th scope="col">Hình ảnh đời thường</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return "<tr><td><strong>" + esc(row.math) + "</strong></td><td>" + esc(row.everyday) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function sectionHead(number, kicker, title, sub) {
    return '<header class="ml-section-head"><span class="ml-section-num">' + esc(number) + "</span>" +
      '<div><p class="ml-kicker">' + esc(kicker) + "</p><h2 class=\"ml-section-title\">" + esc(title) + "</h2>" +
      (sub ? '<p class="ml-section-sub">' + esc(sub) + "</p>" : "") + "</div></header>";
  }

  function heroMarkup(ctx, lesson, chapter, seq) {
    const visuals = list(lesson.visuals);
    const exercises = list(lesson.exercises);
    const top = beginSection(seq, "Tổng quan");
    const interactive = visuals.filter(function (viz) {
      return viz.type === "graph2d" || viz.type === "graph3d" || viz.type === "simulation";
    }).length;
    const learned = Boolean(ctx.getLearned());
    return '<section class="ml-hero ml-hero-solo" id="ml-tong-quan"' + top.attrs + '>' +
      '<div class="ml-hero-main">' +
        '<p class="ml-eyebrow">' + esc(lesson.eyebrow || "BÀI HỌC TRỰC QUAN") + " · CHẶNG " + pad2(chapter.order) + "</p>" +
        '<h1 class="ml-title">' + esc(lesson.title) + "</h1>" +
        '<p class="ml-desc">' + esc(lesson.description) + "</p>" +
        '<div class="ml-goal-box"><span class="ml-goal-label">Mục tiêu bài học</span><p>' + esc(lesson.goal) + "</p></div>" +
        '<div class="ml-meta-row">' +
          '<span class="ml-meta-chip">' + esc(ctx.courseTitle) + " · Chặng " + pad2(chapter.order) + "/" + pad2(ctx.chapterCount) + "</span>" +
          (lesson.topic ? '<span class="ml-meta-chip">' + esc(lesson.topic) + "</span>" : "") +
          '<span class="ml-meta-chip">' + interactive + " hình tương tác</span>" +
          '<span class="ml-meta-chip">' + exercises.length + " bài luyện tập</span>" +
        "</div>" +
        '<div class="ml-hero-actions">' +
          '<button class="btn btn-primary ml-mark-btn' + (learned ? " is-learned" : "") + '" type="button" data-ml-mark aria-pressed="' + (learned ? "true" : "false") + '">' +
            (learned ? "✓ Đã hiểu bản chất" : "Đánh dấu đã hiểu bản chất") + "</button>" +
          '<a class="btn btn-outline" href="#ml-luyen-tap">Luyện tập ngay →</a>' +
          '<a class="btn btn-ghost" href="lesson-view.html">← Về lộ trình</a>' +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function hookMarkup(lesson, seq) {
    const hook = lesson.hook || {};
    const top = beginSection(seq, "Câu chuyện thực tế");
    return '<section class="ml-section" id="ml-hook"' + top.attrs + ">" +
      sectionHead(top.num, "Khởi động", hook.title || "Câu chuyện thực tế", "Bắt đầu từ một tình huống quen thuộc trước khi gặp ký hiệu toán học.") +
      '<div class="ml-hook-grid">' +
        '<article class="ml-card ml-hook-story">' +
          '<p class="ml-hook-story-text">' + esc(hook.story) + "</p>" +
          (hook.question ? '<blockquote class="ml-question"><span aria-hidden="true">?</span><p>' + esc(hook.question) + "</p></blockquote>" : "") +
        "</article>" +
        '<aside class="ml-card ml-hook-why">' +
          '<span class="ml-mini-label">Vì sao điều này quan trọng?</span>' +
          "<p>" + esc(hook.whyItMatters) + "</p>" +
        "</aside>" +
      "</div>" +
      mappingMarkup(hook) +
    "</section>";
  }

  function stepsVisualMarkup(viz, index) {
    const steps = list(viz.config && viz.config.steps);
    const items = steps.map(function (step, stepIndex) {
      return '<li class="ml-reason-step" data-ml-step-item="' + stepIndex + '"' + (stepIndex > 0 ? " hidden" : "") + ">" +
        '<span class="ml-reason-num">' + (stepIndex + 1) + "</span>" +
        '<div class="ml-reason-body"><strong>' + esc(step.title) + "</strong>" +
        (step.formula ? '<p class="ml-formula">' + esc(step.formula) + "</p>" : "") +
        (step.note ? '<p class="ml-note">' + esc(step.note) + "</p>" : "") +
        "</div></li>";
    }).join("");
    return '<div class="ml-reason" data-ml-reason="' + index + '">' +
      '<ol class="ml-reason-list">' + items + "</ol>" +
      '<div class="ml-reason-actions">' +
        '<button class="btn btn-outline btn-sm" type="button" data-ml-step-next="' + index + '">Bước tiếp theo →</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-ml-step-all="' + index + '">Hiện tất cả</button>' +
        '<span class="ml-reason-progress" data-ml-step-progress="' + index + '"></span>' +
      "</div>" +
    "</div>";
  }

  function flashcardShellMarkup(viz, index) {
    const cards = list(viz.config && viz.config.cards);
    return '<div class="ml-flash" data-ml-flash="' + index + '">' +
      '<div class="ml-flash-stage" data-ml-flash-stage></div>' +
      '<div class="ml-flash-nav">' +
        '<button class="btn btn-outline btn-sm" type="button" data-ml-flash-prev="' + index + '">← Thẻ trước</button>' +
        '<span class="ml-flash-progress" data-ml-flash-progress></span>' +
        '<button class="btn btn-outline btn-sm" type="button" data-ml-flash-next="' + index + '">Thẻ tiếp →</button>' +
      "</div>" +
      (cards.length ? "" : '<p class="ml-note">Bộ thẻ này chưa có nội dung.</p>') +
    "</div>";
  }

  function visualMarkup(viz, index) {
    const type = viz.type || "graph2d";
    const label = TYPE_LABEL[type] || "Trực quan";
    let body = "";
    let extra = "";
    if (type === "graph2d" || type === "simulation") {
      body = '<div class="viz-stage ml-viz-stage"><div class="viz-canvas-wrap ml-canvas-wrap"><canvas class="ml-viz-canvas" data-ml-viz="' + index + '" role="img" aria-label="' + esc(viz.title) + '"></canvas></div></div>';
      extra = '<p class="ml-viz-hint">Kéo chuột trên đồ thị để xem giá trị · cuộn chuột để thu phóng · nhấp đúp để đặt lại góc nhìn.</p>';
    } else if (type === "graph3d") {
      body = '<div class="viz-stage ml-viz-stage"><div class="viz-canvas-wrap ml-canvas-wrap ml-canvas-wrap-3d"><canvas class="ml-viz-canvas" data-ml-viz="' + index + '" role="img" aria-label="' + esc(viz.title) + '"></canvas></div></div>';
      extra = '<p class="ml-viz-hint">Kéo để xoay không gian · cuộn để thu phóng · nhấp đúp để về góc nhìn ban đầu.</p>';
    } else if (type === "steps") {
      body = stepsVisualMarkup(viz, index);
    } else if (type === "flashcard") {
      body = flashcardShellMarkup(viz, index);
    }
    return '<article class="ml-viz-card ml-viz-' + esc(type) + '" data-ml-viz-card="' + index + '">' +
      '<header class="ml-viz-head"><div><span class="ml-viz-type">' + esc(label) + "</span>" +
      '<h3 class="ml-viz-title">' + esc(viz.title) + "</h3></div></header>" +
      (viz.caption ? '<p class="ml-viz-caption">' + esc(viz.caption) + "</p>" : "") +
      body + extra +
      '<p class="ml-viz-error" data-ml-viz-error="' + index + '" role="alert" hidden></p>' +
      (viz.learningGoal ? '<p class="ml-viz-goal"><strong>Quan sát để nhận ra:</strong> ' + esc(viz.learningGoal) + "</p>" : "") +
    "</article>";
  }

  function visualsMarkup(lesson, seq) {
    const visuals = list(lesson.visuals);
    const top = beginSection(seq, "Trực quan tương tác");
    return '<section class="ml-section" id="ml-visuals"' + top.attrs + ">" +
      sectionHead(top.num, "Trực quan tương tác", "Tự tay kéo – xoay – thử để hiểu trước khi nhớ công thức", "Mỗi hình là một thí nghiệm nhỏ: thay đổi tham số và quan sát điều gì luôn đúng, điều gì thay đổi.") +
      '<div class="ml-viz-list">' + visuals.map(visualMarkup).join("") + "</div>" +
    "</section>";
  }

  function formulaOriginMarkup(lesson, seq) {
    const origins = formulaList(lesson);
    if (!origins.length) {
      return "";
    }
    const top = beginSection(seq, "Nguồn gốc công thức");
    const items = formulaItems(lesson);
    const tabs = items.map(function (item) {
      const selected = item.index === 0;
      return '<button class="fo-tab' + (selected ? " is-active" : "") + '" type="button" role="tab" id="fo-tab-' + esc(item.panelId) + '" aria-selected="' + (selected ? "true" : "false") + '" aria-controls="' + esc(item.panelId) + '" tabindex="' + (selected ? "0" : "-1") + '" data-fo-tab="' + esc(item.panelId) + '" data-fo-label="' + esc(item.label) + '">' +
        '<span class="fo-tab-index">' + (item.index + 1) + '</span><span class="fo-tab-label">' + esc(item.label) + "</span></button>";
    }).join("");
    const panels = items.map(function (item) {
      const origin = item.origin;
      const prior = list(origin.priorDifficulties).filter(function (line) { return String(line || "").trim(); });
      const symbols = list(origin.symbolAnatomy).filter(function (item2) { return item2 && typeof item2 === "object"; });
      const chips = symbols.map(function (symbol, symbolIndex) {
        return '<button class="fo-symbol-chip" type="button" data-fo-chip="' + esc(item.panelId) + '" data-fo-chip-index="' + symbolIndex + '" aria-pressed="false" aria-controls="fo-detail-' + esc(item.panelId) + '">' +
          '<span class="fo-chip-glyph">' + esc(symbol.symbol || "") + '</span><span class="fo-chip-name">' + esc(symbol.name || symbol.symbol || "Ký hiệu") + "</span></button>";
      }).join("");
      const warningIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5 21 19H3L12 3.5Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 9.5v4.2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><circle cx="12" cy="16.4" r="0.9" fill="currentColor"/></svg>';
      const bridgeIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 17c4-8 9-9.5 15-9" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="m15.5 4.5 4 3.5-4 3.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const checkIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.75"/><path d="m8.4 12 2.5 2.5 4.7-5.2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const clockIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.75"/><path d="M12 7.2v5l3.3 1.9" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>';
      const anatomyIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 0 1-10 0V7ZM12 16v5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>';
      const beforeItems = prior.length ? prior.map(function (line) {
        return "<li>" + esc(line) + "</li>";
      }).join("") : "<li>Chưa có ghi chú về khó khăn trước đó.</li>";
      return '<div class="fo-panel" id="' + esc(item.panelId) + '" role="tabpanel" aria-labelledby="fo-tab-' + esc(item.panelId) + '" data-fo-panel="' + esc(item.panelId) + '" data-fo-label="' + esc(item.label) + '"' + (item.index === 0 ? "" : " hidden") + ">" +
        '<div class="fo-focus-bar">' +
          '<p class="fo-focus-label"><strong>Công thức trọng tâm</strong><span class="fo-focus-pill">' + esc(item.label) + "</span></p>" +
          '<div class="fo-formula">' + esc(origin.formulaDisplay || "") + "</div>" +
          (origin.eraContext ? '<p class="fo-era">' + clockIcon + "<span>" + esc(origin.eraContext) + "</span></p>" : "") +
        "</div>" +
        (origin.whyItExists ? '<p class="fo-lead">' + esc(origin.whyItExists) + "</p>" : "") +
        '<div class="fo-story-grid">' +
          '<article class="fo-story fo-before">' +
            '<p class="fo-story-label">' + warningIcon + "Trước khi có công thức</p>" +
            '<ul class="fo-before-list">' + beforeItems + "</ul>" +
          "</article>" +
          '<article class="fo-story fo-bridge">' +
            '<p class="fo-story-label">' + bridgeIcon + "Bước ngoặt</p>" +
            "<p>" + esc(origin.derivationBridge || "") + "</p>" +
          "</article>" +
          '<article class="fo-story fo-after">' +
            '<p class="fo-story-label">' + checkIcon + "Đột phá</p>" +
            "<p>" + esc(origin.problemSolved || "") + "</p>" +
            '<div class="fo-missing"><strong>Nếu thiếu công thức này?</strong><p>' + esc(origin.ifMissing || "Ta mất đi công cụ để giải quyết vấn đề mà công thức này sinh ra để xử lý.") + "</p></div>" +
          "</article>" +
        "</div>" +
        (symbols.length ? '<div class="fo-anatomy">' +
          '<h3 class="fo-anatomy-title">' + anatomyIcon + "Giải mã ký hiệu trong công thức</h3>" +
          '<p class="fo-anatomy-sub">Chạm vào từng ký hiệu để xem nghĩa và vì sao không thể bỏ nó khỏi công thức.</p>' +
          '<div class="fo-chip-list" role="group" aria-label="Các ký hiệu trong công thức">' + chips + "</div>" +
          '<div class="fo-chip-detail" id="fo-detail-' + esc(item.panelId) + '" data-fo-detail="' + esc(item.panelId) + '" aria-live="polite"><p class="fo-chip-detail-placeholder">Chọn một ký hiệu ở trên để xem giải thích chi tiết.</p></div>' +
        "</div>" : "") +
      "</div>";
    }).join("");
    return '<section class="ml-section fo-section" id="section-formula-origin"' + top.attrs + ">" +
      sectionHead(top.num, "Nguồn gốc công thức", "Vì sao công thức này ra đời?", "Mỗi công thức là lời giải cho một vấn đề từng khiến nhiều thế hệ bế tắc. Chọn từng công thức để đi qua ba chặng: trước khi có công thức, bước ngoặt, và đột phá.") +
      '<div class="fo-shell">' +
        '<div class="fo-tabs" role="tablist" aria-label="Chọn công thức để xem nguồn gốc">' + tabs + "</div>" +
        panels +
      "</div>" +
    "</section>";
  }

  function realLifeMarkup(lesson, seq, ctx) {
    const top = beginSection(seq, "Ứng dụng đời sống");
    const apps = list(lesson.realLifeApplications).filter(function (item) {
      return item && typeof item === "object";
    });
    const fields = [];
    apps.forEach(function (app) {
      const field = String(app.field || "Đời sống").trim() || "Đời sống";
      if (fields.indexOf(field) === -1) {
        fields.push(field);
      }
    });
    let content = "";
    if (apps.length) {
      const filters = '<button class="rl-filter is-active" type="button" data-rl-filter="all" aria-pressed="true">Tất cả <span class="rl-filter-count">' + apps.length + "</span></button>" +
        fields.map(function (field) {
          const count = apps.filter(function (app) {
            return (String(app.field || "Đời sống").trim() || "Đời sống") === field;
          }).length;
          return '<button class="rl-filter" type="button" data-rl-filter="' + esc(field) + '" aria-pressed="false">' + esc(field) + ' <span class="rl-filter-count">' + count + "</span></button>";
        }).join("");
      const cards = apps.map(function (app, index) {
        const field = String(app.field || "Đời sống").trim() || "Đời sống";
        const tone = fields.indexOf(field) % 6;
        const key = safeId(app.id, "ung-dung-" + (index + 1)) + "-" + (index + 1);
        const exampleId = "rl-ex-" + key;
        const tags = list(app.tags).filter(function (tag) { return String(tag || "").trim(); });
        const chevron = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        return '<article class="rl-card" data-rl-card data-rl-field="' + esc(field) + '" data-tone="' + tone + '">' +
          '<div class="rl-card-top">' +
            '<span class="rl-icon-box" aria-hidden="true">' + iconMarkup(app.icon) + "</span>" +
            '<span class="rl-field-badge">' + esc(field) + "</span>" +
          "</div>" +
          '<h3 class="rl-title">' + esc(app.title || field) + "</h3>" +
          '<div class="rl-block"><p class="rl-label">Dùng để làm gì</p><p class="rl-text">' + esc(app.purpose || "") + "</p></div>" +
          '<div class="rl-block rl-block-connect"><p class="rl-label">Kiến thức bài học xuất hiện ở đâu</p><p class="rl-text">' + esc(app.howItConnects || "") + "</p></div>" +
          (app.concreteExample ? '<button class="rl-ex-toggle" type="button" data-rl-toggle="' + esc(exampleId) + '" aria-expanded="false" aria-controls="' + esc(exampleId) + '"><span class="rl-ex-toggle-text">Xem ví dụ thực tế</span>' + chevron + "</button>" +
            '<div class="rl-example" id="' + esc(exampleId) + '" hidden><strong>Ví dụ thực tế</strong>' + esc(app.concreteExample) + "</div>" : "") +
          (tags.length ? '<div class="rl-tags">' + tags.map(function (tag) { return '<span class="rl-tag">' + esc(tag) + "</span>"; }).join("") + "</div>" : "") +
        "</article>";
      }).join("");
      content = '<div class="rl-filters" role="group" aria-label="Lọc ứng dụng theo lĩnh vực">' + filters + "</div>" +
        '<div class="rl-grid" data-rl-grid>' + cards + "</div>";
    } else {
      const canEdit = Boolean(ctx && ctx.canEditLesson);
      content = '<div class="rl-empty">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3ZM3.5 12 12 16.5 20.5 12M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        "<h3>Bài học này chưa có ứng dụng thực tế nào</h3>" +
        "<p>Phần ứng dụng giúp người học thấy công thức đang làm việc ở đâu ngoài trang giấy. Nội dung sẽ xuất hiện ngay khi được cập nhật.</p>" +
        (canEdit ? '<div class="rl-empty-actions"><a class="btn btn-primary btn-sm" href="lesson-editor.html?lessonId=' + encodeURIComponent(lesson.id || "") + '">Mở trình soạn bài để thêm ứng dụng</a></div>' : "") +
      "</div>";
    }
    return '<section class="ml-section rl-section" id="section-real-life-apps"' + top.attrs + ">" +
      sectionHead(top.num, "Liên hệ ứng dụng ngoài Toán học &amp; Đời sống", "Toán học không dừng ở trang giấy — nó đang vận hành trong mọi thứ quanh bạn.", "Chọn lĩnh vực em quan tâm, xem kiến thức bài học xuất hiện ở đâu và mở ví dụ thực tế để thấy toán đang làm việc.") +
      content +
      '<div class="rl-footer"><p><strong>Biến kiến thức thành năng lực:</strong> chọn một bài tập ứng dụng để kiểm tra xem em đã thật sự hiểu bài chưa.</p>' +
        '<a class="btn btn-primary" id="rl-practice-link" href="practice.html?lessonId=' + encodeURIComponent(lesson.id || "") + '">Luyện bài tập ứng dụng</a></div>' +
    "</section>";
  }

  function lessonNavMarkup() {
    return '<nav class="ml-lesson-nav" aria-label="Chuyển bài học">' +
      '<a class="ml-nav-link ml-nav-prev" id="ml-prev" href="lesson-view.html"><span class="ml-nav-dir">← Bài trước</span><strong class="ml-nav-title" data-ml-nav-title>Bài trước</strong></a>' +
      '<a class="ml-nav-link ml-nav-next" id="ml-next" href="lesson-view.html"><span class="ml-nav-dir">Bài sau →</span><strong class="ml-nav-title" data-ml-nav-title>Bài sau</strong></a>' +
    "</nav>";
  }

  function conceptMarkup(lesson, seq) {
    const concept = lesson.concept || {};
    const defs = list(concept.definitions);
    const theorems = list(concept.theorems);
    const top = beginSection(seq, "Hiểu bản chất");
    return '<section class="ml-section" id="ml-concept"' + top.attrs + ">" +
      sectionHead(top.num, "Hiểu bản chất", "Định nghĩa và định lý nói điều gì bằng ngôn ngữ đời thường?", "Đọc chậm phần này một lần, rồi quay lại hình tương tác để đối chiếu.") +
      '<div class="ml-concept-grid">' +
        '<article class="ml-card ml-plain"><span class="ml-mini-label">Hiểu bằng lời</span><p>' + esc(concept.plain) + "</p></article>" +
        '<article class="ml-card ml-concept-formal"><span class="ml-mini-label">Phát biểu chặt chẽ</span><p>' + esc(concept.body) + "</p></article>" +
      "</div>" +
      (defs.length ? '<div class="ml-subblock"><h3 class="ml-subtitle">Khái niệm chìa khóa</h3><div class="ml-def-grid">' +
        defs.map(function (item) {
          return '<article class="ml-def-card"><h4>' + esc(item.term) + "</h4>" +
            '<p class="ml-def-statement">' + esc(item.statement) + "</p>" +
            (item.plain ? '<p class="ml-def-plain"><strong>Nói dễ hiểu:</strong> ' + esc(item.plain) + "</p>" : "") +
            "</article>";
        }).join("") + "</div></div>" : "") +
      (theorems.length ? '<div class="ml-subblock"><h3 class="ml-subtitle">Định lý cần nhớ</h3><div class="ml-theorem-list">' +
        theorems.map(function (item) {
          return '<article class="ml-theorem"><h4>' + esc(item.name) + "</h4>" +
            '<p class="ml-theorem-statement">' + esc(item.statement) + "</p>" +
            (item.intuition ? '<p class="ml-theorem-intuition"><strong>Trực giác:</strong> ' + esc(item.intuition) + "</p>" : "") +
            "</article>";
        }).join("") + "</div></div>" : "") +
    "</section>";
  }

  function examplesMarkup(lesson, seq) {
    const examples = list(lesson.examples);
    const top = beginSection(seq, "Ví dụ mẫu");
    return '<section class="ml-section" id="ml-examples"' + top.attrs + ">" +
      sectionHead(top.num, "Ví dụ mẫu", "Làm chậm từng bước để thấy vì sao làm như vậy", "Mỗi ví dụ đi từ đề bài đến lời giải chi tiết và bài học rút ra.") +
      '<div class="ml-example-list">' +
        examples.map(function (example, index) {
          const steps = list(example.steps);
          return '<details class="ml-example"' + (index === 0 ? " open" : "") + ">" +
            '<summary><span class="ml-example-index">Ví dụ ' + (index + 1) + "</span>" +
            '<span class="ml-example-title">' + esc(example.title) + "</span></summary>" +
            '<div class="ml-example-body">' +
              '<p class="ml-example-problem"><strong>Đề bài:</strong> ' + esc(example.problem) + "</p>" +
              '<ol class="ml-example-steps">' + steps.map(function (step) {
                return "<li><strong>" + esc(step.text) + "</strong>" +
                  (step.formula ? '<p class="ml-formula">' + esc(step.formula) + "</p>" : "") +
                  (step.note ? '<p class="ml-note">' + esc(step.note) + "</p>" : "") + "</li>";
              }).join("") + "</ol>" +
               '<p class="ml-answer"><strong>Kết quả:</strong> ' + esc(example.displayAnswer || example.answer) + "</p>" +
              (example.takeaway ? '<p class="ml-takeaway"><strong>Rút ra:</strong> ' + esc(example.takeaway) + "</p>" : "") +
            "</div></details>";
        }).join("") +
      "</div>" +
    "</section>";
  }

  function pitfallsMarkup(lesson, seq) {
    const pitfalls = list(lesson.pitfalls);
    if (!pitfalls.length) {
      return "";
    }
    const top = beginSection(seq, "Bẫy cần tránh");
    return '<section class="ml-section" id="ml-pitfalls"' + top.attrs + ">" +
      sectionHead(top.num, "Bẫy cần tránh", "Những hiểu nhầm sinh viên hay mắc", "Đọc kỹ phản ví dụ, rồi lưu bẫy vào Sổ tay lỗi sai để ôn lại khi luyện tập.") +
      '<div class="ml-pitfall-list">' +
        pitfalls.map(function (pitfall, index) {
          return '<article class="ml-pitfall" data-ml-pitfall="' + index + '">' +
            '<div class="ml-pitfall-head"><span class="ml-pitfall-icon" aria-hidden="true">!</span>' +
            '<p><span class="ml-pitfall-label">Ngộ nhận</span>' + esc(pitfall.myth) + "</p></div>" +
            '<div class="ml-pitfall-body">' +
              '<p><strong>Vì sao sai:</strong> ' + esc(pitfall.whyWrong) + "</p>" +
              (pitfall.counterExample ? '<p><strong>Phản ví dụ:</strong> ' + esc(pitfall.counterExample) + "</p>" : "") +
              '<p class="ml-pitfall-fix"><strong>Cách làm đúng:</strong> ' + esc(pitfall.fix || pitfall.correctWay) + "</p>" +
            "</div>" +
            '<button class="btn btn-outline btn-sm ml-pitfall-save" type="button" data-ml-save-pitfall="' + index + '">Lưu vào Sổ tay lỗi sai</button>' +
          "</article>";
        }).join("") +
      "</div>" +
    "</section>";
  }

  function exerciseMarkup(exercise, index) {
    const type = exercise.type || "mcq";
    const kindLabel = type === "mcq" ? "Trắc nghiệm" : (type === "input" ? "Điền đáp số" : "Tự luận từng bước");
    const level = exercise.level || "Trung bình";
    const hints = list(exercise.hints);
    let body = "";
    if (type === "mcq") {
      const options = list(exercise.options);
      body = '<div class="ml-options" role="group" aria-label="Các đáp án câu ' + (index + 1) + '">' +
        options.map(function (option, optionIndex) {
          return '<button class="ml-option" type="button" data-ml-option="' + optionIndex + '" aria-pressed="false">' +
            '<span class="ml-option-letter">' + (LETTERS[optionIndex] || optionIndex + 1) + "</span>" +
            '<span class="ml-option-text">' + esc(option) + "</span>" +
            '<span class="ml-option-mark" aria-hidden="true"></span></button>';
        }).join("") + "</div>";
    } else if (type === "input") {
      body = '<div class="ml-input-row">' +
        '<input class="input ml-ex-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="Nhập đáp số…" aria-label="Đáp số câu ' + (index + 1) + '" data-ml-input="' + index + '">' +
        (exercise.unit ? '<span class="ml-unit">' + esc(exercise.unit) + "</span>" : "") +
        '<button class="btn btn-primary btn-sm" type="button" data-ml-check="' + index + '">Kiểm tra</button>' +
      "</div>" +
      '<p class="ml-input-tip">Nhập số thập phân bằng dấu phẩy hoặc dấu chấm; có thể nhập phân số như 1/2.</p>';
    } else {
      const steps = list(exercise.steps);
      body = '<div class="ml-reason ml-ex-steps">' +
        '<p class="ml-input-tip">Tự làm ra giấy trước, rồi bấm xem từng bước để đối chiếu cách trình bày.</p>' +
        '<ol class="ml-reason-list">' + steps.map(function (step, stepIndex) {
          return '<li class="ml-reason-step" data-ml-ex-step-item="' + stepIndex + '"' + (stepIndex > 0 ? " hidden" : "") + ">" +
            '<span class="ml-reason-num">' + (stepIndex + 1) + "</span>" +
            '<div class="ml-reason-body"><strong>' + esc(step.title) + "</strong>" +
            (step.formula ? '<p class="ml-formula">' + esc(step.formula) + "</p>" : "") +
            (step.note ? '<p class="ml-note">' + esc(step.note) + "</p>" : "") +
            "</div></li>";
        }).join("") + "</ol>" +
        '<div class="ml-reason-actions">' +
          '<button class="btn btn-outline btn-sm" type="button" data-ml-ex-step-next="' + index + '">Xem bước tiếp theo →</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-ml-ex-step-all="' + index + '">Hiện tất cả</button>' +
          '<span class="ml-reason-progress" data-ml-ex-step-progress="' + index + '"></span>' +
        "</div>" +
        (exercise.answer ? '<div class="ml-ex-answer" data-ml-ex-answer hidden><strong>Đáp án tham khảo:</strong> ' + esc(exercise.displayAnswer || exercise.answer) + "</div>" : "") +
      "</div>";
    }
    return '<article class="ml-exercise" data-ml-ex="' + index + '" data-type="' + esc(type) + '">' +
      '<header class="ml-ex-head"><div class="ml-ex-id"><span class="ml-ex-num">Bài ' + (index + 1) + "</span>" +
      '<span class="ml-ex-kind">' + kindLabel + "</span></div>" +
      '<div class="ml-ex-tags"><span class="badge ' + (LEVEL_TONE[level] || "badge-muted") + '">' + esc(level) + "</span>" +
      (exercise.context ? '<span class="ml-ex-context">' + esc(exercise.context) + "</span>" : "") +
      '<span class="ml-ex-state" data-ml-ex-state>Chưa làm</span></div></header>' +
      '<p class="ml-ex-prompt">' + esc(exercise.prompt) + "</p>" +
      (exercise.formula ? '<p class="ml-ex-formula">' + esc(exercise.formula) + "</p>" : "") +
      body +
      '<div class="ml-ex-feedback" data-ml-ex-feedback role="status" hidden></div>' +
      (hints.length ? '<div class="ml-ex-hints" data-ml-ex-hints hidden></div>' : "") +
      '<div class="ml-ex-tools">' +
        (hints.length ? '<button class="btn btn-ghost btn-sm" type="button" data-ml-hint="' + index + '">Gợi ý (0/' + hints.length + ")</button>" : "") +
        (exercise.solution ? '<button class="btn btn-ghost btn-sm" type="button" data-ml-solution="' + index + '" aria-expanded="false">Xem lời giải</button>' : "") +
      "</div>" +
      (exercise.solution ? '<div class="ml-ex-solution" data-ml-ex-solution hidden><strong>Lời giải:</strong> ' + esc(exercise.solution) + "</div>" : "") +
    "</article>";
  }

  function exercisesMarkup(lesson, seq) {
    const exercises = list(lesson.exercises);
    const top = beginSection(seq, "Bài tập luyện tập");
    return '<section class="ml-section" id="ml-luyen-tap"' + top.attrs + ">" +
      sectionHead(top.num, "Bài tập luyện tập", "Vận dụng ngay những gì vừa hiểu", "Làm từng bài, dùng gợi ý khi bí và đọc lời giải để so sánh cách trình bày.") +
      '<div class="ml-ex-progress-row"><span class="ml-ex-progress" id="ml-ex-progress">Hoàn thành 0/' + exercises.length + " bài</span>" +
      '<span class="ml-ex-progress-note">Có thể làm lại nhiều lần · đáp án được kiểm tra ngay trên trang</span></div>' +
      '<div class="ml-ex-list">' + exercises.map(exerciseMarkup).join("") + "</div>" +
    "</section>";
  }

  function summaryMarkup(lesson, seq) {
    const summary = lesson.summary || {};
    const points = list(summary.points);
    const formulas = list(summary.formulas);
    const top = beginSection(seq, "Tóm tắt & ghi nhớ");
    return '<section class="ml-section" id="ml-summary"' + top.attrs + ">" +
      sectionHead(top.num, "Tóm tắt & ghi nhớ", "Mang theo bốn điều này là đủ để làm bài", "Gấp trang lại, thử nhắc lại từng ý bằng lời của bạn.") +
      '<div class="ml-summary-grid">' +
        '<article class="ml-card ml-summary-points"><span class="ml-mini-label">Điều cốt lõi</span><ul>' +
          points.map(function (point) { return "<li>" + esc(point) + "</li>"; }).join("") + "</ul></article>" +
        '<article class="ml-card ml-summary-formulas"><span class="ml-mini-label">Công thức cần nhớ</span><ul>' +
          formulas.map(function (item) {
            return '<li><strong>' + esc(item.name) + '</strong><p class="ml-formula">' + esc(item.formula) + "</p>" +
              (item.note ? '<p class="ml-note">' + esc(item.note) + "</p>" : "") + "</li>";
          }).join("") + "</ul></article>" +
      "</div>" +
      (summary.next ? '<p class="ml-next"><strong>Bước tiếp theo:</strong> ' + esc(summary.next) + "</p>" : "") +
      '<div class="ml-summary-actions"><button class="btn btn-primary ml-mark-btn" type="button" data-ml-mark aria-pressed="false">Đánh dấu đã hiểu bản chất</button>' +
      '<a class="btn btn-outline" href="#ml-luyen-tap">Làm lại bài tập</a>' +
      '<a class="btn btn-ghost" href="lesson-view.html">Về lộ trình học phần</a></div>' +
    "</section>";
  }

  function mount(ctx) {
    const container = ctx.container;
    if (!container) {
      return null;
    }
    const lesson = ctx.lesson || {};
    const chapter = ctx.chapter || {};
    const visuals = list(lesson.visuals);
    const exercises = list(lesson.exercises);
    const instances = [];
    const stepsState = {};
    const flashState = {};
    const exState = exercises.map(function (exercise) {
      return {
        solved: false,
        correct: false,
        done: false,
        selected: null,
        attempts: 0,
        input: "",
        feedback: "",
        feedbackTone: "",
        hintShown: 0,
        solutionOpen: false,
        stepsShown: exercise.type === "steps" ? 1 : 0
      };
    });
    let exEls = [];
    let destroyed = false;

    visuals.forEach(function (viz, index) {
      if (viz.type === "steps") {
        stepsState[index] = { shown: 1 };
      }
      if (viz.type === "flashcard") {
        flashState[index] = { index: 0, flipped: false };
      }
    });

    const seq = { n: 0 };
    container.innerHTML = heroMarkup(ctx, lesson, chapter, seq) +
      hookMarkup(lesson, seq) +
      visualsMarkup(lesson, seq) +
      formulaOriginMarkup(lesson, seq) +
      conceptMarkup(lesson, seq) +
      examplesMarkup(lesson, seq) +
      pitfallsMarkup(lesson, seq) +
      exercisesMarkup(lesson, seq) +
      summaryMarkup(lesson, seq) +
      realLifeMarkup(lesson, seq, ctx) +
      lessonNavMarkup();
    container.hidden = false;
    if (window.renderMath) window.renderMath(container);
    exEls = Array.prototype.slice.call(container.querySelectorAll(".ml-exercise"));

    function readNotebook() {
      const raw = CLStore.read(ctx.notebookKey(), []);
      return Array.isArray(raw) ? raw.filter(function (entry) {
        return entry && typeof entry === "object";
      }) : [];
    }

    function showVizError(errorEl, message) {
      if (!errorEl) {
        return;
      }
      errorEl.textContent = message || "Không vẽ được hình tương tác này.";
      errorEl.hidden = false;
    }

    function mountVisuals() {
      const canvases = Array.prototype.slice.call(container.querySelectorAll("[data-ml-viz]"));
      canvases.forEach(function (canvas) {
        const index = Number(canvas.getAttribute("data-ml-viz"));
        const viz = visuals[index];
        const errorEl = container.querySelector('[data-ml-viz-error="' + index + '"]');
        if (!viz || !viz.config) {
          showVizError(errorEl, "Hình này chưa có cấu hình hiển thị.");
          return;
        }
        try {
          let instance = null;
          const options = Object.assign({}, viz.config, {
            mathReadout: lesson.courseId === "c2",
            onError: function (message) {
              showVizError(errorEl, message);
            }
          });
          if (viz.type === "graph2d" || viz.type === "simulation") {
            if (!window.CLViz2D) {
              throw new Error("Thiếu bộ vẽ đồ thị 2D (js/viz/graph2d.js).");
            }
            instance = window.CLViz2D.create(canvas, options);
          } else if (viz.type === "graph3d") {
            if (!window.CLViz3D) {
              throw new Error("Thiếu bộ vẽ không gian 3D (js/viz/graph3d.js).");
            }
            instance = window.CLViz3D.create(canvas, options);
          }
          if (!instance) {
            throw new Error("Không khởi tạo được hình tương tác.");
          }
          instances.push(instance);
        } catch (error) {
          showVizError(errorEl, error && error.message ? error.message : "Không vẽ được hình tương tác này.");
        }
      });
    }

    const foItems = formulaItems(lesson);

    function selectFormulaTab(id) {
      if (!id) {
        return;
      }
      Array.prototype.slice.call(container.querySelectorAll("[data-fo-tab]")).forEach(function (button) {
        const on = button.getAttribute("data-fo-tab") === id;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-selected", on ? "true" : "false");
        button.setAttribute("tabindex", on ? "0" : "-1");
      });
      Array.prototype.slice.call(container.querySelectorAll("[data-fo-panel]")).forEach(function (panel) {
        panel.hidden = panel.id !== id;
        if (panel.id === id && window.renderMath) window.renderMath(panel);
      });
      try {
        document.dispatchEvent(new CustomEvent("cl:formula-tab", { detail: { id: id } }));
      } catch (error) {
        return;
      }
    }

    function selectSymbolChip(chip) {
      const panel = chip.closest("[data-fo-panel]");
      if (!panel) {
        return;
      }
      const panelId = panel.id;
      const item = foItems.find(function (entry) {
        return entry.panelId === panelId;
      });
      if (!item) {
        return;
      }
      const index = Number(chip.getAttribute("data-fo-chip-index"));
      const symbols = list(item.origin.symbolAnatomy);
      const symbol = symbols[index];
      if (!symbol) {
        return;
      }
      const chips = Array.prototype.slice.call(panel.querySelectorAll("[data-fo-chip]"));
      const alreadyActive = chip.getAttribute("aria-pressed") === "true";
      chips.forEach(function (button) {
        const on = alreadyActive ? false : button === chip;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const detail = panel.querySelector("[data-fo-detail]");
      if (!detail) {
        return;
      }
      if (alreadyActive) {
        detail.innerHTML = '<p class="fo-chip-detail-placeholder">Chọn một ký hiệu ở trên để xem giải thích chi tiết.</p>';
        return;
      }
      detail.innerHTML =
        '<div class="fo-chip-detail-head"><span class="fo-chip-detail-glyph">' + esc(symbol.symbol || "") + "</span>" +
        "<strong>" + esc(symbol.name || "Ký hiệu") + "</strong></div>" +
        "<p>" + esc(symbol.meaning || "") + "</p>" +
        (symbol.whyNeeded ? '<p class="fo-chip-why"><strong>Vì sao không thể bỏ:</strong> ' + esc(symbol.whyNeeded) + "</p>" : "");
    }

    function applyRealLifeFilter(field) {
      const value = field || "all";
      Array.prototype.slice.call(container.querySelectorAll("[data-rl-filter]")).forEach(function (button) {
        const on = button.getAttribute("data-rl-filter") === value;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      Array.prototype.slice.call(container.querySelectorAll("[data-rl-card]")).forEach(function (card) {
        card.hidden = value !== "all" && card.getAttribute("data-rl-field") !== value;
      });
    }

    function toggleRealLifeExample(button) {
      const targetId = button.getAttribute("data-rl-toggle");
      const panel = targetId ? container.querySelector("#" + targetId) : null;
      if (!panel) {
        return;
      }
      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      button.setAttribute("aria-expanded", willOpen ? "true" : "false");
      const label = button.querySelector(".rl-ex-toggle-text");
      if (label) {
        label.textContent = willOpen ? "Thu gọn ví dụ" : "Xem ví dụ thực tế";
      }
    }

    function updateMark() {
      const learned = Boolean(ctx.getLearned());
      Array.prototype.slice.call(container.querySelectorAll("[data-ml-mark]")).forEach(function (button) {
        button.classList.toggle("is-learned", learned);
        button.setAttribute("aria-pressed", learned ? "true" : "false");
        button.textContent = learned ? "✓ Đã hiểu bản chất" : "Đánh dấu đã hiểu bản chất";
      });
    }

    function updateSteps(index) {
      const viz = visuals[index];
      const state = stepsState[index];
      const root = container.querySelector('[data-ml-reason="' + index + '"]');
      if (!viz || !state || !root) {
        return;
      }
      const steps = list(viz.config && viz.config.steps);
      const items = Array.prototype.slice.call(root.querySelectorAll("[data-ml-step-item]"));
      items.forEach(function (item, itemIndex) {
        item.hidden = itemIndex >= state.shown;
        item.classList.toggle("is-revealed", itemIndex < state.shown);
      });
      const next = root.querySelector("[data-ml-step-next]");
      const all = root.querySelector("[data-ml-step-all]");
      const progress = root.querySelector("[data-ml-step-progress]");
      const done = state.shown >= steps.length;
      if (next) {
        next.disabled = done;
        next.textContent = done ? "Đã xem hết các bước" : "Bước tiếp theo →";
      }
      if (all) {
        all.disabled = done;
      }
      if (progress) {
        progress.textContent = "Đã xem " + state.shown + "/" + steps.length + " bước";
      }
      if (window.renderMath) window.renderMath(root);
    }

    function updateFlashcard(index, focusFlip) {
      const viz = visuals[index];
      const state = flashState[index];
      const root = container.querySelector('[data-ml-flash="' + index + '"]');
      if (!viz || !state || !root) {
        return;
      }
      const cards = list(viz.config && viz.config.cards);
      const stage = root.querySelector("[data-ml-flash-stage]");
      const progress = root.querySelector("[data-ml-flash-progress]");
      const prev = root.querySelector("[data-ml-flash-prev]");
      const next = root.querySelector("[data-ml-flash-next]");
      if (!cards.length) {
        if (stage) {
          stage.innerHTML = "";
        }
        return;
      }
      if (state.index < 0) {
        state.index = cards.length - 1;
      }
      if (state.index >= cards.length) {
        state.index = 0;
      }
      const card = cards[state.index] || {};
      if (stage) {
        stage.innerHTML = '<button class="ml-flash-card' + (state.flipped ? " is-flipped" : "") + '" type="button" data-ml-flash-flip="' + index + '" aria-label="Lật thẻ ghi nhớ">' +
          '<span class="ml-flash-face ml-flash-front"><span class="ml-flash-tag">Câu hỏi</span><strong>' + esc(card.front) + '</strong><span class="ml-flash-cue">Nhấn để xem đáp án</span></span>' +
          '<span class="ml-flash-face ml-flash-back"><span class="ml-flash-tag">Đáp án</span><strong>' + esc(card.back) + "</strong>" +
          (card.example ? '<span class="ml-flash-example">' + esc(card.example) + "</span>" : "") +
          '<span class="ml-flash-cue">Nhấn để quay lại câu hỏi</span></span></button>';
        if (window.renderMath) window.renderMath(stage);
      }
      if (progress) {
        progress.textContent = "Thẻ " + (state.index + 1) + "/" + cards.length + (state.flipped ? " · đã lật" : " · chưa lật");
      }
      if (prev) {
        prev.disabled = state.index === 0;
      }
      if (next) {
        next.disabled = state.index === cards.length - 1;
      }
      if (focusFlip && stage) {
        const flip = stage.querySelector("[data-ml-flash-flip]");
        if (flip) {
          flip.focus();
        }
      }
    }

    function pitfallId(index) {
      return chapter.id + "-trap-" + index;
    }

    function updatePitfallButtons() {
      const saved = readNotebook();
      Array.prototype.slice.call(container.querySelectorAll("[data-ml-save-pitfall]")).forEach(function (button) {
        const index = Number(button.getAttribute("data-ml-save-pitfall"));
        const isSaved = saved.some(function (entry) {
          return entry.id === pitfallId(index);
        });
        button.classList.toggle("is-saved", isSaved);
        button.textContent = isSaved ? "✓ Đã lưu trong Sổ tay lỗi sai" : "Lưu vào Sổ tay lỗi sai";
      });
    }

    function togglePitfall(index) {
      const pitfall = list(lesson.pitfalls)[index];
      if (!pitfall) {
        return;
      }
      const id = pitfallId(index);
      const entries = readNotebook();
      const existing = entries.findIndex(function (entry) {
        return entry.id === id;
      });
      if (existing !== -1) {
        entries.splice(existing, 1);
        CLStore.write(ctx.notebookKey(), entries);
        ctx.toast("Đã xóa bẫy khỏi Sổ tay lỗi sai.", "info");
      } else {
        entries.push({
          id: id,
          source: "trap",
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          chapterOrder: chapter.order,
          courseId: chapter.courseId,
          courseTitle: ctx.courseTitle,
          myth: pitfall.myth || "",
          whyWrong: pitfall.whyWrong || "",
          counterExample: pitfall.counterExample || "",
          correctWay: pitfall.fix || pitfall.correctWay || "",
          savedAt: new Date().toISOString()
        });
        CLStore.write(ctx.notebookKey(), entries);
        ctx.toast("Đã lưu bẫy vào Sổ tay lỗi sai. Xem lại trong trang Luyện tập.", "success", 3600);
      }
      updatePitfallButtons();
    }

    function answersOf(exercise) {
      if (typeof exercise.answer === "number") {
        return exercise.answer;
      }
      if (typeof exercise.correctIndex === "number") {
        return exercise.correctIndex;
      }
      return Number(exercise.answer);
    }

    function doneCount() {
      return exState.filter(function (state, index) {
        return exercises[index].type === "steps" ? state.done : state.correct;
      }).length;
    }

    function questionDone(exercise, state) {
      return exercise.type === "steps" ? state.done : state.correct;
    }

    function updateProgress() {
      const label = container.querySelector("#ml-ex-progress");
      if (label) {
        label.textContent = "Hoàn thành " + doneCount() + "/" + exercises.length + " bài";
      }
    }

    function stateText(exercise, state) {
      if (exercise.type === "steps") {
        if (state.done) {
          return "Đã xem hết bước";
        }
        return state.stepsShown > 1 ? "Đang xem từng bước" : "Chưa làm";
      }
      if (state.correct) {
        return "Đúng";
      }
      return state.attempts > 0 ? "Chưa đúng" : "Chưa làm";
    }

    function updateExercise(index) {
      const exercise = exercises[index];
      const state = exState[index];
      const el = exEls[index];
      if (!exercise || !state || !el) {
        return;
      }
      const stateEl = el.querySelector("[data-ml-ex-state]");
      if (stateEl) {
        const done = questionDone(exercise, state);
        stateEl.textContent = stateText(exercise, state);
        stateEl.classList.toggle("is-ok", done);
        stateEl.classList.toggle("is-wrong", !done && state.attempts > 0);
      }
      if (exercise.type === "mcq") {
        const correctIndex = answersOf(exercise);
        Array.prototype.slice.call(el.querySelectorAll("[data-ml-option]")).forEach(function (button) {
          const optionIndex = Number(button.getAttribute("data-ml-option"));
          let className = "ml-option";
          if (state.correct) {
            if (optionIndex === correctIndex) {
              className += " is-correct";
            }
          } else if (state.selected === optionIndex) {
            className += " is-wrong";
          }
          button.className = className;
          button.disabled = state.correct;
          button.setAttribute("aria-pressed", state.selected === optionIndex ? "true" : "false");
        });
      }
      if (exercise.type === "input") {
        const input = el.querySelector(".ml-ex-input");
        if (input) {
          if (document.activeElement !== input || input.value !== state.input) {
            if (document.activeElement !== input) {
              input.value = state.input;
            }
          }
          input.disabled = state.correct;
        }
        const check = el.querySelector("[data-ml-check]");
        if (check) {
          check.disabled = state.correct;
          check.textContent = state.correct ? "Đã đúng" : "Kiểm tra";
        }
      }
      if (exercise.type === "steps") {
        const steps = list(exercise.steps);
        Array.prototype.slice.call(el.querySelectorAll("[data-ml-ex-step-item]")).forEach(function (item, stepIndex) {
          item.hidden = stepIndex >= state.stepsShown;
          item.classList.toggle("is-revealed", stepIndex < state.stepsShown);
        });
        const next = el.querySelector("[data-ml-ex-step-next]");
        const all = el.querySelector("[data-ml-ex-step-all]");
        const progress = el.querySelector("[data-ml-ex-step-progress]");
        const done = state.stepsShown >= steps.length;
        if (next) {
          next.disabled = done;
          next.textContent = done ? "Đã xem hết các bước" : "Xem bước tiếp theo →";
        }
        if (all) {
          all.disabled = done;
        }
        if (progress) {
          progress.textContent = "Đã xem " + state.stepsShown + "/" + steps.length + " bước";
        }
        const answer = el.querySelector("[data-ml-ex-answer]");
        if (answer) {
          answer.hidden = !state.done;
        }
      }
      const feedback = el.querySelector("[data-ml-ex-feedback]");
      if (feedback) {
        feedback.hidden = !state.feedback;
        feedback.textContent = state.feedback || "";
        feedback.className = "ml-ex-feedback" + (state.feedbackTone ? " is-" + state.feedbackTone : "");
      }
      const hintsBox = el.querySelector("[data-ml-ex-hints]");
      const hintButton = el.querySelector("[data-ml-hint]");
      const hints = list(exercise.hints);
      if (hintsBox) {
        const shown = hints.slice(0, state.hintShown);
        hintsBox.hidden = shown.length === 0;
        hintsBox.innerHTML = shown.map(function (hint, hintIndex) {
          return '<p><strong>Gợi ý ' + (hintIndex + 1) + ":</strong> " + esc(hint) + "</p>";
        }).join("");
      }
      if (hintButton) {
        hintButton.textContent = "Gợi ý (" + state.hintShown + "/" + hints.length + ")";
        hintButton.disabled = state.hintShown >= hints.length;
      }
      const solutionButton = el.querySelector("[data-ml-solution]");
      const solutionBox = el.querySelector("[data-ml-ex-solution]");
      if (solutionButton) {
        solutionButton.textContent = state.solutionOpen ? "Ẩn lời giải" : "Xem lời giải";
        solutionButton.setAttribute("aria-expanded", state.solutionOpen ? "true" : "false");
      }
      if (solutionBox) {
        solutionBox.hidden = !state.solutionOpen;
      }
      updateProgress();
    }

    function chooseOption(index, optionIndex) {
      const exercise = exercises[index];
      const state = exState[index];
      if (!exercise || !state || exercise.type !== "mcq" || state.correct) {
        return;
      }
      const correctIndex = answersOf(exercise);
      if (optionIndex === correctIndex) {
        state.selected = optionIndex;
        state.correct = true;
        state.solved = true;
        state.attempts += 1;
        state.feedback = "Chính xác! Đáp án đúng là " + (LETTERS[correctIndex] || correctIndex + 1) + ".";
        state.feedbackTone = "ok";
      } else {
        state.selected = optionIndex;
        state.attempts += 1;
        state.feedback = "Chưa đúng. Hãy thử lại, hoặc mở gợi ý để tìm hướng làm.";
        state.feedbackTone = "error";
      }
      updateExercise(index);
    }

    function checkInput(index) {
      const exercise = exercises[index];
      const state = exState[index];
      if (!exercise || !state || exercise.type !== "input" || state.correct) {
        return;
      }
      const input = exEls[index] ? exEls[index].querySelector(".ml-ex-input") : null;
      if (input) {
        state.input = input.value;
      }
      if (!state.input.trim()) {
        state.feedback = "Hãy nhập đáp số trước khi kiểm tra.";
        state.feedbackTone = "warn";
        updateExercise(index);
        return;
      }
      const parsed = parseNumeric(state.input);
      if (parsed === null) {
        state.feedback = "Chưa đọc được số từ nội dung bạn nhập. Hãy nhập số như 0,5 hoặc 1/2.";
        state.feedbackTone = "warn";
        updateExercise(index);
        return;
      }
      state.attempts += 1;
      const expected = Number(exercise.answer);
      const tolerance = Number(exercise.tolerance) > 0 ? Number(exercise.tolerance) : 0.001;
      const accepted = Number.isFinite(expected) ?
        Math.abs(parsed - expected) <= tolerance + 1e-9 :
        state.input.trim().toLowerCase() === String(exercise.answer || "").trim().toLowerCase();
      if (accepted) {
        state.correct = true;
        state.solved = true;
        state.feedback = "Chính xác! Đáp số đúng là " + exercise.answer + (exercise.unit ? " " + exercise.unit : "") + ".";
        state.feedbackTone = "ok";
      } else {
        state.feedback = "Chưa đúng. Hãy kiểm tra lại phép tính, hoặc mở gợi ý để tìm hướng làm.";
        state.feedbackTone = "error";
      }
      updateExercise(index);
    }

    function revealExStep(index, all) {
      const exercise = exercises[index];
      const state = exState[index];
      if (!exercise || !state || exercise.type !== "steps") {
        return;
      }
      const total = list(exercise.steps).length;
      if (!all) {
        state.stepsShown = Math.min(total, state.stepsShown + 1);
      } else {
        state.stepsShown = total;
      }
      if (state.stepsShown >= total) {
        state.done = true;
        state.feedback = "Bạn đã xem hết các bước. Hãy tự trình bày lại một lần mà không nhìn đáp án.";
        state.feedbackTone = "ok";
      }
      updateExercise(index);
    }

    function handleClick(event) {
      const target = event.target;
      if (!target || typeof target.closest !== "function") {
        return;
      }
      const mark = target.closest("[data-ml-mark]");
      if (mark) {
        ctx.toggleLearned();
        return;
      }
      const flip = target.closest("[data-ml-flash-flip]");
      if (flip) {
        const index = Number(flip.getAttribute("data-ml-flash-flip"));
        if (flashState[index]) {
          flashState[index].flipped = !flashState[index].flipped;
          updateFlashcard(index, true);
        }
        return;
      }
      const flashPrev = target.closest("[data-ml-flash-prev]");
      if (flashPrev) {
        const index = Number(flashPrev.getAttribute("data-ml-flash-prev"));
        if (flashState[index]) {
          flashState[index].index -= 1;
          flashState[index].flipped = false;
          updateFlashcard(index, true);
        }
        return;
      }
      const flashNext = target.closest("[data-ml-flash-next]");
      if (flashNext) {
        const index = Number(flashNext.getAttribute("data-ml-flash-next"));
        if (flashState[index]) {
          flashState[index].index += 1;
          flashState[index].flipped = false;
          updateFlashcard(index, true);
        }
        return;
      }
      const stepNext = target.closest("[data-ml-step-next]");
      if (stepNext) {
        const index = Number(stepNext.getAttribute("data-ml-step-next"));
        const viz = visuals[index];
        if (viz && stepsState[index]) {
          const total = list(viz.config && viz.config.steps).length;
          stepsState[index].shown = Math.min(total, stepsState[index].shown + 1);
          updateSteps(index);
        }
        return;
      }
      const stepAll = target.closest("[data-ml-step-all]");
      if (stepAll) {
        const index = Number(stepAll.getAttribute("data-ml-step-all"));
        const viz = visuals[index];
        if (viz && stepsState[index]) {
          stepsState[index].shown = list(viz.config && viz.config.steps).length;
          updateSteps(index);
        }
        return;
      }
      const savePitfall = target.closest("[data-ml-save-pitfall]");
      if (savePitfall) {
        togglePitfall(Number(savePitfall.getAttribute("data-ml-save-pitfall")));
        return;
      }
      const foTab = target.closest("[data-fo-tab]");
      if (foTab && container.contains(foTab)) {
        selectFormulaTab(foTab.getAttribute("data-fo-tab"));
        return;
      }
      const foChip = target.closest("[data-fo-chip]");
      if (foChip && container.contains(foChip)) {
        selectSymbolChip(foChip);
        return;
      }
      const rlFilter = target.closest("[data-rl-filter]");
      if (rlFilter && container.contains(rlFilter)) {
        applyRealLifeFilter(rlFilter.getAttribute("data-rl-filter"));
        return;
      }
      const rlToggle = target.closest("[data-rl-toggle]");
      if (rlToggle && container.contains(rlToggle)) {
        toggleRealLifeExample(rlToggle);
        return;
      }
      const exerciseEl = target.closest(".ml-exercise");
      if (!exerciseEl) {
        return;
      }
      const index = Number(exerciseEl.getAttribute("data-ml-ex"));
      const state = exState[index];
      const exercise = exercises[index];
      if (!exercise || !state) {
        return;
      }
      const option = target.closest("[data-ml-option]");
      if (option) {
        chooseOption(index, Number(option.getAttribute("data-ml-option")));
        return;
      }
      const check = target.closest("[data-ml-check]");
      if (check) {
        checkInput(index);
        return;
      }
      const exStepNext = target.closest("[data-ml-ex-step-next]");
      if (exStepNext) {
        revealExStep(index, false);
        return;
      }
      const exStepAll = target.closest("[data-ml-ex-step-all]");
      if (exStepAll) {
        revealExStep(index, true);
        return;
      }
      const hint = target.closest("[data-ml-hint]");
      if (hint) {
        const total = list(exercise.hints).length;
        state.hintShown = Math.min(total, state.hintShown + 1);
        updateExercise(index);
        return;
      }
      const solution = target.closest("[data-ml-solution]");
      if (solution) {
        state.solutionOpen = !state.solutionOpen;
        updateExercise(index);
      }
    }

    function handleInput(event) {
      const target = event.target;
      if (!target || typeof target.matches !== "function" || !target.matches(".ml-ex-input")) {
        return;
      }
      const exerciseEl = target.closest(".ml-exercise");
      if (!exerciseEl) {
        return;
      }
      const index = Number(exerciseEl.getAttribute("data-ml-ex"));
      if (exState[index]) {
        exState[index].input = target.value;
      }
    }

    function handleKeydown(event) {
      const target = event.target;
      if (target && typeof target.closest === "function") {
        const tab = target.closest("[data-fo-tab]");
        if (tab && (event.key === "ArrowRight" || event.key === "ArrowLeft" || event.key === "Home" || event.key === "End")) {
          const tabs = Array.prototype.slice.call(container.querySelectorAll("[data-fo-tab]"));
          const current = tabs.indexOf(tab);
          if (current !== -1 && tabs.length > 1) {
            event.preventDefault();
            let next = current;
            if (event.key === "ArrowRight") {
              next = (current + 1) % tabs.length;
            } else if (event.key === "ArrowLeft") {
              next = (current - 1 + tabs.length) % tabs.length;
            } else if (event.key === "Home") {
              next = 0;
            } else if (event.key === "End") {
              next = tabs.length - 1;
            }
            selectFormulaTab(tabs[next].getAttribute("data-fo-tab"));
            tabs[next].focus();
          }
          return;
        }
      }
      if (event.key !== "Enter" || !target || typeof target.matches !== "function" || !target.matches(".ml-ex-input")) {
        return;
      }
      const exerciseEl = target.closest(".ml-exercise");
      if (!exerciseEl) {
        return;
      }
      event.preventDefault();
      checkInput(Number(exerciseEl.getAttribute("data-ml-ex")));
    }

    container.addEventListener("click", handleClick);
    container.addEventListener("input", handleInput);
    container.addEventListener("keydown", handleKeydown);

    mountVisuals();
    Object.keys(stepsState).forEach(function (key) {
      updateSteps(Number(key));
    });
    Object.keys(flashState).forEach(function (key) {
      updateFlashcard(Number(key), false);
    });
    updatePitfallButtons();
    updateMark();
    exState.forEach(function (state, index) {
      if (exercises[index].type === "steps") {
        updateExercise(index);
      }
    });
    updateProgress();

    return {
      updateLearned: updateMark,
      destroy: function () {
        if (destroyed) {
          return;
        }
        destroyed = true;
        container.removeEventListener("click", handleClick);
        container.removeEventListener("input", handleInput);
        container.removeEventListener("keydown", handleKeydown);
        instances.forEach(function (instance) {
          try {
            if (instance && typeof instance.destroy === "function") {
              instance.destroy();
            }
          } catch (error) {
            return;
          }
        });
        instances.length = 0;
        container.innerHTML = "";
        container.hidden = true;
      }
    };
  }

  return { mount: mount };
})();
