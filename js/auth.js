window.CL_AUTH = (function () {
  const ROLE_LABELS = {
    student: "Học sinh",
    teacher: "Giáo viên",
    admin: "Quản trị viên"
  };

  const ROLE_HOME = {
    student: "index.html",
    teacher: "teacher-dashboard.html",
    admin: "admin-dashboard.html"
  };

  const ROLE_PAGES = {
    student: [
      "index.html", "courses.html", "lesson-view.html", "practice.html", "exam-taking.html",
      "flashcards.html", "my-progress.html", "gallery.html", "notifications.html", "profile.html", "settings.html", "class-lectures.html"
    ],
    teacher: [
      "lesson-editor.html", "assignment-manager.html", "question-bank.html", "grading.html",
      "class-stats.html", "gallery.html", "notifications.html", "profile.html", "settings.html", "exam-manager.html", "teacher-dashboard.html", "curriculum-editor.html"
    ],
    admin: [
      "admin-users.html", "admin-courses.html", "admin-dashboard.html",
      "gallery.html", "notifications.html", "profile.html", "settings.html", "exam-manager.html", "teacher-dashboard.html", "lesson-editor.html", "curriculum-editor.html", "assignment-manager.html", "grading.html", "class-stats.html", "question-bank.html"
    ]
  };

  function basePrefix() {
    let prefix = "";
    try {
      const scripts = document.getElementsByTagName("script");
      for (let index = 0; index < scripts.length; index += 1) {
        const src = scripts[index].getAttribute("src") || "";
        const match = src.match(/^(.*)js\/auth\.js(\?.*)?$/);
        if (match) {
          prefix = match[1];
          break;
        }
      }
    } catch (error) {
      prefix = "";
    }
    return prefix;
  }

  function getHomeUrlByRole(role) {
    const key = String(role || "").trim().toLowerCase();
    return basePrefix() + (ROLE_HOME[key] || "index.html");
  }

  function resolvePostLoginUrl(role, next) {
    const key = String(role || "").trim().toLowerCase();
    const home = getHomeUrlByRole(key);
    const value = String(next || "").trim();
    const allowed = ROLE_PAGES[key] || [];
    if (!value || !/^[a-z0-9][a-z0-9._-]*\.html(\?[a-z0-9=&%._-]*)?$/i.test(value)) {
      return home;
    }
    const file = value.split("?")[0].toLowerCase();
    if (allowed.indexOf(file) === -1) {
      return home;
    }
    return basePrefix() + value;
  }

  const STATUS_LABELS = {
    active: "Hoạt động",
    suspended: "Tạm khóa",
    approved: "Đã duyệt",
    pending: "Chờ duyệt",
    cancelled: "Đã hủy"
  };

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function getAccounts() {
    return CLStore.getCollection("accounts", CL_DATA.accounts);
  }

  function findAccount(identifier) {
    const needle = normalize(identifier);
    if (!needle) {
      return null;
    }
    return getAccounts().find(function (account) {
      return normalize(account.code) === needle ||
        normalize(account.email) === needle ||
        normalize(account.studentCode) === needle ||
        normalize(account.teacherCode) === needle;
    }) || null;
  }

  function supabaseAdapter() {
    if (typeof window === "undefined" || !window.CLSupabase || !window.CLSupabaseAdapter) {
      return null;
    }
    if (typeof window.CLSupabase.enabled !== "function" || !window.CLSupabase.enabled()) {
      return null;
    }
    return window.CLSupabaseAdapter;
  }

  function reloadDataSource() {
    const source = window.CLModules && window.CLModules.dataSource;
    if (!source || typeof source.reload !== "function") {
      return Promise.resolve(null);
    }
    return Promise.resolve(source.reload()).catch(function () {
      return null;
    });
  }

  async function supabaseLogin(adapter, credentials) {
    let result;
    try {
      result = await adapter.login(credentials || {});
    } catch (error) {
      return {
        ok: false,
        code: "network",
        message: error && error.message ? error.message : "Không kết nối được Supabase. Vui lòng kiểm tra mạng rồi thử lại."
      };
    }
    if (!result || !result.ok) {
      return result || { ok: false, code: "credentials", message: "Thông tin đăng nhập chưa đúng." };
    }
    if (!CLStore.write("session", result.session)) {
      try {
        await adapter.logout();
      } catch (error) {
        // bỏ qua lỗi đăng xuất khi không lưu được phiên
      }
      return {
        ok: false,
        code: "storage",
        message: "Trình duyệt không cho phép lưu phiên đăng nhập. Vui lòng kiểm tra chế độ riêng tư hoặc bật lưu trữ trang web rồi thử lại."
      };
    }
    // Đưa hồ sơ vào cache để currentUser()/requireRole() hoạt động ngay, rồi nạp lại dữ liệu theo RLS.
    const cached = CLStore.getCollection("accounts", []);
    const publicAccount = getPublicAccount(result.account);
    if (!cached.some(function (item) { return item && item.id === publicAccount.id; })) {
      CLStore.setCollection("accounts", cached.concat([publicAccount]));
    }
    await reloadDataSource();
    return {
      ok: true,
      account: publicAccount,
      session: result.session
    };
  }

  function login(credentials) {
    const adapter = supabaseAdapter();
    if (adapter) {
      return supabaseLogin(adapter, credentials);
    }
    const account = findAccount(credentials.identifier);
    if (!account || account.password !== credentials.password) {
      return {
        ok: false,
        code: "credentials",
        message: "Thông tin đăng nhập chưa đúng. Vui lòng kiểm tra lại mã học sinh hoặc email và mật khẩu."
      };
    }
    if (credentials.role && account.role !== credentials.role) {
      return {
        ok: false,
        code: "role",
        accountRole: account.role,
        message: "Tài khoản này không thuộc vai trò đã chọn. Hãy chọn đúng vai trò rồi thử lại."
      };
    }
    if (account.status === "pending") {
      return {
        ok: false,
        code: "pending",
        message: "Hồ sơ " + (ROLE_LABELS[account.role] || "tài khoản").toLowerCase() + " của " + account.name +
          " đang ở trạng thái Chờ duyệt. Quản trị viên chưa phê duyệt nên bạn chưa thể đăng nhập; vui lòng thử lại sau."
      };
    }
    if (!["active", "approved"].includes(account.status)) {
      const reason = account.cancelledReason ? " Lý do: " + account.cancelledReason : "";
      return {
        ok: false,
        code: "cancelled",
        message: "Tài khoản " + account.name + " đã bị hủy hoặc từ chối phê duyệt." + reason +
          " Vui lòng liên hệ quản trị viên để được xem xét lại."
      };
    }
    const session = {
      userId: account.id,
      role: account.role,
      loginAt: new Date().toISOString()
    };
    if (!CLStore.write("session", session)) {
      return {
        ok: false,
        code: "storage",
        message: "Trình duyệt không cho phép lưu phiên đăng nhập. Vui lòng kiểm tra chế độ riêng tư hoặc bật lưu trữ trang web rồi thử lại."
      };
    }
    return {
      ok: true,
      account: getPublicAccount(account),
      session: session
    };
  }

  function getPublicAccount(account) {
    return {
      id: account.id,
      code: account.code,
      name: account.name,
      email: account.email,
      role: account.role,
      status: account.status,
      joinedAt: account.joinedAt,
      createdAt: account.createdAt || "",
      approvedAt: account.approvedAt || null,
      cancelledAt: account.cancelledAt || null,
      cancelledReason: account.cancelledReason || "",
      studentCode: account.studentCode || "",
      className: account.className || "",
      targetCourseIds: Array.isArray(account.targetCourseIds) ? account.targetCourseIds.slice() : [],
      learningGoal: account.learningGoal || "",
      teacherCode: account.teacherCode || "",
      department: account.department || "",
      academicTitle: account.academicTitle || "",
      teachingSubjects: Array.isArray(account.teachingSubjects) ? account.teachingSubjects.slice() : [],
      adminDepartment: account.adminDepartment || "",
      inviteVerified: account.inviteVerified === true
    };
  }

  function session() {
    return CLStore.read("session", null);
  }

  function currentUser() {
    const active = session();
    if (!active) {
      return null;
    }
    const account = getAccounts().find(function (item) {
      return item.id === active.userId;
    });
    return account && ["active", "approved"].includes(account.status) ? getPublicAccount(account) : null;
  }

  function logout() {
    CLStore.remove("session");
    const adapter = supabaseAdapter();
    if (adapter) {
      try {
        Promise.resolve(adapter.logout()).catch(function () {
          return null;
        }).then(function () {
          return reloadDataSource();
        });
      } catch (error) {
        // bỏ qua lỗi đăng xuất Supabase; phiên cục bộ đã bị xóa
      }
    }
  }

  function homeForRole(role) {
    return getHomeUrlByRole(role);
  }

  function roleLabel(role) {
    return ROLE_LABELS[role] || "";
  }

  function statusLabel(status) {
    return STATUS_LABELS[status] || status;
  }

  function requireRole(roles) {
    const allowed = Array.isArray(roles) ? roles : [roles];
    const user = currentUser();
    if (!user) {
      const next = location.pathname.split("/").pop() + location.search;
      location.href = CLStore.syncUrl(basePrefix() + "login.html?next=" + encodeURIComponent(next));
      return null;
    }
    if (allowed.length > 0 && allowed.indexOf(user.role) === -1) {
      location.href = CLStore.syncUrl("403.html");
      return null;
    }
    return user;
  }

  return {
    login: login,
    logout: logout,
    session: session,
    currentUser: currentUser,
    getAccounts: getAccounts,
    findAccount: findAccount,
    getHomeUrlByRole: getHomeUrlByRole,
    resolvePostLoginUrl: resolvePostLoginUrl,
    homeForRole: homeForRole,
    roleLabel: roleLabel,
    statusLabel: statusLabel,
    requireRole: requireRole
  };
})();

window.CLAuth = window.CL_AUTH;

(function () {
  const user = CL_AUTH.currentUser();
  const settings = CLStore.read(user ? "settings-" + user.id : "settings-guest", null);
  document.documentElement.setAttribute("data-theme", settings && settings.theme === "dark" ? "dark" : "light");
})();
