window.CLViz2D = (function () {
  const M = window.CLVizMath;

  function create(canvas, options) {
    if (!canvas || typeof canvas.getContext !== "function") {
      return null;
    }
    const config = Object.assign({
      mode: "function",
      xMin: -5,
      xMax: 5,
      yMin: null,
      yMax: null,
      interactive: true,
      samples: 420,
      color: "#5B3DE0",
      accent: "#F97316",
      secondColor: "#0F9D8A",
      grid: true,
      labels: true,
      readout: true,
      showTangent: false,
      tangentAt: 1,
      showSecant: false,
      secantH: 0.6,
      params: {},
      sliders: [],
      animation: null,
      curves: null,
      a: -1,
      b: 2,
      n: 12,
      riemannMode: "mid",
      height: null
    }, options || {});

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }
    const stage = canvas.closest(".viz-canvas-wrap") || canvas.parentNode;
    const baseConfig = config;
    let params = {};
    const paramSpecs = {};
    Object.keys(config.params || {}).forEach(function (name) {
      params[name] = Number(config.params[name]);
    });
    (config.sliders || []).forEach(function (slider) {
      paramSpecs[slider.name] = slider;
      if (typeof params[slider.name] !== "number") {
        params[slider.name] = Number(slider.default !== undefined ? slider.default : slider.min || 0);
      }
    });

    let curves = [];
    let fnList = [];
    let polarFn = null;
    let paramXFn = null;
    let paramYFn = null;
    let compileError = "";
    let yAutoMin = null;
    let yAutoMax = null;
    let view = { xMin: config.xMin, xMax: config.xMax, yMin: -4, yMax: 4 };
    let baseView = null;
    let tangentAt = Number(config.tangentAt);
    let secantH = Number(config.secantH);
    let riemannN = Math.max(1, Math.round(Number(config.n)));
    let bounds = { a: Number(config.a), b: Number(config.b) };
    let sequenceCount = config.nMax || 20;
    let playing = false;
    let rafId = 0;
    let animationStart = 0;
    let animationPhase = 0;
    let dragging = null;
    let hover = null;
    let lastPointer = null;
    let width = 0;
    let height = 0;
    let controlsEl = null;
    let readoutEl = null;
    let legendEl = null;
    let lastReadout = null;
    let playButton = null;
    let destroyed = false;
    let sliderOutputs = {};
    let resizeObserver = null;

    if (config.height) {
      canvas.style.height = typeof config.height === "number" ? config.height + "px" : config.height;
    }

    function buildCurves() {
      if (Array.isArray(config.curves) && config.curves.length) {
        curves = config.curves.map(function (curve, index) {
          return {
            expression: String(curve.expression || ""),
            color: curve.color || (index === 0 ? config.color : (index === 1 ? config.secondColor : "#D946EF")),
            label: curve.label || "",
            fill: curve.fill
          };
        });
      } else {
        curves = [{
          expression: String(config.expression || "x^2"),
          color: config.color,
          label: config.label || "",
          fill: config.fill
        }];
      }
    }

    function substitute(expression, keep) {
      let text = String(expression || "");
      Object.keys(params).sort(function (a, b) { return b.length - a.length; }).forEach(function (name) {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
          return;
        }
        if (Array.isArray(keep) && keep.indexOf(name) !== -1) {
          return;
        }
        const pattern = new RegExp("(^|[^A-Za-z0-9_])" + name + "($|[^A-Za-z0-9_])", "g");
        text = text.replace(pattern, function (match, before, after) {
          return before + "(" + Number(params[name]) + ")" + after;
        });
      });
      return text;
    }

    function compileAll() {
      compileError = "";
      fnList = [];
      polarFn = null;
      paramXFn = null;
      paramYFn = null;
      try {
        if (config.mode === "parametric") {
          const xs = substitute(config.xExpr || "cos(t)", ["t", "theta", "x", "y"]);
          const ys = substitute(config.yExpr || "sin(t)", ["t", "theta", "x", "y"]);
          const cx = M.compile(xs, ["t", "theta", "x"]);
          const cy = M.compile(ys, ["t", "theta", "y"]);
          if (!cx.ok) {
            throw new Error(cx.message);
          }
          if (!cy.ok) {
            throw new Error(cy.message);
          }
          paramXFn = function (t) { return cx.fn(t, t, t); };
          paramYFn = function (t) { return cy.fn(t, t, t); };
        } else if (config.mode === "polar") {
          const cp = M.compile(substitute(curves[0].expression, ["t", "theta", "x", "y"]), ["t", "theta", "x"]);
          if (!cp.ok) {
            throw new Error(cp.message);
          }
          polarFn = function (theta) { return cp.fn(theta, theta, 0); };
        } else if (config.mode === "sequence") {
          curves.forEach(function (curve) {
            const compiled = M.compile(substitute(curve.expression, ["n", "x"]), ["n", "x"]);
            if (!compiled.ok) {
              throw new Error(compiled.message);
            }
            fnList.push(function (x) { return compiled.fn(x, x); });
          });
        } else {
          curves.forEach(function (curve) {
            const compiled = M.compile(substitute(curve.expression, ["x"]), ["x"]);
            if (!compiled.ok) {
              throw new Error(compiled.message);
            }
            fnList.push(compiled.fn);
          });
        }
      } catch (error) {
        compileError = error && error.message ? error.message : "Biểu thức không hợp lệ.";
        if (typeof config.onError === "function") {
          config.onError(compileError);
        }
      }
      computeAutoView();
    }

    function computeAutoView() {
      const base = {
        xMin: Number(config.xMin),
        xMax: Number(config.xMax),
        yMin: config.yMin === null || config.yMin === undefined || config.yMin === "" ? null : Number(config.yMin),
        yMax: config.yMax === null || config.yMax === undefined || config.yMax === "" ? null : Number(config.yMax)
      };
      if (compileError) {
        base.yMin = base.yMin === null ? -2 : base.yMin;
        base.yMax = base.yMax === null ? 2 : base.yMax;
        baseView = base;
        view = Object.assign({}, base);
        return;
      }
      if (config.mode === "parametric" || config.mode === "polar") {
        if (!Number.isFinite(base.xMin) || !Number.isFinite(base.xMax) || base.xMin === base.xMax) {
          base.xMin = -5;
          base.xMax = 5;
        }
        if (base.yMin === null || base.yMax === null) {
          const tMin = config.tMin !== undefined ? Number(config.tMin) : 0;
          const tMax = config.tMax !== undefined ? Number(config.tMax) : Math.PI * 2;
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (let i = 0; i <= 360; i += 1) {
            const t = tMin + (tMax - tMin) * i / 360;
            let px, py;
            if (config.mode === "polar") {
              const r = polarFn(t);
              px = r * Math.cos(t);
              py = r * Math.sin(t);
            } else {
              px = paramXFn(t);
              py = paramYFn(t);
            }
            if (Number.isFinite(px) && Number.isFinite(py)) {
              minX = Math.min(minX, px);
              maxX = Math.max(maxX, px);
              minY = Math.min(minY, py);
              maxY = Math.max(maxY, py);
            }
          }
          if (Number.isFinite(minX) && config.xMin === -5 && config.xMax === 5) {
            const padX = Math.max(0.5, (maxX - minX) * 0.1);
            base.xMin = Math.min(base.xMin, Math.floor(minX - padX));
            base.xMax = Math.max(base.xMax, Math.ceil(maxX + padX));
          }
          if (Number.isFinite(minY)) {
            const padY = Math.max(0.5, (maxY - minY) * 0.12);
            base.yMin = base.yMin === null ? Math.floor(minY - padY) : base.yMin;
            base.yMax = base.yMax === null ? Math.ceil(maxY + padY) : base.yMax;
          }
        }
        if (base.yMin === null) base.yMin = -4;
        if (base.yMax === null) base.yMax = 4;
        baseView = base;
        view = Object.assign({}, base);
        return;
      }
      let values = [];
      if (config.mode === "sequence") {
        const count = Math.max(2, Math.round(sequenceCount));
        base.xMin = 0;
        base.xMax = count + 1;
        for (let k = 1; k <= count; k += 1) {
          fnList.forEach(function (fn) {
            const value = fn(k);
            if (Number.isFinite(value) && Math.abs(value) < 1e6) {
              values.push(value);
            }
          });
        }
      } else {
        const count = 180;
        for (let i = 0; i <= count; i += 1) {
          const x = base.xMin + (base.xMax - base.xMin) * i / count;
          fnList.forEach(function (fn) {
            const value = fn(x);
            if (Number.isFinite(value) && Math.abs(value) < 1e6) {
              values.push(value);
            }
          });
        }
      }
      if (!values.length) {
        values = [-1, 1];
      }
      values.sort(function (a, b) { return a - b; });
      const lo = values[Math.floor(values.length * 0.04)];
      const hi = values[Math.floor(values.length * 0.96)];
      if (base.yMin === null || base.yMax === null) {
        let span = hi - lo;
        if (!Number.isFinite(span) || span < 1e-6) {
          span = Math.max(2, Math.abs(hi) * 0.4 + 1);
        }
        const pad = span * 0.18;
        const autoMin = lo - pad;
        const autoMax = hi + pad;
        const includeZero = autoMin < 0 && autoMax > 0;
        if (base.yMin === null) base.yMin = includeZero ? autoMin : (autoMin > 0 && autoMin < span * 0.5 ? 0 : autoMin);
        if (base.yMax === null) base.yMax = includeZero ? autoMax : (autoMax < 0 && -autoMax < span * 0.5 ? 0 : autoMax);
        if (base.yMax - base.yMin < 1e-6) {
          base.yMin -= 1;
          base.yMax += 1;
        }
      }
      yAutoMin = base.yMin;
      yAutoMax = base.yMax;
      baseView = base;
      view = Object.assign({}, base);
    }

    function setSliderOutputs() {
      Object.keys(sliderOutputs).forEach(function (name) {
        sliderOutputs[name].textContent = M.format(params[name], paramSpecs[name] && paramSpecs[name].digits !== undefined ? paramSpecs[name].digits : 2);
      });
    }

    function ensureControls() {
      if (controlsEl || destroyed) {
        return;
      }
      const hasSliders = Array.isArray(config.sliders) && config.sliders.length > 0;
      const needsPlay = hasSliders || config.animation || config.play === true;
      if (!hasSliders && !needsPlay && !config.animation) {
        return;
      }
      controlsEl = document.createElement("div");
      controlsEl.className = "viz-controls";
      (config.sliders || []).forEach(function (slider) {
        const label = document.createElement("label");
        label.className = "viz-slider";
        const head = document.createElement("span");
        head.className = "viz-slider-head";
        const name = document.createElement("span");
        const caption = slider.label || slider.name;
        name.textContent = config.mathReadout && window.CLMath ? caption.replace("α", "$\\alpha$") : caption;
        const output = document.createElement("output");
        output.textContent = M.format(params[slider.name], slider.digits !== undefined ? slider.digits : 2);
        sliderOutputs[slider.name] = output;
        head.appendChild(name);
        head.appendChild(output);
        const input = document.createElement("input");
        input.type = "range";
        input.min = slider.min;
        input.max = slider.max;
        input.step = slider.step !== undefined ? slider.step : 0.1;
        input.value = params[slider.name];
        input.setAttribute("aria-label", slider.label || slider.name);
        input.addEventListener("input", function () {
          setParam(slider.name, Number(input.value));
        });
        label.appendChild(head);
        label.appendChild(input);
        controlsEl.appendChild(label);
      });
      if (config.animation || config.play === true || config.mode === "riemann" || config.mode === "sequence" || config.mode === "function" || config.mode === "parametric" || config.mode === "polar") {
        playButton = document.createElement("button");
        playButton.type = "button";
        playButton.className = "viz-play-btn";
        playButton.textContent = "▶ Chạy";
        playButton.setAttribute("aria-label", "Chạy hoạt họa đồ thị");
        playButton.addEventListener("click", function () {
          togglePlay();
        });
        controlsEl.appendChild(playButton);
      }
      const anchor = stage && stage.parentNode ? stage : canvas;
      anchor.parentNode.insertBefore(controlsEl, anchor);
    }

    function ensureReadout() {
      if (readoutEl || config.readout === false || destroyed) {
        return;
      }
      readoutEl = document.createElement("p");
      readoutEl.className = "viz-readout";
      readoutEl.setAttribute("aria-live", "polite");
      const anchor = stage || canvas;
      anchor.parentNode.insertBefore(readoutEl, anchor.nextSibling);
    }

    function ensureLegend() {
      if (legendEl || destroyed) {
        return;
      }
      if (curves.length < 2 || config.mode === "polar" || config.mode === "parametric") {
        return;
      }
      legendEl = document.createElement("div");
      legendEl.className = "viz-legend";
      legendEl.setAttribute("aria-label", "Chú thích màu đồ thị");
      curves.forEach(function (curve) {
        const item = document.createElement("span");
        item.className = "viz-legend-item";
        const swatch = document.createElement("i");
        swatch.className = "viz-legend-swatch";
        swatch.style.background = curve.color;
        const text = document.createElement("span");
        const expression = curve.expression || "";
        text.textContent = curve.label || ((config.mode === "sequence" ? "aₙ = " : "y = ") + expression);
        item.appendChild(swatch);
        item.appendChild(text);
        legendEl.appendChild(item);
      });
      const anchor = readoutEl || stage || canvas;
      anchor.parentNode.insertBefore(legendEl, anchor.nextSibling);
    }

    function setReadout(text) {
      if (!readoutEl || text === lastReadout) return;
      lastReadout = text;
      if (config.mathReadout && window.CLMath && !compileError) {
        const formatted = text.replace("f′(x₀) ≈", "$f'(x_0)\\approx$")
          .replace("f′(x) ≈", "$f'(x)\\approx$")
          .replace("Sₙ =", "$S_n=$").replace("Δx =", "$\\Delta x=$")
          .replace("θ =", "$\\theta=$");
        CLMath.text(readoutEl, formatted);
      } else {
        readoutEl.textContent = text;
      }
    }

    function resize() {
      const rect = (stage || canvas).getBoundingClientRect();
      const cssWidth = Math.max(220, Math.round(rect.width));
      const cssHeight = Math.max(180, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = cssWidth;
      height = cssHeight;
      if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function padding() {
      return width < 430 ? { left: 34, top: 14, right: 12, bottom: 28 } : { left: 48, top: 18, right: 20, bottom: 34 };
    }

    function plotRect() {
      const p = padding();
      return { left: p.left, top: p.top, w: Math.max(10, width - p.left - p.right), h: Math.max(10, height - p.top - p.bottom) };
    }

    function sx(x) {
      const area = plotRect();
      return area.left + (x - view.xMin) / (view.xMax - view.xMin) * area.w;
    }

    function sy(y) {
      const area = plotRect();
      return area.top + area.h - (y - view.yMin) / (view.yMax - view.yMin) * area.h;
    }

    function pxToX(px) {
      const area = plotRect();
      return view.xMin + (px - area.left) / area.w * (view.xMax - view.xMin);
    }

    function pyToY(py) {
      const area = plotRect();
      return view.yMin + (area.top + area.h - py) / area.h * (view.yMax - view.yMin);
    }

    function niceBounds(min, max, count) {
      const step = M.niceStep(max - min, count || 6);
      return {
        step: step,
        start: Math.ceil(min / step - 1e-9) * step,
        end: Math.floor(max / step + 1e-9) * step
      };
    }

    function drawGrid() {
      const area = plotRect();
      ctx.save();
      ctx.lineWidth = 1;
      ctx.font = "11px 'JetBrains Mono', ui-monospace, monospace";
      ctx.fillStyle = "#7A7790";
      if (config.grid) {
        ctx.strokeStyle = "rgba(31, 26, 61, 0.07)";
        const gx = niceBounds(view.xMin, view.xMax, 8);
        for (let x = gx.start; x <= gx.end + gx.step * 1e-6; x += gx.step) {
          const px = sx(x);
          if (px < area.left - 0.5 || px > area.left + area.w + 0.5) continue;
          ctx.beginPath();
          ctx.moveTo(px, area.top);
          ctx.lineTo(px, area.top + area.h);
          ctx.stroke();
        }
        const gy = niceBounds(view.yMin, view.yMax, 6);
        for (let y = gy.start; y <= gy.end + gy.step * 1e-6; y += gy.step) {
          const py = sy(y);
          if (py < area.top - 0.5 || py > area.top + area.h + 0.5) continue;
          ctx.beginPath();
          ctx.moveTo(area.left, py);
          ctx.lineTo(area.left + area.w, py);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = "rgba(31, 26, 61, 0.34)";
      ctx.lineWidth = 1.3;
      if (view.yMin <= 0 && view.yMax >= 0) {
        const py = sy(0);
        ctx.beginPath();
        ctx.moveTo(area.left, py);
        ctx.lineTo(area.left + area.w, py);
        ctx.stroke();
      }
      if (view.xMin <= 0 && view.xMax >= 0) {
        const px = sx(0);
        ctx.beginPath();
        ctx.moveTo(px, area.top);
        ctx.lineTo(px, area.top + area.h);
        ctx.stroke();
      }
      if (config.labels) {
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const gx = niceBounds(view.xMin, view.xMax, 8);
        const axisY = view.yMin <= 0 && view.yMax >= 0 ? sy(0) : Math.min(area.top + area.h + 12, height - 16);
        for (let x = gx.start; x <= gx.end + gx.step * 1e-6; x += gx.step) {
          if (Math.abs(x) < gx.step * 1e-6) continue;
          const px = sx(x);
          if (px < area.left + 4 || px > area.left + area.w - 4) continue;
          ctx.fillText(M.format(x, gx.step < 1 ? (gx.step < 0.1 ? 2 : 1) : 0), px, Math.min(height - 15, Math.max(area.top, axisY + 4)));
        }
        const gy = niceBounds(view.yMin, view.yMax, 6);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        for (let y = gy.start; y <= gy.end + gy.step * 1e-6; y += gy.step) {
          if (Math.abs(y) < gy.step * 1e-6) continue;
          const py = sy(y);
          if (py < area.top + 8 || py > area.top + area.h - 8) continue;
          ctx.fillText(M.format(y, gy.step < 1 ? 1 : 0), area.left - 8, py);
        }
        ctx.textAlign = "right";
        ctx.textBaseline = "top";
        ctx.fillText("x", area.left + area.w - 2, height - 15);
        ctx.textAlign = "left";
        ctx.fillText("y", area.left + 5, area.top + 2);
      }
      ctx.restore();
    }

    function drawAxesLabels() {
      const area = plotRect();
      ctx.save();
      ctx.font = "600 11px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.fillStyle = "#5B3DE0";
      ctx.textAlign = "right";
      ctx.fillText("O", sx(0) - 6, sy(0) + 8);
      ctx.restore();
    }

    function sampleFunction(fn, xMin, xMax, count) {
      const points = [];
      const steps = count || config.samples;
      for (let i = 0; i <= steps; i += 1) {
        const x = xMin + (xMax - xMin) * i / steps;
        const y = fn(x);
        points.push({ x: x, y: Number.isFinite(y) && Math.abs(y) < 1e7 ? y : NaN });
      }
      return points;
    }

    function drawCurve(fn, color, lineWidth) {
      const area = plotRect();
      const points = sampleFunction(fn, view.xMin, view.xMax, Math.max(120, config.samples));
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth || 2.4;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      let started = false;
      let previousY = NaN;
      for (let i = 0; i < points.length; i += 1) {
        const point = points[i];
        if (!Number.isFinite(point.y)) {
          started = false;
          previousY = NaN;
          continue;
        }
        if (started && Number.isFinite(previousY) && Math.abs(point.y - previousY) > (view.yMax - view.yMin) * 12) {
          started = false;
        }
        const px = sx(point.x);
        const py = sy(point.y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
        previousY = point.y;
      }
      ctx.stroke();
      ctx.restore();
    }

    function polarPoint(theta) {
      const r = polarFn(theta);
      return { x: r * Math.cos(theta), y: r * Math.sin(theta), r: r };
    }

    function paramPoint(t) {
      return { x: paramXFn(t), y: paramYFn(t) };
    }

    function drawParamCurve(points, color, closed) {
      const area = plotRect();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      let started = false;
      points.forEach(function (point) {
        if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
          started = false;
          return;
        }
        const px = sx(point.x);
        const py = sy(point.y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      });
      if (closed && points.length) {
        const first = points[0];
        if (Number.isFinite(first.x) && Number.isFinite(first.y)) {
          ctx.closePath();
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    function buildParamPoints() {
      const tMin = config.tMin !== undefined ? Number(config.tMin) : 0;
      const tMax = config.tMax !== undefined ? Number(config.tMax) : Math.PI * 2;
      const count = Math.max(120, Math.round(config.samples * 1.2));
      const points = [];
      if (config.mode === "polar") {
        for (let i = 0; i <= count; i += 1) {
          const t = tMin + (tMax - tMin) * i / count;
          points.push(polarPoint(t));
        }
      } else {
        for (let i = 0; i <= count; i += 1) {
          const t = tMin + (tMax - tMin) * i / count;
          const point = paramPoint(t);
          point.t = t;
          points.push(point);
        }
      }
      return { points: points, tMin: tMin, tMax: tMax };
    }

    function drawPoint(px, py, color, label) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      if (label) {
        ctx.font = "600 11px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.fillStyle = "#1F1A3D";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        const tx = Math.min(width - 96, px + 9);
        const ty = Math.max(14, py - 8);
        ctx.fillText(label, tx, ty);
      }
      ctx.restore();
    }

    function numericDerivative(fn, x) {
      const h = Math.max(1e-6, Math.abs(x) * 1e-5);
      const left = fn(x - h);
      const right = fn(x + h);
      if (Number.isFinite(left) && Number.isFinite(right)) {
        return (right - left) / (2 * h);
      }
      return NaN;
    }

    function drawTangent() {
      if (!fnList.length) return;
      const fn = fnList[0];
      const x0 = tangentAt;
      const y0 = fn(x0);
      if (!Number.isFinite(y0)) return;
      const slope = numericDerivative(fn, x0);
      const area = plotRect();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      if (Number.isFinite(slope)) {
        const leftX = view.xMin;
        const rightX = view.xMax;
        ctx.strokeStyle = config.accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(sx(leftX), sy(y0 + slope * (leftX - x0)));
        ctx.lineTo(sx(rightX), sy(y0 + slope * (rightX - x0)));
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (config.showSecant) {
        const x1 = Math.min(view.xMax, Math.max(view.xMin, x0 + secantH));
        const y1 = fn(x1);
        if (Number.isFinite(y1) && Math.abs(x1 - x0) > 1e-9) {
          const secSlope = (y1 - y0) / (x1 - x0);
          ctx.strokeStyle = config.secondColor;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sx(x0), sy(y0));
          ctx.lineTo(sx(x1), sy(y1));
          ctx.stroke();
          ctx.setLineDash([]);
          drawPoint(sx(x1), sy(y1), config.secondColor, "B");
        }
      }
      ctx.restore();
      drawPoint(sx(x0), sy(y0), config.accent, "A(" + M.format(x0) + "; " + M.format(y0) + ")");
    }

    function drawHover() {
      if (!hover || config.mode !== "function" || !fnList.length) {
        return;
      }
      const x = pxToX(hover.px);
      if (x < view.xMin || x > view.xMax) return;
      const y = fnList[0](x);
      if (!Number.isFinite(y)) return;
      const area = plotRect();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      ctx.strokeStyle = "rgba(31, 26, 61, 0.25)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(sx(x), area.top);
      ctx.lineTo(sx(x), area.top + area.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(sx(x), sy(y), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#1F1A3D";
      ctx.fill();
      ctx.restore();
    }

    function riemannSum() {
      const fn = fnList[0];
      const lower = Math.min(bounds.a, bounds.b);
      const upper = Math.max(bounds.a, bounds.b);
      const n = Math.max(1, Math.round(riemannN));
      const dx = (upper - lower) / n;
      if (!Number.isFinite(dx) || dx <= 0) {
        return { sum: 0, lower: lower, upper: upper, dx: 0, n: n };
      }
      let sum = 0;
      for (let i = 0; i < n; i += 1) {
        const left = lower + i * dx;
        let sampleX = left + dx / 2;
        if (config.riemannMode === "left") {
          sampleX = left + dx * 0.001;
        } else if (config.riemannMode === "right") {
          sampleX = left + dx * 0.999;
        }
        const value = fn(sampleX);
        if (Number.isFinite(value)) {
          sum += value * dx;
        }
      }
      return { sum: sum, lower: lower, upper: upper, dx: dx, n: n };
    }

    function drawRiemann() {
      if (!fnList.length || compileError) return;
      const fn = fnList[0];
      const lower = Math.min(bounds.a, bounds.b);
      const upper = Math.max(bounds.a, bounds.b);
      const n = Math.max(1, Math.round(riemannN));
      const dx = (upper - lower) / n;
      const area = plotRect();
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      const base = Math.max(area.top, Math.min(area.top + area.h, sy(0)));
      for (let i = 0; i < n; i += 1) {
        const left = lower + i * dx;
        let sampleX = left + dx / 2;
        if (config.riemannMode === "left") sampleX = left + dx * 0.001;
        if (config.riemannMode === "right") sampleX = left + dx * 0.999;
        const value = fn(sampleX);
        if (!Number.isFinite(value)) continue;
        const x1 = sx(left);
        const x2 = sx(left + dx);
        const top = Math.max(area.top, Math.min(area.top + area.h, sy(value)));
        const topY = Math.min(top, base);
        const rectH = Math.abs(base - top);
        const positive = value >= 0;
        ctx.fillStyle = positive ? "rgba(91, 61, 224, 0.20)" : "rgba(249, 115, 22, 0.20)";
        ctx.strokeStyle = positive ? "rgba(91, 61, 224, 0.58)" : "rgba(249, 115, 22, 0.64)";
        ctx.lineWidth = Math.max(0.6, Math.min(1.4, 260 / Math.max(n, 1)));
        ctx.beginPath();
        ctx.rect(x1, topY, Math.max(0.5, x2 - x1), rectH);
        ctx.fill();
        if (n <= 42) {
          ctx.stroke();
        }
      }
      ctx.restore();
      drawCurve(fn, curves[0].color, 2.6);
      [bounds.a, bounds.b].forEach(function (value) {
        const px = sx(value);
        ctx.save();
        ctx.strokeStyle = config.accent;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, area.top);
        ctx.lineTo(px, area.top + area.h);
        ctx.stroke();
        ctx.restore();
      });
    }

    function drawArea() {
      if (!fnList.length || compileError) return;
      const fn = fnList[0];
      const fn2 = config.shadeIntegral ? null : fnList[1] || null;
      const lower = Math.min(bounds.a, bounds.b);
      const upper = Math.max(bounds.a, bounds.b);
      const area = plotRect();
      const strips = 240;
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      if (fn2) {
        for (let i = 0; i < strips; i += 1) {
          const xA = lower + (upper - lower) * i / strips;
          const xB = lower + (upper - lower) * (i + 1) / strips;
          const yA1 = fn(xA), yB1 = fn(xB), yA2 = fn2(xA), yB2 = fn2(xB);
          if (![yA1, yB1, yA2, yB2].every(Number.isFinite)) continue;
          const upperY = Math.max(Math.max(yA1, yB1), Math.max(yA2, yB2));
          const lowerY = Math.min(Math.min(yA1, yB1), Math.min(yA2, yB2));
          const diff = (yA1 + yB1) / 2 - (yA2 + yB2) / 2;
          ctx.fillStyle = diff >= 0 ? "rgba(91, 61, 224, 0.20)" : "rgba(249, 115, 22, 0.20)";
          const x0 = sx(xA), x1 = sx(xB);
          const top = sy(upperY), bottom = sy(lowerY);
          ctx.fillRect(x0, top, Math.max(0.8, x1 - x0 + 0.4), Math.max(0.8, bottom - top));
        }
      } else {
        for (let i = 0; i < strips; i += 1) {
          const xA = lower + (upper - lower) * i / strips;
          const xB = lower + (upper - lower) * (i + 1) / strips;
          const yA = fn(xA), yB = fn(xB);
          if (!Number.isFinite(yA) || !Number.isFinite(yB)) continue;
          const x0 = sx(xA), x1 = sx(xB);
          const yMid = (yA + yB) / 2;
          const baseY = sy(0);
          const curveY = Math.min(sy(yA), sy(yB));
          const rectH = Math.abs(baseY - curveY);
          ctx.fillStyle = yMid >= 0 ? "rgba(91, 61, 224, 0.22)" : "rgba(249, 115, 22, 0.22)";
          ctx.fillRect(x0, Math.min(baseY, sy(yA), sy(yB)), Math.max(0.8, x1 - x0 + 0.4), Math.max(rectH, 1));
        }
      }
      ctx.restore();
      if (fn2) {
        drawCurve(fn, curves[0].color, 2.6);
        drawCurve(fn2, curves[1].color, 2.4);
      } else {
        drawCurve(fn, curves[0].color, 2.6);
      }
      [bounds.a, bounds.b].forEach(function (value) {
        const px = sx(value);
        ctx.save();
        ctx.strokeStyle = config.accent;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, area.top);
        ctx.lineTo(px, area.top + area.h);
        ctx.stroke();
        ctx.restore();
      });
    }

    function drawSequence() {
      if (!fnList.length || compileError) return;
      const fn = fnList[0];
      const maxCount = Math.max(2, Math.round(sequenceCount));
      const area = plotRect();
      const limit = config.limit !== undefined && config.limit !== null ? Number(config.limit) : null;
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.left, area.top, area.w, area.h);
      ctx.clip();
      if (limit !== null && Number.isFinite(limit)) {
        ctx.strokeStyle = config.secondColor;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(area.left, sy(limit));
        ctx.lineTo(area.left + area.w, sy(limit));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = config.secondColor;
        ctx.font = "600 11px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("giới hạn " + M.format(limit), area.left + area.w - 6, sy(limit) - 6);
      }
      for (let k = 1; k <= maxCount; k += 1) {
        const value = fn(k);
        if (!Number.isFinite(value)) continue;
        const px = sx(k);
        const py = sy(value);
        ctx.strokeStyle = "rgba(91, 61, 224, 0.24)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, sy(0));
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, k === maxCount ? 5 : 3.4, 0, Math.PI * 2);
        ctx.fillStyle = k === maxCount ? config.accent : config.color;
        ctx.fill();
      }
      ctx.restore();
    }

    function drawTrackPoint() {
      if (config.mode === "polar") {
        const points = buildParamPoints();
        const t = params.theta !== undefined ? Number(params.theta) : (params.t !== undefined ? Number(params.t) : config.tMin || 0);
        const point = polarPoint(t);
        if (Number.isFinite(point.x) && Number.isFinite(point.y)) {
          drawPoint(sx(point.x), sy(point.y), config.accent, "θ = " + M.format(t) + " rad");
          ctx.save();
          ctx.strokeStyle = "rgba(249, 115, 22, 0.6)";
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sx(0), sy(0));
          ctx.lineTo(sx(point.x), sy(point.y));
          ctx.stroke();
          ctx.restore();
        }
        return points;
      }
      if (config.mode === "parametric") {
        const points = buildParamPoints();
        const t = params.t !== undefined ? Number(params.t) : (config.tMin || 0);
        const point = paramPoint(t);
        if (Number.isFinite(point.x) && Number.isFinite(point.y)) {
          drawPoint(sx(point.x), sy(point.y), config.accent, "t = " + M.format(t));
        }
        return points;
      }
      return null;
    }

    function describeHover(x) {
      if (compileError) {
        return "Lỗi biểu thức: " + compileError;
      }
      if (!fnList.length) {
        return "";
      }
      if (config.mode === "function") {
        const y = fnList[0](x);
        const slope = numericDerivative(fnList[0], x);
        return "x = " + M.format(x) + " · f(x) = " + M.format(y) + " · f′(x) ≈ " + M.format(slope);
      }
      if (config.mode === "sequence") {
        const k = Math.max(1, Math.round(x));
        return "n = " + k + " · aₙ = " + M.format(fnList[0](k), 4);
      }
      return "";
    }

    function describeDefault() {
      if (compileError) {
        return "Không vẽ được đồ thị: " + compileError;
      }
      if (config.mode === "riemann") {
        const info = riemannSum();
        return "Tổng Riemann Sₙ = " + M.format(info.sum, 4) + " với n = " + info.n +
          " trên [" + M.format(info.lower) + "; " + M.format(info.upper) + "] · Δx = " + M.format(info.dx, 4);
      }
      if (config.mode === "area") {
        const lower = Math.min(bounds.a, bounds.b);
        const upper = Math.max(bounds.a, bounds.b);
        const value = simpson(function (x) {
          return fnList[0](x) - (fnList[1] ? fnList[1](x) : 0);
        }, lower, upper, 400);
        return "Diện tích/tích phân trên [" + M.format(lower) + "; " + M.format(upper) + "] ≈ " + M.format(value, 4);
      }
      if (config.mode === "sequence") {
        return "Dãy aₙ = " + curves[0].expression + " · đang vẽ " + Math.round(sequenceCount) + " số hạng · aₙₘₐₓ = " + M.format(fnList[0](sequenceCount), 4);
      }
      if (config.mode === "polar") {
        const t = params.theta !== undefined ? Number(params.theta) : (params.t !== undefined ? Number(params.t) : config.tMin || 0);
        const point = polarPoint(t);
        return "θ = " + M.format(t) + " rad · r = " + M.format(point.r) + " · (x; y) = (" + M.format(point.x) + "; " + M.format(point.y) + ")";
      }
      if (config.mode === "parametric") {
        const t = params.t !== undefined ? Number(params.t) : (config.tMin || 0);
        const point = paramPoint(t);
        return "t = " + M.format(t) + " · (x; y) = (" + M.format(point.x) + "; " + M.format(point.y) + ")";
      }
      const fn = fnList[0];
      const x0 = tangentAt;
      const y0 = fn(x0);
      const slope = numericDerivative(fn, x0);
      return "Điểm A(" + M.format(x0) + "; " + M.format(y0) + ") · hệ số góc tiếp tuyến f′(x₀) ≈ " + M.format(slope) +
        (config.showSecant ? " · cát tuyến Δx = " + M.format(secantH) : "");
    }

    function simpson(fn, a, b, n) {
      if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) {
        return 0;
      }
      const evenN = Math.max(2, n - (n % 2));
      const h = (b - a) / evenN;
      let sum = 0;
      for (let i = 0; i <= evenN; i += 1) {
        const x = a + i * h;
        const value = fn(x);
        if (!Number.isFinite(value)) {
          return NaN;
        }
        sum += value * (i === 0 || i === evenN ? 1 : (i % 2 === 1 ? 4 : 2));
      }
      return sum * h / 3;
    }

    function drawError() {
      ctx.save();
      ctx.fillStyle = "#B42318";
      ctx.font = "600 13px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const text = "Không vẽ được đồ thị: " + compileError;
      const lines = [];
      let current = "";
      for (let i = 0; i < text.length; i += 1) {
        current += text.charAt(i);
        if (ctx.measureText(current).width > Math.max(160, width - 60)) {
          lines.push(current);
          current = "";
        }
      }
      if (current) lines.push(current);
      lines.forEach(function (line, index) {
        ctx.fillText(line, width / 2, height / 2 + (index - (lines.length - 1) / 2) * 20);
      });
      ctx.restore();
    }

    function draw() {
      if (destroyed) {
        return;
      }
      resize();
      ctx.clearRect(0, 0, width, height);
      if (compileError) {
        drawError();
        setReadout("Không vẽ được đồ thị: " + compileError);
        return;
      }
      drawGrid();
      if (config.mode === "riemann") {
        drawRiemann();
      } else if (config.mode === "area") {
        drawArea();
      } else if (config.mode === "sequence") {
        drawSequence();
      } else if (config.mode === "polar" || config.mode === "parametric") {
        const info = buildParamPoints();
        drawParamCurve(info.points, curves[0].color, config.mode === "polar");
        if (config.mode === "polar") {
          const area = plotRect();
          ctx.save();
          ctx.beginPath();
          ctx.rect(area.left, area.top, area.w, area.h);
          ctx.clip();
          const t = params.theta !== undefined ? Number(params.theta) : (params.t !== undefined ? Number(params.t) : (config.tMin || 0));
          const point = polarPoint(t);
          if (Number.isFinite(point.x) && Number.isFinite(point.y)) {
            ctx.fillStyle = "rgba(91, 61, 224, 0.10)";
            ctx.strokeStyle = "rgba(91, 61, 224, 0.24)";
            ctx.beginPath();
            ctx.moveTo(sx(0), sy(0));
            const steps = 100;
            const t0 = config.tMin !== undefined ? Number(config.tMin) : 0;
            for (let i = 0; i <= steps; i += 1) {
              const tt = t0 + (t - t0) * i / steps;
              const p = polarPoint(tt);
              ctx.lineTo(sx(p.x), sy(p.y));
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
        drawTrackPoint();
        drawHover();
        drawAxesLabels();
        setReadout(describeDefault());
        return;
      } else {
        if (config.shadeIntegral) drawArea();
        fnList.forEach(function (fn, index) {
          if (config.mode === "function" && curves[index].fill) {
            const area = plotRect();
            ctx.save();
            ctx.beginPath();
            ctx.rect(area.left, area.top, area.w, area.h);
            ctx.clip();
            const points = sampleFunction(fn, view.xMin, view.xMax, 220);
            ctx.beginPath();
            let firstX = null;
            points.forEach(function (point) {
              if (!Number.isFinite(point.y)) return;
              if (firstX === null) {
                firstX = point.x;
                ctx.moveTo(sx(point.x), sy(0));
              }
              ctx.lineTo(sx(point.x), sy(point.y));
            });
            if (firstX !== null) {
              ctx.lineTo(sx(points[points.length - 1].x), sy(0));
              ctx.closePath();
              ctx.fillStyle = M.hexToRgba(curves[index].fill === true ? curves[index].color : curves[index].fill, 0.16);
              ctx.fill();
            }
            ctx.restore();
          }
          drawCurve(fn, curves[index].color, index === 0 ? 2.6 : 2.2);
        });
      }
      if (config.mode === "function") {
        drawHover();
        if (config.showTangent) {
          drawTangent();
        }
        drawAxesLabels();
      }
      setReadout(describeDefault());
    }

    function scheduleDraw() {
      if (destroyed) {
        return;
      }
      window.requestAnimationFrame(function () {
        if (!destroyed) {
          draw();
        }
      });
    }

    function setParam(name, value) {
      params[name] = Number(value);
      setSliderOutputs();
      compileAll();
      hover = null;
      scheduleDraw();
      if (typeof config.onParam === "function") {
        config.onParam(name, params[name]);
      }
    }

    function setTangentAt(value) {
      const x = Number(value);
      if (!Number.isFinite(x)) return;
      tangentAt = Math.max(view.xMin, Math.min(view.xMax, x));
      if (typeof config.onTangentChange === "function") {
        config.onTangentChange(tangentAt);
      }
      scheduleDraw();
    }

    function setExpression(expression, curveIndex) {
      const index = curveIndex || 0;
      if (!curves[index]) return;
      curves[index].expression = String(expression || "");
      compileAll();
      scheduleDraw();
    }

    function setBounds(a, b) {
      if (typeof a === "object" && a !== null) {
        bounds.a = Number(a.a);
        bounds.b = Number(a.b);
      } else {
        bounds.a = Number(a);
        bounds.b = Number(b);
      }
      scheduleDraw();
    }

    function setN(value) {
      riemannN = Math.max(1, Math.round(Number(value)));
      scheduleDraw();
    }

    function setView(next) {
      view.xMin = next.xMin;
      view.xMax = next.xMax;
      view.yMin = next.yMin;
      view.yMax = next.yMax;
      scheduleDraw();
    }

    function resetView() {
      if (baseView) {
        view = Object.assign({}, baseView);
      }
      scheduleDraw();
    }

    function animateFrame(now) {
      if (!playing || destroyed) {
        return;
      }
      const anim = config.animation || {};
      const duration = anim.duration !== undefined ? Number(anim.duration) : 5000;
      if (!animationStart) {
        animationStart = now;
      }
      const raw = ((now - animationStart) % (duration * 1.45)) / duration;
      animationPhase = raw <= 1 ? raw : 1;
      const eased = animationPhase < 0.5 ? 2 * animationPhase * animationPhase : 1 - Math.pow(-2 * animationPhase + 2, 2) / 2;
      if (anim.param) {
        const from = anim.from !== undefined ? Number(anim.from) : (paramSpecs[anim.param] ? paramSpecs[anim.param].min : 0);
        const to = anim.to !== undefined ? Number(anim.to) : (paramSpecs[anim.param] ? paramSpecs[anim.param].max : 1);
        params[anim.param] = from + (to - from) * eased;
        setSliderOutputs();
        if (controlsEl) {
          const inputs = controlsEl.querySelectorAll('input[type="range"]');
          (config.sliders || []).forEach(function (slider, index) {
            if (slider.name === anim.param && inputs[index]) {
              inputs[index].value = params[anim.param];
            }
          });
        }
        compileAll();
      } else if (config.mode === "riemann") {
        riemannN = Math.round(4 + eased * 68);
      } else if (config.mode === "sequence") {
        sequenceCount = Math.max(2, Math.round(2 + eased * ((config.nMax || 20) - 2)));
        compileAll();
      } else if (config.mode === "polar") {
        const tMin = config.tMin !== undefined ? Number(config.tMin) : 0;
        const tMax = config.tMax !== undefined ? Number(config.tMax) : Math.PI * 2;
        params.theta = tMin + (tMax - tMin) * eased;
        params.t = params.theta;
        setSliderOutputs();
        compileAll();
      } else if (config.mode === "parametric") {
        const tMin = config.tMin !== undefined ? Number(config.tMin) : 0;
        const tMax = config.tMax !== undefined ? Number(config.tMax) : Math.PI * 2;
        params.t = tMin + (tMax - tMin) * eased;
        compileAll();
      } else {
        const from = anim.from !== undefined ? Number(anim.from) : view.xMin;
        const to = anim.to !== undefined ? Number(anim.to) : view.xMax;
        tangentAt = from + (to - from) * eased;
      }
      draw();
      if (playing) {
        rafId = window.requestAnimationFrame(animateFrame);
      }
    }

    function play() {
      if (playing) return;
      playing = true;
      animationStart = 0;
      if (playButton) {
        playButton.textContent = "⏸ Dừng";
      }
      rafId = window.requestAnimationFrame(animateFrame);
    }

    function pause() {
      playing = false;
      if (playButton) {
        playButton.textContent = "▶ Chạy";
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function togglePlay() {
      if (playing) {
        pause();
      } else {
        play();
      }
    }

    function eventPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return { px: event.clientX - rect.left, py: event.clientY - rect.top };
    }

    function canvasPoint(px, py) {
      if (px < 0 || py < 0 || px > width || py > height) {
        return null;
      }
      const area = plotRect();
      if (px < area.left || px > area.left + area.w || py < area.top || py > area.top + area.h) {
        return null;
      }
      return { x: pxToX(px), y: pyToY(py) };
    }

    function handlePointerDown(event) {
      if (!config.interactive || compileError) return;
      const point = eventPoint(event);
      lastPointer = point;
      if (config.mode === "function" && config.showTangent && fnList.length) {
        const pointY = fnList[0](tangentAt);
        if (Number.isFinite(pointY)) {
          const dx = point.px - sx(tangentAt);
          const dy = point.py - sy(pointY);
          if (dx * dx + dy * dy <= 26 * 26) {
            dragging = "tangent";
            canvas.setPointerCapture && canvas.setPointerCapture(event.pointerId);
            canvas.style.cursor = "grabbing";
            return;
          }
        }
      }
      dragging = "pan";
      canvas.setPointerCapture && canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    }

    function handlePointerMove(event) {
      const point = eventPoint(event);
      hover = { px: point.px, py: point.py };
      if (typeof config.onHover === "function" && config.mode === "function") {
        const x = pxToX(point.px);
        let value = NaN;
        if (!compileError && fnList.length) {
          value = fnList[0](x);
        }
        config.onHover({ x: x, value: value, px: point.px, py: point.py });
      }
      if (dragging === "tangent") {
        const x = pxToX(point.px);
        tangentAt = Math.max(view.xMin, Math.min(view.xMax, x));
        if (typeof config.onTangentChange === "function") {
          config.onTangentChange(tangentAt);
        }
        draw();
        return;
      }
      if (dragging === "pan" && lastPointer) {
        const area = plotRect();
        const dx = (point.px - lastPointer.px) / area.w * (view.xMax - view.xMin);
        const dy = (point.py - lastPointer.py) / area.h * (view.yMax - view.yMin);
        view.xMin -= dx;
        view.xMax -= dx;
        view.yMin += dy;
        view.yMax += dy;
        lastPointer = point;
        draw();
        return;
      }
      if (config.interactive && fnList.length && config.mode === "function") {
        const inside = point.px >= plotRect().left && point.px <= plotRect().left + plotRect().w;
        if (inside) {
          const x = pxToX(point.px);
          setReadout(describeHover(x));
        } else {
          setReadout(describeDefault());
        }
      }
      draw();
    }

    function handlePointerUp(event) {
      if (dragging) {
        dragging = null;
        canvas.style.cursor = config.interactive ? "grab" : "default";
        try {
          canvas.releasePointerCapture && canvas.releasePointerCapture(event.pointerId);
        } catch (error) {
          return;
        }
      }
    }

    function handlePointerLeave() {
      hover = null;
      lastPointer = null;
      if (!dragging) {
        setReadout(describeDefault());
        draw();
      }
    }

    function handleWheel(event) {
      if (!config.interactive) return;
      event.preventDefault();
      const point = eventPoint(event);
      const area = plotRect();
      const factor = event.deltaY > 0 ? 1.12 : 0.89;
      const worldX = pxToX(point.px);
      const worldY = pyToY(point.py);
      const nextXMin = worldX - (worldX - view.xMin) * factor;
      const nextXMax = worldX + (view.xMax - worldX) * factor;
      const nextYMin = worldY - (worldY - view.yMin) * factor;
      const nextYMax = worldY + (view.yMax - worldY) * factor;
      if (!Number.isFinite(nextXMin) || nextXMax - nextXMin < 1e-4 || nextXMax - nextXMin > 1e6) return;
      if (!Number.isFinite(nextYMin) || nextYMax - nextYMin < 1e-4 || nextYMax - nextYMin > 1e6) return;
      view.xMin = nextXMin;
      view.xMax = nextXMax;
      view.yMin = nextYMin;
      view.yMax = nextYMax;
      if (area.w > 0) {
        draw();
      }
    }

    function handleDoubleClick() {
      resetView();
    }

    function bindEvents() {
      canvas.addEventListener("pointerdown", handlePointerDown);
      canvas.addEventListener("pointermove", handlePointerMove);
      canvas.addEventListener("pointerup", handlePointerUp);
      canvas.addEventListener("pointercancel", handlePointerUp);
      canvas.addEventListener("pointerleave", handlePointerLeave);
      canvas.addEventListener("wheel", handleWheel, { passive: false });
      canvas.addEventListener("dblclick", handleDoubleClick);
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(function () {
          scheduleDraw();
        });
        resizeObserver.observe(stage || canvas);
      } else {
        window.addEventListener("resize", scheduleDraw);
      }
    }

    buildCurves();
    compileAll();
    ensureControls();
    ensureReadout();
    ensureLegend();
    bindEvents();
    canvas.style.cursor = config.interactive ? "grab" : "default";
    canvas.style.touchAction = "none";
    canvas.setAttribute("role", "img");
    if (!canvas.getAttribute("aria-label")) {
      canvas.setAttribute("aria-label", "Đồ thị hàm số tương tác");
    }
    scheduleDraw();

    function destroy() {
      destroyed = true;
      pause();
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      } else {
        window.removeEventListener("resize", scheduleDraw);
      }
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("dblclick", handleDoubleClick);
      if (controlsEl && controlsEl.parentNode) {
        controlsEl.parentNode.removeChild(controlsEl);
      }
      if (readoutEl && readoutEl.parentNode) {
        readoutEl.parentNode.removeChild(readoutEl);
      }
      if (legendEl && legendEl.parentNode) {
        legendEl.parentNode.removeChild(legendEl);
      }
    }

    return {
      destroy: destroy,
      setExpression: setExpression,
      setParam: setParam,
      getParams: function () { return Object.assign({}, params); },
      setBounds: setBounds,
      setN: setN,
      setTangentAt: setTangentAt,
      setView: setView,
      resetView: resetView,
      play: play,
      pause: pause,
      togglePlay: togglePlay,
      isPlaying: function () { return playing; },
      redraw: scheduleDraw,
      getState: function () {
        return {
          mode: config.mode,
          params: Object.assign({}, params),
          tangentAt: tangentAt,
          bounds: Object.assign({}, bounds),
          n: riemannN,
          view: Object.assign({}, view),
          error: compileError
        };
      },
      canvas: canvas
    };
  }

  return { create: create };
})();
