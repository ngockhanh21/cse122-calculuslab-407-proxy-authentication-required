window.CLModules = window.CLModules || {};

window.CLModules.dataSource = (function () {
  const REQUIRED = ["accounts", "courses", "exams"];
  const COLLECTION_NAMES = [
    "accounts", "courses", "chapters", "lessons", "practiceQuestions", "exams", "assignments",
    "submissions", "lectures", "questionBank", "flashcards", "progress",
    "notifications", "analytics", "systemConfig", "demoAccounts"
  ];

  const listeners = [];
  let pendingConnection = null;
  let status = {
    mode: "pending",
    connected: false,
    label: "Đang kiểm tra nguồn dữ liệu",
    detail: "",
    base: "",
    lastSync: null
  };

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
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

  function loadJson(url) {
    return new Promise(function (resolve, reject) {
      let settled = false;
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = window.setTimeout(function () {
        if (settled) {
          return;
        }
        settled = true;
        if (controller) {
          controller.abort();
        }
        reject(new Error("Hết thời gian kết nối dữ liệu."));
      }, 4500);

      fetch(url, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }
        return response.json();
      }).then(function (data) {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        resolve(data);
      }).catch(function (error) {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        reject(error);
      });
    });
  }

  function applyRemote(data, label, base) {
    if (base && Array.isArray(data.lessons)) {
      const seed = CL_DATA.lessons || [];
      const current = CLStore.getCollection("lessons", seed);
      const remoteById = new Map(data.lessons.filter(function (lesson) {
        return lesson && typeof lesson === "object";
      }).map(function (lesson) {
        return [String(lesson.id), lesson];
      }));
      const next = current.map(function (lesson) {
        const remote = remoteById.get(String(lesson.id));
        const original = seed.find(function (item) { return item.id === lesson.id; });
        return remote && original && JSON.stringify(lesson) === JSON.stringify(original) ?
          Object.assign({}, lesson, remote, { id: lesson.id }) : lesson;
      });
      CLStore.setCollection("lessons", next);
    }
    CLStore.migrate(data);
    const time = new Date().toISOString();
    try {
      CLStore.write("data-source-meta", {
        mode: "db.json",
        label: label,
        base: base,
        lastSync: time
      });
    } catch (error) {
      return setStatus({});
    }
    return setStatus({
      mode: "db.json",
      connected: true,
      label: label,
      detail: "Đã đồng bộ dữ liệu mẫu từ " + label + " và gộp vào LocalStorage mà không ghi đè dữ liệu người dùng.",
      base: base,
      lastSync: time
    });
  }

  function localFallback(reason) {
    const time = new Date().toISOString();
    return setStatus({
      mode: "local",
      connected: false,
      label: "LocalStorage + mock-data.js",
      detail: reason,
      lastSync: time
    });
  }

  function fromJsonServer(base) {
    return Promise.all(COLLECTION_NAMES.map(function (name) {
      return loadJson(base + "/" + name).then(function (value) {
        return { name: name, value: value };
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

  function tryRemote(base, source) {
    if (source) {
      return Promise.resolve(localFallback("Chế độ ?source=" + source + " — dùng LocalStorage + mock-data.js."));
    }
    if (location.protocol === "file:") {
      return Promise.resolve(localFallback("Trang đang chạy bằng file:// — dùng seed mock-data.js và LocalStorage, không gọi mạng."));
    }
    function fromFile() {
      return loadJson("db.json").then(function (data) {
        if (!validatePayload(data)) {
          throw new Error("db.json thiếu collection bắt buộc.");
        }
        return applyRemote(data, "db.json", "");
      });
    }
    const request = base ? fromJsonServer(base).then(function (data) {
      return applyRemote(data, "JSON Server (" + base + ")", base);
    }).catch(fromFile) : fromFile();
    return request.catch(function (error) {
      return localFallback("Không kết nối được db.json (" + (error && error.message ? error.message : "lỗi mạng") + "). Đã chuyển sang LocalStorage + mock-data.js.");
    });
  }

  function connect(options) {
    const settings = options || {};
    const query = queryOptions();
    const base = settings.hasOwnProperty("base") ? normalizeBase(settings.base) :
      (query.hasBase ? query.base : configuredBase());
    const source = settings.hasOwnProperty("source") ? String(settings.source || "").toLowerCase() : query.source;
    setStatus({
      mode: "loading",
      connected: false,
      label: "Đang kết nối dữ liệu...",
      detail: "",
      base: base
    });
    pendingConnection = tryRemote(base, source);
    return pendingConnection;
  }

  function setBase(value) {
    const base = normalizeBase(value);
    CLStore.write("api-base", base);
    return connect({ base: base });
  }

  return {
    connect: connect,
    ready: function () {
      return pendingConnection || Promise.resolve(copy(status));
    },
    subscribe: subscribe,
    status: function () {
      return copy(status);
    },
    getBase: configuredBase,
    setBase: setBase,
    collections: COLLECTION_NAMES.slice()
  };
})();
