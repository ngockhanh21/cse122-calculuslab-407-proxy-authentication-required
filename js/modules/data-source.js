window.CLModules = window.CLModules || {};

window.CLModules.dataSource = (function () {
  const REQUIRED = ["accounts", "courses", "exams"];
  const COLLECTION_NAMES = [
    "accounts", "courses", "chapters", "lessons", "practiceQuestions", "exams", "assignments",
    "submissions", "lectures", "questionBank", "flashcards", "progress",
    "notifications", "analytics", "systemConfig", "demoAccounts", "classLectures", "assignmentSubmissions", "examAttempts", "lectureQuestions", "auditLogs", "broadcasts"
  ];
  const SERVER_MARKER = "calculuslab-server";
  const POLL_INTERVAL = 2000;
  const SUPABASE_POLL_INTERVAL = 6000;
  const WAIT_TIMEOUT = 7000;
  const PROBE_TIMEOUT = 2500;
  const DB_TIMEOUT = 15000;

  const listeners = [];
  const changeListeners = [];
  let pendingConnection = null;
  let connectKey = "";
  let status = {
    mode: "pending",
    connected: false,
    label: "Đang kiểm tra nguồn dữ liệu",
    detail: "",
    base: "",
    lastSync: null,
    rev: 0,
    server: false,
    online: true
  };
  // Revision máy chủ đã biết (đã áp dụng hoặc vừa ghi lên máy chủ).
  // Dùng để bỏ qua các phản hồi cũ và tránh tải lại db khi chính máy này vừa ghi.
  let knownRev = 0;
  let generation = 0;
  let pollTimer = 0;
  let pollBusy = false;
  let pollHooked = false;
  let lastSupabaseSignature = "";

  function supabaseAdapter() {
    if (typeof window === "undefined" || !window.CLSupabase || !window.CLSupabaseAdapter) {
      return null;
    }
    if (typeof window.CLSupabase.enabled !== "function" || !window.CLSupabase.enabled()) {
      return null;
    }
    return window.CLSupabaseAdapter;
  }

  function supabaseDetail() {
    return "Đã kết nối Supabase. Thay đổi từ thiết bị khác được tự động cập nhật sau ~6 giây.";
  }

  function pollInterval() {
    return status.mode === "supabase" ? SUPABASE_POLL_INTERVAL : POLL_INTERVAL;
  }

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isoNow() {
    return new Date().toISOString();
  }

  function setStatus(next) {
    status = Object.assign({}, status, next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-cl-source", status.mode);
    }
    const snapshot = copy(status);
    listeners.slice().forEach(function (listener) {
      try {
        listener(snapshot);
      } catch (error) {
        return;
      }
    });
    if (typeof document !== "undefined" && typeof CustomEvent === "function") {
      try {
        document.dispatchEvent(new CustomEvent("cl:datasource", { detail: snapshot }));
      } catch (error) {
        return;
      }
    }
    return snapshot;
  }

  function subscribe(listener) {
    if (typeof listener !== "function") {
      return function () {};
    }
    listeners.push(listener);
    listener(copy(status));
    return function () {
      const index = listeners.indexOf(listener);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    };
  }

  // Lắng nghe khi dữ liệu dùng chung được cập nhật từ máy khác (không gồm lần tải đầu).
  function onChange(listener) {
    if (typeof listener !== "function") {
      return function () {};
    }
    changeListeners.push(listener);
    return function () {
      const index = changeListeners.indexOf(listener);
      if (index !== -1) {
        changeListeners.splice(index, 1);
      }
    };
  }

  function emitChange(info) {
    const detail = copy(Object.assign({ origin: "remote", rev: knownRev, at: isoNow() }, info || {}));
    changeListeners.slice().forEach(function (listener) {
      try {
        listener(detail);
      } catch (error) {
        return;
      }
    });
    if (typeof document !== "undefined" && typeof CustomEvent === "function") {
      try {
        document.dispatchEvent(new CustomEvent("cl:data-changed", { detail: detail }));
      } catch (error) {
        return;
      }
    }
  }

  function normalizeBase(value) {
    return String(value || "").trim().replace(/\/+$/, "");
  }

  function configuredBase() {
    if (typeof window.CL_API_BASE === "string" && window.CL_API_BASE.trim()) {
      return normalizeBase(window.CL_API_BASE);
    }
    try {
      const stored = CLStore.read("api-base", "");
      if (typeof stored === "string" && stored.trim()) {
        return normalizeBase(stored);
      }
    } catch (error) {
      return "";
    }
    return "";
  }

  function queryOptions() {
    try {
      const params = new URLSearchParams(location.search);
      return {
        base: normalizeBase(params.get("api")),
        source: String(params.get("source") || "").toLowerCase(),
        hasBase: params.has("api")
      };
    } catch (error) {
      return { base: "", source: "", hasBase: false };
    }
  }

  function validatePayload(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return false;
    }
    return REQUIRED.every(function (name) {
      return Array.isArray(data[name]);
    });
  }

  function requestJson(url, options) {
    const settings = options || {};
    const timeout = typeof settings.timeout === "number" ? settings.timeout : WAIT_TIMEOUT;
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    let timer = 0;
    const timeoutPromise = new Promise(function (resolve, reject) {
      timer = window.setTimeout(function () {
        if (controller) {
          try {
            controller.abort();
          } catch (error) {
            return;
          }
        }
        reject(new Error("Hết thời gian kết nối dữ liệu."));
      }, timeout);
    });
    const headers = Object.assign({ Accept: "application/json" }, settings.headers || {});
    const init = {
      method: settings.method || "GET",
      cache: "no-store",
      headers: headers,
      signal: controller ? controller.signal : undefined
    };
    if (settings.body !== undefined) {
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
      init.body = typeof settings.body === "string" ? settings.body : JSON.stringify(settings.body);
    }
    const work = fetch(url, init).then(function (response) {
      return response.text().then(function (text) {
        let data = null;
        if (text) {
          try {
            data = JSON.parse(text);
          } catch (error) {
            data = null;
          }
        }
        const rev = Number(response.headers.get("X-CL-Rev"));
        return {
          ok: response.ok,
          status: response.status,
          data: data,
          rev: Number.isFinite(rev) ? rev : 0
        };
      });
    });
    return Promise.race([work, timeoutPromise]).then(function (result) {
      window.clearTimeout(timer);
      return result;
    }, function (error) {
      window.clearTimeout(timer);
      throw error;
    });
  }

  // ---------- tài khoản: giữ tài khoản chỉ tạo cục bộ, tôn trọng xóa trên máy chủ ----------
  function remoteAccountIdSet() {
    const stored = CLStore.read("remote-account-ids", []);
    return new Set(Array.isArray(stored) ? stored.map(String) : []);
  }

  function applyAccounts(rows, previousRemoteIds) {
    const remoteList = Array.isArray(rows) ? rows : [];
    const remoteIds = new Set(remoteList.map(function (row) { return String(row && row.id); }));
    const localOnly = CLStore.getCollection("accounts", CL_DATA.accounts || []).filter(function (row) {
      if (!row || remoteIds.has(String(row.id))) {
        return false;
      }
      // Tài khoản từng đến từ máy chủ mà nay không còn trên máy chủ = đã bị xóa.
      return !previousRemoteIds.has(String(row.id));
    });
    const merged = remoteList.concat(localOnly).map(function (row) {
      return row && row.status === "approved" ? Object.assign({}, row, { status: "active" }) : row;
    });
    CLStore.setCollection("accounts", merged);
    CLStore.write("remote-account-ids", remoteList.map(function (row) { return String(row && row.id); }));
  }

  function applySystemConfig(rows) {
    const fallback = (window.CL_DATA && CL_DATA.systemConfig) || {};
    CLStore.write("systemConfig", Object.assign({}, fallback, rows || {}));
  }

  /**
   * Áp dụng dữ liệu vừa tải.
   * - base rỗng (db.json tĩnh): giữ nguyên hành vi cũ, chỉ bổ sung dữ liệu mẫu còn thiếu.
   * - base khác rỗng (máy chủ dùng chung): máy chủ là nguồn chuẩn cho mọi collection,
   *   riêng tài khoản chỉ có trên trình duyệt vẫn được giữ lại.
   */
  function applyRemote(data, label, base, info) {
    const options = info || {};
    const supabaseMode = options.mode === "supabase";
    const shared = Boolean(base) || supabaseMode;
    const time = isoNow();
    if (supabaseMode) {
      // Supabase là nguồn chuẩn: thay toàn bộ collection đã nạp (kể cả accounts rỗng khi chưa đăng nhập).
      Object.keys(data).forEach(function (name) {
        const rows = data[name];
        if (name === "systemConfig" && rows && typeof rows === "object" && !Array.isArray(rows)) {
          // adminInviteCode chỉ đọc/ghi qua RPC private_config, không nằm trong payload công khai.
          CLStore.write("systemConfig", Object.assign({}, (window.CL_DATA && CL_DATA.systemConfig) || {}, rows, { adminInviteCode: "" }));
        } else if ((name === "progress" || name === "analytics") && rows && typeof rows === "object" && !Array.isArray(rows)) {
          CLStore.write(name, Object.assign({}, (window.CL_DATA && CL_DATA[name]) || {}, rows));
        } else if (Array.isArray(rows)) {
          CLStore.setCollection(name, rows);
        }
      });
      CLStore.setCollection("grading-submissions", Array.isArray(data.submissions) ? data.submissions : []);
    } else if (shared) {
      const previousRemoteIds = remoteAccountIdSet();
      Object.keys(data).forEach(function (name) {
        const rows = data[name];
        if (name === "accounts" && Array.isArray(rows)) {
          applyAccounts(rows, previousRemoteIds);
        } else if (name === "systemConfig" && rows && typeof rows === "object" && !Array.isArray(rows)) {
          applySystemConfig(rows);
        } else if (Array.isArray(rows)) {
          CLStore.setCollection(name, rows);
        }
      });
    }
    CLStore.migrate(data);
    const rev = Number.isFinite(Number(options.rev)) ? Number(options.rev) : 0;
    const mode = supabaseMode ? "supabase" : (shared ? (options.server ? "server" : "json-server") : "db.json");
    try {
      CLStore.write("data-source-meta", {
        mode: mode,
        label: label,
        base: base,
        lastSync: time
      });
    } catch (error) {
      // bỏ qua lỗi lưu trữ cục bộ (chế độ riêng tư đầy bộ nhớ)
    }
    return setStatus({
      mode: mode,
      connected: true,
      label: label,
      detail: options.detail || (supabaseMode
        ? supabaseDetail()
        : (shared
          ? (options.server
            ? "Đã kết nối máy chủ dùng chung. Thay đổi từ máy khác được tự động cập nhật sau ~2 giây."
            : "Đã đồng bộ dữ liệu từ máy chủ, giữ tài khoản chỉ có trên trình duyệt.")
          : "Đã bổ sung dữ liệu mẫu mà không thay đổi dữ liệu đã lưu.")),
      base: base,
      lastSync: time,
      rev: rev,
      server: Boolean(options.server),
      online: true
    });
  }

  function localFallback(reason) {
    const time = isoNow();
    return setStatus({
      mode: "local",
      connected: false,
      label: "LocalStorage + mock-data.js",
      detail: reason,
      base: "",
      lastSync: time,
      rev: 0,
      server: false,
      online: true
    });
  }

  // ---------- tải dữ liệu ----------
  function fetchServerDb(base) {
    return requestJson(base + "/db", { timeout: DB_TIMEOUT }).then(function (result) {
      if (!result.ok || !validatePayload(result.data)) {
        throw new Error("Máy chủ chưa trả về đủ accounts, courses, exams.");
      }
      return { data: result.data, rev: result.rev };
    });
  }

  function fetchServerMeta(base) {
    return requestJson(base + "/meta", { timeout: 4500 }).then(function (result) {
      if (!result.ok || !result.data || typeof result.data.rev !== "number") {
        throw new Error("Không đọc được phiên bản dữ liệu máy chủ.");
      }
      return { rev: result.data.rev, updatedAt: result.data.updatedAt || null };
    });
  }

  // JSON Server chính thức (không có /db, /meta): đọc từng collection như trước đây.
  function fromJsonServer(base) {
    return Promise.all(COLLECTION_NAMES.map(function (name) {
      return requestJson(base + "/" + name, { timeout: 6000 }).then(function (result) {
        return { name: name, value: result.ok ? result.data : null };
      }).catch(function () {
        return { name: name, value: null };
      });
    })).then(function (rows) {
      const data = {};
      let found = 0;
      rows.forEach(function (row) {
        if (row.value !== null && row.value !== undefined) {
          data[row.name] = row.value;
          found += 1;
        }
      });
      if (!found || !validatePayload(data)) {
        throw new Error("JSON Server chưa trả về đủ accounts, courses, exams.");
      }
      return data;
    });
  }

  function probeAutoServer() {
    // HEAD db.json: web server tĩnh thuần trả 200 (không sinh lỗi 404 trong console),
    // còn server.py kèm header X-CL-Server trên mọi phản hồi. Chỉ khi thấy header này
    // mới chuyển sang gọi API cùng nguồn; nếu không, đọc db.json như chế độ tĩnh cũ.
    return new Promise(function (resolve, reject) {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = window.setTimeout(function () {
        if (controller) {
          try {
            controller.abort();
          } catch (error) {
            return;
          }
        }
        reject(new Error("Không có máy chủ CalculusLab cùng nguồn (hết thời gian chờ)."));
      }, PROBE_TIMEOUT);
      fetch("db.json", {
        method: "HEAD",
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        window.clearTimeout(timer);
        const marker = response.headers.get("X-CL-Server");
        if (!response.ok || marker !== SERVER_MARKER) {
          reject(new Error("Không có máy chủ CalculusLab cùng nguồn."));
          return;
        }
        resolve({ name: marker });
      }, function (error) {
        window.clearTimeout(timer);
        reject(error || new Error("Không có máy chủ CalculusLab cùng nguồn."));
      });
    });
  }

  // ---------- polling nhận thay đổi từ máy khác ----------
  function startPolling(gen) {
    if (pollTimer) {
      window.clearTimeout(pollTimer);
      pollTimer = 0;
    }
    if (!pollHooked && typeof window !== "undefined" && typeof document !== "undefined") {
      pollHooked = true;
      const wake = function () {
        if (!status.connected || !(status.server || status.mode === "supabase")) {
          return;
        }
        pollOnce(generation, false);
      };
      window.addEventListener("focus", wake);
      window.addEventListener("online", wake);
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) {
          wake();
        }
      });
    }
    schedulePoll(gen);
  }

  function schedulePoll(gen) {
    if (pollTimer) {
      window.clearTimeout(pollTimer);
      pollTimer = 0;
    }
    if (gen !== generation || !status.connected || !(status.server || status.mode === "supabase")) {
      return;
    }
    pollTimer = window.setTimeout(function () {
      pollTimer = 0;
      pollOnce(gen, false);
    }, pollInterval());
  }

  function serverDetail() {
    return "Đã kết nối máy chủ dùng chung. Thay đổi từ máy khác được tự động cập nhật sau ~2 giây.";
  }

  function markOffline(error) {
    if (status.online === false) {
      return;
    }
    const reason = error && error.message ? error.message : "lỗi mạng";
    setStatus({
      online: false,
      detail: "Mất kết nối tới máy chủ (" + reason + "). Dữ liệu trên màn hình có thể chưa phải bản mới nhất; đang tự thử lại…"
    });
  }

  function markOnline() {
    if (status.online !== false) {
      return;
    }
    setStatus({ online: true, detail: status.mode === "supabase" ? supabaseDetail() : serverDetail() });
  }

  async function pollSupabase(gen) {
    const adapter = supabaseAdapter();
    if (!adapter) {
      return;
    }
    let data;
    try {
      data = await adapter.loadAll();
    } catch (error) {
      markOffline(error);
      return;
    }
    if (gen !== generation || status.mode !== "supabase") {
      return;
    }
    markOnline();
    const signature = JSON.stringify(data);
    if (signature === lastSupabaseSignature) {
      return;
    }
    lastSupabaseSignature = signature;
    applyRemote(data, "Supabase", "", { mode: "supabase" });
    emitChange({ origin: "remote", rev: 0 });
  }

  async function pollOnce(gen, force) {
    if (gen !== generation || !status.connected || !(status.server || status.mode === "supabase")) {
      if (gen === generation) {
        schedulePoll(gen);
      }
      return;
    }
    if (pollBusy) {
      return;
    }
    pollBusy = true;
    try {
      if (status.mode === "supabase") {
        await pollSupabase(gen);
        return;
      }
      if (!force) {
        let meta;
        try {
          meta = await fetchServerMeta(status.base);
        } catch (error) {
          markOffline(error);
          return;
        }
        markOnline();
        if (!(meta.rev > knownRev)) {
          return;
        }
      }
      let snapshot;
      try {
        snapshot = await fetchServerDb(status.base);
      } catch (error) {
        markOffline(error);
        return;
      }
      if (gen !== generation) {
        return;
      }
      if (!(snapshot.rev > knownRev)) {
        // Phản hồi đến muộn sau khi máy này vừa ghi hoặc vừa áp dụng bản mới hơn.
        return;
      }
      applyRemote(snapshot.data, status.label, status.base, {
        rev: snapshot.rev,
        server: true,
        detail: status.online === false ? serverDetail() : undefined
      });
      knownRev = snapshot.rev;
      emitChange({ origin: "remote", rev: snapshot.rev });
    } finally {
      pollBusy = false;
      if (gen === generation) {
        schedulePoll(gen);
      }
    }
  }

  function refresh() {
    if (!status.connected || !(status.server || status.mode === "supabase")) {
      return Promise.resolve(copy(status));
    }
    if (status.mode === "supabase") {
      return pollOnce(generation, true).then(function () {
        return copy(status);
      });
    }
    return pollOnce(generation, true).then(function () {
      return copy(status);
    });
  }

  /**
   * Gọi ngay sau khi máy này ghi thành công lên máy chủ (kèm header X-CL-Rev).
   * Cập nhật mốc rev để vòng polling không tải lại db do chính thay đổi của mình.
   */
  function noteWrite(revValue) {
    const rev = Number(revValue);
    if (Number.isFinite(rev) && rev > knownRev) {
      knownRev = rev;
      status.rev = rev;
      status.lastSync = isoNow();
    }
    return knownRev;
  }

  // ---------- kết nối ----------
  function fromSupabase(gen) {
    const adapter = supabaseAdapter();
    const active = function () {
      return gen === generation;
    };
    return Promise.resolve().then(function () {
      return adapter.init();
    }).then(function () {
      return adapter.loadAll();
    }).then(function (data) {
      if (!active()) {
        return copy(status);
      }
      lastSupabaseSignature = JSON.stringify(data);
      const applied = applyRemote(data, "Supabase", "", { mode: "supabase" });
      startPolling(gen);
      return applied;
    });
  }

  function tryRemote(base, source, gen) {
    if (source) {
      return Promise.resolve(localFallback("Chế độ ?source=" + source + " — dùng LocalStorage + mock-data.js."));
    }
    if (supabaseAdapter()) {
      return fromSupabase(gen).catch(function (error) {
        if (gen !== generation) {
          return copy(status);
        }
        const reason = error && error.message ? error.message : "lỗi không xác định";
        return tryLegacyRemote(base, source, gen, "Không kết nối được Supabase (" + reason + "). ");
      });
    }
    return tryLegacyRemote(base, source, gen, "");
  }

  function tryLegacyRemote(base, source, gen, prefix) {
    const lead = prefix || "";
    if (location.protocol === "file:") {
      return Promise.resolve(localFallback(lead + "Trang đang chạy bằng file:// — dùng seed mock-data.js và LocalStorage, không gọi mạng."));
    }
    const active = function () {
      return gen === generation;
    };
    const fromFile = function () {
      return requestJson("db.json", { timeout: 9000 }).then(function (result) {
        if (!result.ok || !validatePayload(result.data)) {
          throw new Error("db.json thiếu collection bắt buộc.");
        }
        if (!active()) {
          return copy(status);
        }
        knownRev = 0;
        return applyRemote(result.data, "db.json", "", {});
      });
    };
    const fromLocal = function (message) {
      return fromFile().catch(function (error) {
        return localFallback(message + " (" + (error && error.message ? error.message : "lỗi mạng") + "). Đã chuyển sang LocalStorage + mock-data.js.");
      });
    };
    const fromShared = function (apiBase, label) {
      return fetchServerDb(apiBase).then(function (snapshot) {
        if (!active()) {
          return copy(status);
        }
        knownRev = 0;
        const applied = applyRemote(snapshot.data, label, apiBase, {
          rev: snapshot.rev,
          server: true
        });
        if (snapshot.rev > knownRev) {
          knownRev = snapshot.rev;
        }
        startPolling(gen);
        return applied;
      });
    };

    if (base) {
      // ?api=... hoặc window.CL_API_BASE / calculuslab:api-base
      return fromShared(base, "Máy chủ CalculusLab (" + base + ")")
        .catch(function () {
          return fromJsonServer(base).then(function (data) {
            if (!active()) {
              return copy(status);
            }
            knownRev = 0;
            return applyRemote(data, "JSON Server (" + base + ")", base, { rev: 0, server: false });
          });
        })
        .catch(function () {
          return fromLocal(lead + "Không kết nối được máy chủ " + base + ". Đã thử đọc db.json");
        });
    }

    // Tự nhận diện máy chủ CalculusLab cùng nguồn (khi mở website qua server.py).
    return probeAutoServer().then(function () {
      if (!active()) {
        return copy(status);
      }
      return fromShared("api", "Máy chủ CalculusLab (" + (location.host || "cùng máy") + ")");
    }, function () {
      // Không phải server.py (ví dụ chỉ chạy http.server tĩnh) -> đọc db.json như cũ.
      if (!active()) {
        return copy(status);
      }
      return fromFile();
    }).catch(function (error) {
      return fromLocal(lead + "Không kết nối được dữ liệu máy chủ (" + (error && error.message ? error.message : "lỗi mạng") + "). Đã thử đọc db.json");
    });
  }

  function connect(options) {
    const settings = options || {};
    const query = queryOptions();
    const base = settings.hasOwnProperty("base") ? normalizeBase(settings.base) :
      (query.hasBase ? query.base : configuredBase());
    const source = settings.hasOwnProperty("source") ? String(settings.source || "").toLowerCase() : query.source;
    const key = JSON.stringify([base, source, settings.hasOwnProperty("base") === true]);
    if (pendingConnection && key === connectKey) {
      return pendingConnection;
    }
    connectKey = key;
    if (query.hasBase) {
      CLStore.write("api-base", base);
    }
    if (pollTimer) {
      window.clearTimeout(pollTimer);
      pollTimer = 0;
    }
    generation += 1;
    const gen = generation;
    setStatus({
      mode: "loading",
      connected: false,
      label: "Đang kết nối dữ liệu...",
      detail: "",
      base: base,
      rev: 0,
      server: false,
      online: true
    });
    pendingConnection = tryRemote(base, source, gen).catch(function (error) {
      return localFallback("Không kết nối được nguồn dữ liệu (" + (error && error.message ? error.message : "lỗi mạng") + "). Đã chuyển sang LocalStorage + mock-data.js.");
    });
    return pendingConnection;
  }

  function ready() {
    // Một số trang gọi ready() trước khi main.js kịp gọi connect() -> tự khởi động kết nối.
    if (!pendingConnection) {
      connect();
    }
    return pendingConnection || Promise.resolve(copy(status));
  }

  // Kết nối lại từ đầu (dùng sau khi đăng nhập / đăng xuất để nạp dữ liệu theo phiên mới).
  function reload() {
    pendingConnection = null;
    connectKey = "";
    lastSupabaseSignature = "";
    return connect();
  }

  function setBase(value) {
    const base = normalizeBase(value);
    CLStore.write("api-base", base);
    connectKey = "";
    return connect({ base: base });
  }

  return {
    connect: connect,
    ready: ready,
    reload: reload,
    refresh: refresh,
    subscribe: subscribe,
    onChange: onChange,
    noteWrite: noteWrite,
    revision: function () {
      return knownRev;
    },
    status: function () {
      return copy(status);
    },
    getBase: configuredBase,
    setBase: setBase,
    collections: COLLECTION_NAMES.slice()
  };
})();
