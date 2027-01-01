window.CLValidate = (function () {
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function firstError(value, rules) {
    const text = String(value == null ? "" : value).trim();
    const list = rules || [];
    for (let index = 0; index < list.length; index += 1) {
      const rule = list[index];
      if (rule.type === "required" && text === "") {
        return rule.message || "Vui lòng nhập thông tin.";
      }
      if (rule.type === "email" && text !== "" && !EMAIL_PATTERN.test(text)) {
        return rule.message || "Email chưa đúng định dạng.";
      }
      if (rule.type === "minLength" && text !== "" && text.length < rule.min) {
        return rule.message || "Cần tối thiểu " + rule.min + " ký tự.";
      }
      if (rule.type === "maxLength" && text.length > rule.max) {
        return rule.message || "Tối đa " + rule.max + " ký tự.";
      }
      if (rule.type === "numberRange" && text !== "") {
        const number = Number(text);
        if (Number.isNaN(number) || number < rule.min || number > rule.max) {
          return rule.message || "Giá trị phải nằm trong khoảng " + rule.min + " đến " + rule.max + ".";
        }
      }
      if (rule.type === "notPastDate" && text !== "") {
        const date = new Date(text);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (Number.isNaN(date.getTime()) || date < today) {
          return rule.message || "Ngày không được ở quá khứ.";
        }
      }
      if (rule.type === "match" && String(value == null ? "" : value) !== String(rule.value == null ? "" : rule.value)) {
        return rule.message || "Giá trị chưa khớp.";
      }
    }
    return "";
  }

  function fieldHolder(input) {
    return input.closest(".field");
  }

  function showError(input, message) {
    const holder = fieldHolder(input);
    const errorElement = holder ? holder.querySelector(".field-error") : null;
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.hidden = false;
    }
    input.setAttribute("aria-invalid", "true");
  }

  function clearError(input) {
    const holder = fieldHolder(input);
    const errorElement = holder ? holder.querySelector(".field-error") : null;
    if (errorElement) {
      errorElement.textContent = "";
      errorElement.hidden = true;
    }
    input.removeAttribute("aria-invalid");
  }

  function readRules(input, rules) {
    return typeof rules === "function" ? rules(input) : rules;
  }

  function validateInput(input, rules) {
    const message = firstError(input.value, readRules(input, rules));
    if (message) {
      showError(input, message);
      return false;
    }
    clearError(input);
    return true;
  }

  function attach(input, rules) {
    input.addEventListener("blur", function () {
      if (input.value !== "" || input.getAttribute("aria-invalid") === "true") {
        validateInput(input, rules);
      }
    });
    input.addEventListener("input", function () {
      if (input.getAttribute("aria-invalid") === "true") {
        validateInput(input, rules);
      }
    });
  }

  return {
    emailPattern: EMAIL_PATTERN,
    firstError: firstError,
    showError: showError,
    clearError: clearError,
    validateInput: validateInput,
    attach: attach
  };
})();
