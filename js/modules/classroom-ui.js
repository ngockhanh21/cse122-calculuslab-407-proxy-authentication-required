window.CLClassUI = (function () {
  function el(tag, text, attributes = {}) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    for (const [key, value] of Object.entries(attributes)) if (value != null) node.setAttribute(key, value);
    return node;
  }
  function button(label, action, style = 'outline') {
    const node = el('button', label, { type: 'button', class: 'btn btn-' + style });
    node.addEventListener('click', async () => {
      if (node.disabled) return;
      node.disabled = true;
      try { await action(); } catch (error) { status(error.message, true); }
      finally { node.disabled = false; }
    });
    return node;
  }
  function status(text, error = false) {
    const node = document.getElementById('class-status');
    node.textContent = text;
    node.classList.toggle('is-error', error);
  }
  function block(text) {
    const node = el('div', null, { class: 'cl-rich' });
    CLMath.text(node, text);
    return node;
  }
  function field(parent, label, value, options = {}) {
    const wrapper = el('label', label, { class: 'cl-field' });
    const input = el(options.choices ? 'select' : options.area ? 'textarea' : 'input', null, { class: options.area ? 'textarea' : 'input', type: options.type, rows: options.area ? 4 : null, step: options.step, min: options.min, max: options.max });
    if (options.choices) for (const [key, name] of options.choices) input.add(new Option(name, key));
    if (options.type === 'checkbox') input.checked = Boolean(value);
    else input.value = value ?? '';
    wrapper.append(input); parent.append(wrapper);
    if (options.math) CLMathToolbar.mount(input);
    return input;
  }
  function columns(root, wide = false) {
    const grid = el('div', null, { class: 'cl-columns' + (wide ? ' cl-three' : '') });
    const panels = Array.from({ length: wide ? 3 : 2 }, () => el('section', null, { class: 'card cl-panel' }));
    grid.append(...panels); root.append(grid); return panels;
  }
  function actions(parent, ...items) { const row = el('div', null, { class: 'cl-actions' }); row.append(...items); parent.append(row); return row; }
  function courseName(id) { return CLClassroom.find('courses', id)?.shortTitle || CLClassroom.find('courses', id)?.title || 'Khóa học'; }
  function date(value) { return value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('vi-VN') : 'Không giới hạn'; }
  function localDate(value) { if (!value || !Number.isFinite(Date.parse(value))) return ''; const d = new Date(value); return new Date(+d - d.getTimezoneOffset()*60000).toISOString().slice(0,16); }
  function iso(input) { return input.value ? new Date(input.value).toISOString() : null; }
  function link(text, href) { return el('a', text, { class: 'btn btn-outline', href }); }
  function filesPanel(parent, getFiles, remove) {
    const list = el('div', null, { class: 'cl-files' });
    const preview = el('div'); let release;
    function clear() { if (release) release(); release = null; preview.replaceChildren(); }
    async function view(meta, download) {
      clear();
      const ext = meta.name.split('.').pop().toLowerCase();
      const imageType = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }[ext];
      if (!download && ['txt','md'].includes(ext)) {
        const blob = await CLFileVault.getFileBlob(meta);
        if (!blob) throw new Error('Tệp chỉ khả dụng trên trình duyệt đã tải lên.');
        preview.append(el('pre', await blob.text())); return;
      }
      const url = await CLFileVault.getFileUrl(meta, download ? 'application/octet-stream' : imageType || 'application/pdf');
      if (!url) throw new Error('Không tìm thấy tệp trên trình duyệt này.');
      if (download) { el('a', null, { href: url.url, download: meta.name }).click(); setTimeout(url.revoke, 30000); return; }
      release = url.revoke;
      if (imageType) {
        const img = el('img', null, { src: url.url, alt: meta.name });
        preview.append(img, button('Đổi kích thước ảnh', () => img.classList.toggle('is-zoomed')));
      } else preview.append(el('iframe', null, { src: url.url, title: meta.name, sandbox: '' }));
    }
    function render() {
      clear(); list.replaceChildren();
      for (const meta of getFiles()) {
        const row = actions(list, el('span', meta.name + ' · ' + Math.ceil(meta.size/1024) + ' KB' + (meta.storage === 'memory' ? ' · Chỉ lưu trong phiên' : '')));
        if (/\.(png|jpe?g|webp|pdf|txt|md)$/i.test(meta.name)) row.append(button('Xem trước', () => view(meta, false)));
        row.append(button('Tải xuống', () => view(meta, true)));
        if (remove) row.append(button('Gỡ tệp', async () => { await remove(meta); render(); }));
      }
    }
    parent.append(list, preview); render();
    const observer = new MutationObserver(() => { if (!list.isConnected) { clear(); observer.disconnect(); } });
    observer.observe(parent.closest('main') || document.body, { childList: true, subtree: true });
    return render;
  }
  function upload(parent, files, options = {}) {
    // Giữ cả metadata (không chỉ id) để tệp Supabase còn xóa được từ thiết bị khác khi bấm Hủy.
    const initial = new Map(files.map(file => [file.id, file]));
    const drop = el('label', 'Kéo thả hoặc chọn tệp', { class: 'cl-drop' });
    const input = el('input', null, { type: 'file', multiple: '' });
    drop.append(input); parent.append(drop);
    const render = filesPanel(parent, () => files, async file => {
      files.splice(files.indexOf(file), 1);
      if (!initial.has(file.id)) await CLFileVault.clearFilesByIds([file]);
    });
    async function add(selected) {
      for (const file of selected) {
        try { files.push(await CLFileVault.saveFile(file, typeof options === 'function' ? options() : options)); }
        catch (error) { status(error.message, true); }
      }
      render(); input.value = '';
    }
    input.addEventListener('change', () => add([...input.files]));
    drop.addEventListener('dragover', event => event.preventDefault());
    drop.addEventListener('drop', event => { event.preventDefault(); add([...event.dataTransfer.files]); });
    return async () => CLFileVault.clearFilesByIds([...initial.values()].filter(file => !files.some(item => item.id === file.id)));
  }
  function graphPanel(parent, config) {
    const box = el('div', null, { class: 'cl-graph-card' });
    box.append(el('h3', config.title || 'Đồ thị minh họa'));
    const host = el('div'); box.append(host); parent.append(box);
    let graph;
    try { graph = CLGraphEngine.mount(host, config); }
    catch (error) { host.textContent = error.message; }
    box.append(button('Mở trong cửa sổ đồ thị nổi', () => CLFloatingGraph.open({ ...config, viewState: graph?.getState() || config.viewState })));
    if (config.note) box.append(block(config.note));
    if (graph) {
      const expressions = String(config.expr || '').split(/[;\n]/).map(value => value.trim()).filter(Boolean).slice(0, 6);
      if (expressions.length) {
        const legend = el('div', null, { class: 'cl-graph-legend', 'aria-label': 'Chú thích đồ thị' });
        const colors = ['#2563EB', '#DC2626', '#059669', '#D97706', '#7C3AED', '#DB2777'];
        expressions.forEach((expression, index) => {
          const item = el('span', null, { class: 'cl-graph-key' });
          const swatch = el('i', null, { 'aria-hidden': 'true' });
          swatch.style.background = colors[index % colors.length];
          item.append(swatch, el('span', 'y = ' + expression));
          legend.append(item);
        });
        box.append(legend);
      }
      const observer = new MutationObserver(() => { if (!box.isConnected) { graph.destroy(); observer.disconnect(); } });
      observer.observe(parent.closest('main') || document.body, { childList: true, subtree: true });
    }
  }
  async function boot(role, render, options) {
    const root = document.getElementById('class-app');
    if (!root) return;
    const opts = options || {};
    const page = document.body.dataset.classPage || '';
    // Khi máy khác cập nhật dữ liệu (giảng viên đăng/gỡ bài):
    // - Sinh viên: tự vẽ lại nội dung tại chỗ nếu không đang gõ dữ liệu.
    // - Giáo viên/Quản trị viên: chỉ hiện dải nhắc để không làm mất bản nháp đang soạn.
    const canAuto = opts.autoRefresh === true || (opts.autoRefresh !== false && role === 'student');
    const silentWhenNoRefresh = role === 'student' && page === 'exams';
    let refresh = null;
    let dirty = false;
    let pendingRemote = false;
    let live = null;

    function ensureLive() {
      if (live && live.isConnected) return live;
      live = el('div', null, { id: 'class-live', class: 'cl-live', role: 'status', 'aria-live': 'polite', hidden: '' });
      const text = el('span', 'Có nội dung mới được cập nhật từ máy chủ.');
      const action = el('button', 'Cập nhật nội dung', { type: 'button', class: 'btn btn-outline btn-sm' });
      action.addEventListener('click', function () {
        pendingRemote = false;
        if (typeof refresh === 'function') {
          runRefresh();
        } else if (!root.querySelector('.cl-clock')) {
          load();
        } else {
          hideLive();
        }
      });
      live.append(text, action);
      root.parentNode.insertBefore(live, root);
      return live;
    }

    function showLive() {
      const node = ensureLive();
      node.hidden = false;
    }

    function hideLive() {
      if (live) live.hidden = true;
    }

    function isEditing() {
      const active = document.activeElement;
      if (!active || !root.contains(active)) return false;
      return Boolean(active.closest && active.closest('input, textarea, select, [contenteditable="true"]'));
    }

    function runRefresh() {
      if (typeof refresh !== 'function') return false;
      // Đang trong phòng thi (.cl-clock) thì tuyệt đối không vẽ lại giao diện.
      if (root.querySelector('.cl-clock')) return false;
      dirty = false;
      hideLive();
      try {
        refresh();
      } catch (error) {
        return false;
      }
      return true;
    }

    function onRemoteChange() {
      // Đang trong phòng thi (.cl-clock): tuyệt đối không vẽ lại, không hiện dải nhắc.
      if (root.querySelector('.cl-clock') || (silentWhenNoRefresh && typeof refresh !== 'function')) {
        hideLive();
        return;
      }
      pendingRemote = true;
      if (canAuto && typeof refresh === 'function' && !dirty && !isEditing()) {
        pendingRemote = false;
        if (runRefresh()) status('Đã cập nhật nội dung mới từ máy chủ.');
        return;
      }
      showLive();
    }

    root.addEventListener('input', function () {
      dirty = true;
    });

    if (window.CLModules && CLModules.dataSource && typeof CLModules.dataSource.onChange === 'function') {
      CLModules.dataSource.onChange(function (info) {
        if (info && info.origin === 'remote') onRemoteChange();
      });
    }

    function load() {
      refresh = null;
      dirty = false;
      pendingRemote = false;
      hideLive();
      root.replaceChildren(el('p', 'Đang tải…'));
      Promise.resolve(window.CLModules?.dataSource?.ready()).then(() => {
        const user = CL_AUTH.requireRole(role);
        if (!user) return;
        const config = CLStore.getObject('systemConfig', CL_DATA.systemConfig);
        if (config.maintenanceMode && user.role !== 'admin') { root.replaceChildren(el('h2','Hệ thống đang bảo trì'), el('p','Vui lòng quay lại sau.')); return; }
        if (CLAPI.failureEnabled()) throw new Error('Không thể tải dữ liệu. Vui lòng thử lại.');
        root.replaceChildren(); status('');
        const result = render(root, user);
        refresh = typeof result === 'function' ? result : null;
      }).catch(error => root.replaceChildren(el('p', error.message), button('Thử lại', load)));
    }
    load();
  }
  return { el, button, status, block, field, columns, actions, courseName, date, localDate, iso, link, filesPanel, upload, graphPanel, boot };
})();
