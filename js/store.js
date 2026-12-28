window.CLStore = (function () {
  const PREFIX = "calculuslab:";
  const SCHEMA_VERSION = 4;
  const SYNC_HASH = "#cl=";
  const STAMP_NAME = "__stamp";
  const memory = {};
  let backend = null;
  let storageMode = "memory";
  let fileTransport = false;
  let lastStamp = 0;

  function key(name) {
    return PREFIX + name;
  }

  function probe(getter) {
    try {
      const store = getter();
      if (!store) {
        return null;
      }
      const probeKey = PREFIX + "__probe__";
      store.setItem(probeKey, "1");
      const writable = store.getItem(probeKey) === "1";
      store.removeItem(probeKey);
      return writable ? store : null;
    } catch (error) {
      return null;
    }
  }

  function detectBackend() {
    const local = probe(function () { return window.localStorage; });
    if (local) {
      backend = local;
      storageMode = "local";
      return;
    }
    const session = probe(function () { return window.sessionStorage; });
    if (session) {
      backend = session;
      storageMode = "session";
      return;
    }
    backend = null;
    storageMode = "memory";
  }

  function rawRead(name) {
    if (backend) {
      try {
        return backend.getItem(key(name));
      } catch (error) {
        return null;
      }
    }
    return Object.prototype.hasOwnProperty.call(memory, key(name)) ? memory[key(name)] : null;
  }

  function rawWrite(name, text) {
    if (backend) {
      try {
        backend.setItem(key(name), text);
        return true;
      } catch (error) {
        return false;
      }
    }
    memory[key(name)] = text;
    return true;
  }

  function rawRemove(name) {
    if (backend) {
      try {
        backend.removeItem(key(name));
      } catch (error) {
        return false;
      }
      return true;
    }
    delete memory[key(name)];
    return true;
  }

  function readStamp() {
    const raw = rawRead(STAMP_NAME);
    const value = raw === null ? 0 : parseInt(raw, 10);
    return isFinite(value) && value > 0 ? value : 0;
  }

  function touch() {
    if (!fileTransport) {
      return;
    }
    lastStamp = Math.max(Date.now(), lastStamp + 1);
    rawWrite(STAMP_NAME, String(lastStamp));
  }

  function read(name, fallback) {
    try {
      const raw = rawRead(name);
      if (raw === null) {
        return fallback;
      }
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function write(name, value) {
    try {
      const stored = rawWrite(name, JSON.stringify(value));
      if (stored && name !== STAMP_NAME) {
        touch();
      }
      return stored;
    } catch (error) {
      return false;
    }
  }

  function remove(name) {
    const removed = rawRemove(name);
    if (removed && name !== STAMP_NAME) {
      touch();
    }
    return removed;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function binaryToBytes(binary) {
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }

  function bytesToBinary(bytes) {
    let binary = "";
    const step = 32768;
    for (let index = 0; index < bytes.length; index += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(index, index + step));
    }
    return binary;
  }

  function collectState() {
    const data = {};
    if (!backend) {
      return data;
    }
    try {
      for (let index = 0; index < backend.length; index += 1) {
        const storageKey = backend.key(index);
        if (!storageKey || storageKey.indexOf(PREFIX) !== 0) {
          continue;
        }
        const name = storageKey.slice(PREFIX.length);
        if (name === STAMP_NAME || name === "__probe__") {
          continue;
        }
        const value = backend.getItem(storageKey);
        if (typeof value === "string") {
          data[name] = value;
        }
      }
    } catch (error) {
      return data;
    }
    return data;
  }

  function encodeState(anchor) {
    const envelope = { v: 1, at: lastStamp || Date.now(), d: collectState() };
    if (anchor) {
      envelope.h = anchor;
    }
    return btoa(bytesToBinary(new TextEncoder().encode(JSON.stringify(envelope))));
  }

  function safeDecode(text) {
    try {
      return decodeURIComponent(text);
    } catch (error) {
      return text;
    }
  }

  function syncUrl(url) {
    if (!fileTransport || typeof url !== "string" || !url) {
      return url;
    }
    try {
      const target = new URL(url, location.href);
      if (target.protocol !== "file:" || !/\.html$/i.test(target.pathname)) {
        return url;
      }
      if (target.pathname === location.pathname && target.search === location.search) {
        return url;
      }
      const anchor = target.hash && target.hash.length > 1 ? target.hash.slice(1) : "";
      return target.href.split("#")[0] + SYNC_HASH + encodeState(anchor);
    } catch (error) {
      return url;
    }
  }

  function stripHash() {
    try {
      history.replaceState(null, "", location.pathname + location.search);
      return true;
    } catch (error) {
      return false;
    }
  }

  function scrollToAnchor(anchor) {
    if (!anchor) {
      return;
    }
    const run = function () {
      const node = document.getElementById(safeDecode(anchor));
      if (node && typeof node.scrollIntoView === "function") {
        node.scrollIntoView();
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run);
    } else {
      run();
    }
  }

  function adoptFromLocation() {
    const hash = String(location.hash || "");
    if (hash.indexOf(SYNC_HASH) !== 0) {
      return;
    }
    let incoming = null;
    try {
      const binary = atob(hash.slice(SYNC_HASH.length));
      incoming = JSON.parse(new TextDecoder().decode(binaryToBytes(binary)));
    } catch (error) {
      incoming = null;
    }
    const anchor = incoming && typeof incoming.h === "string" ? incoming.h : "";
    stripHash();
    if (!incoming || typeof incoming !== "object" || typeof incoming.at !== "number" || !isFinite(incoming.at) || !isPlainObject(incoming.d)) {
      return;
    }
    if (incoming.at < readStamp()) {
      return;
    }
    const doomed = [];
    for (let index = 0; index < backend.length; index += 1) {
      const storageKey = backend.key(index);
      if (storageKey && storageKey.indexOf(PREFIX) === 0) {
        doomed.push(storageKey.slice(PREFIX.length));
      }
    }
    doomed.forEach(function (name) {
      rawRemove(name);
    });
    Object.keys(incoming.d).forEach(function (name) {
      const value = incoming.d[name];
      if (typeof value === "string" && name && name !== STAMP_NAME && name !== "__probe__") {
        rawWrite(name, value);
      }
    });
    lastStamp = Math.floor(incoming.at);
    rawWrite(STAMP_NAME, String(lastStamp));
    scrollToAnchor(anchor);
  }

  function installLinkSync() {
    if (typeof document === "undefined") {
      return;
    }
    function linkTarget(event) {
      if (event.defaultPrevented) {
        return null;
      }
      const node = event.target;
      const anchor = node && typeof node.closest === "function" ? node.closest("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download")) {
        return null;
      }
      const raw = anchor.getAttribute("href") || "";
      if (!raw || raw.charAt(0) === "#" || /^(javascript|mailto|tel|blob|data):/i.test(raw)) {
        return null;
      }
      let target = null;
      try {
        target = new URL(raw, location.href);
      } catch (error) {
        return null;
      }
      if (target.protocol !== "file:" || !/\.html$/i.test(target.pathname)) {
        return null;
      }
      if (target.pathname === location.pathname && target.search === location.search) {
        return null;
      }
      return { anchor: anchor, url: target.href };
    }
    document.addEventListener("click", function (event) {
      if (event.button !== 0) {
        return;
      }
      const found = linkTarget(event);
      if (!found) {
        return;
      }
      event.preventDefault();
      const dest = syncUrl(found.url);
      const wantsTab = event.ctrlKey || event.metaKey || (found.anchor.target && found.anchor.target !== "_self");
      if (wantsTab) {
        const opened = window.open(dest, "_blank");
        if (!opened) {
          location.assign(dest);
        }
      } else {
        location.assign(dest);
      }
    });
    document.addEventListener("auxclick", function (event) {
      if (event.button !== 1) {
        return;
      }
      const found = linkTarget(event);
      if (!found) {
        return;
      }
      event.preventDefault();
      const opened = window.open(syncUrl(found.url), "_blank");
      if (!opened) {
        location.assign(syncUrl(found.url));
      }
    });
  }

  detectBackend();

  fileTransport = storageMode === "local" && typeof location !== "undefined" &&
    location.protocol === "file:" && location.origin !== "file://";

  if (fileTransport) {
    lastStamp = readStamp();
    adoptFromLocation();
    lastStamp = Math.max(lastStamp, readStamp());
  }

  function fillMissing(target, source) {
    if (!isPlainObject(target) || !isPlainObject(source)) {
      return target;
    }
    Object.keys(source).forEach(function (field) {
      const seedValue = source[field];
      if (target[field] === undefined) {
        target[field] = clone(seedValue);
        return;
      }
      if (isPlainObject(target[field]) && isPlainObject(seedValue)) {
        fillMissing(target[field], seedValue);
      }
    });
    return target;
  }

  function getObject(name, seed) {
    const fallback = isPlainObject(seed) ? clone(seed) : {};
    const existing = read(name, null);
    if (isPlainObject(existing)) {
      const snapshot = JSON.stringify(existing);
      fillMissing(existing, fallback);
      if (JSON.stringify(existing) !== snapshot) {
        write(name, existing);
      }
      return existing;
    }
    write(name, fallback);
    return fallback;
  }

  function textOf(value) {
    return typeof value === "string" && value.trim() ? value.trim() : "";
  }

  function mapLegacyLesson(item) {
    if (!isPlainObject(item) || !isPlainObject(item.conceptOrigin)) {
      return item;
    }
    const origin = item.conceptOrigin;
    const invention = isPlainObject(origin.invention) ? origin.invention : {};
    const crisis = isPlainObject(origin.crisis) ? origin.crisis : {};
    if (item.formulaOrigins === undefined && item.hasFormula !== false) {
      const display = textOf(invention.formula) || textOf(item.formulaShort) || textOf(origin.formula);
      const label = textOf(invention.title) || textOf(item.formulaShort) || "Công thức trọng tâm";
      const aha = textOf(invention.ahaMoment);
      if (display || aha) {
        const anatomy = (Array.isArray(invention.formulaAnatomy) ? invention.formulaAnatomy : [])
          .filter(isPlainObject)
          .map(function (part, index) {
            const symbol = textOf(part.symbol) || textOf(part.term) || textOf(part.name) || ("Ký hiệu " + (index + 1));
            return {
              symbol: symbol,
              name: textOf(part.name) || textOf(part.term) || symbol,
              meaning: textOf(part.meaning) || textOf(part.explain) || "",
              whyNeeded: textOf(part.whyNeeded) || textOf(part.ifMissing) || textOf(part.why) || textOf(part.role)
            };
          });
        const difficulties = [];
        [crisis.title, crisis.failedAttempt, crisis.story].forEach(function (line) {
          const value = textOf(line);
          if (value && difficulties.indexOf(value) === -1) {
            difficulties.push(value);
          }
        });
        const thought = isPlainObject(origin.interactiveThought) ? origin.interactiveThought : {};
        item.formulaOrigins = [{
          id: String(item.id || "lesson") + "-origin-legacy",
          formulaLabel: label,
          formulaDisplay: display || label,
          whyItExists: textOf(origin.whyItExists) || aha || textOf(crisis.story),
          problemSolved: aha || textOf(crisis.failedAttempt) || textOf(crisis.story),
          priorDifficulties: difficulties.length ? difficulties : [textOf(crisis.story) || "Trước đây chưa có cách diễn đạt thống nhất cho quan hệ này."],
          derivationBridge: aha || textOf(crisis.failedAttempt) || textOf(crisis.story),
          ifMissing: textOf(origin.ifMissing) || textOf(thought.explanation) || "Thiếu công thức này, ta không có cách rút gọn để giải quyết vấn đề mà nó sinh ra để xử lý.",
          eraContext: textOf(invention.era),
          symbolAnatomy: anatomy
        }];
      }
    }
    if (item.hasFormula === undefined && Array.isArray(item.formulaOrigins)) {
      item.hasFormula = item.formulaOrigins.length > 0;
    }
    if (item.realLifeApplications === undefined && Array.isArray(origin.applications) && origin.applications.length) {
      item.realLifeApplications = origin.applications.filter(isPlainObject).map(function (app, index) {
        const field = textOf(app.field) || "Đời sống";
        const useCase = textOf(app.useCase) || textOf(app.title) || textOf(app.howItWorks) || field;
        return {
          id: String(item.id || "lesson") + "-app-legacy-" + (index + 1),
          field: field,
          icon: textOf(app.icon) || "spark",
          title: useCase,
          purpose: textOf(app.purpose) || useCase,
          howItConnects: textOf(app.howItWorks) || textOf(app.example) || useCase,
          concreteExample: textOf(app.example) || textOf(app.howItWorks),
          tags: [field]
        };
      });
    }
    return item;
  }

  function getCollection(name, seed) {
    const existing = read(name, null);
    if (Array.isArray(existing)) {
      const before = JSON.stringify(existing);
      const changed = { value: false };
      const list = Array.isArray(seed) ? seed : [];
      list.forEach(function (seedItem) {
        if (!isPlainObject(seedItem) || seedItem.id === undefined) {
          return;
        }
        const current = existing.find(function (item) {
          return isPlainObject(item) && item.id === seedItem.id;
        });
        if (!current) {
          const fresh = clone(seedItem);
          if (name === "lessons") {
            mapLegacyLesson(fresh);
          }
          existing.push(fresh);
          changed.value = true;
          return;
        }
        if (name === "lessons") {
          mapLegacyLesson(current);
        }
        fillMissing(current, seedItem);
      });
      if (changed.value || JSON.stringify(existing) !== before) {
        write(name, existing);
      }
      return existing;
    }
    const copy = clone(seed || []);
    if (name === "lessons" && Array.isArray(copy)) {
      copy.forEach(mapLegacyLesson);
    }
    write(name, copy);
    return copy;
  }

  function setCollection(name, items) {
    return write(name, items);
  }

  function migrate(seedData) {
    if (!seedData || typeof seedData !== "object") {
      return false;
    }
    Object.keys(seedData).forEach(function (name) {
      const seedValue = seedData[name];
      const existing = read(name, null);
      if (Array.isArray(seedValue)) {
        if (Array.isArray(existing)) {
          getCollection(name, seedValue);
        } else if (seedValue.length && isPlainObject(seedValue[0]) && seedValue[0].id !== undefined) {
          write(name, clone(seedValue));
        }
      } else if (isPlainObject(seedValue)) {
        getObject(name, seedValue);
      }
    });
    if (Array.isArray(seedData.lessons)) {
      const stored = read("lessons", null);
      if (Array.isArray(stored)) {
        const before = JSON.stringify(stored);
        stored.forEach(mapLegacyLesson);
        if (JSON.stringify(stored) !== before) {
          write("lessons", stored);
        }
      }
    }
    write("schemaVersion", SCHEMA_VERSION);
    return true;
  }

  function resetAll() {
    try {
      if (backend) {
        const doomed = [];
        for (let index = 0; index < backend.length; index += 1) {
          const storageKey = backend.key(index);
          if (storageKey && storageKey.indexOf(PREFIX) === 0) {
            doomed.push(storageKey);
          }
        }
        doomed.forEach(function (storageKey) {
          backend.removeItem(storageKey);
        });
        return true;
      }
      Object.keys(memory).forEach(function (storageKey) {
        if (storageKey.indexOf(PREFIX) === 0) {
          delete memory[storageKey];
        }
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  if (typeof window !== "undefined" && window.CL_DATA) {
    migrate(window.CL_DATA);
  }

  if (fileTransport) {
    installLinkSync();
  }

  return {
    prefix: PREFIX,
    schemaVersion: SCHEMA_VERSION,
    storageMode: storageMode,
    fileTransport: fileTransport,
    key: key,
    read: read,
    write: write,
    remove: remove,
    getObject: getObject,
    getCollection: getCollection,
    setCollection: setCollection,
    migrate: migrate,
    resetAll: resetAll,
    syncUrl: syncUrl
  };
})();
