window.CLMathToolbar = (function () {
  const groups = {
    'Giải tích': [['∫','\\int '],['∫ₐᵇ','\\int_{a}^{b} '],['∬','\\iint '],['∭','\\iiint '],['lim','\\lim_{x\\to a} '],['lim⁺','\\lim_{x\\to 0^+} '],['lim⁻','\\lim_{x\\to 0^-} '],['lim∞','\\lim_{x\\to\\infty} '],['d/dx','\\frac{d}{dx} '],['d²/dx²','\\frac{d^2}{dx^2} '],['∂/∂x','\\frac{\\partial}{\\partial x} '],['∂/∂y','\\frac{\\partial}{\\partial y} '],['∇','\\nabla '],['∑','\\sum '],['∏','\\prod '], ...'Δ ′ ∞ → ⇒ ⇔ ≈ ≠ ≤ ≥ ±'.split(' ')],
    'Đại số': [['a/b','\\frac{?}{b}','(?)/b'],['x²','{?}^2','(?)^2'],['x³','{?}^3','(?)^3'],['xⁿ','{?}^{n}','(?)^n'],['√','\\sqrt{?}','sqrt(?)'],['∛','\\sqrt[3]{?}','cbrt(?)'],['ⁿ√','\\sqrt[n]{?}','(?)^(1/n)'],['|x|','\\left|?\\right|','abs(?)'],['()','(?)','(?)'],['[]','[?]','(?)'],['{}','\\{?\\}','(?)'],['eˣ','e^{?}','exp(?)'],['10ˣ','10^{?}','10^(?)'],['logₐ','\\log_{a}{?}','log(?)/log(a)'],['!','{?}!','(?)!']],
    'Hàm số': 'sin cos tan cot arcsin arccos arctan sinh cosh tanh ln log'.split(' ').map(name => [name, '\\' + name + '(?)', name.replace(/^arc/, 'a') + '(?)']),
    'Biến': 'π e x y z t r θ φ α β λ Δx dx dy dz'.split(' ')
  };
  const GRAPH_SKIPPED_GROUPS = ['Giải tích'];
  const GRAPH_SKIPPED_KEYS = new Set(['dx', 'dy', 'dz', 'Δx', 'Δ']);
  function groupsFor(options) {
    return Object.keys(groups).filter(function (key) {
      return !(options.graph && GRAPH_SKIPPED_GROUPS.indexOf(key) !== -1);
    });
  }
  function mount(input, options = {}) {
    const bar = document.createElement('details');
    bar.className = 'math-toolbar';
    bar.open = Boolean(options.open);
    const summary = document.createElement('summary');
    summary.textContent = 'Bảng ký hiệu toán';
    const tabs = document.createElement('select');
    tabs.setAttribute('aria-label', 'Nhóm ký hiệu');
    groupsFor(options).forEach(function (key) { tabs.add(new Option(key, key)); });
    const keys = document.createElement('div');
    const controls = document.createElement('div');
    const preview = document.createElement('div');
    preview.hidden = true;
    const history = [];
    function edit(value, start = input.selectionStart, end = input.selectionEnd) {
      history.push([input.value, start, end]);
      if (history.length > 40) history.shift();
      input.setRangeText(value, start, end, 'end');
      input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function button(parent, label, action, title = label) {
      const control = document.createElement('button');
      control.type = 'button'; control.textContent = label; control.title = title;
      control.addEventListener('click', action);
      parent.append(control);
    }
    function draw() {
      keys.replaceChildren();
      for (const item of groups[tabs.value]) {
        const [label, source = label, graph = source] = Array.isArray(item) ? item : [item];
        if (options.graph && GRAPH_SKIPPED_KEYS.has(label)) continue;
        if (options.graph && options.shortcuts?.[label]) {
          button(keys, label, options.shortcuts[label], 'Khảo sát ' + label);
          continue;
        }
        if (options.graph && graph.includes('\\')) continue;
        button(keys, label, () => {
          const selection = input.value.slice(input.selectionStart, input.selectionEnd);
          let value = (options.graph ? graph : source).replace('?', selection || 'x');
          if (!options.graph && /[\\^_]/.test(value)) {
            const before = input.value.slice(0, input.selectionStart);
            if ((before.match(/(?<!\\)\$/g) || []).length % 2 === 0) value = '$' + value + '$';
          }
          edit(value);
        }, 'Chèn ' + label);
      }
    }
    tabs.addEventListener('change', draw);
    button(controls, '⌫', () => edit('', input.selectionStart === input.selectionEnd ? Math.max(0, input.selectionStart - 1) : input.selectionStart), 'Xóa ký tự trước');
    button(controls, 'AC', () => edit('', 0, input.value.length), 'Xóa toàn bộ');
    button(controls, 'Hoàn tác', () => {
      if (!history.length) return;
      const [value, start, end] = history.pop();
      input.value = value; input.focus(); input.setSelectionRange(start, end);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const show = () => { if (!preview.hidden) CLMath.text(preview, options.graph ? '$' + input.value + '$' : input.value); };
    button(controls, 'Hiển thị đẹp / Mã nguồn', () => { preview.hidden = !preview.hidden; show(); });
    input.addEventListener('input', show);
    if (options.apply) input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); options.apply(); }
    });
    bar.append(summary, tabs, keys, controls, preview);
    input.after(bar); draw();
    return bar;
  }
  return { mount };
})();
