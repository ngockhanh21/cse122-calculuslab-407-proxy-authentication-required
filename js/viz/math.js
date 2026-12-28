window.CLVizMath = (function () {
  const FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    cot: function (v) { return 1 / Math.tan(v); },
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10 || function (v) { return Math.log(v) / Math.LN10; },
    sqrt: Math.sqrt,
    abs: Math.abs,
    sign: Math.sign || function (v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); },
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    pow: Math.pow,
    min: Math.min,
    max: Math.max
  };
  const CONSTANTS = {
    pi: Math.PI,
    e: Math.E
  };

  function normalize(input) {
    return String(input == null ? "" : input)
      .replace(/×/g, "*")
      .replace(/·/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/–/g, "-")
      .replace(/π/g, "pi")
      .replace(/√/g, "sqrt")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3");
  }

  function fail(message) {
    return { ok: false, message: message };
  }

  function tokenize(text) {
    const tokens = [];
    let index = 0;
    while (index < text.length) {
      const ch = text.charAt(index);
      if (/\s/.test(ch)) {
        index += 1;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let raw = "";
        let dots = 0;
        while (index < text.length && /[0-9.]/.test(text.charAt(index))) {
          if (text.charAt(index) === ".") {
            dots += 1;
          }
          raw += text.charAt(index);
          index += 1;
        }
        if (dots > 1 || raw === ".") {
          return fail("Số “" + raw + "” không hợp lệ.");
        }
        tokens.push({ type: "number", value: Number(raw) });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let name = "";
        while (index < text.length && /[a-zA-Z_0-9]/.test(text.charAt(index))) {
          name += text.charAt(index);
          index += 1;
        }
        tokens.push({ type: "ident", value: name.toLowerCase() });
        continue;
      }
      if ("+-*/^(),".indexOf(ch) !== -1) {
        tokens.push({ type: ch === "," ? "comma" : "op", value: ch });
        index += 1;
        continue;
      }
      return fail("Ký tự “" + ch + "” không hợp lệ trong biểu thức.");
    }
    return { ok: true, tokens: tokens };
  }

  function compile(source, variables) {
    const text = normalize(source).trim();
    if (!text) {
      return fail("Biểu thức đang trống.");
    }
    const allowed = Array.isArray(variables) ? variables.slice() : ["x"];
    const tokenized = tokenize(text);
    if (!tokenized.ok) {
      return tokenized;
    }
    const tokens = tokenized.tokens;
    let position = 0;
    const varIndex = {};
    allowed.forEach(function (name, index) {
      varIndex[String(name).toLowerCase()] = index;
    });

    function peek() {
      return tokens[position];
    }

    function next() {
      const token = tokens[position];
      position += 1;
      return token;
    }

    function startsPrimary(token) {
      return Boolean(token) && (token.type === "number" || token.type === "ident" ||
        (token.type === "op" && token.value === "("));
    }

    function parseExpression() {
      let left = parseTerm();
      while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = next().value;
        const right = parseTerm();
        left = { type: "bin", op: op, left: left, right: right };
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (peek()) {
        const token = peek();
        if (token.type === "op" && (token.value === "*" || token.value === "/")) {
          next();
          const right = parseUnary();
          left = { type: "bin", op: token.value, left: left, right: right };
          continue;
        }
        if (startsPrimary(token)) {
          const right = parseUnary();
          left = { type: "bin", op: "*", left: left, right: right };
          continue;
        }
        break;
      }
      return left;
    }

    function parseUnary() {
      const token = peek();
      if (token && token.type === "op" && (token.value === "-" || token.value === "+")) {
        next();
        const arg = parseUnary();
        return token.value === "-" ? { type: "neg", arg: arg } : arg;
      }
      return parsePower();
    }

    function parsePower() {
      const base = parsePrimary();
      if (peek() && peek().type === "op" && peek().value === "^") {
        next();
        const exponent = parseUnary();
        return { type: "bin", op: "^", left: base, right: exponent };
      }
      return base;
    }

    function parsePrimary() {
      const token = peek();
      if (!token) {
        throw new Error("Biểu thức chưa hoàn chỉnh.");
      }
      if (token.type === "number") {
        next();
        return { type: "num", value: token.value };
      }
      if (token.type === "ident") {
        next();
        const name = token.value;
        if (peek() && peek().type === "op" && peek().value === "(") {
          if (!FUNCTIONS[name]) {
            throw new Error("Hàm “" + name + "” chưa được hỗ trợ.");
          }
          next();
          const args = [];
          if (!(peek() && peek().type === "op" && peek().value === ")")) {
            args.push(parseExpression());
            while (peek() && peek().type === "comma") {
              next();
              args.push(parseExpression());
            }
          }
          if (!(peek() && peek().type === "op" && peek().value === ")")) {
            throw new Error("Thiếu dấu ngoặc đóng sau hàm " + name + ".");
          }
          next();
          return { type: "call", name: name, args: args };
        }
        if (Object.prototype.hasOwnProperty.call(varIndex, name)) {
          return { type: "var", index: varIndex[name] };
        }
        if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
          return { type: "num", value: CONSTANTS[name] };
        }
        if (name.length > 1) {
          const pieces = name.split("");
          if (pieces.every(function (piece) { return Object.prototype.hasOwnProperty.call(varIndex, piece); })) {
            let node = { type: "var", index: varIndex[pieces[0]] };
            for (let i = 1; i < pieces.length; i += 1) {
              node = { type: "bin", op: "*", left: node, right: { type: "var", index: varIndex[pieces[i]] } };
            }
            return node;
          }
        }
        throw new Error("Biến “" + name + "” không có trong biểu thức (chỉ dùng " + allowed.join(", ") + ").");
      }
      if (token.type === "op" && token.value === "(") {
        next();
        const inner = parseExpression();
        if (!(peek() && peek().type === "op" && peek().value === ")")) {
          throw new Error("Thiếu dấu ngoặc đóng.");
        }
        next();
        return inner;
      }
      throw new Error("Biểu thức có ký hiệu không mong đợi.");
    }

    let ast;
    try {
      ast = parseExpression();
      if (position < tokens.length) {
        throw new Error("Biểu thức còn ký tự thừa.");
      }
    } catch (error) {
      return fail(error && error.message ? error.message : "Biểu thức không hợp lệ.");
    }

    function build(node) {
      if (node.type === "num") {
        const value = node.value;
        return function () { return value; };
      }
      if (node.type === "var") {
        const index = node.index;
        return function (scope) { return scope[index]; };
      }
      if (node.type === "neg") {
        const arg = build(node.arg);
        return function (scope) { return -arg(scope); };
      }
      if (node.type === "bin") {
        const left = build(node.left);
        const right = build(node.right);
        if (node.op === "+") {
          return function (scope) { return left(scope) + right(scope); };
        }
        if (node.op === "-") {
          return function (scope) { return left(scope) - right(scope); };
        }
        if (node.op === "*") {
          return function (scope) { return left(scope) * right(scope); };
        }
        if (node.op === "/") {
          return function (scope) { return left(scope) / right(scope); };
        }
        return function (scope) { return Math.pow(left(scope), right(scope)); };
      }
      const fn = FUNCTIONS[node.name];
      const args = node.args.map(build);
      return function (scope) {
        const values = args.map(function (arg) { return arg(scope); });
        return fn.apply(null, values);
      };
    }

    let evaluate;
    try {
      evaluate = build(ast);
    } catch (error) {
      return fail("Không thể biên dịch biểu thức.");
    }
    return {
      ok: true,
      source: text,
      fn: function () {
        return evaluate(arguments);
      }
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function format(value, digits) {
    if (!Number.isFinite(value)) {
      return "—";
    }
    const places = typeof digits === "number" ? digits : 2;
    let text = value.toFixed(places);
    if (text.indexOf(".") !== -1) {
      text = text.replace(/\.?0+$/, "");
    }
    return text.replace(".", ",").replace("-", "−");
  }

  function niceStep(range, target) {
    const span = Math.abs(range);
    if (!Number.isFinite(span) || span <= 0) {
      return 1;
    }
    const rough = span / Math.max(1, target || 6);
    const power = Math.pow(10, Math.floor(Math.log(rough) / Math.LN10));
    const ratio = rough / power;
    let nice = 1;
    if (ratio >= 5) {
      nice = 5;
    } else if (ratio >= 2) {
      nice = 2;
    }
    return nice * power;
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#5B3DE0").replace("#", "");
    const full = clean.length === 3 ? clean.split("").map(function (c) { return c + c; }).join("") : clean;
    const number = parseInt(full, 16);
    if (!Number.isFinite(number)) {
      return "rgba(91, 61, 224, " + alpha + ")";
    }
    const r = (number >> 16) & 255;
    const g = (number >> 8) & 255;
    const b = number & 255;
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  return {
    compile: compile,
    clamp: clamp,
    format: format,
    niceStep: niceStep,
    hexToRgba: hexToRgba
  };
})();
