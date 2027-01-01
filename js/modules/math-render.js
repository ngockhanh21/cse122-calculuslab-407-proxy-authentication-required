(function () {
  // Chỉ bỏ qua phần đã render (KaTeX/fallback); không bỏ qua cả .math-inline /
  // .math-block vì HTML tĩnh có thể dùng các lớp này làm chỗ chứa mã LaTeX gốc.
  const ignored = 'script,style,textarea,pre,code,input,option,.katex,.katex-display,.math-fallback';
  const expressions = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([^\n]+?)\\\)|\$([^\n$]+?)\$/g;
  const replacement = { frac: '', dfrac: '', tfrac: '', int: '∫', iint: '∬', iiint: '∭', lim: 'lim', sqrt: '√', sum: '∑', prod: '∏', partial: '∂', nabla: '∇', infty: '∞', to: '→', cdot: '·', times: '×', le: '≤', ge: '≥', pi: 'π', left: '', right: '' };
  function clean(source) {
    return source.replace(/\\(?:dfrac|tfrac|frac)\{([^{}]*)\}\{([^{}]*)\}/g, '($1) / ($2)')
      .replace(/\\([a-z]+)/gi, (_, name) => Object.hasOwn(replacement, name) ? replacement[name] : name)
      .replace(/[\\${}^_]/g, '');
  }
  function formula(source, display) {
    const node = document.createElement('span');
    node.className = display ? 'math-block' : 'math-inline';
    try {
      if (!window.katex || source.length > 4000) throw new Error('Formula unavailable');
      katex.render(source.replace(/→/g, '\\to ').replace(/∞/g, '\\infty ').replace(/∂/g, '\\partial '), node, {
        displayMode: display, trust: false, strict: 'ignore', maxExpand: 200, maxSize: 20
      });
    } catch (_) {
      node.textContent = clean(source);
      node.classList.add('math-fallback');
    }
    if (display && node.scrollWidth > node.clientWidth) node.tabIndex = 0;
    return node;
  }
  function render(root = document.body) {
    if (!root || root.closest?.(ignored)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (/[$\\]/.test(text.data) && !text.parentElement.closest(ignored)) nodes.push(text);
    }
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      let offset = 0;
      for (const match of node.data.matchAll(expressions)) {
        fragment.append(node.data.slice(offset, match.index), formula(match[1] || match[2] || match[3] || match[4], Boolean(match[1] || match[2])));
        offset = match.index + match[0].length;
      }
      if (offset) {
        fragment.append(node.data.slice(offset));
        node.replaceWith(fragment);
      }
    }
  }
  function text(target, source) {
    target.textContent = String(source ?? '');
    render(target);
  }
  window.CLMath = { render, text, formula };
  window.renderMath = render;
  document.addEventListener('DOMContentLoaded', () => {
    render();
    const root = document.querySelector('main');
    if (!root) return;
    new MutationObserver(records => {
      const parents = new Set();
      for (const record of records) {
        if (record.type === 'characterData') parents.add(record.target.parentElement);
        for (const node of record.addedNodes) parents.add(node.nodeType === 1 ? node : node.parentElement);
      }
      parents.forEach(render);
    }).observe(root, { subtree: true, childList: true, characterData: true });
  }, { once: true });
})();
