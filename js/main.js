window.CLMain = (function () {
  const VERSION = "1.0.0";
  const TUTOR_EXCLUDED = [
    "exam-taking.html",
    "login.html",
    "register.html",
    "forgot-password.html",
    "403.html",
    "404.html"
  ];
  let started = false;
  let sourceStatus = null;

  function shouldMountTutor() {
    let file = "";
    try {
      file = String(location.pathname || "").split("/").pop().toLowerCase();
    } catch (error) {
      return true;
    }
    return TUTOR_EXCLUDED.indexOf(file) === -1;
  }

  function init() {
    if (started) {
      return;
    }
    started = true;
    document.documentElement.classList.add("cl-app-ready");

    if (window.CLModules && CLModules.dataSource) {
      CLModules.dataSource.subscribe(function (status) {
        sourceStatus = status;
        document.documentElement.setAttribute("data-cl-source", status.mode);
        document.documentElement.setAttribute("data-cl-source-label", status.label || "");
      });
      CLModules.dataSource.connect();
    }

    if (window.CLModules && CLModules.tutor && shouldMountTutor()) {
      CLModules.tutor.mount();
    }

    document.documentElement.setAttribute("data-cl-main", VERSION);
    if (typeof CustomEvent === "function") {
      try {
        document.dispatchEvent(new CustomEvent("cl:ready", {
          detail: {
            version: VERSION,
            source: sourceStatus
          }
        }));
      } catch (error) {
        return;
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    version: VERSION,
    init: init,
    source: function () {
      return sourceStatus;
    }
  };
})();
