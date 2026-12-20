window.CLGraph = (function () {
  const DEFAULTS = {
    expression: "x^2",
    xMin: -5,
    xMax: 5,
    yMin: null,
    yMax: null,
    samples: 500,
    showGrid: true,
    showAxes: true,
    showLabels: true,
    showTangent: true,
    tangentAt: 1,
    interactive: true,
    color: "#5B3DE0",
    tangentColor: "#FF7A00",
    secantColor: "#0F766E",
    secantDx: null,
    riemann: null,
    onHover: null,
    onChange: null,
    onError: null
  };

  const GRID_COLOR = "rgba(31, 26, 61, 0.08)";
  const AXIS_COLOR = "rgba(31, 26, 61, 0.38)";
  const LABEL_COLOR = "#7A7790";

  function create(canvas, options) {
    if (!canvas) {
      throw new Error("Thiếu canvas cho đồ thị.");
    }
    const settings = Object.assign({}, DEFAULTS, options || {});
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Trình duyệt không hỗ trợ Canvas.");
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let fn = null;
    let source = String(settings.expression || "");
    let parseError = "";
    let xMin = Number(settings.xMin);
    let xMax = Number(settings.xMax);
    let fixedY = settings.yMin != null && settings.yMax != null;
    let yMin = fixedY ? Number(settings.yMin) : null;
    let yMax = fixedY ? Number(settings.yMax) : null;
    let tangentX = Number(settings.tangentAt);
    let secantDx = settings.secantDx != null ? Number(settings.secantDx) : null;
    let riemann = settings.riemann ? Object.assign({
      enabled: true,
      n: 20,
      mode: "mid",
      a: xMin,
      b: xMax
    }, settings.riemann) : null;
    let dragging = false;
    let hoverX = null;
    let observer = null;
    let frame = null;
    let disposed = false;

    function pads() {
      return settings.showLabels ?
        { left: 40, right: 16, top: 14, bottom: 24 } :
        { left: 10, right: 10, top: 10, bottom: 10 };
    }

    function plot() {
      const pad = pads();
      return {
        left: pad.left,
        top: pad.top,
        right: Math.max(pad.left + 1, width - pad.right),
        bottom: Math.max(pad.top + 1, height - pad.bottom),
        w: Math.max(1, width - pad.left - pad.right),
        h: Math.max(1, height - pad.top - pad.bottom)
      };
    }

    function sx(x) {
      const area = plot();
      return area.left + (x - xMin) / (xMax - xMin) * area.w;
    }

    function sy(y) {
      const area = plot();
      return area.bottom - (y - yMin) / (yMax - yMin) * area.h;
    }

    function safeSpan() {
      if (!Number.isFinite(xMax - xMin) || xMax <= xMin) {
        xMax = xMin + 1;
      }
      if (!Number.isFinite(yMax - yMin) || yMax <= yMin) {
        yMin = -5;
        yMax = 5;
      }
    }

    function computeYRange() {
      if (!fn) {
        yMin = -5;
        yMax = 5;
        return;
      }
      const values = [];
      const steps = 300;
      for (let index = 0; index <= steps; index += 1) {
        const x = xMin + (xMax - xMin) * index / steps;
        const y = fn(x);
        if (Number.isFinite(y)) {
          values.push(y);
        }
      }
      if (!values.length) {
        yMin = -5;
        yMax = 5;
        return;
      }
      values.sort(function (a, b) {
        return a - b;
      });
      const low = values[Math.floor(values.length * 0.02)];
      const high = values[Math.min(values.length - 1, Math.floor(values.length * 0.98))];
      let span = high - low;
      if (!Number.isFinite(span) || span <= 1e-9) {
        span = Math.max(1, Math.abs(high) * 0.4);
      }
      const margin = span * 0.18;
      yMin = low - margin;
      yMax = high + margin;
      if (yMax - yMin > 1e6) {
        yMin = -5;
        yMax = 5;
      }
    }

    function niceStep(range, target) {
      const raw = Math.abs(range) / Math.max(1, target);
      if (!Number.isFinite(raw) || raw <= 0) {
        return 1;
      }
      const magnitude = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
      const norm = raw / magnitude;
      let step = 10;
      if (norm <= 1) {
        step = 1;
      } else if (norm <= 2) {
        step = 2;
      } else if (norm <= 5) {
        step = 5;
      }
      return step * magnitude;
    }

    function tickText(value, step) {
      const decimals = step < 1 ? Math.min(3, Math.ceil(-Math.log10(step))) : 0;
      let text = value.toFixed(decimals);
      if (text === "-0") {
        text = "0";
      }
      return text;
    }

    function roundRect(context, x, y, w, h, radius) {
      context.beginPath();
      if (context.roundRect) {
        context.roundRect(x, y, w, h, radius);
        return;
      }
      const r = Math.min(radius, w / 2, h / 2);
      context.moveTo(x + r, y);
      context.lineTo(x + w - r, y);
      context.quadraticCurveTo(x + w, y, x + w, y + r);
      context.lineTo(x + w, y + h - r);
      context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      context.lineTo(x + r, y + h);
      context.quadraticCurveTo(x, y + h, x, y + h - r);
      context.lineTo(x, y + r);
      context.quadraticCurveTo(x, y, x + r, y);
      context.closePath();
    }

    function hexToRgba(hex, alpha) {
      const text = String(hex).replace("#", "");
      const full = text.length === 3 ? text.split("").map(function (part) {
        return part + part;
      }).join("") : text;
      const value = parseInt(full, 16);
      const r = (value >> 16) & 255;
      const g = (value >> 8) & 255;
      const b = value & 255;
      return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
    }

    function drawGridAndAxes() {
      const area = plot();
      ctx.save();
      ctx.lineWidth = 1;
      if (settings.showGrid) {
        ctx.strokeStyle = GRID_COLOR;
        ctx.beginPath();
        const stepX = niceStep(xMax - xMin, 6);
        for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax + 1e-9; x += stepX) {
          const px = Math.round(sx(x)) + 0.5;
          ctx.moveTo(px, area.top);
          ctx.lineTo(px, area.bottom);
        }
        const stepY = niceStep(yMax - yMin, 5);
        for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax + 1e-9; y += stepY) {
          const py = Math.round(sy(y)) + 0.5;
          ctx.moveTo(area.left, py);
          ctx.lineTo(area.right, py);
        }
        ctx.stroke();
      }
      if (settings.showAxes) {
        ctx.strokeStyle = AXIS_COLOR;
        ctx.beginPath();
        if (yMin <= 0 && yMax >= 0) {
          const py = Math.round(sy(0)) + 0.5;
          ctx.moveTo(area.left, py);
          ctx.lineTo(area.right, py);
        }
        if (xMin <= 0 && xMax >= 0) {
          const px = Math.round(sx(0)) + 0.5;
          ctx.moveTo(px, area.top);
          ctx.lineTo(px, area.bottom);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (settings.showLabels) {
        drawLabels(area);
      }
    }

    function drawLabels(area) {
      ctx.save();
      ctx.fillStyle = LABEL_COLOR;
      ctx.font = "10px Inter, system-ui, sans-serif";
      const stepX = niceStep(xMax - xMin, 5);
      const labelY = (yMin <= 0 && yMax >= 0) ? Math.min(sy(0) + 4, area.bottom - 11) : area.bottom - 12;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax + 1e-9; x += stepX) {
        if (Math.abs(x) < stepX * 0.01) {
          continue;
        }
        const px = sx(x);
        if (px > area.left + 4 && px < area.right - 4) {
          ctx.fillText(tickText(x, stepX), px, labelY);
        }
      }
      const stepY = niceStep(yMax - yMin, 4);
      const labelX = (xMin <= 0 && xMax >= 0) ? sx(0) - 6 : area.left + 2;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax + 1e-9; y += stepY) {
        if (Math.abs(y) < stepY * 0.01) {
          continue;
        }
        const py = sy(y);
        if (py > area.top + 4 && py < area.bottom - 4) {
          ctx.fillText(tickText(y, stepY), labelX, py);
        }
      }
      ctx.restore();
    }

    function drawCurve() {
      if (!fn) {
        return;
      }
      const area = plot();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.strokeStyle = settings.color;
      ctx.lineWidth = width < 260 ? 1.8 : 2.2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      const jumpLimit = (yMax - yMin) * 0.6;
      let started = false;
      let previousY = null;
      for (let index = 0; index <= settings.samples; index += 1) {
        const x = xMin + (xMax - xMin) * index / settings.samples;
        const y = fn(x);
        if (!Number.isFinite(y)) {
          started = false;
          previousY = null;
          continue;
        }
        if (previousY != null && Math.abs(y - previousY) > jumpLimit) {
          started = false;
        }
        const px = sx(x);
        const py = sy(y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
        previousY = y;
      }
      ctx.stroke();
      ctx.restore();
    }

    function tangentData() {
      if (!fn) {
        return null;
      }
      const margin = (xMax - xMin) * 0.01;
      const x0 = Math.max(xMin + margin, Math.min(xMax - margin, tangentX));
      const h = 1e-5;
      const f0 = fn(x0);
      const slope = (fn(x0 + h) - fn(x0 - h)) / (2 * h);
      if (!Number.isFinite(f0) || !Number.isFinite(slope)) {
        return null;
      }
      return { x: x0, y: f0, slope: slope };
    }

    function drawTangent() {
      if (!settings.showTangent || !fn) {
        return;
      }
      const data = tangentData();
      if (!data) {
        return;
      }
      const area = plot();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.strokeStyle = settings.tangentColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx(xMin), sy(data.y + data.slope * (xMin - data.x)));
      ctx.lineTo(sx(xMax), sy(data.y + data.slope * (xMax - data.x)));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx(data.x), sy(data.y), 4.5, 0, Math.PI * 2);
      ctx.fillStyle = settings.tangentColor;
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      if (settings.showLabels && settings.interactive && width > 300) {
        drawTangentLabel(data, area);
      }
    }

    function drawTangentLabel(data, area) {
      const pointX = String(Number(data.x.toFixed(2)));
      const pointY = String(Number(data.y.toFixed(2)));
      const slope = String(Number(data.slope.toFixed(2)));
      const text = "A(" + pointX + "; " + pointY + ") · f'(" + pointX + ") = " + slope;
      ctx.save();
      ctx.font = "11px Inter, system-ui, sans-serif";
      const maxWidth = Math.max(80, area.w - 16);
      const boxWidth = Math.min(maxWidth, ctx.measureText(text).width + 16);
      const boxX = area.right - boxWidth - 6;
      const boxY = area.top + 6;
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = "rgba(31, 26, 61, 0.12)";
      ctx.lineWidth = 1;
      roundRect(ctx, boxX, boxY, boxWidth, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4A4760";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, boxX + 8, boxY + 12, boxWidth - 16);
      ctx.restore();
    }

    function secantData() {
      if (!fn || secantDx == null || !Number.isFinite(secantDx) || Math.abs(secantDx) < 1e-9) {
        return null;
      }
      const margin = (xMax - xMin) * 0.01;
      const x0 = Math.max(xMin + margin, Math.min(xMax - margin, tangentX));
      const x1 = Math.max(xMin + margin, Math.min(xMax - margin, x0 + secantDx));
      if (Math.abs(x1 - x0) < 1e-9) {
        return null;
      }
      const y0 = fn(x0);
      const y1 = fn(x1);
      if (!Number.isFinite(y0) || !Number.isFinite(y1)) {
        return null;
      }
      return {
        x0: x0,
        y0: y0,
        x1: x1,
        y1: y1,
        slope: (y1 - y0) / (x1 - x0)
      };
    }

    function drawSecant() {
      if (secantDx == null || !fn) {
        return;
      }
      const data = secantData();
      if (!data) {
        return;
      }
      const area = plot();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.strokeStyle = settings.secantColor;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx(xMin), sy(data.y0 + data.slope * (xMin - data.x0)));
      ctx.lineTo(sx(xMax), sy(data.y0 + data.slope * (xMax - data.x0)));
      ctx.stroke();
      ctx.setLineDash([]);
      [data.x0, data.x1].forEach(function (x, index) {
        const y = index === 0 ? data.y0 : data.y1;
        ctx.beginPath();
        ctx.arc(sx(x), sy(y), index === 0 ? 3.6 : 4.4, 0, Math.PI * 2);
        ctx.fillStyle = settings.secantColor;
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });
      ctx.restore();
      if (settings.showLabels && width > 300) {
        drawSecantLabel(data, area);
      }
    }

    function drawSecantLabel(data, area) {
      const text = "Δx = " + Number(secantDx.toFixed(2)) + " · Δy/Δx = " + data.slope.toFixed(2);
      ctx.save();
      ctx.font = "11px Inter, system-ui, sans-serif";
      const boxWidth = Math.min(area.w - 12, ctx.measureText(text).width + 16);
      const boxX = area.left + 6;
      const boxY = area.top + 6;
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = "rgba(15, 118, 110, 0.28)";
      ctx.lineWidth = 1;
      roundRect(ctx, boxX, boxY, boxWidth, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0F766E";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, boxX + 8, boxY + 12, boxWidth - 16);
      ctx.restore();
    }

    function simpson(a, b, steps) {
      if (!fn) {
        return NaN;
      }
      let count = Math.max(2, Math.round(steps));
      if (count % 2 === 1) {
        count += 1;
      }
      const h = (b - a) / count;
      let total = fn(a) + fn(b);
      for (let index = 1; index < count; index += 1) {
        total += fn(a + index * h) * (index % 2 === 0 ? 2 : 4);
      }
      return total * h / 3;
    }

    function drawRiemann() {
      if (!riemann || !riemann.enabled || !fn) {
        return;
      }
      const area = plot();
      const n = Math.max(1, Math.min(200, Math.round(riemann.n || 20)));
      const lower = Math.min(Number(riemann.a), Number(riemann.b));
      const upper = Math.max(Number(riemann.a), Number(riemann.b));
      const mode = riemann.mode || "mid";
      const dx = (upper - lower) / n;
      if (!Number.isFinite(dx) || dx <= 0) {
        return;
      }
      let sum = 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.fillStyle = hexToRgba(settings.color, 0.14);
      ctx.strokeStyle = hexToRgba(settings.color, 0.42);
      ctx.lineWidth = 1;
      const base = sy(0);
      for (let index = 0; index < n; index += 1) {
        const left = lower + index * dx;
        let sample = left + dx / 2;
        if (mode === "left") {
          sample = left + dx * 0.001;
        } else if (mode === "right") {
          sample = left + dx * 0.999;
        }
        const value = fn(sample);
        if (!Number.isFinite(value)) {
          continue;
        }
        sum += value * dx;
        const leftPx = sx(left);
        const rightPx = sx(left + dx);
        const valuePx = sy(value);
        ctx.beginPath();
        ctx.rect(leftPx, Math.min(base, valuePx), rightPx - leftPx, Math.abs(base - valuePx));
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      const exact = simpson(lower, upper, 400);
      drawRiemannLabel(sum, exact, mode, n, area);
    }

    function drawRiemannLabel(sum, exact, mode, n, area) {
      const modeLabel = mode === "left" ? "trái" : (mode === "right" ? "phải" : "giữa");
      const exactText = Number.isFinite(exact) ? exact.toFixed(4) : "—";
      const text = "Riemann " + modeLabel + " (n = " + n + ") ≈ " + sum.toFixed(4) +
        " · Tích phân ≈ " + exactText;
      ctx.save();
      ctx.font = "11px Inter, system-ui, sans-serif";
      const boxWidth = Math.min(area.w - 12, ctx.measureText(text).width + 16);
      const boxX = area.left + 6;
      const boxY = area.bottom - 30;
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = "rgba(31, 26, 61, 0.12)";
      ctx.lineWidth = 1;
      roundRect(ctx, boxX, boxY, boxWidth, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4A4760";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, boxX + 8, boxY + 12, boxWidth - 16);
      ctx.restore();
    }

    function drawHover() {
      if (!settings.onHover || hoverX == null || !fn) {
        return;
      }
      const value = fn(hoverX);
      if (!Number.isFinite(value)) {
        return;
      }
      const area = plot();
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "rgba(91, 61, 224, 0.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx(hoverX), area.top);
      ctx.lineTo(sx(hoverX), area.bottom);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(sx(hoverX), sy(value), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = settings.color;
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    function drawError() {
      if (!parseError) {
        return;
      }
      const area = plot();
      ctx.save();
      ctx.font = "11px Inter, system-ui, sans-serif";
      const boxWidth = Math.min(area.w - 12, ctx.measureText(parseError).width + 16);
      const boxX = area.left + 6;
      const boxY = area.top + 6;
      ctx.fillStyle = "rgba(253, 236, 236, 0.96)";
      ctx.strokeStyle = "rgba(220, 38, 38, 0.35)";
      ctx.lineWidth = 1;
      roundRect(ctx, boxX, boxY, boxWidth, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#B91C1C";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(parseError, boxX + 8, boxY + 12, boxWidth - 16);
      ctx.restore();
    }

    function describe() {
      const parts = [];
      if (parseError) {
        parts.push("Đồ thị đang hiển thị dữ liệu cũ vì biểu thức chưa hợp lệ");
      } else {
        parts.push("Đồ thị hàm số y = " + source);
      }
      parts.push("trên khoảng từ " + Number(xMin.toFixed(2)) + " đến " + Number(xMax.toFixed(2)));
      if (settings.showTangent && fn) {
        parts.push("có tiếp tuyến tại x = " + Number(tangentX.toFixed(2)));
      }
      if (secantDx != null && fn) {
        parts.push("có cát tuyến với bước nhảy Δx = " + Number(secantDx.toFixed(2)));
      }
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", parts.join(", ") + ".");
    }

    function draw() {
      if (disposed) {
        return;
      }
      if (width < 8 || height < 8) {
        resize();
        if (width < 8 || height < 8) {
          return;
        }
      }
      safeSpan();
      if (!fixedY) {
        computeYRange();
      }
      ctx.clearRect(0, 0, width, height);
      drawGridAndAxes();
      drawRiemann();
      drawCurve();
      drawSecant();
      drawTangent();
      drawHover();
      drawError();
      describe();
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(0, Math.round(rect.width));
      height = Math.max(0, Math.round(rect.height));
      if (width > 0 && height > 0) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    function scheduleDraw() {
      if (frame) {
        return;
      }
      frame = window.requestAnimationFrame(function () {
        frame = null;
        draw();
      });
    }

    function dataAt(px, py) {
      const area = plot();
      const x = xMin + (px - area.left) / area.w * (xMax - xMin);
      const y = yMin + (area.bottom - py) / area.h * (yMax - yMin);
      return { x: x, y: y, value: fn ? fn(x) : NaN };
    }

    function pointAt(x) {
      if (!fn) {
        return null;
      }
      const value = fn(x);
      if (!Number.isFinite(value)) {
        return null;
      }
      return { x: sx(x), y: sy(value) };
    }

    function pointerPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        px: event.clientX - rect.left,
        py: event.clientY - rect.top
      };
    }

    function handlePointerDown(event) {
      if (!settings.interactive || !settings.showTangent) {
        return;
      }
      const point = pointerPoint(event);
      const target = pointAt(tangentX);
      if (target && Math.hypot(point.px - target.x, point.py - target.y) <= 18) {
        dragging = true;
        if (canvas.setPointerCapture) {
          canvas.setPointerCapture(event.pointerId);
        }
        canvas.style.cursor = "grabbing";
        event.preventDefault();
      }
    }

    function handlePointerMove(event) {
      const point = pointerPoint(event);
      if (dragging) {
        const area = plot();
        const ratio = Math.max(0, Math.min(1, (point.px - area.left) / area.w));
        tangentX = xMin + ratio * (xMax - xMin);
        draw();
        if (settings.onChange) {
          settings.onChange(tangentX);
        }
        return;
      }
      if (settings.onHover) {
        const data = dataAt(point.px, point.py);
        hoverX = data.x;
        settings.onHover({
          x: data.x,
          value: fn ? fn(data.x) : NaN,
          px: point.px,
          py: point.py
        });
        draw();
        return;
      }
      if (settings.interactive && settings.showTangent) {
        const target = pointAt(tangentX);
        canvas.style.cursor = target && Math.hypot(point.px - target.x, point.py - target.y) <= 18 ?
          "grab" : "default";
      }
    }

    function handlePointerUp(event) {
      if (!dragging) {
        return;
      }
      dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.releasePointerCapture && event.pointerId != null) {
        try {
          canvas.releasePointerCapture(event.pointerId);
        } catch (error) {
          canvas.style.cursor = "default";
        }
      }
    }

    function handlePointerLeave() {
      if (settings.onHover) {
        hoverX = null;
        settings.onHover(null);
        draw();
      }
    }

    function setExpression(text) {
      const result = CLExpr.parse(text);
      if (!result.ok) {
        parseError = result.message;
        draw();
        if (settings.onError) {
          settings.onError(result.message);
        }
        return result;
      }
      fn = result.fn;
      source = String(text).trim();
      parseError = "";
      if (!fixedY) {
        yMin = null;
        yMax = null;
        computeYRange();
      }
      draw();
      return { ok: true };
    }

    function setTangentAt(value) {
      tangentX = Number(value);
      draw();
    }

    function setSecant(value) {
      secantDx = value == null ? null : Number(value);
      draw();
    }

    function setRiemann(config) {
      if (!config) {
        riemann = null;
      } else {
        riemann = Object.assign({
          enabled: true,
          n: 20,
          mode: "mid",
          a: xMin,
          b: xMax
        }, config);
      }
      draw();
    }

    function setWindow(next) {
      if (next.xMin != null) {
        xMin = Number(next.xMin);
      }
      if (next.xMax != null) {
        xMax = Number(next.xMax);
      }
      if (next.yMin != null && next.yMax != null) {
        fixedY = true;
        yMin = Number(next.yMin);
        yMax = Number(next.yMax);
      } else if (next.yMin === null && next.yMax === null) {
        fixedY = false;
        yMin = null;
        yMax = null;
      }
      if (xMax <= xMin) {
        xMax = xMin + 1;
      }
      if (!fixedY) {
        computeYRange();
      }
      safeSpan();
      draw();
    }

    function getState() {
      return {
        expression: source,
        error: parseError,
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        tangentX: tangentX,
        secantDx: secantDx,
        riemann: riemann
      };
    }

    function evaluate(x) {
      return fn ? fn(x) : NaN;
    }

    function dataFromEvent(event) {
      const point = pointerPoint(event);
      return dataAt(point.px, point.py);
    }

    function destroy() {
      disposed = true;
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      window.removeEventListener("resize", scheduleDraw);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
    }

    const initial = CLExpr.parse(settings.expression);
    if (initial.ok) {
      fn = initial.fn;
    } else {
      parseError = initial.message;
    }
    if (!fixedY) {
      computeYRange();
    }
    if (settings.interactive) {
      canvas.style.touchAction = "none";
    }
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    if (window.ResizeObserver) {
      observer = new ResizeObserver(function () {
        resize();
        scheduleDraw();
      });
      observer.observe(canvas);
    }
    window.addEventListener("resize", scheduleDraw);
    resize();
    draw();

    return {
      draw: draw,
      setExpression: setExpression,
      setTangentAt: setTangentAt,
      setSecant: setSecant,
      setRiemann: setRiemann,
      setWindow: setWindow,
      getState: getState,
      evaluate: evaluate,
      dataFromEvent: dataFromEvent,
      resize: resize,
      destroy: destroy,
      canvas: canvas
    };
  }

  return {
    create: create
  };
})();
