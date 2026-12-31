window.CL_NAV = (function () {
  const LOGO_ICON = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15.6 4.2c-1.9-1.1-3.7-.4-4 1.6l-2 11.4c-.3 2-2.1 2.7-4 1.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';

  const BELL_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 16v-5a6 6 0 1 0-12 0v5l-1.5 2.5h15L18 16Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 21a2 2 0 0 0 4 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';

  const CHEVRON_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const MENU_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  const CLOSE_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  const LINKS = {
    guest: [
      { label: "Trang chủ", href: "index.html" },
      { label: "Khóa học", href: "courses.html" },
      { label: "Luyện tập", href: "login.html?next=practice.html" },
      { label: "Tài liệu", href: "gallery.html" }
    ],
    student: [
      { label: "Trang chủ", href: "index.html" },
      { label: "Khóa học", href: "courses.html" },
      { label: "Học bài", href: "lesson-view.html" },
      {
        label: "Học tập",
        key: "study",
        children: [
          { label: "Bài giảng trên lớp", href: "class-lectures.html" },
          { label: "Luyện tập", href: "practice.html" },
          { label: "Kiểm tra", href: "exam-taking.html" },
          { label: "Thư viện đồ thị", href: "gallery.html" },
          { label: "Flashcards", href: "flashcards.html" },
          { label: "Tiến độ", href: "my-progress.html" }
        ]
      }
    ],
    teacher: [
      { label: "Tổng quan GV", href: "teacher-dashboard.html" },
      { label: "Soạn bài giảng", href: "lesson-editor.html" },
      { label: "Soạn bài tập", href: "assignment-manager.html" },
      { label: "Soạn đề", href: "exam-manager.html" },
      { label: "Ngân hàng câu hỏi", href: "question-bank.html" },
      { label: "Chấm bài", href: "grading.html" },
      { label: "Thống kê lớp", href: "class-stats.html" }
    ],
    admin: [
      { label: "Quản lý tài khoản", href: "admin-users.html" },
      { label: "Quản lý khóa học", href: "admin-courses.html" },
      { label: "Bảng điều khiển admin", href: "admin-dashboard.html" }
    ]
  };

  function currentFile() {
    return location.pathname.split("/").pop() || "index.html";
  }

  function storedTheme() {
    const user = CL_AUTH.currentUser();
    const key = user ? "settings-" + user.id : "settings-guest";
    const settings = CLStore.read(key, null);
    return settings && settings.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
  }

  function escapeText(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    const parts = String(name || "").trim().split(/\s+/);
    const last = parts[parts.length - 1] || "";
    return last.charAt(0).toUpperCase() || "?";
  }

  function unreadNotifications(role) {
    const items = CLStore.getCollection("notifications", CL_DATA.notifications);
    const user = CL_AUTH.currentUser();
    const read = CLStore.read('notification-read-' + user?.id, []);
    return items.filter(function (item) {
      return item.role === role && (!item.userId || item.userId === user?.id) && !item.read && !read.includes(item.id);
    }).length + CLStore.getCollection('broadcasts', CL_DATA.broadcasts || []).filter(row => row.active && ['all',role].includes(row.audience) && !read.includes(row.id)).length;
  }

  function isActiveHref(href) {
    return String(href || "").split("?")[0] === currentFile();
  }

  function linkMarkup(link, extraClass) {
    const active = isActiveHref(link.href);
    return '<a class="nav-link' + (extraClass ? " " + extraClass : "") + (active ? " is-active" : "") +
      '" href="' + link.href + '"' + (active ? ' aria-current="page"' : "") + ">" +
      escapeText(link.label) + "</a>";
  }

  function groupIsActive(group) {
    return (group.children || []).some(function (child) { return isActiveHref(child.href); });
  }

  function groupMarkup(group) {
    const id = "nav-group-" + group.key;
    const active = groupIsActive(group);
    const items = group.children.map(function (child) {
      const childActive = isActiveHref(child.href);
      return '<a class="nav-dropdown-link' + (childActive ? " is-active" : "") + '" role="menuitem" href="' + child.href + '"' +
        (childActive ? ' aria-current="page"' : "") + ">" + escapeText(child.label) + "</a>";
    }).join("");
    return '<div class="nav-group" data-nav-group="' + group.key + '">' +
      '<button class="nav-link nav-group-toggle' + (active ? " is-active" : "") + '" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="' + id + '">' +
      "<span>" + escapeText(group.label) + "</span>" +
      '<span class="nav-group-chevron" aria-hidden="true">' + CHEVRON_ICON + "</span>" +
      "</button>" +
      '<div class="nav-dropdown" id="' + id + '" role="menu" aria-label="' + escapeText(group.label) + '" hidden>' + items + "</div>" +
      "</div>";
  }

  function drawerLinkMarkup(link) {
    if (!link.children) {
      return linkMarkup(link);
    }
    const active = groupIsActive(link);
    const items = link.children.map(function (child) { return linkMarkup(child, "drawer-sublink"); }).join("");
    return '<details class="drawer-group"' + (active ? " open" : "") + ">" +
      '<summary class="drawer-group-summary' + (active ? " is-active" : "") + '">' +
      "<span>" + escapeText(link.label) + "</span>" +
      '<span class="nav-group-chevron" aria-hidden="true">' + CHEVRON_ICON + "</span>" +
      "</summary>" +
      '<div class="drawer-sublinks" role="group" aria-label="' + escapeText(link.label) + '">' + items + "</div>" +
      "</details>";
  }

  function bellMarkup(role) {
    const count = unreadNotifications(role);
    const label = count > 0 ? "Thông báo, " + count + " chưa đọc" : "Thông báo";
    return '<a class="icon-btn bell" href="notifications.html" aria-label="' + label + '">' +
      BELL_ICON + (count > 0 ? '<span class="bell-dot" aria-hidden="true"></span>' : "") + "</a>";
  }

  function accountMarkup(user) {
    return '<div class="account">' +
      '<button class="account-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="account-menu">' +
      '<span class="avatar avatar-sm" aria-hidden="true">' + escapeText(initials(user.name)) + "</span>" +
      '<span class="account-meta"><span class="account-name">' + escapeText(user.name) + "</span>" +
      '<span class="account-role">' + escapeText(CL_AUTH.roleLabel(user.role)) + "</span></span>" +
      '<span class="account-chevron">' + CHEVRON_ICON + "</span>" +
      "</button>" +
      '<div class="account-menu" id="account-menu" role="menu" hidden>' +
      '<a href="profile.html" role="menuitem">Hồ sơ</a>' +
      '<a href="settings.html" role="menuitem">Cài đặt</a>' +
      '<div class="menu-sep" role="separator"></div>' +
      '<button type="button" role="menuitem" class="menu-danger" data-logout>Đăng xuất</button>' +
      "</div></div>";
  }

  function drawerMarkup(user, role) {
    let content = '<nav class="drawer-links" aria-label="Điều hướng di động">';
    LINKS[role].forEach(function (link) {
      content += drawerLinkMarkup(link);
    });
    content += "</nav>";
    if (!user) {
      content += '<div class="drawer-divider"></div><div class="drawer-guest-actions">' +
        '<a class="btn btn-outline btn-block" href="login.html">Đăng nhập</a>' +
        '<a class="btn btn-primary btn-block" href="register.html">Đăng ký</a></div>';
      return content;
    }
    content += '<div class="drawer-divider"></div><div class="drawer-account">' +
      '<div class="drawer-user"><span class="avatar avatar-sm" aria-hidden="true">' + escapeText(initials(user.name)) + "</span>" +
      '<span class="account-meta"><span class="account-name">' + escapeText(user.name) + "</span>" +
      '<span class="account-role">' + escapeText(CL_AUTH.roleLabel(user.role)) + "</span></span></div>" +
      '<div class="drawer-actions">' +
      '<a href="profile.html">Hồ sơ</a>' +
      '<a href="settings.html">Cài đặt</a>' +
       '<a href="notifications.html">Thông báo</a>' +
      '<button type="button" class="menu-danger" data-logout>Đăng xuất</button>' +
      "</div></div>";
    return content;
  }

  function rightSideMarkup(user, role) {
    if (!user) {
      return '<div class="nav-guest-actions">' +
        '<a class="btn btn-outline btn-sm" href="login.html">Đăng nhập</a>' +
        '<a class="btn btn-primary btn-sm" href="register.html">Đăng ký</a></div>';
    }
    let content = "";
    if (user) {
      content += bellMarkup(role);
    }
    content += accountMarkup(user);
    return content;
  }

  function bind(header, user) {
    const toggle = header.querySelector(".nav-toggle");
    const drawer = header.querySelector("#nav-drawer");
    const accountBtn = header.querySelector(".account-btn");
    const accountMenu = header.querySelector("#account-menu");
    const account = header.querySelector(".account");
    const groups = Array.from(header.querySelectorAll(".nav-group"));

    function closeMenu() {
      if (accountMenu && accountBtn) {
        accountMenu.hidden = true;
        accountBtn.setAttribute("aria-expanded", "false");
      }
    }

    function closeGroups(except) {
      groups.forEach(function (group) {
        if (group === except) {
          return;
        }
        const groupToggle = group.querySelector(".nav-group-toggle");
        const groupMenu = group.querySelector(".nav-dropdown");
        if (groupMenu) {
          groupMenu.hidden = true;
        }
        if (groupToggle) {
          groupToggle.setAttribute("aria-expanded", "false");
        }
      });
    }

    function openGroup(group) {
      const groupToggle = group.querySelector(".nav-group-toggle");
      const groupMenu = group.querySelector(".nav-dropdown");
      if (!groupToggle || !groupMenu) {
        return;
      }
      closeGroups(group);
      closeMenu();
      groupMenu.hidden = false;
      groupToggle.setAttribute("aria-expanded", "true");
    }

    function closeAllGroups(focusToggle) {
      let activeToggle = null;
      groups.forEach(function (group) {
        const groupToggle = group.querySelector(".nav-group-toggle");
        const groupMenu = group.querySelector(".nav-dropdown");
        if (groupMenu && !groupMenu.hidden && groupToggle) {
          activeToggle = groupToggle;
        }
      });
      closeGroups();
      if (focusToggle && activeToggle) {
        activeToggle.focus();
      }
    }

    function closeDrawer() {
      header.classList.remove("is-open");
      if (drawer) {
        drawer.hidden = true;
      }
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Mở menu điều hướng");
        toggle.innerHTML = MENU_ICON;
      }
    }

    if (toggle && drawer) {
      toggle.addEventListener("click", function () {
        const open = !header.classList.contains("is-open");
        closeGroups();
        closeMenu();
        header.classList.toggle("is-open", open);
        drawer.hidden = !open;
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Đóng menu điều hướng" : "Mở menu điều hướng");
        toggle.innerHTML = open ? CLOSE_ICON : MENU_ICON;
      });
    }

    groups.forEach(function (group) {
      const groupToggle = group.querySelector(".nav-group-toggle");
      const groupMenu = group.querySelector(".nav-dropdown");
      if (!groupToggle || !groupMenu) {
        return;
      }
      groupToggle.addEventListener("click", function () {
        if (groupMenu.hidden) {
          openGroup(group);
        } else {
          closeGroups();
        }
      });
      groupToggle.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
          return;
        }
        event.preventDefault();
        if (groupMenu.hidden) {
          openGroup(group);
        }
        const links = Array.from(groupMenu.querySelectorAll("a"));
        if (links.length) {
          links[event.key === "ArrowUp" ? links.length - 1 : 0].focus();
        }
      });
      groupMenu.addEventListener("keydown", function (event) {
        const links = Array.from(groupMenu.querySelectorAll("a"));
        const index = links.indexOf(document.activeElement);
        if (event.key === "ArrowDown") {
          event.preventDefault();
          links[(index + 1) % links.length].focus();
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          links[(index - 1 + links.length) % links.length].focus();
        } else if (event.key === "Home") {
          event.preventDefault();
          links[0].focus();
        } else if (event.key === "End") {
          event.preventDefault();
          links[links.length - 1].focus();
        } else if (event.key === "Escape") {
          event.preventDefault();
          closeAllGroups(true);
        } else if (event.key === "Tab" && !event.shiftKey && index === links.length - 1) {
          closeGroups();
        } else if (event.key === "Tab" && event.shiftKey && index === 0) {
          closeGroups();
          groupToggle.focus();
        }
      });
    });

    if (accountBtn && accountMenu) {
      accountBtn.addEventListener("click", function () {
        const open = accountMenu.hidden;
        closeGroups();
        accountMenu.hidden = !open;
        accountBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    document.addEventListener("click", function (event) {
      if (account && !account.contains(event.target)) {
        closeMenu();
      }
      if (!event.target.closest || !event.target.closest(".nav-group")) {
        closeGroups();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeMenu();
        closeAllGroups(true);
        closeDrawer();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 767) {
        closeDrawer();
      }
    });

    header.querySelectorAll("[data-logout]").forEach(function (button) {
      button.addEventListener("click", function () {
        CL_AUTH.logout();
        location.href = CLStore.syncUrl("index.html");
      });
    });
  }

  function footerMarkup() {
    return '<div class="container footer-grid">' +
      '<div class="footer-brand"><strong>Hiểu bản chất. Từng bước một.</strong>' +
      "<p>Không gian tự học Toán cao cấp bằng tiếng Việt.</p></div>" +
      '<div class="footer-col"><h3>Khám phá</h3>' +
      '<a href="index.html#chu-de">Chuyên đề</a>' +
      '<a href="gallery.html">Tài liệu tự học</a>' +
      '<a href="index.html#phuong-phap">Phương pháp học</a>' +
      "</div></div>";
  }

  function renderFooter() {
    const footer = document.getElementById("app-footer");
    if (footer) {
      footer.innerHTML = footerMarkup();
    }
  }

  function render() {
    const header = document.getElementById("app-header");
    if (!header) {
      return;
    }
    const user = CL_AUTH.currentUser();
    const role = user ? user.role : "guest";
    let inner = '<div class="navbar-inner container">' +
      '<a class="brand" href="index.html" aria-label="CalculusLab, về trang chủ">' +
      '<span class="brand-mark">' + LOGO_ICON + "</span>" +
      '<span class="brand-name">CalculusLab</span></a>' +
      '<nav class="nav-links" aria-label="Điều hướng chính">';
    LINKS[role].forEach(function (link) {
      inner += link.children ? groupMarkup(link) : linkMarkup(link);
    });
    inner += '</nav><div class="nav-account">' + rightSideMarkup(user, role) + "</div>" +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-drawer" aria-label="Mở menu điều hướng">' + MENU_ICON + "</button>" +
      "</div>" +
      '<div class="nav-drawer" id="nav-drawer" hidden>' + drawerMarkup(user, role) + "</div>";
    header.className = "navbar";
    header.dataset.navRole = role;
    header.innerHTML = inner;
    bind(header, user);
  }

  function init() {
    applyTheme(storedTheme());
    render();
    renderFooter();
    document.documentElement.classList.add("cl-nav-ready");
    document.body.classList.add("cl-shell-ready");
    const decorate = () => {
      const header = document.getElementById('app-header');
      const user = CL_AUTH.currentUser();
      if (!header || !user) return;
      header.querySelector('.cl-announcements')?.remove();
      const announcements = document.createElement('div'); announcements.className = 'cl-announcements';
      const config = CLStore.getObject('systemConfig', CL_DATA.systemConfig);
      if (config.maintenanceMode && user.role !== 'admin') {
        const main = document.querySelector('main');
        if (main && !document.body.dataset.classPage) {
          main.hidden = true;
          if (!document.querySelector('.cl-maintenance')) {
            const notice = document.createElement('section'); notice.className = 'container cl-maintenance';
            notice.textContent = 'Hệ thống đang bảo trì. Vui lòng quay lại sau.'; main.before(notice);
          }
        }
      }
      for (const row of CLStore.getCollection('broadcasts', CL_DATA.broadcasts || []).filter(item => item.active && ['all',user.role].includes(item.audience))) {
        const p = document.createElement('p'); p.textContent = row.title + ' — ' + row.message; p.className = 'cl-announcement'; announcements.append(p);
      }
      if (announcements.childElementCount) header.after(announcements);
    };
    decorate();
    document.addEventListener('cl:datasource', () => { document.querySelector('.cl-announcements')?.remove(); decorate(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return { render: render, renderFooter: renderFooter, applyTheme: applyTheme };
})();
