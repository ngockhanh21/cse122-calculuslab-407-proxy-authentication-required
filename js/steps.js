window.CLSteps = (function () {
  const CHECK_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.4l3 3L12.5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function escapeText(value) {
    return CLUI.escapeHtml(value);
  }

  function mount(container, options) {
    const settings = options || {};
    const steps = Array.isArray(settings.steps) ? settings.steps : [];
    let index = 0;
    let revealed = settings.revealed === true;

    container.innerHTML = '<div class="steps-list" role="list"></div>' +
      '<p class="visually-hidden" aria-live="polite" data-steps-live></p>';
    const list = container.querySelector(".steps-list");
    const live = container.querySelector("[data-steps-live]");

    function clamp(value) {
      return Math.max(0, Math.min(steps.length - 1, value));
    }

    function stateFor(position) {
      if (position < index || revealed) {
        return "done";
      }
      if (position === index) {
        return "current";
      }
      return "todo";
    }

    function stepMarkup(step, position) {
      const state = stateFor(position);
      const mark = state === "done" ? CHECK_ICON : String(position + 1);
      return '<article class="step-card is-' + state + '" role="listitem" aria-current="' +
        (state === "current" ? "step" : "false") + '">' +
        '<span class="step-index" aria-hidden="true">' + mark + "</span>" +
        '<div class="step-copy">' +
        '<p class="step-kicker">Bước ' + (position + 1) + "</p>" +
        '<h3 class="step-title">' + escapeText(step.title || "") + "</h3>" +
        '<div class="step-formula">' + escapeText(step.formula || "") + "</div>" +
        '<p class="step-note">' + escapeText(step.note || "") + "</p>" +
        "</div></article>";
    }

    function render(scrollToCurrent) {
      list.innerHTML = steps.map(stepMarkup).join("");
      if (live) {
        live.textContent = revealed ? "Đã hiện tất cả " + steps.length + " bước" :
          "Bước " + (index + 1) + " trên " + steps.length;
      }
      if (scrollToCurrent) {
        const current = list.querySelector(".step-card.is-current");
        if (current && current.scrollIntoView) {
          current.scrollIntoView({ block: "nearest" });
        }
      }
      if (settings.onChange) {
        settings.onChange(api);
      }
    }

    const api = {
      total: function () {
        return steps.length;
      },
      index: function () {
        return index;
      },
      revealed: function () {
        return revealed;
      },
      setSteps: function (nextSteps) {
        steps.length = 0;
        (nextSteps || []).forEach(function (step) {
          steps.push(step);
        });
        index = 0;
        revealed = false;
        render(false);
      },
      setIndex: function (value) {
        const next = clamp(Number(value) || 0);
        if (next === index) {
          render(false);
          return;
        }
        index = next;
        render(true);
      },
      next: function () {
        if (revealed) {
          return false;
        }
        if (index < steps.length - 1) {
          index += 1;
          render(true);
          return true;
        }
        return false;
      },
      prev: function () {
        if (index > 0) {
          index -= 1;
          render(true);
          return true;
        }
        return false;
      },
      showAll: function () {
        revealed = true;
        render(false);
      },
      reset: function () {
        index = 0;
        revealed = false;
        render(false);
      }
    };

    render(false);
    return api;
  }

  return { mount: mount };
})();
