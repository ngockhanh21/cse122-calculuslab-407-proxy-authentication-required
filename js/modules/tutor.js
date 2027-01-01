window.CLModules = window.CLModules || {};

window.CLModules.tutor = (function () {
  const HISTORY_COLLECTION = "aiTutorSessions";
  const CHAT_STORAGE_KEY = "calculuslab:aiTutorChat:v1";
  const AI_MODE_STORAGE_KEY = "calculuslab:aiTutorMode:v1";
  const GEMINI_KEY_STORAGE_KEY = "calculuslab:aiTutorGeminiKey:v1";
  const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent";
  const MAX_CHAT_TURNS = 20;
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
  let chatState = null;
  let chatStorageError = "";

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

  function formatMathHtml(value) {
    let html = escapeHtml(value);
    html = html.replace(/∫₍([^₎]+)₎\^₍([^₎]+)₎/g, "∫<sub>$1</sub><sup>$2</sup>");
    html = html.replace(/([a-zA-Z])(?:'|&#39;)\(x\)/g, "$1′(x)");
    html = html.replace(/(^|[^A-Za-z0-9.])(-?\d+\.\d+)(?=\s*(?:·|\*|[A-Za-z]\b))/g, function (match, prefix, decimal) {
      const value = Number(decimal);
      for (let denominator = 2; denominator <= 12; denominator += 1) {
        const numerator = Math.round(value * denominator);
        if (Math.abs(value - numerator / denominator) < 0.00006) {
          return prefix + '<span class="cl-math-fraction"><span>' + numerator + '</span><span>' + denominator + '</span></span>';
        }
      }
      return match;
    });
    html = html.replace(/(^|[\s(])((?:\([^()]*\)|[^/()\s]+))\s*\/\s*((?:\([^()]*\)|[^/()\s]+))(?=$|[\s),.;])/g,
      '$1<span class="cl-math-fraction"><span>$2</span><span>$3</span></span>');
    html = html.replace(/\^(\([^()]+\)|-?\d+(?:\.\d+)?)/g, function (match, power) {
      return "<sup>" + power.replace(/[()]/g, "") + "</sup>";
    });
    html = html.replace(/\bsqrt\(([^()]+)\)/gi, "√($1)");
    html = html.replace(/\s\*\s/g, " · ");
    html = html.replace(/\s\/\s/g, " ⁄ ");
    return html;
  }

  function stripAccents(text) {
    return String(text == null ? "" : text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
  }

  function emptyChatState() {
    return {
      sessionId: "chat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      turns: [],
      context: null
    };
  }

  function loadChatState() {
    try {
      const saved = window.localStorage.getItem(CHAT_STORAGE_KEY);
      if (!saved) {
        return emptyChatState();
      }
      const parsed = JSON.parse(saved);
      if (!parsed || !Array.isArray(parsed.turns)) {
        throw new Error("Dữ liệu lịch sử chat không hợp lệ.");
      }
      return {
        sessionId: typeof parsed.sessionId === "string" ? parsed.sessionId : emptyChatState().sessionId,
        turns: parsed.turns.filter(function (turn) {
          return turn && typeof turn.user === "string" && typeof turn.assistant === "string";
        }).slice(-MAX_CHAT_TURNS),
        context: parsed.context && typeof parsed.context === "object" ? parsed.context : null
      };
    } catch (error) {
      chatStorageError = "Không thể đọc lịch sử chat từ LocalStorage. Hãy kiểm tra quyền lưu trữ của trình duyệt.";
      return emptyChatState();
    }
  }

  function persistChatState() {
    try {
      chatState.turns = chatState.turns.slice(-MAX_CHAT_TURNS);
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatState));
      chatStorageError = "";
      return true;
    } catch (error) {
      chatStorageError = "Không thể lưu lịch sử chat vào LocalStorage. Các lượt mới chỉ còn trong phiên hiện tại.";
      return false;
    }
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

  const INTENT_LABELS = {
    math_calc: "Toán học · Tính toán",
    math_concept: "Toán học · Khái niệm",
    study_coach: "Gia sư · Lộ trình học",
    site_helper: "CalculusLab · Hướng dẫn",
    general_chat: "Trò chuyện"
  };

  const CONCEPTS = [
    { topic: "derivative", pattern: /dao ham|vi phan/, title: "Đạo hàm", definition: "Đạo hàm tại một điểm là giới hạn của tốc độ biến thiên trung bình khi khoảng thay đổi tiến về 0.", intuition: "Nó cho biết hàm đang tăng/giảm nhanh thế nào; trên đồ thị, đó là hệ số góc tiếp tuyến.", example: "Với f(x) = x², f'(x) = 2x nên tại x = 3, độ dốc bằng 6.", pitfall: "Đừng nhầm đạo hàm tại một điểm với giá trị của hàm tại điểm đó." },
    { topic: "integral", pattern: /tich phan/, title: "Tích phân", definition: "Tích phân xác định là giới hạn của tổng Riemann; nếu F' = f thì ∫ₐᵇ f(x) dx = F(b) − F(a).", intuition: "Nó đo diện tích có dấu tích lũy giữa đồ thị và trục hoành.", example: "∫₀² 2x dx = [x²]₀² = 4.", pitfall: "Tích phân có dấu, không luôn bằng diện tích hình học; phần dưới trục hoành đóng góp số âm." },
    { topic: "antiderivative", pattern: /nguyen ham/, title: "Nguyên hàm", definition: "F là nguyên hàm của f trên một khoảng nếu F'(x) = f(x); họ nguyên hàm là F(x) + C.", intuition: "Tìm nguyên hàm là đi ngược phép lấy đạo hàm.", example: "Một nguyên hàm của 2x là x² + C.", pitfall: "Khi tìm nguyên hàm bất định, không được quên hằng số C." },
    { topic: "limit", pattern: /gioi han|lim\b|limit/, title: "Giới hạn", definition: "limₓ→ₐ f(x) = L nghĩa là f(x) tiến gần L khi x tiến gần a, không nhất thiết bằng a.", intuition: "Ta quan tâm hành vi quanh điểm đó, kể cả khi hàm chưa xác định ngay tại điểm.", example: "limₓ→₁ (x² − 1)/(x − 1) = limₓ→₁ (x + 1) = 2.", pitfall: "Không kết luận giới hạn chỉ từ giá trị f(a); cần xét hai phía và các điểm lân cận." },
    { topic: "continuity", pattern: /lien tuc/, title: "Tính liên tục", definition: "f liên tục tại a khi f(a) xác định, limₓ→ₐ f(x) tồn tại và bằng f(a).", intuition: "Đồ thị quanh a không bị đứt, nhảy hoặc có lỗ chưa được lấp.", example: "Đa thức f(x) = x² liên tục tại mọi số thực.", pitfall: "Có giới hạn tại a chưa đủ; còn phải có f(a) và hai giá trị phải bằng nhau." },
    { topic: "series", pattern: /chuoi|cap so/, title: "Chuỗi", definition: "Chuỗi vô hạn ∑aₙ là giới hạn của các tổng riêng Sₙ = a₁ + … + aₙ nếu giới hạn đó tồn tại hữu hạn.", intuition: "Ta cộng từng phần rồi xem tổng tích lũy có tiến đến một giá trị ổn định không.", example: "1 + 1/2 + 1/4 + … là chuỗi hình học hội tụ về 2.", pitfall: "Điều kiện aₙ → 0 là cần nhưng chưa đủ để chuỗi hội tụ." },
    { topic: "fundamental-theorem", pattern: /dinh ly co ban|newton.?leibniz/, title: "Định lý cơ bản của giải tích", definition: "Định lý nối đạo hàm và tích phân: đạo hàm của tích phân tích lũy trả lại hàm dưới dấu tích phân; tích phân xác định tính bằng hiệu nguyên hàm.", intuition: "Đạo hàm và tích phân là hai phép toán ngược nhau trong những điều kiện thích hợp.", example: "Nếu F' = f thì ∫ₐᵇ f(x) dx = F(b) − F(a).", pitfall: "Cần kiểm tra tính liên tục/điều kiện áp dụng và dùng đúng cận trên trừ cận dưới." }
  ];

  function matchConcept(normalized) {
    for (let index = 0; index < CONCEPTS.length; index += 1) {
      if (CONCEPTS[index].pattern.test(normalized)) {
        return CONCEPTS[index];
      }
    }
    return null;
  }

  function classifyIntent(normalized) {
    const concept = matchConcept(normalized);
    if (concept && /(la gi|khai niem|giai thich|dinh nghia|y nghia|truc quan|vi du)/.test(normalized)) {
      return { intent: "math_concept", topic: concept.topic };
    }

    const sitePagePattern = /admin|notifications|thong bao|lesson[- ]?view|practice|flashcards|exam[- ]?taking|question[- ]?bank|grading|courses|profile|settings|my-progress|lesson[- ]?editor|assignment[- ]?manager|calculuslab/;
    const siteAction = /trang nay|tren trang|trong trang|calculuslab|cach (dung|su dung)|su dung trang|o dau|tim (kiem|thay)|tinh nang|thong bao|flashcards|exam[- ]?taking|lesson[- ]?view|question[- ]?bank|assignment[- ]?manager|duyet tai khoan|quan ly (tai khoan|khoa hoc)|dashboard|so lieu|bao mat tai khoan|mat khau|giao dien|doi giao dien/;
    if (siteAction.test(normalized) || sitePagePattern.test(normalized)) {
      return { intent: "site_helper" };
    }

    if (/lo trinh|on thi|ke hoach hoc|nen hoc|hoc nhu the nao|cach hoc|luyen tap|luyen dang bai|phuong phap hoc|bi mat goc/.test(normalized)) {
      return { intent: "study_coach", topic: concept ? concept.topic : "" };
    }

    if (concept && /(khai niem|giai thich|dinh nghia|la gi|y nghia|truc quan)/.test(normalized)) {
      return { intent: "math_concept", topic: concept.topic };
    }
    if (/dao ham|vi phan|tich phan|nguyen ham|gioi han|lim\b|limit|cuc tri|cuc dai|cuc tieu|diem cuc|tinh cuc|tim cuc/.test(normalized)) {
      return { intent: "math_calc" };
    }
    try {
      if (/\bx\b|sin|cos|tan|sqrt|ln|exp/.test(normalized)) {
        parseExpression(normalized);
        return { intent: "math_calc" };
      }
    } catch (error) {
      if (!(error instanceof TutorError)) {
        throw error;
      }
    }
    return { intent: "general_chat" };
  }

  function cleanExpression(text) {
    return String(text || "").trim()
      .replace(/^(?:(?:cua|voi)(?:\s+ham(?:\s+so)?)?|ham(?:\s+so)?|f\s*\(\s*x\s*\)\s*=?|y\s*=|bieu\s+thuc|la|x\s*=)\s*/i, "")
      .replace(/^(?:tinh|tim|cho|hay|ta|lim)\s+/i, "")
      .replace(/\s*d\s*x\s*$/i, "")
      .trim();
  }

  function matchFollowUp(normalized, context) {
    if (!context || !context.lastResult) {
      return null;
    }
    if (/sai o dau|loi sai|sai cho nao|co sai khong|kiem tra loi/.test(normalized)) {
      return { type: "mistake" };
    }
    if (/vi du tuong tu|cho (them )?vi du|bai tuong tu|them mot bai/.test(normalized)) {
      return { type: "similar-example" };
    }
    if (/ngan gon hon|ngan hon|tom tat|rut gon loi giai/.test(normalized)) {
      return { type: "concise" };
    }
    const detailMatch = normalized.match(/(?:noi|giai thich)\s+ky\s+(?:buoc\s*)?(\d+)|chi tiet\s+(?:buoc\s*)?(\d+)|buoc\s+thu?\s*(\d+)/);
    if (detailMatch) {
      return {
        type: "detail",
        step: Number(detailMatch[1] || detailMatch[2] || detailMatch[3])
      };
    }
    if (/tai sao|vi sao|ly do nao|ra ket qua do|ket qua nay/.test(normalized)) {
      return { type: "why" };
    }
    return null;
  }

  function parseTutorRequest(raw, context) {
    const original = String(raw == null ? "" : raw).trim();
    if (!original) {
      throw new TutorError("Hãy nhập yêu cầu, ví dụ: đạo hàm của x^3 - 3x.");
    }
    if (original.length > 220) {
      throw new TutorError("Yêu cầu quá dài (tối đa 220 ký tự).");
    }
    const normalized = stripAccents(original).toLowerCase();
    const activeContext = context || (chatState && chatState.context);
    const followUp = matchFollowUp(normalized, activeContext);
    if (followUp) {
      return {
        mode: "follow_up",
        intent: activeContext.lastIntent || "general_chat",
        topic: activeContext.lastTopic || "",
        followUp: followUp,
        raw: original
      };
    }
    const route = classifyIntent(normalized);
    if (route.intent !== "math_calc") {
      return {
        mode: route.intent === "math_concept" ? "concept" : route.intent,
        intent: route.intent,
        topic: route.topic || "",
        raw: original
      };
    }

    const integralMatch = normalized.match(/tich phan|nguyen ham|integral|∫/);
    if (integralMatch) {
      const afterOperation = normalized.slice(integralMatch.index + integralMatch[0].length);
      const rangeMatch = afterOperation.match(/(?:tu\s*)?(-?(?:\d+(?:[.,]\d+)?))\s*(?:den|->|→|toi)\s*(-?(?:\d+(?:[.,]\d+)?))/);
      let expression = afterOperation;
      let mode = "integral-indefinite";
      let a;
      let b;
      if (rangeMatch) {
        a = Number(rangeMatch[1].replace(",", "."));
        b = Number(rangeMatch[2].replace(",", "."));
        expression = afterOperation.slice(0, rangeMatch.index) + afterOperation.slice(rangeMatch.index + rangeMatch[0].length);
        mode = "integral";
      }
      expression = cleanExpression(expression);
      if (!expression) {
        throw new TutorError("Hãy nhập biểu thức dưới dấu tích phân, ví dụ: tích phân của x^2 từ 0 đến 2.");
      }
      return { mode: mode, intent: "math_calc", operation: "integral", raw: original, expression: expression, a: a, b: b };
    }

    const limitMatch = normalized.match(/gioi han|lim\b|limit/);
    if (limitMatch) {
      let rest = normalized.slice(limitMatch.index + limitMatch[0].length);
      const pointMatch = rest.match(/(?:khi\s*)?x\s*(?:tien\s*toi|toi|->|→|=)\s*(-?(?:\d+(?:[.,]\d+)?))/);
      if (!pointMatch) {
        throw new TutorError("Thiếu điểm tiến tới. Ví dụ: giới hạn của (x^2-1)/(x-1) khi x tiến tới 1.");
      }
      const point = Number(pointMatch[1].replace(",", "."));
      const expression = cleanExpression(rest.slice(0, pointMatch.index) + rest.slice(pointMatch.index + pointMatch[0].length));
      if (!expression) {
        throw new TutorError("Hãy nhập biểu thức cần tính giới hạn.");
      }
      return { mode: "limit", intent: "math_calc", operation: "limit", raw: original, expression: expression, point: point };
    }

    const extremaMatch = normalized.match(/(?:tim|tinh)\s+cuc\s+(?:tri|dai|tieu)|cuc\s+(?:tri|dai|tieu)|diem cuc/);
    if (extremaMatch) {
      let expression = normalized.slice(extremaMatch.index + extremaMatch[0].length);
      if (!expression.trim()) {
        expression = normalized.slice(0, extremaMatch.index);
      }
      expression = cleanExpression(expression);
      if (!expression) {
        throw new TutorError("Hãy nhập hàm số cần tìm cực trị.");
      }
      return { mode: "extrema", intent: "math_calc", operation: "extrema", raw: original, expression: expression };
    }

    const derivativeMatch = normalized.match(/dao ham|vi phan|derivative/);
    let expression = derivativeMatch
      ? cleanExpression(normalized.slice(derivativeMatch.index + derivativeMatch[0].length))
      : cleanExpression(normalized);
    if (!expression) {
      throw new TutorError("Hãy nhập biểu thức hàm số, ví dụ: x^3 - 3x.");
    }
    return { mode: "derivative", intent: "math_calc", operation: "derivative", raw: original, expression: expression };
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
    let stepNumber = 2;
    Object.keys(RULE_TEXT).forEach(function (key) {
      if (rules[key]) {
        explanation.push("Bước " + stepNumber + " — " + RULE_TEXT[key]);
        stepNumber += 1;
      }
    });
    explanation.push("Bước " + stepNumber + " — Rút gọn biểu thức đạo hàm: f'(x) = " + derivativeText + ".");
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

  function monomial(node) {
    if (node.type === "num") {
      return { coefficient: node.value, degree: 0 };
    }
    if (node.type === "x") {
      return { coefficient: 1, degree: 1 };
    }
    if (node.type === "neg") {
      const inner = monomial(node.arg);
      return inner ? { coefficient: -inner.coefficient, degree: inner.degree } : null;
    }
    if (node.type !== "bin") {
      return null;
    }
    const left = monomial(node.left);
    const right = monomial(node.right);
    if (node.op === "*" && left && right) {
      return { coefficient: left.coefficient * right.coefficient, degree: left.degree + right.degree };
    }
    if (node.op === "/" && left && right && right.degree === 0 && right.coefficient !== 0) {
      return { coefficient: left.coefficient / right.coefficient, degree: left.degree };
    }
    if (node.op === "^" && left && right && right.degree === 0 && Number.isInteger(right.coefficient) && right.coefficient >= 0) {
      return { coefficient: Math.pow(left.coefficient, right.coefficient), degree: left.degree * right.coefficient };
    }
    return null;
  }

  function integratePolynomial(node) {
    if (node.type === "neg") {
      const inner = integratePolynomial(node.arg);
      return inner ? negNode(inner) : null;
    }
    if (node.type === "bin" && (node.op === "+" || node.op === "-")) {
      const left = integratePolynomial(node.left);
      const right = integratePolynomial(node.right);
      return left && right ? (node.op === "+" ? add(left, right) : sub(left, right)) : null;
    }
    const term = monomial(node);
    if (!term || term.degree === -1) {
      return null;
    }
    const nextDegree = term.degree + 1;
    return mul(num(cleanFloat(term.coefficient / nextDegree)), powNode({ type: "x" }, num(nextDegree)));
  }

  function collectPolynomialTerms(node, terms, sign) {
    if (node.type === "neg") {
      return collectPolynomialTerms(node.arg, terms, -sign);
    }
    if (node.type === "bin" && (node.op === "+" || node.op === "-")) {
      return collectPolynomialTerms(node.left, terms, sign) &&
        collectPolynomialTerms(node.right, terms, node.op === "+" ? sign : -sign);
    }
    const term = monomial(node);
    if (!term) {
      return false;
    }
    terms.push({ coefficient: term.coefficient * sign, degree: term.degree });
    return true;
  }

  function simpson(fn, a, b) {
    const count = 1000;
    const step = (b - a) / count;
    let sum = fn(a) + fn(b);
    for (let index = 1; index < count; index += 1) {
      sum += (index % 2 === 1 ? 4 : 2) * fn(a + index * step);
    }
    return { value: step / 3 * sum, count: count, step: step };
  }

  function processIntegral(parsed) {
    const primitive = integratePolynomial(parsed.ast);
    if (parsed.mode === "integral-indefinite") {
      if (!primitive) {
        return {
          mode: parsed.mode,
          label: "Nguyên hàm bất định",
          expression: parsed.expression,
          resultMath: "Chưa thể rút gọn nguyên hàm này bằng bộ quy tắc đa thức hiện có.",
          resultNote: "Hiện hỗ trợ nguyên hàm của đa thức theo quy tắc lũy thừa; các hàm hợp như sin(x) cần quy tắc riêng.",
          explanation: ["Viết biểu thức dưới dạng tổng các hạng tử a·xⁿ.", "Áp dụng ∫a·xⁿ dx = a·xⁿ⁺¹/(n+1) + C với n ≠ −1.", "Thử một đa thức như “nguyên hàm của 2x^3 + 3x” để xem lời giải từng hạng tử."]
        };
      }
      const terms = [];
      collectPolynomialTerms(parsed.ast, terms, 1);
      const explanation = ["Bước 1 — Tách đa thức thành các hạng tử và áp dụng quy tắc nguyên hàm lũy thừa:"];
      terms.forEach(function (term) {
        const power = term.degree;
        const coefficient = term.coefficient / (power + 1);
        explanation.push("∫ " + formatNumber(term.coefficient) + "x^" + power + " dx = " +
          formatNumber(coefficient) + "x^" + (power + 1) + (power === -1 ? " (dạng logarit)" : "") + ".");
      });
      explanation.push("Bước 2 — Cộng các nguyên hàm từng hạng tử và thêm hằng số C.");
      explanation.push("Bước 3 — Đạo hàm kết quả để kiểm tra lại biểu thức ban đầu.");
      return {
        mode: parsed.mode,
        label: "Nguyên hàm bất định",
        expression: parsed.expression,
        resultMath: "∫ (" + parsed.expression + ") dx = " + toText(primitive) + " + C",
        resultNote: "Đã áp dụng giải tích quy tắc lũy thừa; không cần xấp xỉ Simpson khi chưa có cận.",
        explanation: explanation
      };
    }

    if (parsed.a >= parsed.b) {
      throw new TutorError("Cận dưới phải nhỏ hơn cận trên.");
    }
    const fn = function (x) {
      return evalAst(parsed.ast, x);
    };
    for (let index = 0; index <= 200; index += 1) {
      const x = parsed.a + (parsed.b - parsed.a) * index / 200;
      if (!Number.isFinite(fn(x))) {
        throw new TutorError("Hàm số không xác định tại x ≈ " + formatNumber(x, 3) + " trên [" + formatNumber(parsed.a) + "; " + formatNumber(parsed.b) + "]. Hãy chọn khoảng khác.");
      }
    }
    const numerical = simpson(fn, parsed.a, parsed.b);
    const explanation = [
      "Bước 1 — Xác định f(x) = " + parsed.expression + ", a = " + formatNumber(parsed.a) + ", b = " + formatNumber(parsed.b) + "."
    ];
    let analyticalValue = NaN;
    if (primitive) {
      analyticalValue = evalAst(primitive, parsed.b) - evalAst(primitive, parsed.a);
      explanation.push("Bước 2 — Giải tích: áp dụng quy tắc lũy thừa, F(x) = " + toText(primitive) + " + C.");
      explanation.push("Bước 3 — Newton–Leibniz: F(b) − F(a) = " + formatNumber(evalAst(primitive, parsed.b), 6) +
        " − " + formatNumber(evalAst(primitive, parsed.a), 6) + " = " + formatNumber(analyticalValue, 6) + ".");
    } else {
      explanation.push("Bước 2 — Biểu thức không thuộc dạng đa thức có nguyên hàm lũy thừa trực tiếp; dùng phương pháp số để ước lượng.");
    }
    explanation.push("Bước " + (primitive ? "4" : "3") + " — Đối chiếu Simpson với " + numerical.count +
      " khoảng con: ≈ " + formatNumber(numerical.value, 6) + ".");
    if (primitive && Number.isFinite(analyticalValue)) {
      explanation.push("Sai khác giữa kết quả giải tích và Simpson: " + formatNumber(Math.abs(analyticalValue - numerical.value), 8) + ".");
    }
    return {
      mode: "integral",
      label: "Tích phân xác định",
      expression: parsed.expression,
      a: parsed.a,
      b: parsed.b,
      resultMath: "∫₍" + formatNumber(parsed.a) + "₎^₍" + formatNumber(parsed.b) + "₎ " + parsed.expression + " dx = " +
        (Number.isFinite(analyticalValue) ? formatNumber(analyticalValue, 6) + " (giải tích); Simpson ≈ " : "Simpson ≈ ") +
        formatNumber(numerical.value, 6),
      resultNote: primitive ? "Kết quả giải tích được trình bày trước; Simpson chỉ dùng để đối chiếu số." :
        "Giá trị xấp xỉ bằng Simpson; độ chính xác phụ thuộc độ trơn của hàm số.",
      explanation: explanation
    };
  }

  function processLimit(parsed) {
    const fn = function (x) {
      return evalAst(parsed.ast, x);
    };
    const atPoint = fn(parsed.point);
    if (Number.isFinite(atPoint)) {
      return {
        mode: "limit",
        label: "Giới hạn",
        expression: parsed.expression,
        point: parsed.point,
        resultMath: "limₓ→" + formatNumber(parsed.point) + " f(x) = " + formatNumber(atPoint),
        resultNote: "Phép thế trực tiếp cho giá trị hữu hạn; với biểu thức liên tục tại điểm này, đó cũng là giới hạn.",
        explanation: ["Bước 1 — Thử thay x = " + formatNumber(parsed.point) + " vào biểu thức.", "Bước 2 — Giá trị hữu hạn, do đó giới hạn bằng " + formatNumber(atPoint) + ".", "Lưu ý: nếu phép thế cho dạng vô định, cần biến đổi biểu thức hoặc khảo sát hai phía."]
      };
    }
    let left = NaN;
    let right = NaN;
    let previousLeft = NaN;
    let previousRight = NaN;
    for (let power = 2; power <= 8; power += 1) {
      const distance = Math.pow(10, -power);
      previousLeft = left;
      previousRight = right;
      left = fn(parsed.point - distance);
      right = fn(parsed.point + distance);
    }
    const leftStable = Math.abs(left - previousLeft) < 1e-4 * Math.max(1, Math.abs(left));
    const rightStable = Math.abs(right - previousRight) < 1e-4 * Math.max(1, Math.abs(right));
    if (Number.isFinite(left) && Number.isFinite(right) && leftStable && rightStable &&
      Math.abs(left - right) < 1e-4 * Math.max(1, Math.abs(left), Math.abs(right))) {
      const value = (left + right) / 2;
      return {
        mode: "limit",
        label: "Giới hạn",
        expression: parsed.expression,
        point: parsed.point,
        resultMath: "limₓ→" + formatNumber(parsed.point) + " f(x) ≈ " + formatNumber(value, 6),
        resultNote: "Ước lượng số từ hai phía; hãy biến đổi đại số để có kết luận chính xác khi cần.",
        explanation: ["Bước 1 — Thay trực tiếp tạo dạng không xác định tại x = " + formatNumber(parsed.point) + ".", "Bước 2 — Khảo sát các giá trị ở hai phía với khoảng cách ngày càng nhỏ.", "Bước 3 — Hai phía cùng tiến gần " + formatNumber(value, 6) + ", nên đây là ước lượng giới hạn."]
      };
    }
    return {
      mode: "limit",
      label: "Giới hạn",
      expression: parsed.expression,
      point: parsed.point,
      resultMath: "Chưa xác nhận được giới hạn hai phía tại x = " + formatNumber(parsed.point),
      resultNote: "Các giá trị gần điểm đang không cùng hội tụ hoặc biểu thức không xác định.",
      explanation: ["Bước 1 — Kiểm tra giá trị ở bên trái và bên phải điểm tiến tới.", "Bước 2 — Hai phía không cho cùng một giá trị hữu hạn ổn định; giới hạn hai phía có thể không tồn tại.", "Hãy thử phân tích nhân tử, rút gọn hoặc xét riêng giới hạn một phía."]
    };
  }

  function processExtrema(parsed) {
    const rules = {};
    const derivative = diff(parsed.ast, rules);
    const terms = [];
    if (!collectPolynomialTerms(derivative, terms, 1)) {
      return {
        mode: "extrema",
        label: "Cực trị",
        expression: parsed.expression,
        resultMath: "f'(x) = " + toText(derivative),
        resultNote: "Đã tìm đạo hàm; bộ giải hiện chỉ tìm nghiệm tới bậc hai của f'(x).",
        explanation: ["Bước 1 — Tính đạo hàm: f'(x) = " + toText(derivative) + ".", "Bước 2 — Điểm cực trị cần thỏa f'(x) = 0.", "Biểu thức này chưa rút về đa thức tương thích; hãy thử hàm đa thức bậc thấp hơn."]
      };
    }
    const coefficients = {};
    terms.forEach(function (term) {
      coefficients[term.degree] = (coefficients[term.degree] || 0) + term.coefficient;
    });
    const degrees = Object.keys(coefficients).map(Number).filter(function (degree) {
      return Math.abs(coefficients[degree]) > 1e-10;
    });
    const degree = degrees.length ? Math.max.apply(null, degrees) : 0;
    let roots = [];
    if (degree === 1) {
      roots = [-coefficients[0] / coefficients[1]];
    } else if (degree === 2) {
      const a = coefficients[2];
      const b = coefficients[1] || 0;
      const c = coefficients[0] || 0;
      const discriminant = b * b - 4 * a * c;
      if (discriminant >= 0) {
        roots = discriminant === 0
          ? [-b / (2 * a)]
          : [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)];
      }
    } else if (degree > 2) {
      return {
        mode: "extrema",
        label: "Cực trị",
        expression: parsed.expression,
        resultMath: "f'(x) = " + toText(derivative),
        resultNote: "Bộ giải hiện giải phương trình đạo hàm đến bậc hai.",
        explanation: ["Bước 1 — Tính f'(x) = " + toText(derivative) + ".", "Bước 2 — Cần giải f'(x) = 0; đa thức đạo hàm hiện có bậc " + degree + ".", "Bộ giải hiện hỗ trợ tìm nghiệm tới bậc hai; hãy phân tích phương trình đạo hàm thành nhân tử nếu có thể."]
      };
    }
    const secondDerivative = diff(derivative, {});
    const points = roots.map(function (x) {
      const value = evalAst(parsed.ast, x);
      const distance = Math.max(0.001, Math.abs(x) * 1e-4);
      const left = evalAst(parsed.ast, x - distance);
      const right = evalAst(parsed.ast, x + distance);
      const kind = left > value && right > value ? "cực tiểu" :
        left < value && right < value ? "cực đại" :
        Number.isFinite(evalAst(secondDerivative, x)) ? "điểm dừng (chưa xác nhận cực trị)" : "điểm tới hạn";
      return { x: x, value: value, kind: kind };
    });
    const explanation = ["Bước 1 — Tính đạo hàm: f'(x) = " + toText(derivative) + ".", "Bước 2 — Giải f'(x) = 0 để tìm các điểm tới hạn."];
    if (points.length) {
      points.forEach(function (point) {
        explanation.push("Tại x = " + formatNumber(point.x, 6) + ": f(x) = " + formatNumber(point.value, 6) + ", phân loại là " + point.kind + ".");
      });
    } else {
      explanation.push("Không tìm thấy nghiệm thực của f'(x) = 0 trong phạm vi phương trình bậc hai.");
    }
    explanation.push("Phân loại bằng cách so sánh giá trị hàm ở hai phía điểm tới hạn; đây là kiểm tra số.");
    return {
      mode: "extrema",
      label: "Cực trị",
      expression: parsed.expression,
      resultMath: points.length ? points.map(function (point) {
        return point.kind + " tại (" + formatNumber(point.x, 6) + "; " + formatNumber(point.value, 6) + ")";
      }).join("; ") : "Không có điểm cực trị thực được tìm thấy",
      resultNote: "Bộ giải hiện tìm nghiệm tới hạn khi f'(x) là đa thức bậc không quá hai.",
      explanation: explanation
    };
  }

  function conceptResult(topic) {
    const concept = CONCEPTS.filter(function (item) { return item.topic === topic; })[0] || CONCEPTS[0];
    return {
      mode: "concept",
      label: concept.title,
      resultMath: concept.definition,
      resultNote: concept.intuition,
      explanation: ["Bước 1 — Định nghĩa: " + concept.definition, "Bước 2 — Trực giác: " + concept.intuition, "Bước 3 — Ví dụ: " + concept.example, "Lỗi hay gặp: " + concept.pitfall]
    };
  }

  function studyCoachResult(normalized) {
    const topic = matchConcept(normalized);
    const subject = topic ? topic.title.toLowerCase() : "giải tích";
    return {
      mode: "study_coach",
      label: "Tư vấn học tập",
      resultMath: "Lộ trình 5 buổi ôn " + subject,
      resultNote: "Chia thời gian giữa hiểu định nghĩa, luyện kỹ năng và tự kiểm tra; điều chỉnh theo ngày thi của bạn.",
      explanation: [
        "Buổi 1 — Ôn định nghĩa, điều kiện áp dụng và lập một trang công thức cho " + subject + ".",
        "Buổi 2 — Làm bài nhận diện dạng và bài cơ bản; ghi rõ vì sao chọn quy tắc.",
        "Buổi 3 — Luyện dạng biến đổi nhiều bước, bài có tham số và kiểm tra điều kiện xác định.",
        "Buổi 4 — Làm một đề có bấm giờ; đánh dấu lỗi khái niệm, biến đổi và tính toán riêng.",
        "Buổi 5 — Chữa lỗi, làm lại câu sai không xem lời giải rồi ôn nhanh các công thức.",
        "Dạng nên luyện: câu nhận biết quy tắc, bài vận dụng tổng hợp và bài giải thích kết quả; hãy nhắc chủ đề cụ thể để nhận kế hoạch sát hơn."
      ]
    };
  }

  function currentPageFileName() {
    try {
      return String(window.location.pathname || "").toLowerCase().split("/").pop();
    } catch (error) {
      return "";
    }
  }

  function configurePromptChips(container) {
    const file = currentPageFileName();
    let prompts = [
      ["Đạo hàm x³ − 3x", "đạo hàm của x^3 - 3x"],
      ["Tích phân x² từ 0 đến 2", "tích phân của x^2 từ 0 đến 2"],
      ["Đạo hàm sin(x)·x", "đạo hàm của sin(x)*x"],
      ["Đạo hàm là gì?", "đạo hàm là gì?"]
    ];
    if (/^admin-.*\.html$/.test(file)) {
      prompts = [
        ["Duyệt tài khoản", "Hướng dẫn duyệt tài khoản"],
        ["Quản lý khóa học", "Cách quản lý khóa học"],
        ["Số liệu dashboard", "Cách đọc số liệu dashboard"],
        ["Bảo mật tài khoản", "Hướng dẫn bảo mật tài khoản"]
      ];
    } else if (["notifications.html", "profile.html", "settings.html"].indexOf(file) !== -1) {
      prompts = [
        ["Lọc thông báo", "Cách lọc thông báo"],
        ["Bảo mật tài khoản", "Hướng dẫn bảo mật tài khoản"],
        ["Đổi giao diện", "Cách đổi giao diện"],
        ["Thông báo đã đọc", "Quản lý thông báo đã đọc"]
      ];
    } else if (["lesson-view.html", "practice.html", "flashcards.html", "exam-taking.html"].indexOf(file) !== -1) {
      prompts = [
        ["Đạo hàm x³ − 3x", "đạo hàm của x^3 - 3x"],
        ["Tích phân x² từ 0 đến 2", "tích phân của x^2 từ 0 đến 2"],
        ["Giới hạn là gì?", "giải thích giới hạn là gì"],
        ["Tính liên tục là gì?", "tính liên tục là gì"]
      ];
    }
    container.querySelectorAll(".cl-tutor-chip").forEach(function (chip, index) {
      chip.textContent = prompts[index][0];
      chip.setAttribute("data-prompt", prompts[index][1]);
    });
  }

  function currentPageGuide() {
    const path = currentPageFileName();
    const guides = {
      "admin-dashboard.html": ["Bảng điều khiển quản trị", "Xem tổng quan hoạt động, thống kê và các cảnh báo cần xử lý."],
      "index.html": ["Trang chủ", "Dùng điều hướng hoặc các lối tắt để mở khóa học, bài học và khu vực luyện tập."],
      "admin-courses.html": ["Quản lý khóa học", "Tạo hoặc cập nhật khóa học, kiểm tra nội dung và trạng thái hiển thị."],
      "admin-users.html": ["Quản lý người dùng", "Tra cứu tài khoản, vai trò và trạng thái; kiểm tra kỹ trước khi thay đổi quyền."],
      "notifications.html": ["Thông báo", "Đọc thông báo mới, mở nội dung liên quan và theo dõi các mục cần phản hồi."],
      "settings.html": ["Cài đặt", "Quản lý tùy chọn tài khoản và chọn giao diện phù hợp."],
      "lesson-view.html": ["Bài học", "Đọc nội dung theo mục, dùng mục lục để chuyển phần và làm bài luyện tập sau khi học."],
      "practice.html": ["Luyện tập", "Chọn chủ đề hoặc dạng bài, tự giải trước rồi đối chiếu kết quả để xác định phần cần ôn."],
      "flashcards.html": ["Thẻ ghi nhớ", "Ôn từng thẻ, thử nhớ đáp án trước khi lật và quay lại các thẻ còn chưa chắc."],
      "exam-taking.html": ["Làm bài thi", "Đọc hướng dẫn và thời gian, trả lời từng câu, rà soát trước khi nộp. Gia sư không làm bài thi thay bạn."],
      "question-bank.html": ["Ngân hàng câu hỏi", "Lọc câu hỏi theo chủ đề/độ khó để ôn tập hoặc chuẩn bị nội dung kiểm tra."],
      "grading.html": ["Chấm điểm", "Xem bài cần chấm, đánh giá theo tiêu chí và lưu nhận xét trước khi hoàn tất."],
      "assignment-manager.html": ["Quản lý bài tập", "Theo dõi hạn nộp, trạng thái bài tập và các lượt nộp cần xem xét."],
      "courses.html": ["Danh sách khóa học", "Chọn khóa học để xem bài học, tiến độ và tài liệu liên quan."],
      "profile.html": ["Hồ sơ cá nhân", "Kiểm tra thông tin hồ sơ và cập nhật các mục cá nhân được phép chỉnh sửa."],
      "my-progress.html": ["Tiến độ học tập", "Xem nội dung đã hoàn thành và dùng các phần còn yếu để chọn chủ đề ôn tiếp."],
      "lesson-editor.html": ["Biên tập bài học", "Chỉnh nội dung bài học, xem trước thay đổi và lưu sau khi rà soát."]
    };
    return guides[path] || ["CalculusLab", "Dùng điều hướng để mở bài học, luyện tập, thẻ ghi nhớ hoặc theo dõi tiến độ học."];
  }

  function siteHelperResult(raw) {
    const guide = currentPageGuide();
    const normalized = stripAccents(raw).toLowerCase();
    let task = guide[1];
    if (/duyet tai khoan/.test(normalized)) {
      task = "Mở mục quản lý người dùng, kiểm tra hồ sơ và trạng thái rồi xác nhận quyền trước khi duyệt tài khoản.";
    } else if (/quan ly khoa hoc|khoa hoc/.test(normalized)) {
      task = "Vào Quản lý khóa học để chọn khóa cần sửa; rà soát nội dung và trạng thái hiển thị trước khi lưu.";
    } else if (/dashboard|so lieu/.test(normalized)) {
      task = "Trên dashboard, đọc các thẻ tổng quan trước, sau đó đối chiếu bộ lọc thời gian và chi tiết từng chỉ số.";
    } else if (/loc thong bao|thong bao/.test(normalized)) {
      task = "Mở Thông báo, dùng bộ lọc trạng thái hoặc loại thông báo rồi mở từng mục cần xử lý.";
    } else if (/bao mat tai khoan|mat khau/.test(normalized)) {
      task = "Trong hồ sơ hoặc cài đặt tài khoản, kiểm tra thông tin đăng nhập, dùng mật khẩu riêng và không chia sẻ mã xác thực.";
    } else if (/giao dien|doi giao dien/.test(normalized)) {
      task = "Mở Cài đặt, chọn tùy chọn giao diện phù hợp rồi kiểm tra lại trang sau khi áp dụng.";
    }
    return {
      mode: "site_helper",
      label: guide[0],
      resultMath: "Bạn đang ở: " + guide[0],
      resultNote: task,
      explanation: [task, "Nếu bạn cho biết thao tác cụ thể đang tìm, tôi có thể hướng dẫn theo từng bước.", "Gia sư hỗ trợ cách dùng trang; dữ liệu bài học và tiến độ vẫn được quản lý bởi CalculusLab."]
    };
  }

  function generalChatResult(raw, normalized) {
    let response = "Mình có thể trò chuyện ngắn, nhưng thế mạnh là hỗ trợ học giải tích. Bạn có thể gửi một bài toán hoặc hỏi về một khái niệm.";
    if (/^(xin chao|chao|hello|hi|hey)\b/.test(normalized)) {
      response = "Chào bạn! Bạn muốn cùng mình học đạo hàm, tích phân hay ôn một chủ đề giải tích nào?";
    } else if (/cam on|thanks|thank you/.test(normalized)) {
      response = "Không có gì, rất vui được giúp bạn! Bạn có thể gửi tiếp bài toán hoặc chủ đề muốn ôn.";
    } else if (/thoi tiet|bong da|tin tuc|ke chuyen|mon an/.test(normalized)) {
      response = "Mình chưa có dữ liệu thời gian thực cho chủ đề đó. Nếu muốn, ta có thể quay lại một bài toán hoặc kế hoạch học giải tích.";
    }
    return {
      mode: "general_chat",
      label: "Trò chuyện",
      resultMath: response,
      resultNote: "Gia sư đang chạy cục bộ và không gọi dịch vụ AI bên ngoài.",
      explanation: ["Yêu cầu: " + raw, response, "Gợi ý: hỏi “giải thích giới hạn là gì?” hoặc gửi biểu thức muốn tính."]
    };
  }

  function similarExampleResult(context) {
    const topic = stripAccents(String(context.lastTopic || "")).toLowerCase();
    let prompt = "";
    if (context.lastIntent === "math_calc") {
      if (context.lastMode === "integral-indefinite" || /nguyen ham/.test(topic)) {
        prompt = "Nguyên hàm của x^2 + 2x";
      } else if (context.lastMode === "integral" || /tich phan/.test(topic)) {
        prompt = "Tích phân của x^2 + 2x từ 0 đến 1";
      } else if (context.lastMode === "limit" || /gioi han/.test(topic)) {
        prompt = "Giới hạn của (x^2 - 4)/(x - 2) khi x tiến tới 2";
      } else if (context.lastMode === "extrema" || /cuc tri/.test(topic)) {
        prompt = "Tìm cực trị của x^2 - 6x + 5";
      } else {
        prompt = "Đạo hàm của x^2 + 2x";
      }
      const example = analyze(prompt, {});
      return {
        mode: "follow_up",
        label: "Ví dụ tương tự",
        a: example.a,
        b: example.b,
        expression: example.expression,
        point: example.point,
        resultMath: example.resultMath,
        resultNote: "Đây là bài cùng dạng với biểu thức trước: " + (context.lastExpression || context.lastResult) + ".",
        explanation: ["Bài tương tự: " + prompt].concat(example.explanation)
      };
    }
    const concept = CONCEPTS.filter(function (item) { return item.topic === context.lastTopic; })[0];
    if (concept) {
      return {
        mode: "follow_up",
        label: "Ví dụ tương tự",
        resultMath: concept.example,
        resultNote: "Ví dụ cùng chủ đề " + concept.title.toLowerCase() + ".",
        explanation: ["Thử tự giải ví dụ này trước, sau đó đối chiếu cách áp dụng khái niệm.", concept.example]
      };
    }
    return {
      mode: "follow_up",
      label: "Ví dụ tương tự",
      resultMath: "Hãy gửi một chủ đề hoặc bài toán cụ thể để mình tạo ví dụ cùng dạng.",
      resultNote: "",
      explanation: ["Lượt trước chưa có đủ dữ kiện toán học để tạo một bài tương tự."]
    };
  }

  function followUpResult(parsed, context) {
    const request = parsed.followUp;
    const previousResult = context.lastResult;
    let resultMath = previousResult;
    let resultNote = "";
    let explanation = [];

    if (request.type === "concise") {
      resultNote = "Tóm tắt: " + previousResult;
      explanation = ["Ý chính: " + previousResult, "Nếu muốn, hãy hỏi tiếp về một bước cụ thể."];
    } else if (request.type === "similar-example") {
      return similarExampleResult(context);
    } else if (request.type === "detail") {
      const lines = Array.isArray(context.lastExplanation) ? context.lastExplanation : [];
      const contentLines = lines.filter(function (line) {
        return !/^Bài tương tự:/.test(line);
      });
      const stepLine = lines.filter(function (line) {
        return new RegExp("^Bước " + request.step + "\\b").test(line);
      })[0] || contentLines[Math.max(0, request.step - 1)] || previousResult;
      resultNote = "Giải thích kỹ bước " + request.step + ": " + stepLine;
      explanation = [
        "Ở lời giải trước, bước " + request.step + " là: " + stepLine,
        /luy thua|x\^n|xⁿ/i.test(stepLine)
          ? "Với hạng tử a·xⁿ, giữ hệ số a, tăng số mũ lên 1 rồi chia cho số mũ mới (khi lấy nguyên hàm); khi lấy đạo hàm thì nhân với số mũ và giảm số mũ đi 1."
          : "Tách phép biến đổi thành các phần nhỏ, giữ đúng điều kiện và thay từng giá trị vào công thức trước khi rút gọn.",
        "Kết quả của toàn bài vẫn là: " + previousResult
      ];
    } else if (request.type === "why") {
      resultNote = "Kết quả lượt trước: " + previousResult;
      explanation = (Array.isArray(context.lastExplanation) ? context.lastExplanation.slice(0, 3) : [])
        .concat(["Lý do kết quả có dạng này là các quy tắc ở trên được áp dụng lần lượt cho biểu thức " +
          (context.lastExpression || context.lastTopic || "đã nêu") + ".", "Kiểm tra lại bằng cách thế kết quả vào phép toán hoặc lấy đạo hàm ngược nếu phù hợp."]);
    } else {
      resultNote = "Mình chưa thấy bài làm trung gian của bạn nên chưa thể chỉ chính xác lỗi sai.";
      explanation = [
        "Kết quả chuẩn của câu trước là: " + previousResult,
        "Hãy gửi các bước bạn đã làm; mình sẽ đối chiếu từng phép biến đổi để tìm lỗi.",
        "Biểu thức đang xét: " + (context.lastExpression || context.lastTopic || "chưa được lưu")
      ];
    }
    return {
      mode: "follow_up",
      label: "Trao đổi tiếp",
      resultMath: resultMath,
      resultNote: resultNote,
      explanation: explanation
    };
  }

  function analyze(raw, context) {
    const activeContext = context || (chatState && chatState.context);
    const parsed = parseTutorRequest(raw, activeContext);
    let result;
    if (parsed.mode === "follow_up") {
      result = followUpResult(parsed, activeContext);
    } else if (parsed.intent === "math_concept") {
      result = conceptResult(parsed.topic);
    } else if (parsed.intent === "study_coach") {
      result = studyCoachResult(stripAccents(parsed.raw).toLowerCase());
    } else if (parsed.intent === "site_helper") {
      result = siteHelperResult(parsed.raw);
    } else if (parsed.intent === "general_chat") {
      result = generalChatResult(parsed.raw, stripAccents(parsed.raw).toLowerCase());
    } else {
      try {
        parsed.ast = parseExpression(parsed.expression);
      } catch (error) {
        if (error instanceof TutorError) {
          throw error;
        }
        throw new TutorError("Biểu thức không hợp lệ. Vui lòng kiểm tra lại.");
      }
      if (parsed.mode === "integral" || parsed.mode === "integral-indefinite") {
        result = processIntegral(parsed);
      } else if (parsed.mode === "limit") {
        result = processLimit(parsed);
      } else if (parsed.mode === "extrema") {
        result = processExtrema(parsed);
      } else {
        result = processDerivative(parsed);
      }
    }
    result.intent = parsed.intent;
    result.intentLabel = INTENT_LABELS[parsed.intent];
    result.raw = parsed.raw;
    result.lastTopic = parsed.mode === "follow_up"
      ? activeContext.lastTopic
      : parsed.topic || result.label || parsed.operation || "";
    result.lastExpression = parsed.mode === "follow_up"
      ? result.expression || activeContext.lastExpression
      : parsed.expression || (activeContext && activeContext.lastExpression) || "";
    result.lastResult = result.resultMath;
    result.lastIntent = parsed.mode === "follow_up" ? activeContext.lastIntent : parsed.intent;
    result.lastMode = parsed.mode === "follow_up" ? activeContext.lastMode : parsed.mode;
    result.lastA = result.a !== undefined
      ? result.a
      : parsed.mode === "follow_up" && activeContext
        ? activeContext.lastA
        : undefined;
    result.lastB = result.b !== undefined
      ? result.b
      : parsed.mode === "follow_up" && activeContext
        ? activeContext.lastB
        : undefined;
    result.lastPoint = result.point !== undefined
      ? result.point
      : parsed.mode === "follow_up" && activeContext
        ? activeContext.lastPoint
        : undefined;
    result.lastExplanation = result.explanation;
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

  function drawTutorGraph(canvas, graphBox, legend, result) {
    graphBox.hidden = true;
    legend.textContent = "";
    try {
      if (!result || result.intent !== "math_calc") {
        return;
      }
      const expression = result.expression || result.lastExpression;
      if (!expression) {
        return;
      }
      const ast = parseExpression(expression);
      const mode = result.lastMode || result.mode;
      const isIntegral = mode === "integral";
      const isDerivative = mode === "derivative";
      const a = Number.isFinite(result.a) ? result.a : result.lastA;
      const b = Number.isFinite(result.b) ? result.b : result.lastB;
      const point = Number.isFinite(result.point) ? result.point : result.lastPoint;
      if (isIntegral && (!Number.isFinite(a) || !Number.isFinite(b) || a >= b)) {
        return;
      }
      const xMin = isIntegral ? a : Number.isFinite(point) ? point - 5 : -5;
      const xMax = isIntegral ? b : Number.isFinite(point) ? point + 5 : 5;
      graphBox.hidden = false;
      const width = Math.floor(canvas.getBoundingClientRect().width);
      const height = 172;
      if (width < 80 || xMax <= xMin) {
        graphBox.hidden = true;
        return;
      }
      const derivativeAst = isDerivative ? diff(ast, {}) : null;
      const count = Math.max(100, Math.min(240, width));
      const points = [];
      const values = [];
      for (let index = 0; index <= count; index += 1) {
        const x = xMin + (xMax - xMin) * index / count;
        const y = evalAst(ast, x);
        const derivative = derivativeAst ? evalAst(derivativeAst, x) : NaN;
        points.push({ x: x, y: y, derivative: derivative });
        if (Number.isFinite(y) && Math.abs(y) < 1e7) {
          values.push(y);
        }
        if (Number.isFinite(derivative) && Math.abs(derivative) < 1e7) {
          values.push(derivative);
        }
      }
      if (isIntegral) {
        values.push(0);
      }
      if (values.length < 2) {
        graphBox.hidden = true;
        return;
      }

      let yMin = Math.min.apply(null, values);
      let yMax = Math.max.apply(null, values);
      if (yMax - yMin < 1e-8) {
        yMin -= 1;
        yMax += 1;
      }
      const yPadding = (yMax - yMin) * 0.08;
      yMin -= yPadding;
      yMax += yPadding;

      const ratio = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.height = height + "px";
      const context = canvas.getContext("2d");
      if (!context) {
        graphBox.hidden = true;
        return;
      }
      context.scale(ratio, ratio);
      const margin = { top: 10, right: 10, bottom: 20, left: 36 };
      const plotWidth = width - margin.left - margin.right;
      const plotHeight = height - margin.top - margin.bottom;
      const xToCanvas = function (x) {
        return margin.left + (x - xMin) / (xMax - xMin) * plotWidth;
      };
      const yToCanvas = function (y) {
        return margin.top + (yMax - y) / (yMax - yMin) * plotHeight;
      };

      context.strokeStyle = "#e2e8f0";
      context.lineWidth = 1;
      context.font = "10px sans-serif";
      context.fillStyle = "#64748b";
      for (let tick = 0; tick <= 4; tick += 1) {
        const y = yMin + (yMax - yMin) * tick / 4;
        const canvasY = yToCanvas(y);
        context.beginPath();
        context.moveTo(margin.left, canvasY);
        context.lineTo(width - margin.right, canvasY);
        context.stroke();
        context.fillText(formatNumber(y, 2), 2, canvasY + 3);
      }
      if (xMin <= 0 && xMax >= 0) {
        context.strokeStyle = "#94a3b8";
        context.beginPath();
        context.moveTo(xToCanvas(0), margin.top);
        context.lineTo(xToCanvas(0), height - margin.bottom);
        context.stroke();
      }
      if (yMin <= 0 && yMax >= 0) {
        context.strokeStyle = "#94a3b8";
        context.beginPath();
        context.moveTo(margin.left, yToCanvas(0));
        context.lineTo(width - margin.right, yToCanvas(0));
        context.stroke();
      }

      if (isIntegral) {
        context.fillStyle = "rgba(79, 70, 229, 0.16)";
        context.beginPath();
        context.moveTo(xToCanvas(points[0].x), yToCanvas(0));
        points.forEach(function (sample) {
          if (Number.isFinite(sample.y) && Math.abs(sample.y) < 1e7) {
            context.lineTo(xToCanvas(sample.x), yToCanvas(sample.y));
          }
        });
        context.lineTo(xToCanvas(points[points.length - 1].x), yToCanvas(0));
        context.closePath();
        context.fill();
      }

      function strokeSeries(field, color) {
        context.strokeStyle = color;
        context.lineWidth = 2;
        context.beginPath();
        let connected = false;
        points.forEach(function (sample) {
          const value = sample[field];
          if (!Number.isFinite(value) || Math.abs(value) >= 1e7) {
            connected = false;
            return;
          }
          const x = xToCanvas(sample.x);
          const y = yToCanvas(value);
          if (connected) {
            context.lineTo(x, y);
          } else {
            context.moveTo(x, y);
            connected = true;
          }
        });
        context.stroke();
      }

      strokeSeries("y", "#4f46e5");
      if (isDerivative) {
        strokeSeries("derivative", "#e11d48");
      }
      const legendItems = ['<span class="cl-graph-key"><i class="cl-graph-key-f"></i>f(x)</span>'];
      if (isDerivative) {
        legendItems.push('<span class="cl-graph-key"><i class="cl-graph-key-derivative"></i>f′(x)</span>');
      }
      if (isIntegral) {
        legendItems.push('<span class="cl-graph-key"><i class="cl-graph-key-area"></i>Diện tích có dấu</span>');
      }
      legend.innerHTML = legendItems.join("");
      graphBox.setAttribute("aria-label", isIntegral
        ? "Đồ thị hàm số và vùng tích phân từ " + formatNumber(a) + " đến " + formatNumber(b)
        : isDerivative ? "Đồ thị hàm số và đạo hàm" : "Đồ thị hàm số");
      graphBox.hidden = false;
    } catch {
      graphBox.hidden = true;
      legend.textContent = "";
    }
  }

  function quizTopicForResult(result) {
    const mode = result.lastMode || result.mode;
    if (mode === "derivative") {
      return "derivative";
    }
    if (mode === "integral" || mode === "antiderivative") {
      return "integral";
    }
    if (mode === "limit") {
      return "limit";
    }
    if (mode === "extrema") {
      return "extrema";
    }
    const topic = stripAccents(result.lastTopic || result.topic || "").toLowerCase();
    if (topic === "derivative" || /dao ham|vi phan/.test(topic)) {
      return "derivative";
    }
    if (topic === "integral" || topic === "antiderivative" || topic === "fundamental-theorem" ||
      /tich phan|nguyen ham|dinh ly co ban/.test(topic)) {
      return "integral";
    }
    if (topic === "limit" || topic === "continuity" || /gioi han|lien tuc/.test(topic)) {
      return "limit";
    }
    if (/cuc tri|cuc dai|cuc tieu/.test(topic)) {
      return "extrema";
    }
    return "";
  }

  function parseGeminiAnswer(payload) {
    const parts = payload && payload.candidates && payload.candidates[0] &&
      payload.candidates[0].content && payload.candidates[0].content.parts;
    const responseText = Array.isArray(parts)
      ? parts.map(function (part) { return part && part.text ? part.text : ""; }).join("").trim()
      : "";
    if (!responseText) {
      throw new TutorError("AI Online không trả về nội dung.");
    }

    let answer;
    try {
      answer = JSON.parse(responseText);
    } catch (error) {
      throw new TutorError("AI Online trả về dữ liệu không đúng định dạng.");
    }
    if (!answer || typeof answer !== "object" || Array.isArray(answer) ||
      !Object.prototype.hasOwnProperty.call(INTENT_LABELS, answer.category) ||
      typeof answer.title !== "string" || !answer.title.trim() || answer.title.length > 120 ||
      typeof answer.result !== "string" || !answer.result.trim() || answer.result.length > 2000 ||
      !Array.isArray(answer.steps) || answer.steps.length < 1 || answer.steps.length > 12 ||
      !answer.steps.every(function (step) { return typeof step === "string" && step.trim() && step.length <= 500; }) ||
      typeof answer.explanation !== "string" || !answer.explanation.trim() || answer.explanation.length > 1200 ||
      !Array.isArray(answer.followUpSuggestions) || answer.followUpSuggestions.length > 4 ||
      !answer.followUpSuggestions.every(function (suggestion) {
        return typeof suggestion === "string" && suggestion.trim() && suggestion.length <= 180;
      })) {
      throw new TutorError("AI Online trả về dữ liệu không đúng cấu trúc.");
    }
    return {
      category: answer.category,
      title: answer.title.trim(),
      result: answer.result.trim(),
      steps: answer.steps.map(function (step) { return step.trim(); }),
      explanation: answer.explanation.trim(),
      followUpSuggestions: answer.followUpSuggestions.map(function (suggestion) { return suggestion.trim(); })
    };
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
        '<div class="cl-tutor-head-actions">' +
          '<button type="button" class="cl-tutor-settings-toggle" id="clTutorSettingsToggle" aria-label="Cài đặt AI" aria-controls="clTutorSettings" aria-expanded="false">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" stroke="currentColor" stroke-width="1.8"/><path d="m19.4 13.5 1.1.9-1.6 2.8-1.4-.5a7.7 7.7 0 0 1-1.5.9l-.2 1.5h-3.2l-.2-1.5a7.7 7.7 0 0 1-1.5-.9l-1.4.5-1.6-2.8 1.1-.9a7.7 7.7 0 0 1 0-1.8l-1.1-.9 1.6-2.8 1.4.5a7.7 7.7 0 0 1 1.5-.9l.2-1.5h3.2l.2 1.5a7.7 7.7 0 0 1 1.5.9l1.4-.5 1.6 2.8-1.1.9a7.7 7.7 0 0 1 0 1.8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" transform="translate(-1.5 -1.5)"/></svg>' +
          '</button>' +
          '<button type="button" class="cl-tutor-minimize" id="clTutorMinimize" aria-label="Thu nhỏ gia sư AI">−</button>' +
          '<button type="button" class="cl-tutor-close" aria-label="Đóng gia sư AI">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="cl-tutor-settings" id="clTutorSettings" hidden>' +
        '<label for="clTutorMode">Chế độ xử lý</label>' +
        '<select id="clTutorMode">' +
          '<option value="local">Cục bộ (Offline - mặc định)</option>' +
          '<option value="online">AI Trực tuyến (Gemini API Key cá nhân)</option>' +
        '</select>' +
        '<div id="clTutorKeyFields" hidden>' +
          '<label for="clTutorApiKey">Gemini API Key cá nhân</label>' +
          '<div class="cl-tutor-key-actions">' +
            '<input type="password" id="clTutorApiKey" autocomplete="new-password" spellcheck="false" placeholder="Dán API key cá nhân">' +
            '<button type="button" class="cl-btn cl-btn-primary" id="clTutorSaveKey">Lưu key</button>' +
            '<button type="button" class="cl-btn cl-btn-ghost" id="clTutorClearKey">Xóa key</button>' +
          '</div>' +
          '<p class="cl-tutor-settings-warning">Key chỉ lưu trên trình duyệt này, không gửi lên máy chủ CalculusLab. Khi dùng AI Online, câu hỏi được gửi trực tiếp tới Gemini/Google. Key vẫn ở phía trình duyệt; chỉ dùng key cá nhân có giới hạn phù hợp.</p>' +
        '</div>' +
        '<p class="cl-tutor-settings-status" id="clTutorSettingsStatus" role="status" hidden></p>' +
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
            '<div class="cl-history-head"><span></span><button type="button" class="cl-btn cl-btn-ghost" id="clTutorClearChat">Xóa lịch sử chat</button></div>' +
            '<p class="cl-tutor-validation" id="clTutorValidation" role="alert" hidden></p>' +
            '<p class="cl-tutor-notice" id="clTutorNotice" role="status" hidden></p>' +
          '</div>' +
          '<div class="cl-tutor-result" id="clTutorResult" hidden>' +
            '<div class="cl-result-head"><span class="cl-result-tag" id="clTutorResultTag"></span><span class="cl-result-source" id="clTutorResultSource"></span><h3>Kết quả</h3></div>' +
            '<p class="cl-result-math" id="clTutorResultMath"></p>' +
            '<div class="cl-tutor-graph" id="clTutorGraph" hidden><canvas id="clTutorGraphCanvas"></canvas><div class="cl-graph-legend" id="clTutorGraphLegend"></div></div>' +
            '<p class="cl-result-note" id="clTutorResultNote"></p>' +
            '<p class="cl-tutor-source-note" id="clTutorSourceNote" hidden></p>' +
            '<div class="cl-explanation"><h4>Giải thích từng bước</h4><ol id="clTutorExplanation"></ol></div>' +
            '<div class="cl-tutor-followups" id="clTutorFollowUps" hidden></div>' +
            '<div class="cl-result-actions" aria-label="Hành động tiếp theo">' +
              '<button type="button" class="cl-btn cl-btn-outline" id="clTutorSimilarQuiz">Tạo Quiz tương tự</button>' +
              '<button type="button" class="cl-btn cl-btn-ghost" id="clTutorShortExplanation">Giải thích ngắn hơn</button>' +
              '<button type="button" class="cl-btn cl-btn-ghost" id="clTutorSaveResult">Lưu lại</button>' +
            '</div>' +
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
          '<div id="clTutorChatHistory" aria-label="Lịch sử hội thoại"></div>' +
          '<p class="cl-tutor-notice" id="clTutorChatStatus" role="status" hidden></p>' +
          '<p class="cl-tutor-footnote">Chế độ Cục bộ chạy bằng bộ phân tích trên thiết bị. Nếu bật AI Online, câu hỏi sẽ được gửi trực tiếp tới Gemini. Tích phân đa thức có lời giải giải tích; Simpson dùng để đối chiếu.</p>' +
        '</section>' +
        '<section class="cl-tutor-view" data-view="quiz" role="tabpanel" aria-labelledby="clTutorTabQuiz" hidden>' +
          '<div id="clTutorQuizMount"></div>' +
        '</section>' +
        '<section class="cl-tutor-view" data-view="history" role="tabpanel" aria-labelledby="clTutorTabHistory" hidden>' +
          '<div class="cl-history-head"><p>Những kết quả bạn đã chấp nhận được lưu trong LocalStorage.</p><button type="button" class="cl-btn cl-btn-ghost" id="clTutorClearHistory">Xóa tất cả</button></div>' +
          '<div id="clTutorHistory"></div>' +
        '</section>' +
      '</div>';

    configurePromptChips(panel);
    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    const TUTOR_POSITION_KEY = "calculuslab:tutor-position";
    let tutorPosition = readTutorPosition();
    let launcherDragged = false;

    function readTutorPosition() {
      try {
        const raw = window.localStorage.getItem(TUTOR_POSITION_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      } catch (error) {
        return {};
      }
    }

    function writeTutorPosition() {
      try {
        window.localStorage.setItem(TUTOR_POSITION_KEY, JSON.stringify(tutorPosition));
      } catch (error) {
        // Không lưu được vị trí thì bỏ qua, giao diện vẫn dùng bình thường.
      }
    }

    function isCompactTutorViewport() {
      return window.innerWidth <= 520;
    }

    // Áp dụng vị trí đã kéo cho launcher/panel. Trên màn hình rất hẹp, panel
    // quay về bố cục mặc định (trải hết chiều ngang) để không tràn khỏi màn hình.
    function placeTutorElement(element, key) {
      const saved = tutorPosition[key];
      const ignore = !saved || element.hidden || (key === "panel" && isCompactTutorViewport());
      if (ignore) {
        element.style.left = "";
        element.style.right = "";
        element.style.top = "";
        return;
      }
      const width = element.offsetWidth || 0;
      const height = element.offsetHeight || 0;
      const maxX = Math.max(0, window.innerWidth - width);
      const maxY = Math.max(0, window.innerHeight - height);
      const x = Math.min(Math.max(0, Number(saved.x) || 0), maxX);
      const y = Math.min(Math.max(0, Number(saved.y) || 0), maxY);
      saved.x = Math.round(x);
      saved.y = Math.round(y);
      element.style.left = saved.x + "px";
      element.style.right = "auto";
      element.style.top = saved.y + "px";
    }

    function enableTutorDrag(handle, target, key, ignoreSelector) {
      let pointerId = null;
      let originX = 0;
      let originY = 0;
      let startX = 0;
      let startY = 0;
      let moved = false;

      function finish(event) {
        if (pointerId === null || event.pointerId !== pointerId) {
          return;
        }
        pointerId = null;
        handle.classList.remove("is-dragging");
        if (event.type === "pointercancel" && target === launcher) {
          launcherDragged = false;
        }
        if (!moved) {
          return;
        }
        if (key === "panel" && isCompactTutorViewport()) {
          delete tutorPosition.panel;
          placeTutorElement(target, key);
          writeTutorPosition();
          return;
        }
        const rect = target.getBoundingClientRect();
        tutorPosition[key] = { x: rect.left, y: rect.top };
        placeTutorElement(target, key);
        writeTutorPosition();
      }

      handle.addEventListener("pointerdown", function (event) {
        if (event.button !== 0) {
          return;
        }
        if (ignoreSelector && event.target.closest && event.target.closest(ignoreSelector)) {
          return;
        }
        pointerId = event.pointerId;
        originX = event.clientX;
        originY = event.clientY;
        const rect = target.getBoundingClientRect();
        startX = rect.left;
        startY = rect.top;
        moved = false;
        if (target === launcher) {
          launcherDragged = false;
        }
        try {
          handle.setPointerCapture(pointerId);
        } catch (error) {
          // Trình duyệt cũ không hỗ trợ pointer capture vẫn kéo được bình thường.
        }
      });

      handle.addEventListener("pointermove", function (event) {
        if (pointerId === null || event.pointerId !== pointerId) {
          return;
        }
        const dx = event.clientX - originX;
        const dy = event.clientY - originY;
        if (!moved && Math.hypot(dx, dy) < 6) {
          return;
        }
        if (!moved) {
          moved = true;
          handle.classList.add("is-dragging");
          if (target === launcher) {
            launcherDragged = true;
          }
        }
        event.preventDefault();
        const width = target.offsetWidth || 0;
        const height = target.offsetHeight || 0;
        const x = Math.min(Math.max(startX + dx, 0), Math.max(0, window.innerWidth - width));
        const y = Math.min(Math.max(startY + dy, 0), Math.max(0, window.innerHeight - height));
        target.style.left = Math.round(x) + "px";
        target.style.right = "auto";
        target.style.top = Math.round(y) + "px";
      });

      handle.addEventListener("pointerup", finish);
      handle.addEventListener("pointercancel", finish);
    }

    function showTutorPanel(focusInput) {
      panel.hidden = false;
      launcher.setAttribute("aria-expanded", "true");
      launcher.classList.remove("is-minimized");
      document.body.classList.add("cl-tutor-front");
      document.body.classList.remove("cl-graph-front");
      placeTutorElement(launcher, "launcher");
      placeTutorElement(panel, "panel");
      if (focusInput) {
        input.focus();
      }
    }

    function hideTutorPanel(minimize) {
      panel.hidden = true;
      launcher.setAttribute("aria-expanded", "false");
      launcher.classList.toggle("is-minimized", Boolean(minimize));
      placeTutorElement(launcher, "launcher");
    }

    placeTutorElement(launcher, "launcher");
    enableTutorDrag(launcher, launcher, "launcher");
    enableTutorDrag(panel.querySelector(".cl-tutor-head"), panel, "panel", "button, a, input, select, textarea");
    window.addEventListener("resize", function () {
      placeTutorElement(launcher, "launcher");
      placeTutorElement(panel, "panel");
    });

    // Chặn sự kiện click mở panel nếu người dùng vừa kéo launcher.
    launcher.addEventListener("click", function (event) {
      if (!launcherDragged) {
        return;
      }
      launcherDragged = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);

    const sourceEl = panel.querySelector("#clTutorSource");
    const settingsToggle = panel.querySelector("#clTutorSettingsToggle");
    const settingsPanel = panel.querySelector("#clTutorSettings");
    const settingsMode = panel.querySelector("#clTutorMode");
    const keyFields = panel.querySelector("#clTutorKeyFields");
    const apiKeyInput = panel.querySelector("#clTutorApiKey");
    const settingsStatus = panel.querySelector("#clTutorSettingsStatus");
    const input = panel.querySelector("#clTutorInput");
    const analyzeButton = panel.querySelector("#clTutorAnalyze");
    const resultBox = panel.querySelector("#clTutorResult");
    const validationEl = panel.querySelector("#clTutorValidation");
    const noticeEl = panel.querySelector("#clTutorNotice");
    const statusEl = panel.querySelector("#clTutorStatus");
    const historyCountEl = panel.querySelector("#clTutorHistoryCount");
    const historyBox = panel.querySelector("#clTutorHistory");
    const chatHistoryBox = panel.querySelector("#clTutorChatHistory");
    const chatStatusEl = panel.querySelector("#clTutorChatStatus");
    const stages = Array.prototype.slice.call(panel.querySelectorAll(".cl-tutor-flow li"));
    let currentResult = null;
    let currentRaw = "";
    let analysisPending = false;
    let quizMounted = false;
    let quizApi = null;
    let currentSaved = false;
    let requestedQuizTopic = null;

    function setSettingsStatus(message, isError) {
      settingsStatus.textContent = message || "";
      settingsStatus.className = isError ? "cl-tutor-settings-status is-error" : "cl-tutor-settings-status";
      settingsStatus.hidden = !message;
    }

    function readStoredMode() {
      try {
        return window.localStorage.getItem(AI_MODE_STORAGE_KEY) === "online" ? "online" : "local";
      } catch (error) {
        setSettingsStatus("Không đọc được chế độ đã lưu; phiên này dùng Cục bộ.", true);
        return "local";
      }
    }

    function readStoredApiKey() {
      try {
        return window.localStorage.getItem(GEMINI_KEY_STORAGE_KEY) || "";
      } catch (error) {
        setSettingsStatus("Không đọc được key từ LocalStorage; đã dùng Cục bộ.", true);
        return "";
      }
    }

    function updateKeyFields() {
      keyFields.hidden = settingsMode.value !== "online";
    }

    settingsMode.value = readStoredMode();
    updateKeyFields();
    if (readStoredApiKey()) {
      setSettingsStatus("Đã có key được lưu riêng trên trình duyệt này.");
    }

    function updateSourceBadge(status) {
      if (!sourceEl) {
        return;
      }
      if (status.mode === "db.json") {
        sourceEl.textContent = "Nguồn dữ liệu: db.json";
      } else if (status.mode === "local") {
        sourceEl.textContent = "Nguồn dữ liệu: LocalStorage + mock-data.js";
      } else if (status.mode === "server") {
        sourceEl.textContent = "Nguồn dữ liệu: máy chủ dùng chung" + (status.online === false ? " (tạm mất kết nối)" : "");
      } else if (status.mode === "json-server") {
        sourceEl.textContent = "Nguồn dữ liệu: JSON Server";
      } else if (status.mode === "supabase") {
        sourceEl.textContent = "Nguồn dữ liệu: Supabase" + (status.online === false ? " (tạm mất kết nối)" : "");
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

    function setChatStatus(message, isError) {
      chatStatusEl.textContent = message || "";
      chatStatusEl.className = isError ? "cl-tutor-validation" : "cl-tutor-notice";
      chatStatusEl.hidden = !message;
    }

    function renderChatHistory() {
      const turns = chatState ? chatState.turns : [];
      chatHistoryBox.innerHTML = turns.map(function (turn) {
        return '<article class="cl-history-item">' +
          '<div class="cl-history-top"><span class="cl-history-tag">' + escapeHtml(turn.intentLabel || "Hội thoại") + '</span>' +
          '<time>' + escapeHtml(formatTime(turn.createdAt)) + '</time></div>' +
          '<p class="cl-history-input"><strong>Bạn:</strong> ' + escapeHtml(turn.user) + '</p>' +
          '<p class="cl-history-math"><strong>Gia sư:</strong> ' + escapeHtml(turn.assistant) + '</p>' +
          (turn.assistantNote ? '<p class="cl-history-input">' + escapeHtml(turn.assistantNote) + '</p>' : '') +
          (Array.isArray(turn.explanation) ? turn.explanation.map(function (line) {
            return '<p class="cl-history-input">' + escapeHtml(line) + '</p>';
          }).join("") : "") +
          '</article>';
      }).join("");
      if (window.renderMath) window.renderMath(chatHistoryBox);
    }

    function recordChatTurn(raw, result) {
      chatState.turns.push({
        id: "chat-turn-" + Date.now(),
        createdAt: new Date().toISOString(),
        user: raw,
        assistant: result.resultMath,
        assistantNote: result.resultNote || "",
        explanation: result.explanation || [],
        intent: result.intent,
        intentLabel: result.intentLabel
      });
      chatState.context = {
        lastTopic: result.lastTopic,
        lastExpression: result.lastExpression,
        lastResult: result.lastResult,
        lastIntent: result.lastIntent,
        lastMode: result.lastMode,
        lastA: result.lastA,
        lastB: result.lastB,
        lastPoint: result.lastPoint,
        lastExplanation: result.lastExplanation
      };
      const saved = persistChatState();
      renderChatHistory();
      setChatStatus(saved ? "" : chatStorageError, !saved);
    }

    function clearChatHistory() {
      chatState = emptyChatState();
      renderChatHistory();
      try {
        window.localStorage.removeItem(CHAT_STORAGE_KEY);
        chatStorageError = "";
        setChatStatus("Đã xóa lịch sử chat; nội dung trong tab “Đã lưu” không bị ảnh hưởng.", false);
      } catch (error) {
        chatStorageError = "Không thể xóa lịch sử chat khỏi LocalStorage. Dữ liệu đã được xóa khỏi phiên hiện tại.";
        setChatStatus(chatStorageError, true);
      }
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
          '<div class="cl-history-top"><span class="cl-history-tag">' + escapeHtml(item.intentLabel || item.label || "Ghi chú") + '</span>' +
          '<time>' + escapeHtml(formatTime(item.createdAt)) + '</time></div>' +
          '<p class="cl-history-input">' + escapeHtml(item.input || "") + '</p>' +
          '<p class="cl-history-math">' + escapeHtml(item.resultText || "") + '</p>' +
          '<div class="cl-history-bottom"><span>' + escapeHtml(item.userName || "Khách") + '</span>' +
          '<button type="button" class="cl-history-delete" data-delete-id="' + escapeHtml(item.id) + '">Xóa</button></div>' +
          '</article>';
      }).join("");
      if (window.renderMath) window.renderMath(historyBox);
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
        return false;
      }
      const user = CL_AUTH && typeof CL_AUTH.currentUser === "function" ? CL_AUTH.currentUser() : null;
      const record = {
        id: "ai-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        userId: user ? user.id : "guest",
        userName: user ? user.name : "Khách",
        role: user ? user.role : "guest",
        input: currentRaw,
        mode: currentResult.mode,
        intent: currentResult.intent,
        intentLabel: currentResult.intentLabel,
        label: currentResult.label,
        resultText: currentResult.resultMath,
        explanation: currentResult.explanation,
        decision: "accepted",
        createdAt: new Date().toISOString()
      };
      const list = readHistory();
      list.unshift(record);
      if (!writeHistory(list.slice(0, 50))) {
        return false;
      }
      renderHistory();
      return true;
    }

    function acceptCurrent() {
      if (!currentResult || currentSaved) {
        return;
      }
      if (!saveCurrent()) {
        statusEl.className = "cl-tutor-status is-error";
        statusEl.textContent = "Không thể lưu kết quả vào LocalStorage.";
        statusEl.hidden = false;
        return;
      }
      currentSaved = true;
      statusEl.className = "cl-tutor-status";
      statusEl.textContent = "Đã lưu vào sổ tay học tập. Bạn có thể xem lại trong tab “Đã lưu”.";
      statusEl.hidden = false;
      setStages(6, -1);
      panel.querySelectorAll(".cl-decision-actions button").forEach(function (button) {
        button.disabled = true;
      });
      panel.querySelector("#clTutorSaveResult").disabled = true;
      panel.querySelector("#clTutorSaveResult").textContent = "Đã lưu";
    }

    async function askTutorHybrid(query, context) {
      function useLocal(sourceNote) {
        const result = analyze(query, context);
        result.source = "local";
        result.sourceNote = sourceNote || "";
        return result;
      }

      if (settingsMode.value !== "online") {
        return useLocal("");
      }
      const apiKey = readStoredApiKey();
      if (!apiKey) {
        return useLocal("Chưa có Gemini API key; đã chuyển sang Cục bộ.");
      }
      if (typeof window.fetch !== "function") {
        return useLocal("AI Online không khả dụng; đã chuyển sang Cục bộ.");
      }

      let controller = null;
      let timeoutId = null;
      try {
        if (typeof window.AbortController === "function") {
          controller = new window.AbortController();
        }
        const contextForPrompt = context ? {
          topic: String(context.lastTopic || "").slice(0, 120),
          expression: String(context.lastExpression || "").slice(0, 220),
          result: String(context.lastResult || "").slice(0, 1200),
          intent: String(context.lastIntent || "").slice(0, 40),
          explanation: Array.isArray(context.lastExplanation)
            ? context.lastExplanation.slice(0, 8).map(function (step) { return String(step).slice(0, 300); })
            : []
        } : null;
        const prompt = [
          "Bạn là Gia sư AI CalculusLab. Trả lời bằng tiếng Việt, hữu ích và phù hợp ngữ cảnh.",
          "Chỉ trả về một JSON object hợp lệ, không Markdown, đúng cấu trúc:",
          '{"category":"<one allowed value>","title":"...","result":"...","steps":["..."],"explanation":"...","followUpSuggestions":["..."]}',
          "category phải là đúng một trong: math_calc, math_concept, study_coach, site_helper, general_chat. steps có 1 đến 12 bước. followUpSuggestions tối đa 4 gợi ý ngắn.",
          "Câu hỏi hiện tại: " + query,
          "Ngữ cảnh lượt trước (nếu có): " + JSON.stringify(contextForPrompt)
        ].join("\n");
        const requestOptions = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
              maxOutputTokens: 1000
            }
          })
        };
        if (controller) {
          requestOptions.signal = controller.signal;
        }
        const request = window.fetch(GEMINI_API_URL, requestOptions).then(function (response) {
          if (!response.ok) {
            throw new Error("Gemini request failed.");
          }
          return response.json();
        }).then(parseGeminiAnswer);
        const timeout = new Promise(function (resolve, reject) {
          timeoutId = window.setTimeout(function () {
            if (controller) {
              controller.abort();
            }
            reject(new Error("Gemini request timed out."));
          }, 10000);
        });
        const answer = await Promise.race([request, timeout]);
        const isFollowUp = Boolean(matchFollowUp(stripAccents(query).toLowerCase(), context));
        return {
          mode: "online",
          label: answer.title,
          intent: answer.category,
          intentLabel: INTENT_LABELS[answer.category],
          raw: query,
          resultMath: answer.result,
          resultNote: answer.explanation,
          explanation: answer.steps,
          followUpSuggestions: answer.followUpSuggestions,
          source: "online",
          sourceNote: "",
          lastTopic: isFollowUp && context.lastTopic ? context.lastTopic : answer.title,
          lastExpression: isFollowUp && context.lastExpression ? context.lastExpression : "",
          lastResult: answer.result,
          lastIntent: answer.category,
          lastMode: isFollowUp && context.lastMode ? context.lastMode : "online",
          lastA: isFollowUp ? context.lastA : undefined,
          lastB: isFollowUp ? context.lastB : undefined,
          lastPoint: isFollowUp ? context.lastPoint : undefined,
          lastExplanation: answer.steps
        };
      } catch (error) {
        return useLocal("AI Online không khả dụng hoặc trả về dữ liệu không hợp lệ; đã chuyển sang Cục bộ.");
      } finally {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }
      }
    }

    function renderResult(result) {
      const badge = result.intentLabel.indexOf(result.label) !== -1
        ? result.intentLabel
        : result.intentLabel + " · " + result.label;
      panel.querySelector("#clTutorResultTag").textContent = badge;
      const sourceBadge = panel.querySelector("#clTutorResultSource");
      sourceBadge.textContent = result.source === "online" ? "Nguồn: AI Online" : "Nguồn: Cục bộ";
      sourceBadge.classList.toggle("is-online", result.source === "online");
      panel.querySelector("#clTutorResultMath").innerHTML = formatMathHtml(result.resultMath);
      panel.querySelector("#clTutorResultNote").textContent = result.resultNote || "";
      const sourceNote = panel.querySelector("#clTutorSourceNote");
      sourceNote.textContent = result.sourceNote || "";
      sourceNote.hidden = !result.sourceNote;
      const list = panel.querySelector("#clTutorExplanation");
      list.innerHTML = (result.explanation || []).map(function (line) {
        return "<li>" + escapeHtml(line) + "</li>";
      }).join("");
      const followUps = panel.querySelector("#clTutorFollowUps");
      const suggestions = Array.isArray(result.followUpSuggestions) ? result.followUpSuggestions : [];
      followUps.innerHTML = suggestions.map(function (suggestion) {
        return '<button type="button" class="cl-tutor-followup" data-follow-up="' +
          escapeHtml(suggestion) + '">' + escapeHtml(suggestion) + '</button>';
      }).join("");
      followUps.hidden = !suggestions.length;
      followUps.querySelectorAll("[data-follow-up]").forEach(function (button) {
        button.addEventListener("click", function () {
          input.value = button.getAttribute("data-follow-up") || "";
          runAnalysis();
        });
      });
      statusEl.hidden = true;
      statusEl.textContent = "";
      statusEl.className = "cl-tutor-status";
      panel.querySelectorAll(".cl-decision-actions button").forEach(function (button) {
        button.disabled = false;
      });
      panel.querySelector("#clTutorSaveResult").disabled = false;
      panel.querySelector("#clTutorSaveResult").textContent = "Lưu lại";
      resultBox.hidden = false;
      if (window.renderMath) window.renderMath(resultBox);
      drawTutorGraph(
        panel.querySelector("#clTutorGraphCanvas"),
        panel.querySelector("#clTutorGraph"),
        panel.querySelector("#clTutorGraphLegend"),
        result
      );
    }

    function runAnalysis() {
      if (analysisPending) {
        return;
      }
      const raw = input.value.trim();
      currentRaw = raw;
      currentResult = null;
      currentSaved = false;
      resultBox.hidden = true;
      hideValidation();
      hideNotice();
      analysisPending = true;
      input.disabled = true;
      analyzeButton.disabled = true;
      panel.querySelector("#clTutorClear").disabled = true;
      panel.querySelector("#clTutorClearChat").disabled = true;
      panel.querySelectorAll(".cl-tutor-chip").forEach(function (chip) {
        chip.disabled = true;
      });
      setStages(1, -1);
      window.setTimeout(function () {
        setStages(2, -1);
        window.setTimeout(async function () {
          try {
            currentResult = await askTutorHybrid(raw, chatState && chatState.context);
            recordChatTurn(raw, currentResult);
            renderResult(currentResult);
            panel.querySelectorAll(".cl-decision-actions button").forEach(function (button) {
              button.disabled = true;
            });
            setStages(3, -1);
            window.setTimeout(function () {
              setStages(4, -1);
              window.setTimeout(function () {
                setStages(5, -1);
                input.disabled = false;
                analyzeButton.disabled = false;
                panel.querySelector("#clTutorClear").disabled = false;
                panel.querySelector("#clTutorClearChat").disabled = false;
                panel.querySelectorAll(".cl-tutor-chip").forEach(function (chip) {
                  chip.disabled = false;
                });
                panel.querySelectorAll(".cl-decision-actions button").forEach(function (button) {
                  button.disabled = false;
                });
                analysisPending = false;
                resultBox.scrollIntoView({ block: "nearest" });
              }, 80);
            }, 80);
          } catch (error) {
            const message = error && error.message ? error.message : "Không thể phân tích yêu cầu.";
            showValidation(message);
            setStages(2, 2);
            input.disabled = false;
            analyzeButton.disabled = false;
            panel.querySelector("#clTutorClear").disabled = false;
            panel.querySelector("#clTutorClearChat").disabled = false;
            panel.querySelectorAll(".cl-tutor-chip").forEach(function (chip) {
              chip.disabled = false;
            });
            analysisPending = false;
          }
        }, 80);
      }, 80);
    }

    launcher.addEventListener("click", function () {
      const opening = panel.hidden;
      if (opening) {
        showTutorPanel(false);
        updateHistoryCount();
        if (!input.value.trim()) {
          setStages(0, -1);
        }
        window.setTimeout(function () {
          input.focus();
        }, 30);
      } else {
        hideTutorPanel(false);
      }
    });

    panel.querySelector(".cl-tutor-close").addEventListener("click", function () {
      hideTutorPanel(false);
      launcher.focus();
    });

    panel.querySelector("#clTutorMinimize").addEventListener("click", function () {
      hideTutorPanel(true);
      launcher.focus();
    });

    settingsToggle.addEventListener("click", function () {
      const opening = settingsPanel.hidden;
      settingsPanel.hidden = !opening;
      settingsToggle.setAttribute("aria-expanded", String(opening));
      if (opening) {
        settingsMode.focus();
      }
    });

    settingsMode.addEventListener("change", function () {
      updateKeyFields();
      try {
        window.localStorage.setItem(AI_MODE_STORAGE_KEY, settingsMode.value);
        setSettingsStatus(settingsMode.value === "online"
          ? "AI Online được bật cho phiên này."
          : "Đang dùng chế độ Cục bộ.", false);
      } catch (error) {
        setSettingsStatus("Không lưu được chế độ; lựa chọn chỉ có hiệu lực trong phiên này.", true);
      }
    });

    panel.querySelector("#clTutorSaveKey").addEventListener("click", function () {
      const key = apiKeyInput.value.trim();
      if (!key) {
        setSettingsStatus("Nhập API key trước khi lưu.", true);
        return;
      }
      try {
        window.localStorage.setItem(GEMINI_KEY_STORAGE_KEY, key);
        apiKeyInput.value = "";
        setSettingsStatus("Đã lưu key riêng trên trình duyệt này.", false);
      } catch (error) {
        setSettingsStatus("Không lưu được key vào LocalStorage của trình duyệt.", true);
      }
    });

    panel.querySelector("#clTutorClearKey").addEventListener("click", function () {
      try {
        window.localStorage.removeItem(GEMINI_KEY_STORAGE_KEY);
        apiKeyInput.value = "";
        setSettingsStatus("Đã xóa key khỏi trình duyệt này.", false);
      } catch (error) {
        setSettingsStatus("Không xóa được key khỏi LocalStorage của trình duyệt.", true);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        hideTutorPanel(false);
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
        }
        if (target === "quiz" && quizApi && requestedQuizTopic !== null) {
          quizApi.start(requestedQuizTopic);
          requestedQuizTopic = null;
        }
        if (target === "history") {
          renderHistory();
        }
      });
    });

    panel.querySelector("#clTutorSimilarQuiz").addEventListener("click", function () {
      if (!currentResult) {
        return;
      }
      requestedQuizTopic = quizTopicForResult(currentResult);
      const quizTab = panel.querySelector('.cl-tutor-tab[data-tab="quiz"]');
      if (quizTab) {
        quizTab.click();
      }
    });

    panel.querySelector("#clTutorShortExplanation").addEventListener("click", function () {
      input.value = "giải thích ngắn gọn hơn";
      runAnalysis();
    });

    panel.querySelector("#clTutorSaveResult").addEventListener("click", acceptCurrent);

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

    panel.querySelector("#clTutorClearChat").addEventListener("click", clearChatHistory);

    panel.querySelectorAll(".cl-decision-actions [data-decision]").forEach(function (button) {
      button.addEventListener("click", function () {
        const decision = button.getAttribute("data-decision");
        if (decision === "accept") {
            acceptCurrent();
            return;
        }
        if (decision === "edit") {
          resultBox.hidden = true;
          currentResult = null;
            currentSaved = false;
          setStages(0, -1);
          showNotice("Hãy chỉnh sửa yêu cầu trong ô nhập rồi bấm “Phân tích” lại.");
          input.focus();
          return;
        }
        if (decision === "reject") {
          currentResult = null;
          currentSaved = false;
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

    renderChatHistory();
    if (chatStorageError) {
      setChatStatus(chatStorageError, true);
    }
    if (window.CLModules && CLModules.dataSource) {
      renderHistory();
    }

    return {
      open: function () {
        showTutorPanel(true);
      },
      close: function () {
        hideTutorPanel(false);
      },
      minimize: function () {
        hideTutorPanel(true);
      },
      analyze: analyze
    };
  }

  chatState = loadChatState();

  return {
    mount: mount,
    analyze: analyze,
    parseTutorRequest: parseTutorRequest,
    toText: toText
  };
})();
