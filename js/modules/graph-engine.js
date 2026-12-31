window.CLGraphEngine = (function () {
  const PALETTE = ['#2563EB', '#DC2626', '#059669', '#D97706', '#7C3AED', '#DB2777'];
  function normalize(source) {
    return source.trim().replace(/^[yz]\s*=\s*/i, '')
      .replace(/\|([^|]+)\|/g, 'abs($1)')
      .replace(/\b([xyabk])(?=(?:sin|cos|tan|ln|log|exp|abs|sqrt)\s*\()/g, '$1*')
      .replace(/\b[xyabk]{2,}\b/g, word => [...word].join('*'))
      .replace(/([xyabk])π/g, '$1*π').replace(/π([xyabk])/g, 'π*$1');
  }
  function mount(container, config, height = 285) {
    const mode = config.mode === '3d' ? '3d' : '2d';
    const expr = String(config.expr || '').slice(0, 1200);
    const params = Object.fromEntries(['a','b','k'].map(key => [key, Number.isFinite(config.params?.[key]) ? config.params[key] : 1]));
    const curves = (mode === '3d' ? [expr] : expr.split(/[;\n]/).filter(Boolean)).slice(0, 6).map(normalize);
    if (!curves.length) throw new Error('Nhập ít nhất một biểu thức.');
    const functions = curves.map(curve => CLVizMath.compile(curve, mode === '3d' ? ['x','y','a','b','k'] : ['x','a','b','k']));
    const error = functions.find(fn => !fn.ok);
    if (error) throw new Error(error.message);
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Đồ thị ' + mode.toUpperCase() + ': ' + expr);
    const stage = document.createElement('div');
    stage.className = 'viz-canvas-wrap cl-graph-stage'; stage.append(canvas); container.replaceChildren(stage);
    const bounds = {};
    for (const key of ['xMin','xMax','yMin','yMax']) {
      if (Number.isFinite(config.bounds?.[key])) bounds[key] = Math.max(-10000, Math.min(10000, config.bounds[key]));
    }
    const sliders = ['a','b','k'].filter(key => curves.some(curve => new RegExp('\\b' + key + '\\b').test(curve)))
      .map(name => ({ name, min: -5, max: 5, step: .1, default: params[name] }));
    const common = { ...bounds, params, sliders, height, color: '#1E3A8A', accent: '#9A4A0B', secondColor: '#2B52B0' };
    const graph = mode === '3d' ? CLViz3D.create(canvas, {
      ...common, expression: curves[0], camera: config.viewState?.camera,
      showGrid: config.showGrid !== false, gridN: config.gridN || 26, palette: config.palette,
      sectionAxis: config.sectionAxis, sectionAt: config.sectionAxis === 'y' ? config.y0 : config.x0
    }) : CLViz2D.create(canvas, {
      ...common, curves: curves.map((expression, index) => ({ expression, color: PALETTE[index % PALETTE.length], label: 'y = ' + expression })),
      showTangent: Boolean(config.tangent), tangentAt: config.viewState?.tangentAt ?? (Number(config.x0) || 0),
      shadeIntegral: Boolean(config.shadeIntegral), a: config.lower ?? -1, b: config.upper ?? 1
    });
    if (!graph) throw new Error('Không thể tạo Canvas.');
    if (mode === '2d' && config.viewState?.view) graph.setView(config.viewState.view);
    return graph;
  }
  function numerical(config) {
    const mode = config.mode === '3d';
    const parsed = CLVizMath.compile(normalize(String(config.expr || '').split(/[;\n]/)[0]), mode ? ['x','y','a','b','k'] : ['x','a','b','k']);
    if (!parsed.ok) throw new Error(parsed.message);
    const p = ['a','b','k'].map(key => config.params?.[key] ?? 1);
    const x = Number(config.x0) || 0, y = Number(config.y0) || 0, h = 1e-5;
    const f = (u, v) => mode ? parsed.fn(u,v,...p) : parsed.fn(u,...p);
    const dx = (f(x+h,y) - f(x-h,y)) / (2*h);
    if (mode) return { '∂f/∂x': dx, '∂f/∂y': (f(x,y+h) - f(x,y-h))/(2*h) };
    const a = config.lower ?? -1, b = config.upper ?? 1, step = (b-a)/200;
    let sum = f(a) + f(b);
    for (let i = 1; i < 200; i++) sum += (i % 2 ? 4 : 2) * f(a+i*step);
    return { 'f′(x₀)': dx, 'Giới hạn trái (ước lượng)': f(x-h), 'Giới hạn phải (ước lượng)': f(x+h), 'Tích phân Simpson': sum*step/3 };
  }
  return { mount, numerical };
})();
