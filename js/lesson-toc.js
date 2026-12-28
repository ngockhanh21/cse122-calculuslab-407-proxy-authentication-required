window.CLLessonTOC = (function () {
  "use strict";

  const COLLAPSE_KEY = "lesson-toc-collapsed";
  const SVG_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h10M4 12h10M4 18h10M18 8l3 3-3 3" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CLOSE_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const CHEVRON_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_LIST = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>';

  let pageContext = {
    lessonTitle: "Bài học",
    chapterLabel: "Mục lục bài giảng",
    lessonId: "",
    practiceHref: "",
    nav: {}
  };
  let state = null;
  let lastOptions = null;
  let rafPending = false;

  function escapeHtml(value) {
    if (window.CLUI && typeof window.CLUI.escapeHtml === "function") {
      return window.CLUI.escapeHtml(value);
    }
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function readCollapsed() {
    try {
      return window.localStorage.getItem("calculuslab:" + COLLAPSE_KEY) === "1";
    } catch (error) {
      return false;
    }
  }

  function writeCollapsed(value) {
    try {
      window.localStorage.setItem("calculuslab:" + COLLAPSE_KEY, value ? "1" : "0");
    } catch (error) {
      return;
    }
  }

  function isElementVisible(el) {
    if (!el || el.hidden) {
      return false;
    }
    const view = el.ownerDocument && el.ownerDocument.defaultView ? el.ownerDocument.defaultView : window;
    const style = view.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function scrollBehavior() {
    return prefersReducedMotion() ? "auto" : "smooth";
  }

  function safeScrollTo(top, behavior) {
    try {
      window.scrollTo({ top: top, behavior: behavior || "auto" });
    } catch (error) {
      window.scrollTo(0, top);
    }
  }

  function getOffsetTop() {
    let header = 68;
    try {
      const value = window.getComputedStyle(document.documentElement).getPropertyValue("--header-height");
      const parsed = parseFloat(value);
      if (Number.isFinite(parsed) && parsed > 0) {
        header = parsed;
      }
    } catch (error) {
      header = 68;
    }
    return header + 24;
  }

  function viewportInfo() {
    if (state && state.scrollEl) {
      const rect = state.scrollEl.getBoundingClientRect();
      return {
        top: rect.top,
        bottom: rect.bottom,
        height: Math.max(1, rect.height),
        anchor: rect.top + rect.height * 0.3
      };
    }
    return {
      top: 0,
      bottom: window.innerHeight,
      height: Math.max(1, window.innerHeight),
      anchor: window.innerHeight * 0.3
    };
  }

  function disconnectState() {
    if (!state) {
      return;
    }
    if (state.observer) {
      try {
        state.observer.disconnect();
      } catch (error) {
        return;
      }
    }
    if (state.scrollTarget && state.onScroll) {
      state.scrollTarget.removeEventListener("scroll", state.onScroll);
    }
    if (state.resizeHandler) {
      window.removeEventListener("resize", state.resizeHandler);
    }
    if (state.hashHandler) {
      window.removeEventListener("hashchange", state.hashHandler);
    }
    if (state.root && state.root.classList) {
      state.root.classList.remove("is-toc-collapsed");
    }
    closeDrawer(false, true);
    state = null;
  }

  function collectSections(scope) {
    const seen = {};
    return Array.prototype.slice.call(scope.querySelectorAll("section[data-toc-title]"))
      .filter(function (el, index) {
        if (!isElementVisible(el)) {
          return false;
        }
        const title = String(el.getAttribute("data-toc-title") || "").trim();
        if (!title) {
          return false;
        }
        if (!el.id) {
          el.id = "toc-section-" + (index + 1);
        }
        if (seen[el.id]) {
          return false;
        }
        seen[el.id] = true;
        return true;
      })
      .map(function (el, index) {
        const order = Number(el.getAttribute("data-toc-order"));
        return {
          el: el,
          id: el.id,
          title: String(el.getAttribute("data-toc-title") || "").trim(),
          order: Number.isFinite(order) && order > 0 ? order : index + 1,
          subs: []
        };
      })
      .sort(function (a, b) {
        return a.order - b.order;
      })
      .map(function (section, index) {
        if (section.id === "section-formula-origin" || section.el.querySelector("[data-fo-tab]")) {
          section.subs = Array.prototype.slice.call(section.el.querySelectorAll("[data-fo-tab]")).map(function (tab, tabIndex) {
            const target = tab.getAttribute("data-fo-tab") || tab.getAttribute("aria-controls") || "";
            const label = tab.getAttribute("data-fo-label") || (tab.querySelector(".fo-tab-label") ? tab.querySelector(".fo-tab-label").textContent : tab.textContent);
            return {
              id: target,
              label: String(label || ("Công thức " + (tabIndex + 1))).trim(),
              index: tabIndex
            };
          }).filter(function (sub) {
            return Boolean(sub.id);
          });
        }
        section.index = index;
        return section;
      });
  }

  function navDefaults() {
    const nav = pageContext.nav || {};
    return nav;
  }

  function footerMarkup(nav) {
    const hasPrev = Boolean(nav && nav.prev && nav.prev.href);
    const hasNext = Boolean(nav && nav.next && nav.next.href);
    const prevTitle = hasPrev ? (nav.prev.title || "Bài trước") : "Không có bài trước";
    const nextTitle = hasNext ? (nav.next.title || "Bài sau") : "Không có bài sau";
    const isEnd = hasNext && nav.next.end === true;
    const nextLabel = hasNext ? (isEnd ? "Hoàn tất →" : "Bài sau →") : "Không có bài sau";
    const practice = (nav && nav.practiceHref) || pageContext.practiceHref || (pageContext.lessonId ? "practice.html?lessonId=" + encodeURIComponent(pageContext.lessonId) : "practice.html");
    return '<div class="lesson-toc-footer">' +
      '<a class="lesson-toc-top" href="#" data-toc-top>↑ Lên đầu trang</a>' +
      '<div class="lesson-toc-quick">' +
        '<a href="' + escapeHtml(hasPrev ? nav.prev.href : "#") + '" data-toc-nav="prev"' + (hasPrev ? "" : ' aria-disabled="true"') + ' title="' + escapeHtml(prevTitle) + '">← Bài trước</a>' +
        '<a href="' + escapeHtml(hasNext ? nav.next.href : "#") + '" data-toc-nav="next"' + (hasNext ? "" : ' aria-disabled="true"') + ' title="' + escapeHtml(nextTitle) + '">' + escapeHtml(nextLabel) + "</a>" +
      "</div>" +
      '<a class="lesson-toc-practice" href="' + escapeHtml(practice) + '" data-toc-nav="practice">' +
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5 9.5 17 19 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        "Luyện tập bài này</a>" +
    "</div>";
  }

  function tocInnerMarkup(sections, opts) {
    const title = opts.title;
    const chapterLabel = opts.chapterLabel;
    const nav = navDefaults();
    const bodyId = opts.bodyId;
    const collapsed = opts.collapsed;
    const items = sections.map(function (section) {
      const num = String(section.index + 1).padStart(2, "0");
      let subs = "";
      if (section.subs.length) {
        subs = '<div class="lesson-toc-subs" data-toc-subs hidden>' +
          section.subs.map(function (sub, subIndex) {
            return '<a class="lesson-toc-sub" href="#' + escapeHtml(sub.id) + '" data-toc-sub="' + escapeHtml(sub.id) + '">' +
              '<span class="lesson-toc-subnum">' + (section.index + 1) + "." + (subIndex + 1) + "</span>" +
              '<span class="lesson-toc-subtext">' + escapeHtml(sub.label) + "</span></a>";
          }).join("") + "</div>";
      }
      return '<li class="lesson-toc-entry" data-toc-entry="' + escapeHtml(section.id) + '">' +
        '<a class="lesson-toc-link" href="#' + escapeHtml(section.id) + '" data-toc-link="' + escapeHtml(section.id) + '">' +
          '<span class="lesson-toc-num">' + num + "</span>" +
          '<span class="lesson-toc-text">' + escapeHtml(section.title) + "</span>" +
          '<span class="lesson-toc-mark" aria-hidden="true"></span>' +
        "</a>" + subs + "</li>";
    }).join("");
    const collapseButton = opts.withCollapse ?
      '<button class="lesson-toc-collapse" type="button" data-toc-collapse aria-expanded="' + (collapsed ? "false" : "true") + '" aria-controls="' + escapeHtml(bodyId) + '" aria-label="' + (collapsed ? "Mở rộng mục lục bài giảng" : "Thu gọn mục lục bài giảng") + '" title="' + (collapsed ? "Mở rộng mục lục" : "Thu gọn mục lục") + '">' + CHEVRON_ICON + "</button>" : "";
    return '<div class="lesson-toc-head">' +
        '<div class="lesson-toc-head-row">' +
          '<span class="lesson-toc-eyebrow">' + escapeHtml(chapterLabel) + "</span>" +
          collapseButton +
        "</div>" +
        '<p class="lesson-toc-title">' + escapeHtml(title) + "</p>" +
        '<div class="lesson-toc-progress-wrap">' +
          '<div class="lesson-toc-progress-meta"><span>Tiến độ đọc</span><strong class="lesson-toc-progress-pct" data-toc-pct>0%</strong></div>' +
          '<div class="lesson-toc-progress" role="progressbar" aria-label="Tiến độ đọc bài học" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-toc-progress><span data-toc-progress-bar></span></div>' +
        "</div>" +
      "</div>" +
      '<div class="lesson-toc-body" id="' + escapeHtml(bodyId) + '">' +
        '<nav class="lesson-toc-nav" aria-label="Mục lục bài giảng">' +
          '<ol class="lesson-toc-list">' + items + "</ol>" +
        "</nav>" +
        footerMarkup(nav) +
      "</div>";
  }

  function renderSidebar() {
    if (!state.sidebar) {
      return;
    }
    const uid = (state.sidebar.id || "lesson-toc-sidebar") + "-body";
    state.sidebar.innerHTML = '<div class="lesson-toc-card">' +
      tocInnerMarkup(state.sections, {
        title: state.title,
        chapterLabel: state.chapterLabel,
        bodyId: uid,
        collapsed: state.collapsed,
        withCollapse: true
      }) + "</div>";
  }

  function renderDrawer() {
    const drawer = state.drawer;
    if (!drawer) {
      return;
    }
    if (!drawer.id) {
      drawer.id = "lesson-toc-drawer";
    }
    const uid = drawer.id + "-body";
    drawer.setAttribute("aria-hidden", "true");
    drawer.innerHTML =
      '<div class="lesson-toc-drawer-top">' +
        '<h2 class="lesson-toc-drawer-title">Mục lục bài giảng</h2>' +
        '<button class="lesson-toc-drawer-close" type="button" data-toc-close aria-label="Đóng mục lục">' + CLOSE_ICON + "</button>" +
      "</div>" +
      '<div class="lesson-toc-drawer-scroll">' +
        tocInnerMarkup(state.sections, {
          title: state.title,
          chapterLabel: state.chapterLabel,
          bodyId: uid,
          collapsed: false,
          withCollapse: false
        }) +
      "</div>";
    drawer.classList.remove("is-open");
  }

  function renderMobileTrigger() {
    const trigger = state.mobileTrigger;
    if (!trigger) {
      return;
    }
    if (state.drawer && !trigger.getAttribute("aria-controls")) {
      trigger.setAttribute("aria-controls", state.drawer.id);
    }
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = ICON_LIST +
      '<span class="lesson-toc-mobile-text">Mục lục</span>' +
      '<span class="lesson-toc-mobile-dot" aria-hidden="true">•</span>' +
      '<span class="lesson-toc-mobile-pct" data-toc-pct>0%</span>';
  }

  function tocContainers() {
    if (!state) {
      return [];
    }
    return [state.sidebar, state.drawer].filter(Boolean);
  }

  function updateNavDom() {
    if (!state) {
      return;
    }
    const nav = state.nav || {};
    tocContainers().forEach(function (container) {
      const prev = container.querySelector('[data-toc-nav="prev"]');
      const next = container.querySelector('[data-toc-nav="next"]');
      const practice = container.querySelector('[data-toc-nav="practice"]');
      if (prev) {
        const hasPrev = Boolean(nav.prev && nav.prev.href);
        prev.setAttribute("href", hasPrev ? nav.prev.href : "#");
        if (hasPrev) {
          prev.removeAttribute("aria-disabled");
        } else {
          prev.setAttribute("aria-disabled", "true");
        }
        prev.setAttribute("title", hasPrev ? (nav.prev.title || "Bài trước") : "Không có bài trước");
      }
      if (next) {
        const hasNext = Boolean(nav.next && nav.next.href);
        next.setAttribute("href", hasNext ? nav.next.href : "#");
        next.setAttribute("aria-disabled", hasNext ? "false" : "true");
        if (!hasNext) {
          next.removeAttribute("href");
        }
        next.textContent = hasNext ? (nav.next.end === true ? "Hoàn tất →" : "Bài sau →") : "Không có bài sau";
        next.setAttribute("title", hasNext ? (nav.next.title || "Bài sau") : "Không có bài sau");
      }
      if (practice) {
        const href = nav.practiceHref || pageContext.practiceHref || (pageContext.lessonId ? "practice.html?lessonId=" + encodeURIComponent(pageContext.lessonId) : "practice.html");
        practice.setAttribute("href", href);
      }
    });
  }

  function updateHeaderDom() {
    if (!state) {
      return;
    }
    tocContainers().forEach(function (container) {
      const title = container.querySelector(".lesson-toc-title");
      const eyebrow = container.querySelector(".lesson-toc-eyebrow");
      if (title) {
        title.textContent = state.title;
      }
      if (eyebrow) {
        eyebrow.textContent = state.chapterLabel;
      }
    });
  }

  function hasActiveFormulaTab() {
    if (!state) {
      return "";
    }
    const formulaSection = state.sections.find(function (section) {
      return section.id === "section-formula-origin" || section.subs.length > 0;
    });
    if (!formulaSection) {
      return "";
    }
    const selected = formulaSection.el.querySelector("[data-fo-tab][aria-selected='true']");
    if (selected) {
      return selected.getAttribute("data-fo-tab") || "";
    }
    return formulaSection.subs[0] ? formulaSection.subs[0].id : "";
  }

  function updateActiveDom() {
    if (!state) {
      return;
    }
    const activeId = state.activeId;
    let activeSub = state.activeSubId || hasActiveFormulaTab();
    if (!activeSub) {
      activeSub = hasActiveFormulaTab();
    }
    state.activeSubId = activeSub;
    tocContainers().forEach(function (container) {
      Array.prototype.slice.call(container.querySelectorAll(".lesson-toc-entry")).forEach(function (entry) {
        const id = entry.getAttribute("data-toc-entry");
        const active = id === activeId;
        const read = !active && state.readSet[id] === true;
        entry.classList.toggle("is-active", active);
        entry.classList.toggle("is-read", read);
        const link = entry.querySelector(".lesson-toc-link");
        if (link) {
          if (active) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        }
        const subs = entry.querySelector(".lesson-toc-subs");
        if (subs) {
          subs.hidden = !active;
        }
        Array.prototype.slice.call(entry.querySelectorAll(".lesson-toc-sub")).forEach(function (sub) {
          const subActive = active && sub.getAttribute("data-toc-sub") === activeSub;
          sub.classList.toggle("is-active", subActive);
          if (subActive) {
            sub.setAttribute("aria-current", "location");
          } else {
            sub.removeAttribute("aria-current");
          }
        });
      });
    });
  }

  function updateProgressDom(pct) {
    if (!state) {
      return;
    }
    const value = Math.max(0, Math.min(100, Math.round(pct)));
    state.progress = value;
    const containers = tocContainers().concat(state.mobileTrigger ? [state.mobileTrigger] : []);
    containers.forEach(function (container) {
      Array.prototype.slice.call(container.querySelectorAll("[data-toc-pct]")).forEach(function (el) {
        el.textContent = value + "%";
      });
      Array.prototype.slice.call(container.querySelectorAll("[data-toc-progress]")).forEach(function (el) {
        el.setAttribute("aria-valuenow", String(value));
      });
      Array.prototype.slice.call(container.querySelectorAll("[data-toc-progress-bar]")).forEach(function (el) {
        el.style.width = value + "%";
      });
    });
  }

  function computeProgress() {
    if (!state) {
      return 0;
    }
    if (state.scrollEl) {
      const max = Math.max(1, state.scrollEl.scrollHeight - state.scrollEl.clientHeight);
      return (state.scrollEl.scrollTop / max) * 100;
    }
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    return (window.scrollY / max) * 100;
  }

  function nearBottom() {
    if (!state) {
      return false;
    }
    if (state.scrollEl) {
      return state.scrollEl.scrollTop + state.scrollEl.clientHeight >= state.scrollEl.scrollHeight - 24;
    }
    return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 60;
  }

  function setReadForBefore(index) {
    if (!state) {
      return;
    }
    for (let i = 0; i < index; i += 1) {
      state.readSet[state.sections[i].id] = true;
    }
  }

  function setActive(id, markBeforeRead) {
    if (!state) {
      return;
    }
    const found = state.sections.find(function (section) {
      return section.id === id;
    });
    if (!found) {
      return;
    }
    if (state.activeId !== id) {
      state.activeId = id;
      if (markBeforeRead !== false) {
        setReadForBefore(found.index);
      }
      updateActiveDom();
    }
  }

  function positionActive() {
    if (!state || !state.sections.length) {
      return null;
    }
    const info = viewportInfo();
    let active = state.sections[0];
    for (let i = 0; i < state.sections.length; i += 1) {
      const rect = state.sections[i].el.getBoundingClientRect();
      if (rect.top <= info.anchor) {
        active = state.sections[i];
      } else {
        break;
      }
    }
    return active;
  }

  function intersectActive() {
    if (!state || !state.sections.length) {
      return null;
    }
    const info = viewportInfo();
    const visible = state.sections.filter(function (section) {
      return state.visibleSet[section.id] === true && section.el.getBoundingClientRect().bottom > info.top + 20;
    });
    if (visible.length) {
      return visible[0];
    }
    return positionActive();
  }

  function syncScrollState() {
    if (!state || !state.sections.length) {
      return;
    }
    let active = null;
    if (nearBottom()) {
      active = state.sections[state.sections.length - 1];
    } else {
      active = intersectActive() || positionActive();
    }
    if (active) {
      setActive(active.id, true);
    }
    updateProgressDom(computeProgress());
  }

  function scheduleSync() {
    if (rafPending) {
      return;
    }
    rafPending = true;
    const run = function () {
      rafPending = false;
      syncScrollState();
    };
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(run);
    } else {
      window.setTimeout(run, 16);
    }
  }

  function setupObserver() {
    state.visibleSet = {};
    if (typeof window.IntersectionObserver !== "function") {
      return;
    }
    const useScrollRoot = Boolean(state.scrollEl);
    const observerOptions = {
      root: useScrollRoot ? state.scrollEl : null,
      rootMargin: "-15% 0px -65% 0px",
      threshold: [0, 0.2, 0.5]
    };
    state.observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        const id = entry.target.id;
        if (entry.isIntersecting) {
          state.visibleSet[id] = true;
        } else {
          delete state.visibleSet[id];
        }
      });
      syncScrollState();
    }, observerOptions);
    state.sections.forEach(function (section) {
      state.observer.observe(section.el);
    });
  }

  function findSectionForTarget(targetEl) {
    if (!state || !targetEl) {
      return null;
    }
    let node = targetEl;
    while (node && node !== state.scope) {
      if (node.matches && node.matches("section[data-toc-title]")) {
        return state.sections.find(function (section) {
          return section.el === node;
        }) || null;
      }
      if (node.hasAttribute && node.hasAttribute("data-fo-panel")) {
        break;
      }
      node = node.parentElement;
    }
    const panel = targetEl.closest ? targetEl.closest("[data-fo-panel]") : null;
    if (panel) {
      return state.sections.find(function (section) {
        return section.el.contains(panel);
      }) || null;
    }
    return null;
  }

  function activateFormulaTarget(panelId) {
    if (!state || !panelId) {
      return false;
    }
    const tab = state.scope.querySelector('[data-fo-tab="' + panelId + '"]');
    if (tab && tab.getAttribute("aria-selected") !== "true") {
      tab.click();
    }
    state.activeSubId = panelId;
    const section = state.sections.find(function (item) {
      return item.subs.some(function (sub) { return sub.id === panelId; });
    });
    if (section) {
      setActive(section.id, true);
      updateActiveDom();
    }
    return Boolean(tab);
  }

  function writeHash(id) {
    if (!id || state.custom) {
      return;
    }
    try {
      history.replaceState(null, "", "#" + id);
    } catch (error) {
      return;
    }
  }

  function scrollToElement(target, behavior) {
    if (!target) {
      return;
    }
    target.scrollIntoView({ behavior: behavior || scrollBehavior(), block: "start" });
  }

  function scrollToTop(behavior) {
    if (!state) {
      return;
    }
    if (state.scrollEl) {
      try {
        state.scrollEl.scrollTo({ top: 0, behavior: behavior || scrollBehavior() });
      } catch (error) {
        state.scrollEl.scrollTop = 0;
      }
      return;
    }
    safeScrollTo(0, behavior || scrollBehavior());
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (error) {
      return;
    }
  }

  function handleSelect(sectionId, subId) {
    if (!state) {
      return;
    }
    let targetId = sectionId;
    if (subId) {
      activateFormulaTarget(subId);
      targetId = subId;
    } else {
      const section = state.sections.find(function (item) { return item.id === sectionId; });
      if (section && section.subs.length) {
        const selected = section.el.querySelector("[data-fo-tab][aria-selected='true']");
        state.activeSubId = selected ? (selected.getAttribute("data-fo-tab") || section.subs[0].id) : section.subs[0].id;
      }
      setActive(sectionId, true);
      updateActiveDom();
    }
    const fromDrawer = state.drawer && state.drawer.classList.contains("is-open");
    closeDrawer(false, true);
    let target = state.scope.querySelector("#" + cssEscape(targetId));
    if (!target && state.scope.id === targetId) {
      target = state.scope;
    }
    if (!target) {
      target = document.getElementById(targetId);
      if (target && !state.scope.contains(target) && target !== state.scope) {
        target = null;
      }
    }
    writeHash(targetId);
    if (target) {
      if (fromDrawer) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
      scrollToElement(target, scrollBehavior());
    }
    scheduleSync();
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === "function") {
      return window.CSS.escape(value);
    }
    return String(value).replace(/[^a-zA-Z0-9_-]/g, function (ch) {
      return "\\" + ch;
    });
  }

  function openDrawer() {
    if (!state || !state.drawer) {
      return;
    }
    state.drawer.classList.add("is-open");
    state.drawer.setAttribute("aria-hidden", "false");
    if (state.backdrop) {
      state.backdrop.hidden = false;
    }
    if (state.mobileTrigger) {
      state.mobileTrigger.setAttribute("aria-expanded", "true");
    }
    const close = state.drawer.querySelector("[data-toc-close]");
    if (close) {
      close.focus();
    }
  }

  function closeDrawer(returnFocus, force) {
    if (!state) {
      return;
    }
    const drawer = state.drawer;
    const backdrop = state.backdrop;
    const trigger = state.mobileTrigger;
    if (!drawer && !backdrop) {
      return;
    }
    const wasOpen = drawer ? drawer.classList.contains("is-open") : backdrop && !backdrop.hidden;
    if (drawer) {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
    }
    if (backdrop) {
      backdrop.hidden = true;
    }
    if (trigger) {
      trigger.setAttribute("aria-expanded", "false");
    }
    if (wasOpen && !force && returnFocus && trigger) {
      trigger.focus();
    }
  }

  function applyInitialHash() {
    if (!state || !state.applyHash || state.custom) {
      return;
    }
    let raw = "";
    try {
      raw = decodeURIComponent(String(location.hash || "").replace(/^#/, ""));
    } catch (error) {
      raw = String(location.hash || "").replace(/^#/, "");
    }
    if (!raw) {
      return;
    }
    const target = state.scope.querySelector("#" + cssEscape(raw)) || (state.scope.id === raw ? state.scope : null);
    if (!target) {
      return;
    }
    const panel = target.hasAttribute("data-fo-panel") || target.closest("[data-fo-panel]") ? target : null;
    const formulaSection = panel ? panel.closest("section[data-toc-title]") : null;
    if (panel) {
      activateFormulaTarget(panel.id);
    }
    const section = target.matches("section[data-toc-title]") ? target : target.closest("section[data-toc-title]");
    if (section && section.id) {
      setActive(section.id, true);
      updateActiveDom();
    } else if (formulaSection && formulaSection.id) {
      setActive(formulaSection.id, true);
      updateActiveDom();
    }
    const scrollTarget = panel || section || target;
    const run = function () {
      if (!state) {
        return;
      }
      if (scrollTarget.matches("[data-fo-panel]")) {
        activateFormulaTarget(scrollTarget.id);
      }
      const root = document.documentElement;
      const hadClass = root.classList.contains("toc-instant");
      root.classList.add("toc-instant");
      scrollTarget.scrollIntoView({ behavior: "auto", block: "start" });
      window.setTimeout(function () {
        if (!hadClass) {
          root.classList.remove("toc-instant");
        }
        scheduleSync();
      }, 40);
    };
    window.setTimeout(run, 90);
  }

  function rebuild(options) {
    const opts = options || lastOptions || {};
    lastOptions = opts;
    disconnectState();

    const sidebar = opts.sidebar || document.getElementById("lesson-toc-sidebar") || (opts.root ? opts.root.querySelector(".lesson-toc-sidebar") : null);
    let root = opts.root || null;
    if (!root && sidebar) {
      root = sidebar.closest(".lesson-layout-with-toc, .studio-preview-layout") || document.getElementById("lesson-layout");
    }
    const scope = opts.scope || document.getElementById("lesson-content") || document.getElementById("modern-lesson");
    if (!sidebar || !scope) {
      return null;
    }
    if (!root) {
      root = sidebar.parentElement;
    }
    const custom = opts.applyHash === false;
    const drawer = opts.drawer === false ? null : (opts.drawer || document.getElementById("lesson-toc-drawer"));
    const backdrop = opts.backdrop === false ? null : (opts.backdrop || document.getElementById("lesson-toc-backdrop"));
    const mobileTrigger = opts.mobileTrigger === false ? null : (opts.mobileTrigger || document.getElementById("lesson-toc-mobile-trigger"));
    const sections = collectSections(scope);
    const nav = opts.nav !== undefined ? opts.nav : (custom ? {} : (pageContext.nav || {}));
    const title = opts.title !== undefined ? opts.title : pageContext.lessonTitle;
    const chapterLabel = opts.chapterLabel !== undefined ? opts.chapterLabel : pageContext.chapterLabel;
    const collapsed = opts.collapsed !== undefined ? Boolean(opts.collapsed) : (custom ? false : readCollapsed());
    const scrollEl = opts.scrollEl || null;

    if (!sections.length) {
      if (root && root.classList) {
        root.classList.add("is-toc-empty");
        root.classList.remove("is-toc-collapsed");
      }
      if (drawer) {
        drawer.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
      }
      if (backdrop) {
        backdrop.hidden = true;
      }
      if (mobileTrigger) {
        mobileTrigger.setAttribute("aria-expanded", "false");
      }
      state = {
        root: root,
        scope: scope,
        sidebar: null,
        drawer: null,
        backdrop: null,
        mobileTrigger: null,
        sections: [],
        readSet: {},
        visibleSet: {},
        observer: null,
        activeId: "",
        progress: 0,
        custom: custom,
        scrollEl: scrollEl,
        applyHash: !custom,
        title: title,
        chapterLabel: chapterLabel,
        nav: nav
      };
      return { sections: 0, sidebar: sidebar, activeId: "", progress: 0 };
    }

    if (root && root.classList) {
      root.classList.remove("is-toc-empty");
      root.classList.toggle("is-toc-collapsed", collapsed);
    }
    state = {
      root: root,
      scope: scope,
      sidebar: sidebar,
      drawer: drawer,
      backdrop: backdrop,
      mobileTrigger: mobileTrigger,
      sections: sections,
      readSet: {},
      visibleSet: {},
      observer: null,
      activeId: sections[0].id,
      activeSubId: "",
      progress: 0,
      collapsed: collapsed,
      custom: custom,
      scrollEl: scrollEl,
      applyHash: !custom,
      title: title,
      chapterLabel: chapterLabel,
      nav: nav,
      onScroll: scheduleSync,
      resizeHandler: scheduleSync
    };
    state.mobileBar = opts.mobileBar || (mobileTrigger ? mobileTrigger.closest(".lesson-toc-mobilebar") : null);
    state.activeSubId = hasActiveFormulaTab();
    renderSidebar();
    renderDrawer();
    renderMobileTrigger();
    updateNavDom();
    updateActiveDom();
    updateProgressDom(0);

    if (state.scrollEl) {
      state.scrollEl.addEventListener("scroll", state.onScroll, { passive: true });
    } else {
      state.scrollTarget = window;
      window.addEventListener("scroll", state.onScroll, { passive: true });
    }
    window.addEventListener("resize", state.resizeHandler);
    state.hashHandler = function () {
      if (!state || state.custom) {
        return;
      }
      const raw = String(location.hash || "").replace(/^#/, "");
      if (!raw) {
        return;
      }
      const target = state.scope.querySelector("#" + cssEscape(raw));
      if (!target) {
        return;
      }
      if (target.hasAttribute("data-fo-panel")) {
        activateFormulaTarget(target.id);
      }
      const section = target.matches("section[data-toc-title]") ? target : target.closest("section[data-toc-title]");
      if (section) {
        setActive(section.id, true);
      }
      scrollToElement(target, scrollBehavior());
      scheduleSync();
    };
    window.addEventListener("hashchange", state.hashHandler);

    setupObserver();
    syncScrollState();
    applyInitialHash();
    return {
      sections: sections.length,
      activeId: state.activeId,
      progress: state.progress,
      sidebar: state.sidebar
    };
  }

  function setContext(context) {
    const next = context || {};
    if (Object.prototype.hasOwnProperty.call(next, "lessonTitle")) {
      pageContext.lessonTitle = next.lessonTitle || "Bài học";
    }
    if (Object.prototype.hasOwnProperty.call(next, "chapterLabel")) {
      pageContext.chapterLabel = next.chapterLabel || "Mục lục bài giảng";
    }
    if (Object.prototype.hasOwnProperty.call(next, "lessonId")) {
      pageContext.lessonId = next.lessonId || "";
    }
    if (Object.prototype.hasOwnProperty.call(next, "practiceHref")) {
      pageContext.practiceHref = next.practiceHref || "";
    }
    if (Object.prototype.hasOwnProperty.call(next, "nav")) {
      pageContext.nav = next.nav || {};
    }
    if (state && !state.custom) {
      state.title = pageContext.lessonTitle;
      state.chapterLabel = pageContext.chapterLabel;
      state.nav = pageContext.nav || {};
      updateHeaderDom();
      updateNavDom();
    }
  }

  function setNav(nav) {
    pageContext.nav = nav || {};
    if (state && !state.custom) {
      state.nav = pageContext.nav;
      updateNavDom();
    }
  }

  function handleDocumentClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== "function") {
      return;
    }
    const collapse = target.closest("[data-toc-collapse]");
    if (collapse && state && state.sidebar && state.sidebar.contains(collapse)) {
      if (state.custom !== true || state.root) {
        const collapsed = !state.root.classList.contains("is-toc-collapsed");
        state.root.classList.toggle("is-toc-collapsed", collapsed);
        state.collapsed = collapsed;
        if (!state.custom) {
          writeCollapsed(collapsed);
        }
        const buttons = state.root.querySelectorAll("[data-toc-collapse]");
        Array.prototype.slice.call(buttons).forEach(function (button) {
          button.setAttribute("aria-expanded", collapsed ? "false" : "true");
          button.setAttribute("aria-label", collapsed ? "Mở rộng mục lục bài giảng" : "Thu gọn mục lục bài giảng");
          button.setAttribute("title", collapsed ? "Mở rộng mục lục" : "Thu gọn mục lục");
        });
      }
      return;
    }
    if (target.closest("#lesson-toc-mobile-trigger") && state && state.mobileTrigger && state.mobileTrigger.contains(target.closest("#lesson-toc-mobile-trigger"))) {
      if (state.drawer && state.drawer.classList.contains("is-open")) {
        closeDrawer(true, false);
      } else {
        openDrawer();
      }
      return;
    }
    const close = target.closest("[data-toc-close]");
    if (close && state && state.drawer && state.drawer.contains(close)) {
      closeDrawer(true, false);
      return;
    }
    if (target.closest("#lesson-toc-backdrop") && state && state.backdrop && state.backdrop.contains(target.closest("#lesson-toc-backdrop"))) {
      closeDrawer(true, false);
      return;
    }
    const top = target.closest("[data-toc-top]");
    if (top && state && tocContainers().some(function (c) { return c.contains(top); })) {
      event.preventDefault();
      closeDrawer(false, true);
      scrollToTop(scrollBehavior());
      return;
    }
    const link = target.closest("[data-toc-link]");
    if (link && state && tocContainers().some(function (c) { return c.contains(link); })) {
      event.preventDefault();
      handleSelect(link.getAttribute("data-toc-link"), "");
      return;
    }
    const sub = target.closest("[data-toc-sub]");
    if (sub && state && tocContainers().some(function (c) { return c.contains(sub); })) {
      event.preventDefault();
      const subId = sub.getAttribute("data-toc-sub");
      const section = state.sections.find(function (item) {
        return item.subs.some(function (entry) { return entry.id === subId; });
      });
      handleSelect(section ? section.id : "", subId);
      return;
    }
    const tab = target.closest("[data-fo-tab]");
    if (tab && state && state.scope.contains(tab)) {
      state.activeSubId = tab.getAttribute("data-fo-tab") || "";
      updateActiveDom();
    }
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && state && state.drawer && state.drawer.classList.contains("is-open")) {
      closeDrawer(true, false);
    }
  }

  function handleFormulaTab(event) {
    if (!state) {
      return;
    }
    const detail = event && event.detail ? event.detail : {};
    const id = detail.id || "";
    if (id) {
      state.activeSubId = id;
      updateActiveDom();
    }
  }

  document.addEventListener("click", handleDocumentClick);
  document.addEventListener("keydown", handleKeydown);
  document.addEventListener("cl:formula-tab", handleFormulaTab);
  window.addEventListener("hashchange", function () {
    return;
  });

  return {
    rebuild: rebuild,
    setContext: setContext,
    setNav: setNav,
    refresh: scheduleSync,
    closeDrawer: function () { closeDrawer(false, true); },
    getState: function () {
      if (!state) {
        return null;
      }
      return {
        activeId: state.activeId,
        progress: state.progress,
        sections: state.sections.length,
        hasObserver: Boolean(state.observer),
        collapsed: Boolean(state.collapsed)
      };
    }
  };
})();

window.rebuildLessonTOC = function () {
  return window.CLLessonTOC.rebuild();
};
