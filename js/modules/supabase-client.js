/*
 * CalculusLab — lớp tải Supabase JS SDK (UMD từ CDN) và gọi Auth/RPC/Storage.
 *
 * SDK chỉ được tải khi js/supabase-config.js báo cấu hình hợp lệ (enabled: true,
 * url https + anonKey thật). Khi chưa bật, tệp này không gọi mạng, không thêm
 * thẻ script nên không phát sinh lỗi 404 trong console.
 */
window.CLSupabase = (function () {
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
  const SDK_TIMEOUT = 9000;
  const STORAGE_KEY = "calculuslab:supabase-auth";

  let sdkPromise = null;
  let clientPromise = null;
  let clientInstance = null;

  function config() {
    return window.CLSupabaseConfig ? window.CLSupabaseConfig.resolve() : { enabled: false, url: "", anonKey: "", bucket: "calculuslab-files" };
  }

  function enabled() {
    return Boolean(window.CLSupabaseConfig && window.CLSupabaseConfig.isConfigured());
  }

  function bucket() {
    return config().bucket || "calculuslab-files";
  }

  function load() {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      return Promise.resolve(window.supabase);
    }
    if (sdkPromise) {
      return sdkPromise;
    }
    sdkPromise = new Promise(function (resolve, reject) {
      if (typeof document === "undefined") {
        reject(new Error("Không có môi trường trình duyệt để tải Supabase SDK."));
        return;
      }
      let settled = false;
      const script = document.createElement("script");
      const timer = window.setTimeout(function () {
        if (settled) {
          return;
        }
        settled = true;
        sdkPromise = null;
        reject(new Error("Hết thời gian tải Supabase SDK từ CDN."));
      }, SDK_TIMEOUT);
      function finish(ok, detail) {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        if (ok && window.supabase && typeof window.supabase.createClient === "function") {
          resolve(window.supabase);
        } else {
          sdkPromise = null;
          reject(new Error(detail || "Không tải được Supabase SDK từ CDN."));
        }
      }
      script.src = SDK_URL;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.referrerPolicy = "origin";
      script.setAttribute("data-cl-supabase-sdk", "true");
      script.onload = function () {
        finish(true);
      };
      script.onerror = function () {
        finish(false, "Không tải được Supabase SDK từ CDN (kiểm tra mạng hoặc chặn CDN).");
      };
      (document.head || document.documentElement).appendChild(script);
    });
    return sdkPromise;
  }

  function client() {
    if (clientInstance) {
      return Promise.resolve(clientInstance);
    }
    if (clientPromise) {
      return clientPromise;
    }
    clientPromise = load().then(function (sdk) {
      const cfg = config();
      if (!window.CLSupabaseConfig || !window.CLSupabaseConfig.isConfigured(cfg)) {
        throw new Error("Cấu hình Supabase chưa đầy đủ hoặc vẫn là placeholder.");
      }
      clientInstance = sdk.createClient(cfg.url, cfg.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: STORAGE_KEY
        }
      });
      return clientInstance;
    }).catch(function (error) {
      clientPromise = null;
      throw error;
    });
    return clientPromise;
  }

  function translateError(error) {
    const raw = error && error.message ? String(error.message) : String(error || "");
    const lower = raw.toLowerCase();
    let message = raw || "Lỗi Supabase không xác định.";
    if (lower.indexOf("invalid login credentials") !== -1) {
      message = "Thông tin đăng nhập chưa đúng. Vui lòng kiểm tra lại tên đăng nhập/email và mật khẩu.";
    } else if (lower.indexOf("email not confirmed") !== -1) {
      message = "Email chưa được xác nhận. Hãy mở hộp thư để xác nhận hoặc liên hệ quản trị viên.";
    } else if (lower.indexOf("user already registered") !== -1 || lower.indexOf("already been registered") !== -1) {
      message = "Email này đã được đăng ký trên Supabase. Vui lòng đăng nhập hoặc dùng email khác.";
    } else if (lower.indexOf("password should be") !== -1 || lower.indexOf("weak password") !== -1) {
      message = "Mật khẩu quá yếu. Hãy dùng mật khẩu từ 8 ký tự trở lên.";
    } else if (lower.indexOf("rate limit") !== -1 || lower.indexOf("too many requests") !== -1) {
      message = "Supabase đang giới hạn tần suất yêu cầu. Vui lòng thử lại sau ít phút.";
    } else if (lower.indexOf("failed to fetch") !== -1 || lower.indexOf("networkerror") !== -1 || lower.indexOf("load failed") !== -1 || lower.indexOf("timeout") !== -1) {
      message = "Không kết nối được Supabase. Kiểm tra mạng rồi thử lại.";
    } else if (lower.indexOf("row-level security") !== -1 || (error && error.code === "42501")) {
      message = "Supabase từ chối thao tác do chính sách bảo mật (RLS). Tài khoản của bạn không có quyền thực hiện việc này.";
    } else if (lower.indexOf("duplicate key") !== -1 || (error && error.code === "23505")) {
      message = "Dữ liệu đã tồn tại trên Supabase (trùng khóa duy nhất).";
    } else if (error && error.code) {
      message = raw + " (" + error.code + ")";
    }
    const wrapped = new Error(message);
    if (error && error.code) {
      wrapped.code = error.code;
    }
    wrapped.cause = error;
    return wrapped;
  }

  function unwrap(result) {
    if (result && result.error) {
      throw translateError(result.error);
    }
    return result ? result.data : null;
  }

  function getSession() {
    return client().then(function (supabaseClient) {
      return supabaseClient.auth.getSession();
    }).then(function (result) {
      if (result && result.error) {
        throw translateError(result.error);
      }
      return result && result.data ? result.data.session || null : null;
    });
  }

  function signInWithPassword(email, password) {
    return client().then(function (supabaseClient) {
      return supabaseClient.auth.signInWithPassword({ email: email, password: password });
    }).then(function (result) {
      if (result && result.error) {
        throw translateError(result.error);
      }
      return result && result.data ? result.data : { session: null, user: null };
    });
  }

  function signUp(email, password, metadata) {
    return client().then(function (supabaseClient) {
      const payload = { email: email, password: password };
      if (metadata && typeof metadata === "object") {
        payload.options = { data: metadata };
      }
      return supabaseClient.auth.signUp(payload);
    }).then(function (result) {
      if (result && result.error) {
        throw translateError(result.error);
      }
      return result && result.data ? result.data : { session: null, user: null };
    });
  }

  function signOut() {
    return client().then(function (supabaseClient) {
      return supabaseClient.auth.signOut({ scope: "local" });
    }).then(function (result) {
      if (result && result.error) {
        throw translateError(result.error);
      }
      return true;
    });
  }

  function updatePassword(password) {
    return client().then(function (supabaseClient) {
      return supabaseClient.auth.updateUser({ password: password });
    }).then(function (result) {
      if (result && result.error) {
        throw translateError(result.error);
      }
      return true;
    });
  }

  function rpc(name, params) {
    return client().then(function (supabaseClient) {
      return supabaseClient.rpc(name, params || {});
    }).then(unwrap);
  }

  function storageUpload(bucketName, path, file, options) {
    return client().then(function (supabaseClient) {
      return supabaseClient.storage.from(bucketName || bucket()).upload(path, file, options || {});
    }).then(unwrap);
  }

  function createSignedUrl(bucketName, path, expiresIn) {
    return client().then(function (supabaseClient) {
      return supabaseClient.storage.from(bucketName || bucket()).createSignedUrl(path, expiresIn || 120);
    }).then(unwrap);
  }

  function storageRemove(bucketName, paths) {
    return client().then(function (supabaseClient) {
      return supabaseClient.storage.from(bucketName || bucket()).remove(paths);
    }).then(unwrap);
  }

  return {
    sdkUrl: SDK_URL,
    enabled: enabled,
    config: config,
    bucket: bucket,
    load: load,
    client: client,
    translateError: translateError,
    getSession: getSession,
    signInWithPassword: signInWithPassword,
    signUp: signUp,
    signOut: signOut,
    updatePassword: updatePassword,
    rpc: rpc,
    storageUpload: storageUpload,
    createSignedUrl: createSignedUrl,
    storageRemove: storageRemove
  };
})();
