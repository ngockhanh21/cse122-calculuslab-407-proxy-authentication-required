window.CLFloatingGraph = (function () {
  const defaults = { status: 'closed', mode: '2d', winW: 550, winH: 590, expressions: { '2d': 'sin(x); cos(x)', '3d': 'sin(sqrt(x^2+y^2))' }, views: {}, toolbarOpen: false };
  let state, button, panel, input, mode, graph, host, message, toolbar, settings;
  const cap = (val, low, high) => Math.min(Math.max(low, val), Math.max(low, high));
  function save(snapshot = true) {
    if (snapshot && graph) state.views[state.mode] = graph.getState();
    CLStore.write('floatingGraphState', state);
  }
  function layout() {
    const w = Math.min(state.winW, innerWidth * .92), h = Math.min(state.winH, innerHeight * .88);
    state.winX = cap(state.winX ?? 16, 0, innerWidth - w);
    state.winY = cap(state.winY ?? Math.max(8, innerHeight - h - 16), 0, innerHeight - h);
    state.btnX = cap(state.btnX ?? 16, 0, innerWidth - 50);
    state.btnY = cap(state.btnY ?? innerHeight - 66, 0, innerHeight - 50);
    const tutor = document.getElementById('clTutorLauncher')?.getBoundingClientRect();
    if (tutor?.width && state.btnX + 66 > tutor.left && state.btnX < tutor.right + 16 && state.btnY + 66 > tutor.top && state.btnY < tutor.bottom + 16) {
      if (tutor.left >= 66) state.btnX = tutor.left - 66;
      else state.btnY = Math.max(0, tutor.top - 66);
    }
    Object.assign(button.style, { left: state.btnX + 'px', top: state.btnY + 'px' });
    Object.assign(panel.style, { left: state.winX + 'px', top: state.winY + 'px', width: w + 'px', height: h + 'px' });
  }
  function drag(handle, start, move, end) {
    let pointer, origin, moved = false;
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || (event.target !== handle && event.target.closest('button,select'))) return;
      pointer = event.pointerId; origin = [event.clientX, event.clientY]; moved = false; start();
      try { handle.setPointerCapture(pointer); } catch (error) { /* bỏ qua nếu pointer không còn hoạt động */ }
    });
    handle.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      const dx = event.clientX-origin[0], dy = event.clientY-origin[1];
      if (moved || Math.hypot(dx,dy) >= 5) { moved = true; move(dx,dy); layout(); }
    });
    for (const type of ['pointerup','pointercancel']) handle.addEventListener(type, event => {
      if (event.pointerId !== pointer) return;
      pointer = undefined; end(moved, event.type === 'pointercancel');
    });
    handle.addEventListener('click', event => { if (moved && event.detail) { event.stopImmediatePropagation(); moved = false; } }, true);
  }
  function redraw() {
    if (graph) graph.destroy();
    graph = null;
    try {
      const view = state.views[state.mode];
      graph = CLGraphEngine.mount(host, { ...state.options, mode: state.mode, expr: input.value, params: view?.params, viewState: view });
      message.textContent = '';
    } catch (error) { host.replaceChildren(); message.textContent = error.message; }
  }
  function display(status, focus = false) {
    if (graph) { save(); graph.destroy(); graph = null; }
    state.status = status;
    if (status === 'open') {
      document.body.classList.add('cl-graph-front');
      document.body.classList.remove('cl-tutor-front');
    }
    panel.hidden = status !== 'open'; button.hidden = status === 'open';
    button.classList.toggle('is-minimized', status === 'minimized');
    mode.value = state.mode; input.value = state.expressions[state.mode];
    for (const control of settings.elements) {
      const value = state.options[control.name];
      if (control.type === 'checkbox') control.checked = Boolean(value);
      else control.value = value;
      control.parentElement.hidden = Boolean(control.dataset.mode && control.dataset.mode !== state.mode);
    }
    layout();
    if (status === 'open') { redraw(); if (focus) input.focus(); }
    else if (focus) button.focus();
    save(false);
  }
  function init() {
    if (panel || /\b(?:login|register|forgot-password|403|404)\.html$/.test(location.pathname)) return;
    state = { ...defaults, ...CLStore.read('floatingGraphState', {}) };
    state.options = { x0: 0, y0: 0, lower: -1, upper: 1, showGrid: true, gridN: 26, sectionAxis: '', palette: 'spectrum', ...state.options };
    button = document.createElement('button'); button.type = 'button'; button.className = 'cl-floating-graph-button';
    button.title = 'Đồ thị 2D/3D'; button.setAttribute('aria-label', button.title); button.textContent = '↗';
    panel = document.createElement('section'); panel.hidden = true; panel.className = 'cl-floating-graph'; panel.setAttribute('aria-label', button.title);
    panel.innerHTML = '<header><strong>Đồ thị 2D/3D</strong><select aria-label="Chế độ đồ thị"><option value="2d">2D</option><option value="3d">3D</option></select><button type="button" data-action="min" aria-label="Thu nhỏ">−</button><button type="button" data-action="max" aria-label="Phóng to hoặc khôi phục">□</button><button type="button" data-action="close" aria-label="Đóng">×</button></header><div class="cl-graph-body"><label>Biểu thức (ngăn các hàm 2D bằng dấu ;)<input class="input" type="text" maxlength="1200"></label><div class="cl-graph-actions"><button type="button" data-action="draw">Vẽ</button><button type="button" data-action="example">Ví dụ</button><button type="button" data-action="reset">Đặt lại góc nhìn</button><button type="button" data-action="png">PNG</button></div><p role="status"></p><div class="cl-graph-host"></div><button type="button" data-action="calculate">Tính tại x₀ = y₀ = 0</button></div><button type="button" class="cl-graph-resize" aria-label="Đổi kích thước bằng kéo hoặc phím mũi tên">◢</button>';
    input = panel.querySelector('input'); mode = panel.querySelector('select');
    host = panel.querySelector('.cl-graph-host'); message = panel.querySelector('[role=status]');
    const tools = document.createElement('details');
    tools.innerHTML = '<summary>Công cụ khảo sát</summary><fieldset><label>x₀ <input type="number" step="any" name="x0"></label><label>y₀ <input data-mode="3d" type="number" step="any" name="y0"></label><label><input data-mode="2d" type="checkbox" name="tangent"> Tiếp tuyến</label><label><input data-mode="2d" type="checkbox" name="shadeIntegral"> Tô miền tích phân</label><label>Cận dưới <input data-mode="2d" type="number" step="any" name="lower"></label><label>Cận trên <input data-mode="2d" type="number" step="any" name="upper"></label><label><input data-mode="3d" type="checkbox" name="showGrid"> Hiện lưới</label><label>Độ phân giải <select data-mode="3d" name="gridN"><option>16</option><option>26</option><option>40</option></select></label></fieldset>';
    settings = tools.querySelector('fieldset');
    const section = document.createElement('label');
    section.textContent = 'Mặt cắt ';
    const axis = document.createElement('select');
    axis.name = 'sectionAxis'; axis.dataset.mode = '3d';
    axis.add(new Option('Tắt', '')); axis.add(new Option('x = x₀', 'x')); axis.add(new Option('y = y₀', 'y'));
    section.append(axis); settings.append(section);
    const colors = document.createElement('label');
    colors.textContent = 'Màu độ cao ';
    const palette = document.createElement('select');
    palette.name = 'palette'; palette.dataset.mode = '3d';
    palette.add(new Option('Quang phổ', 'spectrum'));
    palette.add(new Option('Chàm – cam đào', 'indigo'));
    colors.append(palette); settings.append(colors);
    panel.querySelector('[data-action=calculate]').before(tools);
    panel.querySelector('[data-action=calculate]').textContent = 'Tính giá trị xấp xỉ';
    settings.addEventListener('change', event => {
      const control = event.target;
      if (!control.name) return;
      if (control.type === 'number' && !Number.isFinite(control.valueAsNumber)) return;
      save();
      let value = control.value;
      if (control.type === 'checkbox') value = control.checked;
      else if (control.type === 'number' || control.name === 'gridN') value = Number(value);
      state.options[control.name] = value;
      if (control.name === 'x0' && state.views[state.mode]) delete state.views[state.mode].tangentAt;
      redraw(); save(false);
    });
    const draw = () => { save(); redraw(); };
    const calculate = () => { tools.open = true; panel.querySelector('[data-action=calculate]').click(); };
    toolbar = CLMathToolbar.mount(input, { graph: true, open: state.toolbarOpen, apply: draw });
    toolbar.addEventListener('toggle', () => { state.toolbarOpen = toolbar.open; save(); });
    document.body.append(button, panel);
    // Hai lớp nổi (đồ thị và Gia sư AI) có thể chồng nhau: lớp nào vừa được
    // focus hoặc nhận thao tác chuột/chạm sẽ nổi lên trên lớp còn lại.
    function trackFrontLayer(target) {
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest('.cl-floating-graph, .cl-floating-graph-button')) {
        document.body.classList.add('cl-graph-front');
        document.body.classList.remove('cl-tutor-front');
      } else if (target.closest('.cl-tutor-panel, .cl-tutor-launcher')) {
        document.body.classList.add('cl-tutor-front');
        document.body.classList.remove('cl-graph-front');
      }
    }
    for (const type of ['pointerdown', 'focusin']) {
      document.addEventListener(type, event => trackFrontLayer(event.target), true);
    }
    button.addEventListener('click', () => display('open', true));
    input.addEventListener('input', () => { state.expressions[state.mode] = input.value; save(false); });
    mode.addEventListener('change', () => { save(); if (graph) graph.destroy(); graph = null; state.mode = mode.value; display('open'); });
    let restore;
    panel.addEventListener('click', event => {
      switch (event.target.dataset.action) {
        case 'min': display('minimized', true); break;
        case 'close': display('closed', true); break;
        case 'max':
          if (restore) { Object.assign(state, restore); restore = null; }
          else { restore = { winX: state.winX, winY: state.winY, winW: state.winW, winH: state.winH }; Object.assign(state, { winX: innerWidth*.04, winY: innerHeight*.06, winW: innerWidth*.92, winH: innerHeight*.88 }); }
          layout(); save(); break;
        case 'draw': draw(); break;
        case 'example': input.value = state.mode === '3d' ? 'sin(x)*cos(y)' : 'a*sin(x); x^2/4'; input.dispatchEvent(new Event('input')); draw(); break;
        case 'reset': graph?.resetView(); save(); break;
        case 'png': if (graph) { const a = document.createElement('a'); a.href = graph.canvas.toDataURL('image/png'); a.download = 'calculuslab-graph.png'; a.click(); } break;
        case 'calculate':
          try { const values = CLGraphEngine.numerical({ ...state.options, mode: state.mode, expr: input.value, params: graph?.getState().params }); message.textContent = Object.entries(values).map(([name, value]) => name + ': ' + (Number.isFinite(value) ? Number(value.toPrecision(6)) : 'không xác định')).join(' · '); }
          catch (error) { message.textContent = error.message; }
          break;
      }
    });
    panel.addEventListener('keydown', event => { if (event.key === 'Escape') display('minimized', true); });
    let bx,by,wx,wy,ww,wh;
    drag(button, () => { bx=state.btnX; by=state.btnY; }, (dx,dy) => { state.btnX=bx+dx; state.btnY=by+dy; }, () => save());
    drag(panel.querySelector('header'), () => { wx=state.winX; wy=state.winY; }, (dx,dy) => { state.winX=wx+dx; state.winY=wy+dy; }, () => save());
    const resize = panel.querySelector('.cl-graph-resize');
    function scale(dx,dy) { state.winW=cap(ww+dx,320,innerWidth*.92); state.winH=cap(wh+dy,360,innerHeight*.88); }
    drag(resize, () => { ww=state.winW; wh=state.winH; }, scale, () => save());
    for (const side of ['right', 'bottom']) {
      const edge = document.createElement('span');
      edge.className = 'cl-graph-resize-edge cl-graph-resize-' + side;
      edge.setAttribute('aria-hidden', 'true');
      panel.append(edge);
      drag(edge, () => { ww = state.winW; wh = state.winH; },
        (dx, dy) => scale(side === 'right' ? dx : 0, side === 'bottom' ? dy : 0), () => save());
    }
    resize.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault(); ww=state.winW; wh=state.winH;
      scale(event.key === 'ArrowLeft' ? -20 : event.key === 'ArrowRight' ? 20 : 0, event.key === 'ArrowUp' ? -20 : event.key === 'ArrowDown' ? 20 : 0); layout(); save();
    });
    host.addEventListener('pointerup', () => save()); host.addEventListener('input', () => save());
    host.addEventListener('wheel', () => setTimeout(save, 0), { passive: true });
    window.addEventListener('resize', () => { layout(); save(); });
    window.addEventListener('pagehide', () => save());
    display(state.status);
  }
  function open(config) {
    init(); if (!panel) return;
    if (graph) { save(); graph.destroy(); graph = null; }
    state.mode = config.mode === '3d' ? '3d' : '2d'; state.expressions[state.mode] = config.expr;
    state.views[state.mode] = { ...config.viewState, params: config.viewState?.params ?? config.params };
    for (const name of ['x0', 'y0', 'lower', 'upper', 'tangent', 'shadeIntegral', 'showGrid', 'gridN', 'sectionAxis', 'palette']) {
      if (config[name] !== undefined) state.options[name] = config[name];
    }
    display('open', true);
  }
  document.addEventListener('DOMContentLoaded', init, { once: true });
  return { init, open };
})();
