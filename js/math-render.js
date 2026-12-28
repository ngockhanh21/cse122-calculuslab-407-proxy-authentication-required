(function () {
  "use strict";

  const delimiters = [
    { left: "$$", right: "$$", display: true },
    { left: "$", right: "$", display: false }
  ];
  const ignoredTags = ["script", "noscript", "style", "textarea", "pre", "code", "input", "option"];

  window.renderMath = function (root = document.body) {
    const target = root || document.body;
    if (!target || typeof window.renderMathInElement !== "function") {
      return false;
    }

    window.renderMathInElement(target, {
      delimiters: delimiters,
      throwOnError: false,
      ignoredTags: ignoredTags
    });
    return true;
  };

  function renderInitialMath() {
    window.renderMath(document.body);
    observeDynamicMath();
  }

  function observeDynamicMath() {
    if (typeof window.MutationObserver !== "function") {
      return;
    }

    const root = document.querySelector("main") || document.body;
    if (!root) {
      return;
    }
    const observer = new window.MutationObserver(function (records) {
      const addedRoots = new Set();
      records.forEach(function (record) {
        if (record.type === "characterData" && record.target.parentElement) {
          addedRoots.add(record.target.parentElement);
        }
        Array.prototype.forEach.call(record.addedNodes, function (node) {
          if (node.nodeType === 1) {
            addedRoots.add(node);
          } else if (node.nodeType === 3 && node.parentElement) {
            addedRoots.add(node.parentElement);
          }
        });
      });
      addedRoots.forEach(function (element) {
        window.renderMath(element);
      });
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderInitialMath, { once: true });
  } else {
    renderInitialMath();
  }
})();
