window.CLExpr = (function () {
  const FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    exp: Math.exp,
    ln: Math.log,
    sqrt: Math.sqrt,
    abs: Math.abs
  };

  const CONSTANTS = {
    pi: Math.PI,
    e: Math.E
  };

  const PRECEDENCE = {
    "+": 1,
    "-": 1,
    "*": 2,
    "/": 2,
    "u-": 3,
    "^": 4
  };

  const RIGHT_ASSOC = {
    "^": true,
    "u-": true
  };

  function fail(message) {
    return { ok: false, message: message };
  }

  function normalize(input) {
    return String(input == null ? "" : input)
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/π/g, "pi")
      .replace(/√/g, "sqrt");
  }

  function tokenize(raw) {
    const text = normalize(raw).trim();
    if (!text) {
      return fail("Hãy nhập biểu thức hàm số.");
    }
    const tokens = [];
    let index = 0;
    let previous = null;

    function push(token) {
      tokens.push(token);
      previous = token;
    }

    while (index < text.length) {
      const ch = text.charAt(index);
      if (/\s/.test(ch)) {
        index += 1;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let number = "";
        let dots = 0;
        while (index < text.length && /[0-9.]/.test(text.charAt(index))) {
          if (text.charAt(index) === ".") {
            dots += 1;
          }
          if (dots > 1) {
            return fail("Số “" + number + ".” không hợp lệ.");
          }
          number += text.charAt(index);
          index += 1;
        }
        if (number === ".") {
          return fail("Số “.” không hợp lệ.");
        }
        push({ type: "number", value: Number(number) });
        continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        let name = "";
        while (index < text.length && /[a-zA-Z]/.test(text.charAt(index))) {
          name += text.charAt(index);
          index += 1;
        }
        const lower = name.toLowerCase();
        if (lower === "x") {
          push({ type: "variable" });
        } else if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
          push({ type: "number", value: CONSTANTS[lower] });
        } else if (Object.prototype.hasOwnProperty.call(FUNCTIONS, lower)) {
          push({ type: "function", name: lower });
        } else {
          return fail("Không hỗ trợ “" + name + "” trong biểu thức.");
        }
        continue;
      }
      if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
        const unary = !previous || previous.type === "operator" || previous.type === "lparen";
        if (unary && (ch === "-" || ch === "+")) {
          if (ch === "-") {
            push({ type: "operator", value: "u-" });
          }
          index += 1;
          continue;
        }
        push({ type: "operator", value: ch });
        index += 1;
        continue;
      }
      if (ch === "(") {
        push({ type: "lparen" });
        index += 1;
        continue;
      }
      if (ch === ")") {
        push({ type: "rparen" });
        index += 1;
        continue;
      }
      if (ch === ",") {
        return fail("Dấu phẩy chưa được hỗ trợ trong biểu thức.");
      }
      return fail("Ký tự “" + ch + "” không hợp lệ trong biểu thức.");
    }

    if (!tokens.length) {
      return fail("Hãy nhập biểu thức hàm số.");
    }

    for (let position = 0; position < tokens.length; position += 1) {
      const token = tokens[position];
      if (token.type === "function") {
        const next = tokens[position + 1];
        if (!next || next.type !== "lparen") {
          return fail("Hàm " + token.name + " cần đi kèm dấu ngoặc đơn, ví dụ " + token.name + "(x).");
        }
      }
    }

    const last = tokens[tokens.length - 1];
    if (last.type === "operator" && last.value !== "u-") {
      return fail("Biểu thức chưa hoàn chỉnh.");
    }
    if (last.type === "u-" || last.type === "lparen") {
      return fail("Biểu thức chưa hoàn chỉnh.");
    }

    return { ok: true, tokens: tokens };
  }

  function needsMultiply(left, right) {
    const leftEnds = left.type === "number" || left.type === "variable" || left.type === "rparen";
    const rightStarts = right.type === "number" || right.type === "variable" ||
      right.type === "function" || right.type === "lparen";
    return leftEnds && rightStarts;
  }

  function insertMultiply(tokens) {
    const expanded = [];
    tokens.forEach(function (token) {
      const previous = expanded[expanded.length - 1];
      if (previous && needsMultiply(previous, token)) {
        expanded.push({ type: "operator", value: "*" });
      }
      expanded.push(token);
    });
    return expanded;
  }

  function toRPN(tokens) {
    const output = [];
    const stack = [];
    let expectingOperand = true;

    function popOperator() {
      const top = stack.pop();
      if (!top || top.type === "lparen") {
        return false;
      }
      output.push(top);
      return true;
    }

    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (token.type === "number" || token.type === "variable") {
        output.push(token);
        expectingOperand = false;
        continue;
      }
      if (token.type === "function") {
        stack.push(token);
        expectingOperand = true;
        continue;
      }
      if (token.type === "lparen") {
        stack.push(token);
        expectingOperand = true;
        continue;
      }
      if (token.type === "rparen") {
        if (expectingOperand) {
          return fail("Biểu thức thiếu toán hạng trong ngoặc.");
        }
        let found = false;
        while (stack.length) {
          const top = stack[stack.length - 1];
          if (top.type === "lparen") {
            stack.pop();
            found = true;
            break;
          }
          output.push(stack.pop());
        }
        if (!found) {
          return fail("Thiếu dấu ngoặc đóng.");
        }
        if (stack.length && stack[stack.length - 1].type === "function") {
          output.push(stack.pop());
        }
        expectingOperand = false;
        continue;
      }
      if (token.type === "operator") {
        if (token.value !== "u-" && expectingOperand) {
          return fail("Biểu thức thiếu toán hạng trước “" + token.value + "”.");
        }
        while (stack.length) {
          const top = stack[stack.length - 1];
          if (top.type !== "operator") {
            break;
          }
          const topPrecedence = PRECEDENCE[top.value];
          const currentPrecedence = PRECEDENCE[token.value];
          const shouldPop = topPrecedence > currentPrecedence ||
            (topPrecedence === currentPrecedence && !RIGHT_ASSOC[token.value]);
          if (!shouldPop) {
            break;
          }
          output.push(stack.pop());
        }
        stack.push(token);
        expectingOperand = true;
      }
    }

    if (expectingOperand) {
      return fail("Biểu thức chưa hoàn chỉnh.");
    }

    while (stack.length) {
      const top = stack.pop();
      if (top.type === "lparen") {
        return fail("Thiếu dấu ngoặc đóng.");
      }
      output.push(top);
    }

    return { ok: true, rpn: output };
  }

  function compile(rpn) {
    return function (x) {
      const stack = [];
      for (let index = 0; index < rpn.length; index += 1) {
        const token = rpn[index];
        if (token.type === "number") {
          stack.push(token.value);
          continue;
        }
        if (token.type === "variable") {
          stack.push(x);
          continue;
        }
        if (token.type === "function") {
          const value = stack.pop();
          stack.push(FUNCTIONS[token.name](value));
          continue;
        }
        if (token.value === "u-") {
          const value = stack.pop();
          stack.push(-value);
          continue;
        }
        const right = stack.pop();
        const left = stack.pop();
        if (token.value === "+") {
          stack.push(left + right);
        } else if (token.value === "-") {
          stack.push(left - right);
        } else if (token.value === "*") {
          stack.push(left * right);
        } else if (token.value === "/") {
          stack.push(left / right);
        } else {
          stack.push(Math.pow(left, right));
        }
      }
      return stack.length === 1 ? stack[0] : NaN;
    };
  }

  function parse(input) {
    try {
      const tokenized = tokenize(input);
      if (!tokenized.ok) {
        return tokenized;
      }
      const converted = toRPN(insertMultiply(tokenized.tokens));
      if (!converted.ok) {
        return converted;
      }
      return {
        ok: true,
        fn: compile(converted.rpn),
        source: String(input == null ? "" : input).trim()
      };
    } catch (error) {
      return fail("Biểu thức không hợp lệ. Vui lòng kiểm tra lại.");
    }
  }

  return {
    parse: parse
  };
})();
