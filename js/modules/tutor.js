window.CLModules = window.CLModules || {};

window.CLModules.tutor = (function () {
  const HISTORY_COLLECTION = "aiTutorSessions";
  const FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    exp: Math.exp,
    ln: Math.log,
    sqrt: Math.sqrt,
    abs: Math.abs
  };
  const CONSTANTS = { pi: Math.PI, e: Math.E };
  const SUPPORTED_FUNCTION_NAMES = ["sin", "cos", "tan", "exp", "ln", "sqrt", "abs"];

  function TutorError(message) {
    this.name = "TutorError";
    this.message = message;
  }
  TutorError.prototype = Object.create(Error.prototype);

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripAccents(text) {
    return String(text == null ? "" : text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
  }

  function normalizeMathInput(text) {
    return String(text == null ? "" : text)
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/–/g, "-")
      .replace(/π/g, "pi")
      .replace(/√/g, "sqrt");
  }

  function tokenize(source) {
    const text = normalizeMathInput(source).trim();
    const tokens = [];
    let index = 0;
    if (!text) {
      throw new TutorError("Hãy nhập biểu thức hàm số.");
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
          const digit = text.charAt(index);
          if (digit === ".") {
            dots += 1;
          }
          number += digit;
          index += 1;
        }
        if (dots > 1 || number === ".") {
          throw new TutorError("Số “" + number + "” không hợp lệ.");
        }
        tokens.push({ type: "number", value: Number(number) });
        continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        let name = "";
        while (index < text.length && /[a-zA-Z]/.test(text.charAt(index))) {
          name += text.charAt(index);
          index += 1;
        }
        tokens.push({ type: "ident", value: name.toLowerCase() });
        continue;
      }
      if ("+-*/^()".indexOf(ch) !== -1) {
        tokens.push({ type: "op", value: ch });
        index += 1;
        continue;
      }
      throw new TutorError("Ký tự “" + ch + "” không hợp lệ trong biểu thức.");
    }
    if (!tokens.length) {
      throw new TutorError("Hãy nhập biểu thức hàm số.");
    }
    return tokens;
  }

  function Parser(tokens) {
    this.tokens = tokens;
    this.position = 0;
  }

  Parser.prototype.peek = function () {
    return this.tokens[this.position];
  };

  Parser.prototype.shift = function () {
    const token = this.tokens[this.position];
    this.position += 1;
    return token;
  };

  Parser.prototype.expect = function (value) {
    const token = this.peek();
    if (!token || token.type !== "op" || token.value !== value) {
      throw new TutorError("Thiếu dấu “" + value + "” trong biểu thức.");
    }
    this.position += 1;
    return token;
  };

  Parser.prototype.startsFactor = function (token) {
    return Boolean(token) && (token.type === "number" || token.type === "ident" ||
      (token.type === "op" && token.value === "("));
  };

  Parser.prototype.parseExpression = function () {
    let node = this.parseTerm();
    while (true) {
      const token = this.peek();
      if (token && token.type === "op" && (token.value === "+" || token.value === "-")) {
        this.shift();
        node = { type: "bin", op: token.value, left: node, right: this.parseTerm() };
      } else {
        break;
      }
    }
    return node;
  };

  Parser.prototype.parseTerm = function () {
    let node = this.parseUnary();
    while (true) {
      const token = this.peek();
      if (token && token.type === "op" && (token.value === "*" || token.value === "/")) {
        this.shift();
        node = { type: "bin", op: token.value, left: node, right: this.parseUnary() };
      } else if (this.startsFactor(token)) {
        node = { type: "bin", op: "*", left: node, right: this.parseUnary() };
      } else {
        break;
      }
    }
    return node;
  };

  Parser.prototype.parseUnary = function () {
    const token = this.peek();
    if (token && token.type === "op" && (token.value === "+" || token.value === "-")) {
      this.shift();
      const arg = this.parseUnary();
      return token.value === "-" ? { type: "neg", arg: arg } : arg;
    }
    return this.parsePower();
  };

  Parser.prototype.parsePower = function () {
    const base = this.parsePrimary();
    const token = this.peek();
    if (token && token.type === "op" && token.value === "^") {
      this.shift();
      return { type: "bin", op: "^", left: base, right: this.parseUnary() };
    }
    return base;
  };

  Parser.prototype.parsePrimary = function () {
    const token = this.peek();
    if (!token) {
      throw new TutorError("Biểu thức chưa hoàn chỉnh.");
    }
    if (token.type === "number") {
      this.shift();
      return { type: "num", value: token.value };
    }
    if (token.type === "ident") {
      this.shift();
      const name = token.value;
      if (name === "x") {
        return { type: "x" };
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
        return { type: "num", value: CONSTANTS[name] };
      }
      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, name)) {
        let arg;
        const next = this.peek();
        if (next && next.type === "op" && next.value === "(") {
          this.shift();
          arg = this.parseExpression();
          this.expect(")");
        } else {
          arg = this.parseUnary();
        }
        return { type: "fn", name: name, arg: arg };
      }
      throw new TutorError("Không hỗ trợ “" + name + "”. Hỗ trợ: x, pi, e, " + SUPPORTED_FUNCTION_NAMES.join(", ") + ".");
    }
    if (token.type === "op" && token.value === "(") {
      this.shift();
      const node = this.parseExpression();
      this.expect(")");
      return node;
    }
    throw new TutorError("Không thể đọc “" + token.value + "” trong biểu thức.");
  };

  Parser.prototype.parse = function () {
    const node = this.parseExpression();
    if (this.position < this.tokens.length) {
      const extra = this.tokens[this.position];
      throw new TutorError("Ký tự thừa “" + extra.value + "” trong biểu thức.");
    }
    return node;
  };

  function parseExpression(source) {
    const tokens = tokenize(source);
    const node = new Parser(tokens).parse();
    return node;
  }

  function evalAst(node, x) {
    switch (node.type) {
      case "num":
        return node.value;
      case "x":
        return x;
      case "neg":
        return -evalAst(node.arg, x);
      case "fn":
        return FUNCTIONS[node.name](evalAst(node.arg, x));
      case "bin": {
        const left = evalAst(node.left, x);
        const right = evalAst(node.right, x);
        if (node.op === "+") {
          return left + right;
        }
        if (node.op === "-") {
          return left - right;
        }
        if (node.op === "*") {
          return left * right;
        }
        if (node.op === "/") {
          return left / right;
        }
        return Math.pow(left, right);
      }
      default:
        return NaN;
    }
  }

  function cleanFloat(value) {
    if (!Number.isFinite(value)) {
      return value;
    }
    return Math.round(value * 1e10) / 1e10;
  }

  function num(value) {
    return { type: "num", value: value };
  }

  function isZero(node) {
    return node.type === "num" && Math.abs(node.value) < 1e-12;
  }

  function isOne(node) {
    return node.type === "num" && Math.abs(node.value - 1) < 1e-12;
  }

  function sameNode(a, b) {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch (error) {
      return false;
    }
  }

  function negNode(arg) {
    if (arg.type === "num") {
      return num(-arg.value);
    }
    if (arg.type === "neg") {
      return arg.arg;
    }
    if (isZero(arg)) {
      return num(0);
    }
    return { type: "neg", arg: arg };
  }

  function add(a, b) {
    if (isZero(a)) {
      return b;
    }
    if (isZero(b)) {
      return a;
    }
    if (a.type === "num" && b.type === "num") {
      return num(cleanFloat(a.value + b.value));
    }
    if (b.type === "neg") {
      return sub(a, b.arg);
    }
    if (a.type === "neg" && sameNode(a.arg, b)) {
      return num(0);
    }
    return { type: "bin", op: "+", left: a, right: b };
  }

  function sub(a, b) {
    if (isZero(b)) {
      return a;
    }
    if (isZero(a)) {
      return negNode(b);
    }
    if (a.type === "num" && b.type === "num") {
      return num(cleanFloat(a.value - b.value));
    }
    if (sameNode(a, b)) {
      return num(0);
    }
    if (b.type === "neg") {
      return add(a, b.arg);
    }
    return { type: "bin", op: "-", left: a, right: b };
  }

  function mul(a, b) {
    if (isZero(a) || isZero(b)) {
      return num(0);
    }
    if (isOne(a)) {
      return b;
    }
    if (isOne(b)) {
      return a;
    }
    if (a.type === "num" && b.type === "num") {
      return num(cleanFloat(a.value * b.value));
    }
    if (a.type === "neg") {
      return negNode(mul(a.arg, b));
    }
    if (b.type === "neg") {
      return negNode(mul(a, b.arg));
    }
    if (a.type === "num" && b.type === "bin" && b.op === "*" && b.left.type === "num") {
      return mul(num(a.value * b.left.value), b.right);
    }
    return { type: "bin", op: "*", left: a, right: b };
  }

  function div(a, b) {
    if (isZero(a)) {
      return num(0);
    }
    if (isOne(b)) {
      return a;
    }
    if (a.type === "num" && b.type === "num" && !isZero(b)) {
      return num(cleanFloat(a.value / b.value));
    }
    if (b.type === "neg") {
      return negNode(div(a, b.arg));
    }
    if (a.type === "num" && b.type === "bin" && b.op === "/") {
      return div(mul(a, b.right), b.left);
    }
    return { type: "bin", op: "/", left: a, right: b };
  }

  function powNode(a, b) {
    if (isZero(b)) {
      return num(1);
    }
    if (isOne(b)) {
      return a;
    }
    if (isZero(a) && b.type === "num" && b.value > 0) {
      return num(0);
    }
    if (a.type === "num" && b.type === "num") {
      const value = Math.pow(a.value, b.value);
      return Number.isFinite(value) ? num(cleanFloat(value)) : { type: "bin", op: "^", left: a, right: b };
    }
    return { type: "bin", op: "^", left: a, right: b };
  }

  function fnNode(name, arg) {
    if (arg.type === "num") {
      const value = FUNCTIONS[name](arg.value);
      if (Number.isFinite(value)) {
        return num(cleanFloat(value));
      }
    }
    return { type: "fn", name: name, arg: arg };
  }

  const RULE_TEXT = {
    "hang-so": "Quy tắc hằng số: đạo hàm của một hằng số bằng 0.",
    "bien": "Đạo hàm của biến x bằng 1.",
    "luy-thua": "Quy tắc lũy thừa: (xⁿ)' = n·xⁿ⁻¹.",
    "tong-hieu": "Quy tắc tổng/hiệu: (u ± v)' = u' ± v'.",
    "tich": "Quy tắc tích: (u·v)' = u'·v + u·v'.",
    "thuong": "Quy tắc thương: (u/v)' = (u'·v − u·v')/v².",
    "ham-hop": "Quy tắc chuỗi: đạo hàm hàm hợp bằng đạo hàm ngoài nhân đạo hàm bên trong.",
    "sin": "Đạo hàm của sin(u) là cos(u)·u'.",
    "cos": "Đạo hàm của cos(u) là −sin(u)·u'.",
    "tan": "Đạo hàm của tan(u) là u'/cos²(u).",
    "exp": "Đạo hàm của e^u là e^u·u'.",
    "ln": "Đạo hàm của ln(u) là u'/u.",
    "sqrt": "Đạo hàm của √u là u'/(2√u).",
    "abs": "Đạo hàm của |u| là (u/|u|)·u' với u ≠ 0."
  };

  function diff(node, rules) {
    function mark(name) {
      rules[name] = true;
    }

    switch (node.type) {
      case "num":
        mark("hang-so");
        return num(0);
      case "x":
        mark("bien");
        return num(1);
      case "neg":
        return negNode(diff(node.arg, rules));
      case "fn": {
        mark("ham-hop");
        if (Object.prototype.hasOwnProperty.call(RULE_TEXT, node.name)) {
          mark(node.name);
        }
        const u = node.arg;
        const du = diff(u, rules);
        if (node.name === "sin") {
          return mul(fnNode("cos", u), du);
        }
        if (node.name === "cos") {
          return negNode(mul(fnNode("sin", u), du));
        }
        if (node.name === "tan") {
          return div(du, powNode(fnNode("cos", u), num(2)));
        }
        if (node.name === "exp") {
          return mul(fnNode("exp", u), du);
        }
        if (node.name === "ln") {
          return div(du, u);
        }
        if (node.name === "sqrt") {
          return div(du, mul(num(2), fnNode("sqrt", u)));
        }
        if (node.name === "abs") {
          return mul(div(u, fnNode("abs", u)), du);
        }
        return num(0);
      }
      case "bin": {
        const a = node.left;
        const b = node.right;
        const da = diff(a, rules);
        const db = diff(b, rules);
        if (node.op === "+" || node.op === "-") {
          mark("tong-hieu");
          return node.op === "+" ? add(da, db) : sub(da, db);
        }
        if (node.op === "*") {
          mark("tich");
          return add(mul(da, b), mul(a, db));
        }
        if (node.op === "/") {
          mark("thuong");
          return div(sub(mul(da, b), mul(a, db)), powNode(b, num(2)));
        }
        if (node.op === "^") {
          if (b.type === "num") {
            mark("luy-thua");
            if (a.type !== "x") {
              mark("ham-hop");
            }
            return mul(mul(b, powNode(a, num(b.value - 1))), da);
          }
          mark("ham-hop");
          return mul(powNode(a, b), add(mul(db, fnNode("ln", a)), mul(b, div(da, a))));
        }
        return num(0);
      }
      default:
        return num(0);
    }
  }

  function formatNumber(value, digits) {
    if (!Number.isFinite(value)) {
      return "—";
    }
    if (Math.abs(value) < 1e-12) {
      return "0";
    }
    if (Number.isInteger(value)) {
      return String(value);
    }
    const places = typeof digits === "number" ? digits : 4;
    return String(Number(value.toFixed(places)));
  }

  function precedence(node) {
    if (node.type === "var" || node.type === "x" || node.type === "num" || node.type === "fn") {
      return 5;
    }
    if (node.type === "neg") {
      return 3;
    }
    if (node.type === "bin") {
      if (node.op === "^") {
        return 4;
      }
      if (node.op === "*" || node.op === "/") {
        return 2;
      }
      return 1;
    }
    return 5;
  }

  function renderAst(node, parentPrecedence) {
    const wrap = function (text, need) {
      return need ? "(" + text + ")" : text;
    };
    if (node.type === "num") {
      if (Math.abs(node.value - Math.E) < 1e-9) {
        return parentPrecedence > 5 ? "(e)" : "e";
      }
      return formatNumber(node.value);
    }
    if (node.type === "x") {
      return "x";
    }
    if (node.type === "neg") {
      const inner = renderAst(node.arg, 3);
      const text = "-" + inner;
      return wrap(text, parentPrecedence > 3);
    }
    if (node.type === "fn") {
      return node.name + "(" + renderAst(node.arg, 0) + ")";
    }
    if (node.type === "bin") {
      if (node.op === "^") {
        let baseText = renderAst(node.left, 4);
        if (precedence(node.left) < 4 || (node.left.type === "bin" && node.left.op === "^")) {
          baseText = "(" + baseText + ")";
        }
        let exponentText;
        if (node.right.type === "num") {
          exponentText = node.right.value < 0 ? "(" + formatNumber(node.right.value) + ")" : formatNumber(node.right.value);
        } else if (node.right.type === "x") {
          exponentText = "x";
        } else {
          exponentText = "(" + renderAst(node.right, 0) + ")";
        }
        const text = baseText + "^" + exponentText;
        return wrap(text, parentPrecedence > 4);
      }
      if (node.op === "*" || node.op === "/") {
        const op = node.op === "*" ? " * " : " / ";
        let leftText = renderAst(node.left, 2);
        if (precedence(node.left) < 2 || node.left.type === "neg") {
          leftText = "(" + leftText + ")";
        }
        let rightText = renderAst(node.right, 2);
        const rightNeedsWrap = (node.right.type === "bin" && node.right.op !== "^") || node.right.type === "neg";
        if (rightNeedsWrap) {
          rightText = "(" + rightText + ")";
        }
        const text = leftText + op + rightText;
        return wrap(text, parentPrecedence > 2);
      }
      if (node.op === "+" || node.op === "-") {
        const op = node.op === "+" ? " + " : " - ";
        let leftText = renderAst(node.left, 1);
        if (precedence(node.left) < 1) {
          leftText = "(" + leftText + ")";
        }
        let rightText = renderAst(node.right, 1);
        if ((node.right.type === "bin" && (node.right.op === "+" || node.right.op === "-")) || node.right.type === "neg") {
          rightText = "(" + rightText + ")";
        }
        const text = leftText + op + rightText;
        return wrap(text, parentPrecedence > 1);
      }
    }
    return "";
  }

  function toText(node) {
    return renderAst(node, 0);
  }

  function conceptResult(topic) {
    if (topic === "integral") {
      return {
        mode: "concept",
        label: "Khái niệm tích phân",
        resultMath: "∫ₐᵇ f(x) dx = F(b) − F(a)",
        resultNote: "Tích phân xác định cho biết diện tích có dấu giữa đồ thị f(x) và trục hoành trên đoạn [a; b].",
        explanation: [
          "Nếu F(x) là một nguyên hàm của f(x), tức F'(x) = f(x), thì tích phân xác định được tính bằng hiệu F(b) − F(a) (công thức Newton – Leibniz).",
          "Diện tích nằm phía trên trục hoành mang dấu dương, phía dưới mang dấu âm; vì vậy tích phân có thể bằng 0 hoặc âm.",
          "Có thể xấp xỉ tích phân bằng tổng diện tích các hình thang hoặc hình chữ nhật nhỏ — chính là các tổng Riemann.",
          "Ví dụ: ∫₀² 2x dx = x²|₀² = 4 − 0 = 4."
        ]
      };
    }
    if (topic === "antiderivative") {
      return {
        mode: "concept",
        label: "Khái niệm nguyên hàm",
        resultMath: "F'(x) = f(x) ⇒ ∫ f(x) dx = F(x) + C",
        resultNote: "Nguyên hàm là hàm số có đạo hàm bằng f(x); họ nguyên hàm sai khác nhau bởi hằng số C.",
        explanation: [
          "Nếu F'(x) = f(x) trên một khoảng thì F(x) + C là họ nguyên hàm của f(x).",
          "Nguyên hàm và tích phân xác định liên hệ qua công thức Newton – Leibniz: ∫ₐᵇ f(x) dx = F(b) − F(a).",
          "Ví dụ: nguyên hàm của 2x là x² + C vì (x² + C)' = 2x."
        ]
      };
    }
    return {
      mode: "concept",
      label: "Khái niệm đạo hàm",
      resultMath: "f'(x₀) = lim (f(x₀ + h) − f(x₀)) / h khi h → 0",
      resultNote: "Đạo hàm đo tốc độ thay đổi tức thời của hàm số tại một điểm; về hình học là hệ số góc của tiếp tuyến.",
      explanation: [
        "Khi h rất nhỏ, tỉ số (f(x₀ + h) − f(x₀)) / h tiến dần tới một giới hạn — giới hạn đó là đạo hàm f'(x₀).",
        "Quy tắc cơ bản: hằng số → 0; (xⁿ)' = n·xⁿ⁻¹; (sin x)' = cos x; (cos x)' = −sin x; (e^x)' = e^x; (ln x)' = 1/x.",
        "Quy tắc vận hành: đạo hàm tổng/hiệu, tích, thương và quy tắc chuỗi cho hàm hợp.",
        "Ví dụ: f(x) = x³ − 3x có f'(x) = 3x² − 3; tại x = 1 thì f'(1) = 0, tiếp tuyến nằm ngang."
      ]
    };
  }

  function parseTutorRequest(raw) {
    const original = String(raw == null ? "" : raw).trim();
    if (!original) {
      throw new TutorError("Hãy nhập yêu cầu, ví dụ: đạo hàm của x^3 - 3x.");
    }
    if (original.length > 220) {
      throw new TutorError("Yêu cầu quá dài (tối đa 220 ký tự).");
    }
    const normalized = stripAccents(original).toLowerCase();
    const conceptWords = /(la gi|khai niem|giai thich|dinh nghia|y nghia)/.test(normalized);
    if (conceptWords && /dao ham|tich phan|nguyen ham/.test(normalized)) {
      let topic = "derivative";
      if (/tich phan/.test(normalized)) {
        topic = "integral";
      } else if (/nguyen ham/.test(normalized)) {
        topic = "antiderivative";
      }
      return { mode: "concept", topic: topic, raw: original };
    }

    const integralMatch = normalized.match(/tich phan|∫/);
    if (integralMatch) {
      const restRaw = original.slice(integralMatch.index + integralMatch[0].length);
      const restNormalized = stripAccents(restRaw).toLowerCase();
      const rangeMatch = restNormalized.match(/(?:tu\s*)?(-?(?:\d+(?:[.,]\d+)?))\s*(?:den|->|→|toi)\s*(-?(?:\d+(?:[.,]\d+)?))/);
      if (!rangeMatch) {
        throw new TutorError("Thiếu khoảng tích phân. Ví dụ: tích phân của x^2 từ 0 đến 2.");
      }
      const a = Number(rangeMatch[1].replace(",", "."));
      const b = Number(rangeMatch[2].replace(",", "."));
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        throw new TutorError("Cận tích phân phải là số thực hợp lệ.");
      }
      let expression = stripAccents(restRaw.slice(0, rangeMatch.index) + restRaw.slice(rangeMatch.index + rangeMatch[0].length));
      expression = expression.trim().replace(/^(?:cua(?:\s+ham)?|ham|f\s*\(\s*x\s*\)\s*=?|y\s*=|bieu\s+thuc)\s*/i, "").trim();
      expression = expression.replace(/\s*d\s*x\s*$/i, "").trim();
      if (!expression) {
        throw new TutorError("Hãy nhập biểu thức dưới dấu tích phân. Ví dụ: tích phân của x^2 từ 0 đến 2.");
      }
      return { mode: "integral", raw: original, expression: expression, a: a, b: b };
    }

    const derivativeMatch = normalized.match(/dao ham|vi phan|derivative/);
    let expression;
    if (derivativeMatch) {
      let rest = stripAccents(original.slice(derivativeMatch.index + derivativeMatch[0].length)).trim();
      rest = rest.replace(/^(?:cua(?:\s+ham(?:\s+so)?)?|ham(?:\s+so)?|f\s*\(\s*x\s*\)\s*=?|y\s*=|bieu\s+thuc)\s*/i, "").trim();
      if (!rest) {
        rest = stripAccents(original.slice(0, derivativeMatch.index)).replace(/^(?:tinh|tim|cho)\s+/i, "").trim();
      }
      expression = rest;
    } else {
      expression = stripAccents(original).replace(/^(?:tinh|tim|cho|rut gon)\s+/i, "").trim();
    }
    expression = expression.replace(/^(?:cua(?:\s+ham)?|ham|f\s*\(\s*x\s*\)\s*=?|y\s*=)\s*/i, "").trim();
    if (!expression) {
      throw new TutorError("Hãy nhập biểu thức hàm số, ví dụ: x^3 - 3x.");
    }
    return { mode: "derivative", raw: original, expression: expression };
  }

  function numericDerivative(fn, x) {
    const h = 1e-5;
    const left = fn(x - h);
    const right = fn(x + h);
    if (!Number.isFinite(left) || !Number.isFinite(right)) {
      return NaN;
    }
    return (right - left) / (2 * h);
  }

  function processDerivative(parsed) {
    const ast = parsed.ast;
    const fn = function (x) {
      return evalAst(ast, x);
    };
    const probes = [0, 1, -1, 2, -2, 0.5, 3];
    let usable = 0;
    probes.forEach(function (x) {
      if (Number.isFinite(fn(x))) {
        usable += 1;
      }
    });
    if (!usable) {
      throw new TutorError("Hàm số không xác định trên các điểm kiểm tra. Hãy kiểm tra lại miền xác định.");
    }
    const rules = {};
    const derivativeAst = diff(ast, rules);
    const derivativeText = toText(derivativeAst);
    let checkLine = "";
    for (let index = 0; index < probes.length; index += 1) {
      const x = probes[index];
      const num = numericDerivative(fn, x);
      if (Number.isFinite(fn(x)) && Number.isFinite(num)) {
        checkLine = "Kiểm tra xấp xỉ tại x = " + formatNumber(x) + ": f'(x) ≈ " + formatNumber(num, 4) + ".";
        break;
      }
    }
    const explanation = [
      "Bước 1 — Nhận diện hàm số: f(x) = " + parsed.expression + "."
    ];
    Object.keys(RULE_TEXT).forEach(function (key) {
      if (rules[key]) {
        explanation.push(RULE_TEXT[key]);
      }
    });
    explanation.push("Bước cuối — Rút gọn biểu thức đạo hàm: f'(x) = " + derivativeText + ".");
    if (checkLine) {
      explanation.push(checkLine);
    }
    return {
      mode: "derivative",
      label: "Đạo hàm",
      expression: parsed.expression,
      resultMath: "f'(x) = " + derivativeText,
      resultNote: "Kết quả đạo hàm theo biến x. Có thể đưa lại biểu thức này vào ô nhập để tính đạo hàm bậc cao hơn.",
      explanation: explanation
    };
  }

  function processIntegral(parsed) {
    if (parsed.a >= parsed.b) {
      throw new TutorError("Cận dưới phải nhỏ hơn cận trên.");
    }
    const ast = parsed.ast;
    const fn = function (x) {
      return evalAst(ast, x);
    };
    const probes = 200;
    for (let index = 0; index <= probes; index += 1) {
      const x = parsed.a + (parsed.b - parsed.a) * index / probes;
      if (!Number.isFinite(fn(x))) {
        throw new TutorError("Hàm số không xác định tại x ≈ " + formatNumber(x, 3) + " trên [" + formatNumber(parsed.a) + "; " + formatNumber(parsed.b) + "]. Hãy chọn khoảng khác.");
      }
    }
    const N = 1000;
    const h = (parsed.b - parsed.a) / N;
    let sum = fn(parsed.a) + fn(parsed.b);
    for (let index = 1; index < N; index += 1) {
      const weight = index % 2 === 1 ? 4 : 2;
      sum += weight * fn(parsed.a + index * h);
    }
    const value = h / 3 * sum;
    const explanation = [
      "Bước 1 — Xác định hàm số f(x) = " + parsed.expression + " và hai cận a = " + formatNumber(parsed.a) + ", b = " + formatNumber(parsed.b) + ".",
      "Bước 2 — Chia đoạn [a; b] thành " + N + " khoảng con đều nhau với bước h = (b − a)/N = " + formatNumber(h, 6) + ".",
      "Bước 3 — Áp dụng công thức Simpson: ∫ₐᵇ f(x) dx ≈ (h/3)·[f(x₀) + 4f(x₁) + 2f(x₂) + … + 4f(xₙ₋₁) + f(xₙ)].",
      "Bước 4 — Cộng các giá trị f(xᵢ) theo trọng số 4 và 2, nhân với h/3 để được kết quả xấp xỉ " + formatNumber(value, 6) + ".",
      "Kiểm tra trực giác: nếu f(x) dương trên toàn đoạn thì kết quả phải dương; nếu f(x) lẻ trên đoạn đối xứng [−a; a] thì tích phân bằng 0."
    ];
    return {
      mode: "integral",
      label: "Tích phân xác định",
      expression: parsed.expression,
      a: parsed.a,
      b: parsed.b,
      resultMath: "∫₍" + formatNumber(parsed.a) + "₎^₍" + formatNumber(parsed.b) + "₎ " + parsed.expression + " dx ≈ " + formatNumber(value, 6),
      resultNote: "Giá trị xấp xỉ bằng phương pháp Simpson với " + N + " khoảng con; độ chính xác phụ thuộc độ trơn của hàm số.",
      explanation: explanation
    };
  }

  function analyze(raw) {
    const parsed = parseTutorRequest(raw);
    if (parsed.mode === "concept") {
      const result = conceptResult(parsed.topic);
      result.raw = parsed.raw;
      return result;
    }
    let ast;
    try {
      ast = parseExpression(parsed.expression);
    } catch (error) {
      if (error instanceof TutorError) {
        throw error;
      }
      throw new TutorError("Biểu thức không hợp lệ. Vui lòng kiểm tra lại.");
    }
    parsed.ast = ast;
    const result = parsed.mode === "integral" ? processIntegral(parsed) : processDerivative(parsed);
    result.raw = parsed.raw;
    return result;
  }

  function readHistory() {
    try {
      const list = CLStore.getCollection(HISTORY_COLLECTION, []);
      return Array.isArray(list) ? list.filter(function (item) {
        return item && typeof item === "object" && item.id;
      }) : [];
    } catch (error) {
      return [];
    }
  }

  function writeHistory(list) {
    try {
      CLStore.setCollection(HISTORY_COLLECTION, list);
      return true;
    } catch (error) {
      return false;
    }
  }

  function formatTime(iso) {
    try {
      const date = new Date(iso);
      if (isNaN(date.getTime())) {
        return "";
      }
      return date.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch (error) {
      return "";
    }
  }

  function mount() {
    if (typeof document === "undefined" || document.getElementById("clTutorLauncher")) {
      return null;
    }

    const launcher = document.createElement("button");
    launcher.type = "button";
    launcher.id = "clTutorLauncher";
    launcher.className = "cl-tutor-launcher";
    launcher.setAttribute("aria-controls", "clTutorPanel");
    launcher.setAttribute("aria-expanded", "false");
    launcher.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l1.9 5.4L19 10.3l-5.1 1.9L12 17.6l-1.9-5.4L5 10.3l5.1-1.9Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" fill="currentColor"/></svg>' +
      "<span>Gia sư AI</span>";

    const panel = document.createElement("div");
    panel.id = "clTutorPanel";
    panel.className = "cl-tutor-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Gia sư AI CalculusLab");
    panel.innerHTML =
      '<div class="cl-tutor-head">' +
        '<div class="cl-tutor-heading">' +
          '<span class="cl-tutor-logo" aria-hidden="true">∑</span>' +
          '<div><strong>Gia sư AI CalculusLab</strong><small id="clTutorSource">Nguồn dữ liệu: đang kiểm tra…</small></div>' +
        '</div>' +
        '<button type="button" class="cl-tutor-close" aria-label="Đóng gia sư AI">×</button>' +
      '</div>' +
      '<div class="cl-tutor-tabs" role="tablist" aria-label="Chức năng gia sư AI">' +
        '<button type="button" role="tab" class="cl-tutor-tab is-active" data-tab="tutor" aria-selected="true" id="clTutorTabTutor">Gia sư</button>' +
        '<button type="button" role="tab" class="cl-tutor-tab" data-tab="quiz" aria-selected="false" id="clTutorTabQuiz">Quiz nhanh</button>' +
        '<button type="button" role="tab" class="cl-tutor-tab" data-tab="history" aria-selected="false" id="clTutorTabHistory">Đã lưu <span class="cl-tutor-count" id="clTutorHistoryCount">0</span></button>' +
      '</div>' +
      '<div class="cl-tutor-body">' +
        '<section class="cl-tutor-view" data-view="tutor" role="tabpanel" aria-labelledby="clTutorTabTutor">' +
          '<ol class="cl-tutor-flow" aria-label="Quy trình xử lý của gia sư AI">' +
            '<li data-stage="0"><span>1</span>Nhập</li>' +
            '<li data-stage="1"><span>2</span>Kiểm tra</li>' +
            '<li data-stage="2"><span>3</span>Xử lý</li>' +
            '<li data-stage="3"><span>4</span>Kết quả</li>' +
            '<li data-stage="4"><span>5</span>Giải thích</li>' +
            '<li data-stage="5"><span>6</span>Lưu</li>' +
          '</ol>' +
          '<div class="cl-tutor-form">' +
            '<label for="clTutorInput">Bạn muốn học gì?</label>' +
            '<textarea id="clTutorInput" rows="2" maxlength="220" placeholder="Ví dụ: đạo hàm của x^3 - 3x" spellcheck="false"></textarea>' +
            '<div class="cl-tutor-chips" aria-label="Gợi ý câu hỏi">' +
              '<button type="button" class="cl-tutor-chip" data-prompt="đạo hàm của x^3 - 3x">Đạo hàm x³ − 3x</button>' +
              '<button type="button" class="cl-tutor-chip" data-prompt="tích phân của x^2 từ 0 đến 2">Tích phân x² từ 0 đến 2</button>' +
              '<button type="button" class="cl-tutor-chip" data-prompt="đạo hàm của sin(x)*x">Đạo hàm sin(x)·x</button>' +
              '<button type="button" class="cl-tutor-chip" data-prompt="đạo hàm là gì?">Đạo hàm là gì?</button>' +
            '</div>' +
            '<div class="cl-tutor-form-actions">' +
              '<button type="button" class="cl-btn cl-btn-primary" id="clTutorAnalyze">Phân tích</button>' +
              '<button type="button" class="cl-btn cl-btn-ghost" id="clTutorClear">Xóa ô nhập</button>' +
            '</div>' +
            '<p class="cl-tutor-validation" id="clTutorValidation" role="alert" hidden></p>' +
            '<p class="cl-tutor-notice" id="clTutorNotice" role="status" hidden></p>' +
          '</div>' +
          '<div class="cl-tutor-result" id="clTutorResult" hidden>' +
            '<div class="cl-result-head"><span class="cl-result-tag" id="clTutorResultTag"></span><h3>Kết quả</h3></div>' +
            '<p class="cl-result-math" id="clTutorResultMath"></p>' +
            '<p class="cl-result-note" id="clTutorResultNote"></p>' +
            '<div class="cl-explanation"><h4>Giải thích từng bước</h4><ol id="clTutorExplanation"></ol></div>' +
            '<div class="cl-decision">' +
              '<p>Bạn muốn xử lý kết quả này thế nào?</p>' +
              '<div class="cl-decision-actions">' +
                '<button type="button" class="cl-btn cl-btn-primary" data-decision="accept">Chấp nhận &amp; lưu</button>' +
                '<button type="button" class="cl-btn cl-btn-outline" data-decision="edit">Chỉnh sửa</button>' +
                '<button type="button" class="cl-btn cl-btn-ghost" data-decision="reject">Từ chối</button>' +
              '</div>' +
              '<p class="cl-tutor-status" id="clTutorStatus" role="status" hidden></p>' +
            '</div>' +
          '</div>' +
          '<p class="cl-tutor-footnote">Gia sư AI xử lý cục bộ bằng bộ phân tích biểu thức, không gọi dịch vụ AI bên ngoài. Kết quả tích phân là xấp xỉ số.</p>' +
        '</section>' +
        '<section class="cl-tutor-view" data-view="quiz" role="tabpanel" aria-labelledby="clTutorTabQuiz" hidden>' +
          '<div id="clTutorQuizMount"></div>' +
        '</section>' +
        '<section class="cl-tutor-view" data-view="history" role="tabpanel" aria-labelledby="clTutorTabHistory" hidden>' +
          '<div class="cl-history-head"><p>Những kết quả bạn đã chấp nhận được lưu trong LocalStorage.</p><button type="button" class="cl-btn cl-btn-ghost" id="clTutorClearHistory">Xóa tất cả</button></div>' +
          '<div id="clTutorHistory"></div>' +
        '</section>' +
      '</div>';

    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    const sourceEl = panel.querySelector("#clTutorSource");
    const input = panel.querySelector("#clTutorInput");
    const analyzeButton = panel.querySelector("#clTutorAnalyze");
    const resultBox = panel.querySelector("#clTutorResult");
    const validationEl = panel.querySelector("#clTutorValidation");
    const noticeEl = panel.querySelector("#clTutorNotice");
    const statusEl = panel.querySelector("#clTutorStatus");
    const historyCountEl = panel.querySelector("#clTutorHistoryCount");
    const historyBox = panel.querySelector("#clTutorHistory");
    const stages = Array.prototype.slice.call(panel.querySelectorAll(".cl-tutor-flow li"));
    let currentResult = null;
    let currentRaw = "";
    let quizMounted = false;
    let quizApi = null;

    function updateSourceBadge(status) {
      if (!sourceEl) {
        return;
      }
      if (status.mode === "db.json") {
        sourceEl.textContent = "Nguồn dữ liệu: db.json";
      } else if (status.mode === "local") {
        sourceEl.textContent = "Nguồn dữ liệu: LocalStorage + mock-data.js";
      } else {
        sourceEl.textContent = "Nguồn dữ liệu: đang kết nối…";
      }
      sourceEl.title = status.detail || "";
    }

    if (window.CLModules && CLModules.dataSource) {
      CLModules.dataSource.subscribe(updateSourceBadge);
      updateSourceBadge(CLModules.dataSource.status());
    }

    function setStages(activeIndex, errorIndex) {
      stages.forEach(function (stage, index) {
        stage.classList.toggle("is-done", index < activeIndex || (activeIndex === 6 && index === 5));
        stage.classList.toggle("is-active", index === activeIndex);
        stage.classList.toggle("is-error", index === errorIndex);
      });
    }

    function showValidation(message) {
      validationEl.textContent = message;
      validationEl.hidden = false;
      noticeEl.hidden = true;
    }

    function hideValidation() {
      validationEl.textContent = "";
      validationEl.hidden = true;
    }

    function showNotice(message) {
      noticeEl.textContent = message;
      noticeEl.hidden = false;
      validationEl.hidden = true;
    }

    function hideNotice() {
      noticeEl.textContent = "";
      noticeEl.hidden = true;
    }

    function updateHistoryCount() {
      historyCountEl.textContent = String(readHistory().length);
    }

    function renderHistory() {
      const list = readHistory();
      updateHistoryCount();
      if (!list.length) {
        historyBox.innerHTML = '<p class="cl-tutor-empty">Chưa có kết quả nào được lưu. Hãy phân tích một bài toán rồi chọn “Chấp nhận &amp; lưu”.</p>';
        return;
      }
      historyBox.innerHTML = list.map(function (item) {
        return '<article class="cl-history-item" data-id="' + escapeHtml(item.id) + '">' +
          '<div class="cl-history-top"><span class="cl-history-tag">' + escapeHtml(item.label || "Ghi chú") + '</span>' +
          '<time>' + escapeHtml(formatTime(item.createdAt)) + '</time></div>' +
          '<p class="cl-history-input">' + escapeHtml(item.input || "") + '</p>' +
          '<p class="cl-history-math">' + escapeHtml(item.resultText || "") + '</p>' +
          '<div class="cl-history-bottom"><span>' + escapeHtml(item.userName || "Khách") + '</span>' +
          '<button type="button" class="cl-history-delete" data-delete-id="' + escapeHtml(item.id) + '">Xóa</button></div>' +
          '</article>';
      }).join("");
      historyBox.querySelectorAll("[data-delete-id]").forEach(function (button) {
        button.addEventListener("click", function () {
          const id = button.getAttribute("data-delete-id");
          writeHistory(readHistory().filter(function (item) {
            return item.id !== id;
          }));
          renderHistory();
        });
      });
    }

    function saveCurrent() {
      if (!currentResult) {
        return;
      }
      const user = CL_AUTH && typeof CL_AUTH.currentUser === "function" ? CL_AUTH.currentUser() : null;
      const record = {
        id: "ai-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        userId: user ? user.id : "guest",
        userName: user ? user.name : "Khách",
        role: user ? user.role : "guest",
        input: currentRaw,
        mode: currentResult.mode,
        label: currentResult.label,
        resultText: currentResult.resultMath,
        explanation: currentResult.explanation,
        decision: "accepted",
        createdAt: new Date().toISOString()
      };
      const list = readHistory();
      list.unshift(record);
      writeHistory(list.slice(0, 50));
      renderHistory();
    }

    function renderResult(result) {
      panel.querySelector("#clTutorResultTag").textContent = result.label;
      panel.querySelector("#clTutorResultMath").textContent = result.resultMath;
      panel.querySelector("#clTutorResultNote").textContent = result.resultNote || "";
      const list = panel.querySelector("#clTutorExplanation");
      list.innerHTML = (result.explanation || []).map(function (line) {
        return "<li>" + escapeHtml(line) + "</li>";
      }).join("");
      statusEl.hidden = true;
      statusEl.textContent = "";
      panel.querySelectorAll(".cl-decision-actions button").forEach(function (button) {
        button.disabled = false;
      });
      resultBox.hidden = false;
    }

    function runAnalysis() {
      const raw = input.value.trim();
      currentRaw = raw;
      currentResult = null;
      resultBox.hidden = true;
      hideValidation();
      hideNotice();
      setStages(1, -1);
      try {
        const result = analyze(raw);
        currentResult = result;
        setStages(4, -1);
        renderResult(result);
        setStages(5, -1);
        resultBox.scrollIntoView({ block: "nearest" });
      } catch (error) {
        const message = error && error.message ? error.message : "Không thể phân tích yêu cầu.";
        showValidation(message);
        setStages(1, 1);
      }
    }

    launcher.addEventListener("click", function () {
      const opening = panel.hidden;
      panel.hidden = !opening;
      launcher.setAttribute("aria-expanded", String(opening));
      if (opening) {
        updateHistoryCount();
        if (!input.value.trim()) {
          setStages(0, -1);
        }
        window.setTimeout(function () {
          input.focus();
        }, 30);
      }
    });

    panel.querySelector(".cl-tutor-close").addEventListener("click", function () {
      panel.hidden = true;
      launcher.setAttribute("aria-expanded", "false");
      launcher.focus();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        panel.hidden = true;
        launcher.setAttribute("aria-expanded", "false");
        launcher.focus();
      }
    });

    panel.querySelectorAll(".cl-tutor-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        const target = tab.getAttribute("data-tab");
        panel.querySelectorAll(".cl-tutor-tab").forEach(function (other) {
          const active = other === tab;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-selected", String(active));
        });
        panel.querySelectorAll(".cl-tutor-view").forEach(function (view) {
          view.hidden = view.getAttribute("data-view") !== target;
        });
        if (target === "quiz" && !quizMounted && window.CLModules && CLModules.miniQuiz) {
          quizMounted = true;
          quizApi = CLModules.miniQuiz.mount(panel.querySelector("#clTutorQuizMount"));
          void quizApi;
        }
        if (target === "history") {
          renderHistory();
        }
      });
    });

    panel.querySelectorAll(".cl-tutor-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        input.value = chip.getAttribute("data-prompt") || "";
        hideValidation();
        hideNotice();
        input.focus();
      });
    });

    analyzeButton.addEventListener("click", runAnalysis);
    input.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        runAnalysis();
      }
    });
    input.addEventListener("input", function () {
      hideValidation();
      hideNotice();
    });

    panel.querySelector("#clTutorClear").addEventListener("click", function () {
      input.value = "";
      currentRaw = "";
      currentResult = null;
      resultBox.hidden = true;
      hideValidation();
      hideNotice();
      setStages(0, -1);
      input.focus();
    });

    panel.querySelectorAll(".cl-decision-actions [data-decision]").forEach(function (button) {
      button.addEventListener("click", function () {
        const decision = button.getAttribute("data-decision");
        if (decision === "accept") {
          if (!currentResult) {
            return;
          }
          saveCurrent();
          statusEl.textContent = "Đã lưu vào sổ tay học tập. Bạn có thể xem lại trong tab “Đã lưu”.";
          statusEl.hidden = false;
          setStages(6, -1);
          panel.querySelectorAll(".cl-decision-actions button").forEach(function (other) {
            other.disabled = true;
          });
          return;
        }
        if (decision === "edit") {
          resultBox.hidden = true;
          currentResult = null;
          setStages(0, -1);
          showNotice("Hãy chỉnh sửa yêu cầu trong ô nhập rồi bấm “Phân tích” lại.");
          input.focus();
          return;
        }
        if (decision === "reject") {
          currentResult = null;
          resultBox.hidden = true;
          setStages(0, -1);
          showNotice("Đã từ chối kết quả. Bạn có thể nhập yêu cầu mới.");
          input.focus();
        }
      });
    });

    panel.querySelector("#clTutorClearHistory").addEventListener("click", function () {
      writeHistory([]);
      renderHistory();
      showNotice("Đã xóa toàn bộ kết quả đã lưu.");
    });

    if (window.CLModules && CLModules.dataSource) {
      renderHistory();
    }

    return {
      open: function () {
        panel.hidden = false;
        launcher.setAttribute("aria-expanded", "true");
        input.focus();
      },
      close: function () {
        panel.hidden = true;
        launcher.setAttribute("aria-expanded", "false");
      },
      analyze: analyze
    };
  }

  return {
    mount: mount,
    analyze: analyze,
    parseTutorRequest: parseTutorRequest,
    toText: toText
  };
})();
