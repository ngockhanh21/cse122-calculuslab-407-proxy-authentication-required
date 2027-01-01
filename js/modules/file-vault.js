window.CLFileVault = (function () {
  const cache = new Map();
  let opening;
  const defaults = ['pdf', 'docx', 'doc', 'png', 'jpg', 'jpeg', 'webp', 'zip', 'txt', 'md'];
  function database() {
    if (!opening) opening = new Promise((resolve, reject) => {
      const request = indexedDB.open('calculuslab_files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => reject(new Error('IndexedDB không khả dụng.'));
    });
    return opening;
  }
  async function transaction(mode, operation) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('files', mode);
      const request = operation(tx.objectStore('files'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('Không thể truy cập kho tệp.'));
    });
  }

  // Trả về base API nếu đang dùng máy chủ CalculusLab dùng chung (có /api/files);
  // trả về "" khi chạy cục bộ hoặc JSON Server không hỗ trợ tệp.
  async function serverBase() {
    try {
      const source = window.CLModules && CLModules.dataSource;
      if (!source) return '';
      await source.ready();
      const state = source.status();
      return state && state.connected && state.server && state.base ? state.base : '';
    } catch (_) {
      return '';
    }
  }

  async function localSave(id, blob) {
    try {
      await transaction('readwrite', store => store.put(blob, id));
      return true;
    } catch (_) {
      cache.set(id, blob);
      return false;
    }
  }

  async function localRead(id) {
    if (cache.has(id)) return cache.get(id);
    try {
      return await transaction('readonly', store => store.get(id)) || null;
    } catch (_) {
      return null;
    }
  }

  async function localDelete(id) {
    cache.delete(id);
    try { await transaction('readwrite', store => store.delete(id)); } catch (_) { /* bỏ qua */ }
  }

  function supabaseAdapter() {
    try {
      if (window.CLSupabase && typeof window.CLSupabase.enabled === 'function' && window.CLSupabase.enabled() &&
        window.CLSupabaseAdapter && typeof window.CLSupabaseAdapter.enabled === 'function' && window.CLSupabaseAdapter.enabled()) {
        return window.CLSupabaseAdapter;
      }
    } catch (_) { /* bỏ qua */ }
    return null;
  }

  function isSupabaseSource() {
    const source = window.CLModules && CLModules.dataSource;
    const state = source && typeof source.status === 'function' ? source.status() : null;
    return Boolean(state && state.mode === 'supabase' && supabaseAdapter());
  }

  function fileId(reference) {
    return reference && typeof reference === 'object' ? reference.id : reference;
  }

  function supabaseMeta(reference) {
    if (reference && typeof reference === 'object' && reference.storage === 'supabase') return reference;
    const adapter = supabaseAdapter();
    if (!adapter || typeof adapter.resolveFileMeta !== 'function') return null;
    const meta = adapter.resolveFileMeta(reference);
    return meta && meta.storage === 'supabase' ? meta : null;
  }

  async function saveFile(file, options = {}) {
    const config = CLStore.getObject('systemConfig', CL_DATA.systemConfig);
    if (config.allowFileUpload === false) throw new Error('Hệ thống đã tắt tải tệp.');
    const extension = String(file.name).split('.').pop().toLowerCase();
    const limit = Math.min(Number(config.maxUploadSizeMb) || 10, Number(options.maxFileSizeMb) || 10);
    if (!file.name.includes('.') || !(options.allowedExtensions?.length ? options.allowedExtensions : defaults).includes(extension)) {
      throw new Error('Định dạng tệp không được phép: ' + file.name);
    }
    if (file.size > limit * 1024 * 1024) throw new Error('Tệp vượt giới hạn ' + limit + ' MB: ' + file.name);
    if (isSupabaseSource()) {
      // Supabase Storage: bucket private, tải lên theo phân quyền RLS của tài khoản đang đăng nhập.
      return supabaseAdapter().uploadFile(file, options || {});
    }
    const id = 'file-' + (crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
    const savedLocally = await localSave(id, file);
    const meta = { id, name: file.name, mime: file.type, size: file.size, storage: savedLocally ? 'idb' : 'memory', uploadedAt: new Date().toISOString() };

    // Khi dùng máy chủ dùng chung: tải tệp lên để máy khác (ví dụ Sinh viên) mở được.
    const base = await serverBase();
    if (base) {
      try {
        const response = await fetch(base + '/files', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-CL-File-Id': id,
            'X-CL-File-Name': encodeURIComponent(file.name),
            'X-CL-File-Mime': file.type || 'application/octet-stream'
          },
          body: file
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const remote = await response.json().catch(() => null);
        meta.storage = 'server';
        meta.remote = true;
        if (remote && remote.uploadedAt) meta.uploadedAt = remote.uploadedAt;
      } catch (error) {
        await localDelete(id);
        throw new Error('Không tải được tệp lên máy chủ: ' + file.name + '. ' + (error && error.message ? error.message : 'Lỗi mạng') + ' Hãy kiểm tra kết nối rồi thử lại.');
      }
    }
    return meta;
  }

  async function getFileBlob(reference) {
    const supabase = supabaseMeta(reference);
    if (supabase) {
      const adapter = supabaseAdapter();
      return adapter && typeof adapter.signedBlob === 'function' ? adapter.signedBlob(supabase) : null;
    }
    const id = fileId(reference);
    if (cache.has(id)) return cache.get(id);
    const local = await localRead(id);
    if (local) return local;
    const base = await serverBase();
    if (!base) return null;
    try {
      const response = await fetch(base + '/files/' + encodeURIComponent(id), { cache: 'no-store' });
      if (!response.ok) return null;
      const blob = await response.blob();
      cache.set(id, blob);
      // Lưu đệm vào IndexedDB để lần xem sau không cần tải lại.
      transaction('readwrite', store => store.put(blob, id)).catch(() => {});
      return blob;
    } catch (_) {
      return null;
    }
  }

  async function getFileUrl(reference, mime) {
    const blob = await getFileBlob(reference);
    if (!blob) return null;
    const url = URL.createObjectURL(mime ? blob.slice(0, blob.size, mime) : blob);
    return { url, revoke: () => URL.revokeObjectURL(url) };
  }

  async function deleteFile(reference) {
    const supabase = supabaseMeta(reference);
    if (supabase) {
      const adapter = supabaseAdapter();
      if (adapter && typeof adapter.removeFile === 'function') await adapter.removeFile(supabase);
      return;
    }
    const id = fileId(reference);
    await localDelete(id);
    const base = await serverBase();
    if (base) {
      try { await fetch(base + '/files/' + encodeURIComponent(id), { method: 'DELETE' }); } catch (_) { /* bỏ qua */ }
    }
  }

  function clearFilesByIds(ids) {
    return Promise.allSettled(ids.map(deleteFile));
  }
  return { defaults: defaults.slice(), saveFile, getFileBlob, getFileUrl, deleteFile, clearFilesByIds };
})();
