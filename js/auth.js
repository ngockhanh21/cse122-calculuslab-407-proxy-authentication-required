window.CL_AUTH = (function () {
  const IN_PAGES = /\/pages\//.test(location.pathname.replace(/\\/g, "/"));
  function resolveHref(href) {
    if (!href || /^(https?:|#|mailto:|tel:)/i.test(href)) return href;
    const isRootFile = /^index\.html(\?|#|$)/.test(href);
    if (IN_PAGES) return isRootFile ? "../" + href : href;
    return isRootFile ? href : "pages/" + href;
  }

  const ROLE_LABELS = {
    student: "Học sinh",
    teacher: "Giáo viên",
    admin: "Quản trị viên"
  };

  const ROLE_HOME = {
    student: "index.html",
    teacher: "lesson-editor.html",
    admin: "admin-dashboard.html"
  };

  const STATUS_LABELS = {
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
        normalize(account.studentCode) === needle;
    }) || null;
  }

  function login(credentials) {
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
        message: "Tài khoản này không thuộc vai trò đã chọn. Hãy chọn đúng vai trò rồi thử lại."
      };
    }
    if (account.status === "pending") {
      return {
        ok: false,
        code: "pending",
        message: "Tài khoản đang chờ duyệt. Vui lòng quay lại sau khi quản trị viên phê duyệt."
      };
    }
    if (account.status === "cancelled") {
      return {
        ok: false,
        code: "cancelled",
        message: "Tài khoản đã bị hủy. Vui lòng liên hệ bộ phận hỗ trợ để được trợ giúp."
      };
    }
    const session = {
      userId: account.id,
      role: account.role,
      loginAt: new Date().toISOString()
    };
    CLStore.write("session", session);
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
      studentCode: account.studentCode || "",
      className: account.className || ""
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
    return account ? getPublicAccount(account) : null;
  }

  function logout() {
    CLStore.remove("session");
  }

  function homeForRole(role) {
    return resolveHref(ROLE_HOME[role] || "index.html");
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
      location.href = resolveHref("login.html?next=" + encodeURIComponent(next));
      return null;
    }
    if (allowed.length > 0 && allowed.indexOf(user.role) === -1) {
      location.href = resolveHref("403.html");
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
    homeForRole: homeForRole,
    roleLabel: roleLabel,
    statusLabel: statusLabel,
    requireRole: requireRole
  };
})();
