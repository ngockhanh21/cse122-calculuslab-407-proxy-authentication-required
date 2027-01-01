/*
 * CalculusLab — cấu hình Supabase phía trình duyệt.
 *
 * Mặc định TẮT (enabled: false) để toàn bộ hành vi cũ (json-server / db.json /
 * localStorage) giữ nguyên. Muốn bật, tạo tệp js/supabase-config.local.js
 * (đã nằm trong .gitignore, xem js/supabase-config.local.js.example) hoặc đặt
 * window.CL_SUPABASE_CONFIG trước khi nạp tệp này, hoặc ghi đè tạm trong
 * localStorage với khóa "calculuslab:supabase-config".
 *
 * TUYỆT ĐỐI không đặt service_role key / mật khẩu DB ở đây: chỉ dùng URL dự án
 * và anon (publishable) key — đây là khóa công khai, an toàn nhờ RLS.
 *
 * Khi triển khai thật (xem docs/vercel-supabase-deploy.md bước 4): sửa trực tiếp
 * đối tượng window.CL_SUPABASE_CONFIG ngay bên dưới (enabled: true + url + anonKey),
 * hoặc đặt window.CL_SUPABASE_LOCAL_CONFIG trong js/supabase-config.local.js
 * (không commit) nạp trước tệp này, hoặc ghi đè tạm trong localStorage với khóa
 * "calculuslab:supabase-config" (tiện test nhanh trên một trình duyệt).
 */
window.CL_SUPABASE_CONFIG = window.CL_SUPABASE_CONFIG || {
  enabled: true,
url: "https://rzhtfhvoapuwuklyuavl.supabase.co",
anonKey: "sb_publishable_O2yMmy0mkt3tE698yK9V1A_TfM6wkVp",
  bucket: "calculuslab-files",
  usernameEmailDomain: "calculuslab.edu.vn"
};

window.CLSupabaseConfig = (function () {
  const STORAGE_KEY = "calculuslab:supabase-config";
  const DEFAULTS = {
    enabled: false,
    url: "",
    anonKey: "",
    bucket: "calculuslab-files",
    usernameEmailDomain: "calculuslab.edu.vn"
  };
  const PLACEHOLDER_PATTERN = /(YOUR_|PLACEHOLDER|CHANGE_ME|REPLACE_|<[^>]+>|\.\.\.)/i;
  const SUPABASE_URL_PATTERN = /^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.supabase\.(co|in|net)(?::\d+)?\/?$/i;

  function readStoredOverride() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function resolve() {
    const merged = Object.assign(
      {},
      DEFAULTS,
      window.CL_SUPABASE_CONFIG && typeof window.CL_SUPABASE_CONFIG === "object" ? window.CL_SUPABASE_CONFIG : {},
      window.CL_SUPABASE_LOCAL_CONFIG && typeof window.CL_SUPABASE_LOCAL_CONFIG === "object" ? window.CL_SUPABASE_LOCAL_CONFIG : {},
      readStoredOverride()
    );
    merged.enabled = merged.enabled === true;
    merged.url = String(merged.url || "").trim().replace(/\/+$/, "");
    merged.anonKey = String(merged.anonKey || "").trim();
    merged.bucket = String(merged.bucket || DEFAULTS.bucket).trim() || DEFAULTS.bucket;
    merged.usernameEmailDomain = String(merged.usernameEmailDomain || DEFAULTS.usernameEmailDomain).trim().replace(/^@+/, "") || DEFAULTS.usernameEmailDomain;
    return merged;
  }

  function isValidKey(key) {
    const value = String(key || "").trim();
    if (!value || value.length < 20) {
      return false;
    }
    if (PLACEHOLDER_PATTERN.test(value)) {
      return false;
    }
    // anon key của Supabase là JWT (ba phần) hoặc publishable key dạng sb_publishable_...
    return value.split(".").length === 3 || /^sb_publishable_[A-Za-z0-9_-]+$/.test(value);
  }

  function isValidUrl(url) {
    const value = String(url || "").trim();
    if (!value || PLACEHOLDER_PATTERN.test(value)) {
      return false;
    }
    return SUPABASE_URL_PATTERN.test(value);
  }

  function isConfigured(config) {
    const cfg = config || resolve();
    return cfg.enabled === true && isValidUrl(cfg.url) && isValidKey(cfg.anonKey);
  }

  function reason(config) {
    const cfg = config || resolve();
    if (cfg.enabled !== true) {
      return "Supabase đang tắt (enabled: false) — dùng nguồn dữ liệu cũ.";
    }
    if (!isValidUrl(cfg.url)) {
      return "Supabase url chưa hợp lệ (cần https://<project-ref>.supabase.co).";
    }
    if (!isValidKey(cfg.anonKey)) {
      return "Supabase anonKey chưa hợp lệ hoặc vẫn là placeholder.";
    }
    return "";
  }

  return {
    defaults: Object.assign({}, DEFAULTS),
    storageKey: STORAGE_KEY,
    resolve: resolve,
    isConfigured: isConfigured,
    isValidUrl: isValidUrl,
    isValidKey: isValidKey,
    reason: reason
  };
})();
