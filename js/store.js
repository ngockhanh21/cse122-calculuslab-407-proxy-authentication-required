window.CLStore = (function () {
  const PREFIX = "calculuslab:";
  const SCHEMA_VERSION = 5;
  // Single source of truth for the three active course groups (Giải tích 1,
  // Giải tích 2, Ôn tập Giải tích THPT). Every catalog, classroom, admin and
  // teacher view filters by this list instead of hard-coding course titles.
  const COURSE_CATALOG = [
    { id: "c1", key: "calculus1", label: "Giải tích 1", shortLabel: "Giải tích 1", order: 1, tone: "violet" },
    { id: "c2", key: "calculus2", label: "Giải tích 2", shortLabel: "Giải tích 2", order: 2, tone: "teal" },
    { id: "c6", key: "review", label: "Ôn tập Giải tích THPT", shortLabel: "Ôn tập", order: 3, tone: "amber" }
  ];
  const COURSE_IDS = COURSE_CATALOG.map(function (item) { return item.id; });
  // Previous Giải tích 2 seed rows. Only replace rows that still match the old seed.
  const previousCalculus2Seed = {
    'c2-ch1': '10970:7ac2eaac',
    'c2-ch2': '10537:eb282846',
    'c2-ch3': '11327:c4fed7e1',
    'c2-ch4': '11424:0455f173',
    'c2-ch5': '12572:e009970f',
    'c2-ch6': '12137:fbcaaa4b',
    'lesson-c2-1': '28589:c677597e',
    'lesson-c2-2': '29476:97e53567',
    'lesson-c2-3': '29514:4cdddb52',
    'lesson-c2-4': '32704:fc9ed816',
    'lesson-c2-5': '31809:18afc9a9',
    'lesson-c2-6': '34251:84db4c02'
  };
  const authoritative = new Set(['accounts','courses','chapters','classLectures','assignments','assignmentSubmissions','exams','examAttempts','lectureQuestions','auditLogs','broadcasts','notifications']);
  const SYNC_HASH = "#cl=";
  const STAMP_NAME = "__stamp";
  const MAX_SYNC_URL_LENGTH = 200000;
  const memory = {};
  let backend = null;
  let storageMode = "memory";
  let fileTransport = false;
  let lastStamp = 0;

  let baselineReady = false;
  let baselineSeed = {};
  let baselineRaw = {};
  let baselineCanonical = {};
  let baselineItems = {};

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

  function canonical(value) {
    if (Array.isArray(value)) {
      return "[" + value.map(function (item) {
        return item === undefined ? "null" : canonical(item);
      }).join(",") + "]";
    }
    if (isPlainObject(value)) {
      const keys = Object.keys(value).sort();
      const parts = [];
      for (let i = 0; i < keys.length; i += 1) {
        const k = keys[i];
        if (value[k] !== undefined && typeof value[k] !== "function" && typeof value[k] !== "symbol") {
          parts.push(JSON.stringify(k) + ":" + canonical(value[k]));
        }
      }
      return "{" + parts.join(",") + "}";
    }
    return JSON.stringify(value);
  }

  function hasStableUniqueIds(list) {
    if (!Array.isArray(list) || !list.length) {
      return false;
    }
    const seen = {};
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!isPlainObject(item) || (typeof item.id !== "string" && typeof item.id !== "number")) {
        return false;
      }
      const idKey = (typeof item.id) + ":" + String(item.id);
      if (Object.prototype.hasOwnProperty.call(seen, idKey)) {
        return false;
      }
      seen[idKey] = true;
    }
    return true;
  }

  function normalizeSeedValue(name, seedValue) {
    const copy = clone(seedValue);
    if (name === "lessons" && Array.isArray(copy)) {
      copy.forEach(mapLegacyLesson);
    }
    return copy;
  }

  function buildBaseline(seedData) {
    try {
      if (!seedData || typeof seedData !== "object") {
        return false;
      }
      const nextSeed = {};
      const nextRaw = {};
      const nextCanonical = {};
      const nextItems = {};

      Object.keys(seedData).forEach(function (name) {
        const seedValue = seedData[name];
        if (!Array.isArray(seedValue) && !isPlainObject(seedValue)) {
          return;
        }
        nextSeed[name] = clone(seedValue);
        const normalized = normalizeSeedValue(name, seedValue);
        nextRaw[name] = JSON.stringify(normalized);
        nextCanonical[name] = canonical(normalized);
        if (Array.isArray(normalized) && hasStableUniqueIds(normalized)) {
          const byKey = {};
          const keys = [];
          normalized.forEach(function (item) {
            const idKey = (typeof item.id) + ":" + String(item.id);
            byKey[idKey] = canonical(item);
            keys.push({ key: idKey, id: item.id });
          });
          nextItems[name] = { byKey: byKey, keys: keys };
        }
      });

      baselineSeed = nextSeed;
      baselineRaw = nextRaw;
      baselineCanonical = nextCanonical;
      baselineItems = nextItems;
      baselineReady = true;
      return true;
    } catch (error) {
      baselineReady = false;
      return false;
    }
  }

  function computeArrayPatch(name, currentList) {
    const baseMap = baselineItems[name];
    if (!baseMap || !hasStableUniqueIds(currentList)) {
      return null;
    }
    const seen = {};
    const upserts = [];
    for (let i = 0; i < currentList.length; i += 1) {
      const item = currentList[i];
      const idKey = (typeof item.id) + ":" + String(item.id);
      seen[idKey] = true;
      const serialized = canonical(item);
      if (!Object.prototype.hasOwnProperty.call(baseMap.byKey, idKey) || baseMap.byKey[idKey] !== serialized) {
        upserts.push(item);
      }
    }
    const removed = [];
    for (let i = 0; i < baseMap.keys.length; i += 1) {
      const entry = baseMap.keys[i];
      if (!Object.prototype.hasOwnProperty.call(seen, entry.key)) {
        removed.push(entry.id);
      }
    }
    return { u: upserts, r: removed };
  }

  function applyArrayPatch(name, patch) {
    if (!baselineReady || !Object.prototype.hasOwnProperty.call(baselineSeed, name) || !Array.isArray(baselineSeed[name]) || !isPlainObject(patch)) {
      return false;
    }
    const base = normalizeSeedValue(name, baselineSeed[name]);
    const removed = {};
    if (Array.isArray(patch.r)) {
      patch.r.forEach(function (id) {
        if (typeof id === "string" || typeof id === "number") {
          removed[(typeof id) + ":" + String(id)] = true;
        }
      });
    }
    const result = base.filter(function (item) {
      if (!isPlainObject(item) || (typeof item.id !== "string" && typeof item.id !== "number")) {
        return true;
      }
      return !Object.prototype.hasOwnProperty.call(removed, (typeof item.id) + ":" + String(item.id));
    });
    const indexByKey = {};
    result.forEach(function (item, idx) {
      if (isPlainObject(item) && (typeof item.id === "string" || typeof item.id === "number")) {
        indexByKey[(typeof item.id) + ":" + String(item.id)] = idx;
      }
    });
    if (Array.isArray(patch.u)) {
      patch.u.forEach(function (item) {
        if (!isPlainObject(item) || (typeof item.id !== "string" && typeof item.id !== "number")) {
          return;
        }
        const idKey = (typeof item.id) + ":" + String(item.id);
        if (Object.prototype.hasOwnProperty.call(indexByKey, idKey)) {
          result[indexByKey[idKey]] = item;
        } else {
          indexByKey[idKey] = result.length;
          result.push(item);
        }
      });
    }
    return rawWrite(name, JSON.stringify(result));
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

  function collectDelta() {
    const d = {};
    const p = {};
    if (!backend) {
      return { d: d, p: p };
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
        if (typeof value !== "string") {
          continue;
        }
        if (!Object.prototype.hasOwnProperty.call(baselineRaw, name)) {
          d[name] = value;
          continue;
        }
        if (value === baselineRaw[name]) {
          continue;
        }
        let parsed = null;
        try {
          parsed = JSON.parse(value);
        } catch (error) {
          d[name] = value;
          continue;
        }
        if (canonical(parsed) === baselineCanonical[name]) {
          continue;
        }
        if (Array.isArray(parsed) && Object.prototype.hasOwnProperty.call(baselineItems, name)) {
          const patch = computeArrayPatch(name, parsed);
          if (patch && (patch.u.length || patch.r.length)) {
            p[name] = patch;
            continue;
          }
        }
        d[name] = value;
      }
    } catch (error) {
      return { d: d, p: p };
    }
    return { d: d, p: p };
  }

  function encodeEnvelope(envelope) {
    return btoa(bytesToBinary(new TextEncoder().encode(JSON.stringify(envelope))));
  }

  function encodeState(anchor, baseUrl) {
    const stamp = lastStamp || Date.now();
    const envelope = baselineReady
      ? { v: 2, at: stamp, d: {}, p: {} }
      : { v: 1, at: stamp, d: collectState() };

    if (baselineReady) {
      const delta = collectDelta();
      envelope.d = delta.d;
      if (Object.keys(delta.p).length) {
        envelope.p = delta.p;
      } else {
        delete envelope.p;
      }
    }

    if (anchor) {
      envelope.h = anchor;
    }

    const prefixLen = (baseUrl ? baseUrl.length : 0) + SYNC_HASH.length;
    let encoded = encodeEnvelope(envelope);
    if (prefixLen + encoded.length <= MAX_SYNC_URL_LENGTH) {
      return encoded;
    }

    const candidates = [];
    if (isPlainObject(envelope.p)) {
      Object.keys(envelope.p).forEach(function (name) {
        candidates.push({ bucket: "p", name: name, size: JSON.stringify(envelope.p[name]).length });
      });
    }
    if (isPlainObject(envelope.d)) {
      Object.keys(envelope.d).forEach(function (name) {
        candidates.push({ bucket: "d", name: name, size: String(envelope.d[name]).length });
      });
    }
    candidates.sort(function (a, b) {
      return b.size - a.size;
    });
    for (let i = 0; i < candidates.length && prefixLen + encoded.length > MAX_SYNC_URL_LENGTH; i += 1) {
      const item = candidates[i];
      delete envelope[item.bucket][item.name];
      if (item.bucket === "p" && !Object.keys(envelope.p).length) {
        delete envelope.p;
      }
      encoded = encodeEnvelope(envelope);
    }
    return prefixLen + encoded.length <= MAX_SYNC_URL_LENGTH ? encoded : "";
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
      const base = target.href.split("#")[0];
      const anchor = target.hash && target.hash.length > 1 ? target.hash.slice(1) : "";
      const encoded = encodeState(anchor, base);
      if (!encoded) {
        return url;
      }
      return base + SYNC_HASH + encoded;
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
    if (incoming.v !== 2 || baselineReady) {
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
    }
    Object.keys(incoming.d).forEach(function (name) {
      const value = incoming.d[name];
      if (typeof value === "string" && name && name !== STAMP_NAME && name !== "__probe__") {
        rawWrite(name, value);
      }
    });
    if (incoming.v === 2 && isPlainObject(incoming.p)) {
      Object.keys(incoming.p).forEach(function (name) {
        if (name && name !== STAMP_NAME && name !== "__probe__") {
          applyArrayPatch(name, incoming.p[name]);
        }
      });
    }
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
    function navigateTo(rawUrl, newTab) {
      let dest = rawUrl;
      try {
        dest = syncUrl(rawUrl);
      } catch (error) {
        dest = rawUrl;
      }
      if (newTab) {
        try {
          if (window.open(dest, "_blank")) {
            return;
          }
        } catch (error) {
          try {
            if (window.open(rawUrl, "_blank")) {
              return;
            }
          } catch (fallbackError) {
            // Tiếp tục fallback sang location.assign bên dưới
          }
        }
      }
      try {
        location.assign(dest);
      } catch (error) {
        if (dest !== rawUrl) {
          location.assign(rawUrl);
        } else {
          throw error;
        }
      }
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
      const wantsTab = event.ctrlKey || event.metaKey || (found.anchor.target && found.anchor.target !== "_self");
      navigateTo(found.url, Boolean(wantsTab));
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
      navigateTo(found.url, true);
    });
  }

  detectBackend();

  fileTransport = storageMode === "local" && typeof location !== "undefined" &&
    location.protocol === "file:" && location.origin !== "file://";

  if (fileTransport) {
    if (typeof window !== "undefined" && window.CL_DATA) {
      buildBaseline(window.CL_DATA);
    }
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

  function getCollection(name, seed, merge = false) {
    const existing = read(name, null);
    if (Array.isArray(existing)) {
      if (authoritative.has(name) && !merge) return existing;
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

  function courseCatalog() {
    return COURSE_CATALOG.map(function (item) { return Object.assign({}, item); });
  }

  function activeCourseIds() {
    return COURSE_IDS.slice();
  }

  function isActiveCourse(courseId) {
    return COURSE_IDS.indexOf(String(courseId || "")) !== -1;
  }

  function courseLabel(courseId) {
    const group = COURSE_CATALOG.find(function (item) { return item.id === courseId; });
    if (group) {
      return group.label;
    }
    const course = getCollection("courses", (window.CL_DATA && window.CL_DATA.courses) || [])
      .find(function (row) { return row.id === courseId; });
    return course ? (course.shortTitle || course.title || courseId) : String(courseId || "");
  }

  function activeCourses() {
    const rows = getCollection("courses", (window.CL_DATA && window.CL_DATA.courses) || []);
    const byId = new Map(rows.map(function (row) { return [row.id, row]; }));
    return COURSE_CATALOG.map(function (group) { return byId.get(group.id); })
      .filter(function (row) { return row && !["archived", "cancelled"].includes(row.status); });
  }

  function refreshCalculus2Seed(seedData) {
    for (const collection of ['lessons', 'chapters']) {
      const stored = read(collection, null);
      if (!Array.isArray(stored) || !Array.isArray(seedData[collection])) continue;
      const replacements = new Map(seedData[collection].filter(row => row.courseId === 'c2').map(row => [row.id, row]));
      let changed = false;
      const updated = stored.map(row => {
        if (!row || row.courseId !== 'c2' || !replacements.has(row.id)) return row;
        const previous = previousCalculus2Seed[row.id];
        const text = canonical(row);
        if (!previous || !previous.startsWith(text.length + ':')) return row;
        let hash = 2166136261;
        for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        if (previous !== text.length + ':' + (hash >>> 0).toString(16).padStart(8, '0')) return row;
        changed = true;
        return replacements.get(row.id);
      });
      if (changed) write(collection, updated);
    }
  }

  function migrate(seedData) {
    if (!seedData || typeof seedData !== "object") {
      return false;
    }
    if (fileTransport && !baselineReady) {
      buildBaseline(seedData);
    }
    if (seedData === window.CL_DATA) refreshCalculus2Seed(seedData);
    const upgrading = Number(read('schemaVersion', 0)) < SCHEMA_VERSION;
    Object.keys(seedData).forEach(function (name) {
      const seedValue = seedData[name];
      const existing = read(name, null);
      if (Array.isArray(seedValue)) {
        if (Array.isArray(existing)) {
          if (upgrading && ['assignments','exams'].includes(name)) {
            const byId = new Map(seedValue.map(item => [item.id, item]));
            write(name, existing.map(item => Object.assign({}, byId.get(item.id), item)));
          }
          getCollection(name, seedValue, upgrading);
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
    if (upgrading) {
      const accounts = read('accounts', []);
      if (accounts.some(account => account.status === 'approved')) {
        write('accounts', accounts.map(account => account.status === 'approved' ? { ...account, status: 'active' } : account));
      }
      const courses = read('courses', []);
      const authorFor = row => row.authorId || courses.find(course => course.id === row.courseId)?.instructorIds?.[0] || '';
      const publishedSeeds = new Set((seedData.assignments || []).filter(row => row.status === 'published').map(row => row.id));
      write('assignments', read('assignments', []).map(row => ({
        ...row, authorId: authorFor(row), instructions: row.instructions ?? row.description ?? row.title,
        maxScore: row.maxScore ?? 10, maxFileSizeMb: row.maxFileSizeMb ?? 10,
        status: row.status === 'open' && publishedSeeds.has(row.id) ? 'published' : row.status === 'published' ? 'published' : 'draft'
      })));
      write('exams', read('exams', []).map(row => ({
        ...row, authorId: authorFor(row), durationMinutes: row.durationMinutes ?? Math.max(1, Math.ceil((row.durationSec || 1800) / 60)),
        maxAttempts: row.maxAttempts ?? 1, status: row.status === 'published' ? 'published' : 'draft'
      })));
      write('chapters', read('chapters', []).map(row => ({ ...row, orderIndex: row.orderIndex ?? row.order ?? 1 })));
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
    courseCatalog: courseCatalog,
    activeCourseIds: activeCourseIds,
    isActiveCourse: isActiveCourse,
    courseLabel: courseLabel,
    activeCourses: activeCourses,
    migrate: migrate,
    resetAll: resetAll,
    syncUrl: syncUrl
  };
})();
