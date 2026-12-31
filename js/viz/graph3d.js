window.CLViz3D = (function () {
  const M = window.CLVizMath;
  const COLOR_STOPS = [
    { at: 0, rgb: [59, 130, 246] },
    { at: 0.32, rgb: [124, 92, 255] },
    { at: 0.58, rgb: [236, 72, 153] },
    { at: 0.82, rgb: [245, 158, 11] },
    { at: 1, rgb: [253, 230, 138] }
  ];
  const INDIGO_STOPS = [
    { at: 0, rgb: [30, 58, 138] },
    { at: 0.55, rgb: [108, 139, 212] },
    { at: 1, rgb: [253, 186, 116] }
  ];

  function create(canvas, options) {
    if (!canvas || typeof canvas.getContext !== "function") {
      return null;
    }
    const config = Object.assign({
      kind: "surface",
      expression: "x^2 + y^2",
      xMin: -2.5,
      xMax: 2.5,
      yMin: -2.5,
      yMax: 2.5,
      gridN: 26,
      interaction: true,
      interactive: true,
      readout: true,
      compact: false,
      showAxes: true,
      showGrid: true,
      params: {},
      sliders: [],
      animation: null,
      color: "#5B3DE0",
      height: null,
      camera: { yaw: -0.92, pitch: 0.48, zoom: 1 }
    }, options || {});

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }
    const stage = canvas.closest(".viz-canvas-wrap") || canvas.parentNode;
    let params = {};
    Object.keys(config.params || {}).forEach(function (name) {
      params[name] = Number(config.params[name]);
    });
    const paramSpecs = {};
    (config.sliders || []).forEach(function (slider) {
      paramSpecs[slider.name] = slider;
      if (typeof params[slider.name] !== "number") {
        params[slider.name] = Number(slider.default !== undefined ? slider.default : slider.min || 0);
      }
    });

    let camera = {
      yaw: config.camera && Number.isFinite(config.camera.yaw) ? config.camera.yaw : -0.92,
      pitch: config.camera && Number.isFinite(config.camera.pitch) ? config.camera.pitch : 0.48,
      zoom: config.camera && Number.isFinite(config.camera.zoom) ? config.camera.zoom : 1
    };
    const initialCamera = Object.assign({}, camera);
    let width = 0;
    let height = 0;
    let destroyed = false;
    let playing = false;
    let rafId = 0;
    let animationStart = 0;
    let dragging = false;
    let lastPointer = null;
    let controlsEl = null;
    let readoutEl = null;
    let playButton = null;
    let sliderOutputs = {};
    let sliderInputs = {};
    let resizeObserver = null;
    let compileError = "";
    let surfaceData = null;
    let bounds = { xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5, zMin: -2, zMax: 2 };
    let center = { x: 0, y: 0, z: 0 };
    let span = 5;
    let gridPoints = [];
    let projectedPoints = [];
    let hoverInfo = null;
    let paramFns = {};
    let curveSamples = [];
    let vectorSamples = [];
    let curveParam = 0;

    if (config.compact) {
      config.readout = false;
    }
    if (config.height) {
      canvas.style.height = typeof config.height === "number" ? config.height + "px" : config.height;
    }

    /* Thay tham số (a, b, k…) bằng giá trị hiện tại, nhưng giữ nguyên biến độc lập
       của đồ thị (x, y, z, u, v, t) — ví dụ t trong đường cong không gian
       r(t) = (2cos t, 2sin t, 0,5t) phải là biến chạy, không phải giá trị thanh trượt. */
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

    function compileChecked(expression, variables, label) {
      const result = M.compile(substitute(expression, variables), variables);
      if (!result.ok) {
        throw new Error((label ? label + ": " : "") + result.message);
      }
      return result.fn;
    }

    function compileFunctions() {
      compileError = "";
      paramFns = {};
      curveSamples = [];
      vectorSamples = [];
      try {
        if (config.kind === "surface") {
          paramFns.f = compileChecked(config.expression || "x^2 + y^2", ["x", "y"], "z = f(x, y)");
        } else if (config.kind === "parametricSurface") {
          paramFns.px = compileChecked(config.xExpr || "cos(u)*sin(v)", ["u", "v", "x", "y"], "x(u, v)");
          paramFns.py = compileChecked(config.yExpr || "sin(u)*sin(v)", ["u", "v", "x", "y"], "y(u, v)");
          paramFns.pz = compileChecked(config.zExpr || "cos(v)", ["u", "v", "x", "y"], "z(u, v)");
        } else if (config.kind === "revolution") {
          paramFns.f = compileChecked(config.expression || "sqrt(x)", ["x"], "f(x)");
        } else if (config.kind === "spacecurve") {
          paramFns.px = compileChecked(config.xExpr || "cos(t)", ["t"], "x(t)");
          paramFns.py = compileChecked(config.yExpr || "sin(t)", ["t"], "y(t)");
          paramFns.pz = compileChecked(config.zExpr || "t/3", ["t"], "z(t)");
        } else if (config.kind === "vectorfield") {
          paramFns.P = compileChecked(config.P || "-y", ["x", "y", "z"], "P(x, y, z)");
          paramFns.Q = compileChecked(config.Q || "x", ["x", "y", "z"], "Q(x, y, z)");
          paramFns.R = compileChecked(config.R || "0", ["x", "y", "z"], "R(x, y, z)");
        }
      } catch (error) {
        compileError = error && error.message ? error.message : "Biểu thức không hợp lệ.";
        if (typeof config.onError === "function") {
          config.onError(compileError);
        }
        return;
      }
      buildGeometry();
    }

    function rawValue(value) {
      return Number.isFinite(value) && Math.abs(value) < 1e6 ? value : NaN;
    }

    function buildGeometry() {
      gridPoints = [];
      projectedPoints = [];
      curveSamples = [];
      vectorSamples = [];
      hoverInfo = null;
      if (config.kind === "surface") {
        const nx = Math.max(8, Math.min(70, Math.round(config.gridN)));
        const ny = nx;
        let zMin = Infinity;
        let zMax = -Infinity;
        for (let j = 0; j <= ny; j += 1) {
          const y = Number(config.yMin) + (Number(config.yMax) - Number(config.yMin)) * j / ny;
          const row = [];
          for (let i = 0; i <= nx; i += 1) {
            const x = Number(config.xMin) + (Number(config.xMax) - Number(config.xMin)) * i / nx;
            const z = rawValue(paramFns.f(x, y));
            if (Number.isFinite(z)) {
              zMin = Math.min(zMin, z);
              zMax = Math.max(zMax, z);
            }
            row.push({ x: x, y: y, z: z });
          }
          gridPoints.push(row);
        }
        if (!Number.isFinite(zMin) || !Number.isFinite(zMax)) {
          zMin = -1;
          zMax = 1;
        }
        if (zMax - zMin < 1e-9) {
          zMin -= 1;
          zMax += 1;
        }
        bounds = {
          xMin: Number(config.xMin), xMax: Number(config.xMax),
          yMin: Number(config.yMin), yMax: Number(config.yMax),
          zMin: zMin, zMax: zMax
        };
      } else if (config.kind === "parametricSurface") {
        const nu = Math.max(8, Math.min(70, Math.round(config.uN || config.gridN || 28)));
        const nv = Math.max(8, Math.min(70, Math.round(config.vN || config.gridN || 24)));
        const uMin = config.uMin !== undefined ? Number(config.uMin) : 0;
        const uMax = config.uMax !== undefined ? Number(config.uMax) : Math.PI * 2;
        const vMin = config.vMin !== undefined ? Number(config.vMin) : 0;
        const vMax = config.vMax !== undefined ? Number(config.vMax) : Math.PI;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (let j = 0; j <= nv; j += 1) {
          const v = vMin + (vMax - vMin) * j / nv;
          const row = [];
          for (let i = 0; i <= nu; i += 1) {
            const u = uMin + (uMax - uMin) * i / nu;
            const x = rawValue(paramFns.px(u, v, u, v));
            const y = rawValue(paramFns.py(u, v, u, v));
            const z = rawValue(paramFns.pz(u, v, u, v));
            if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
              minX = Math.min(minX, x); maxX = Math.max(maxX, x);
              minY = Math.min(minY, y); maxY = Math.max(maxY, y);
              minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
            }
            row.push({ x: x, y: y, z: z });
          }
          gridPoints.push(row);
        }
        if (!Number.isFinite(minX)) {
          minX = -1; maxX = 1; minY = -1; maxY = 1; minZ = -1; maxZ = 1;
        }
        const pad = function (lo, hi) {
          const extra = Math.max(0.15, (hi - lo) * 0.08);
          return [lo - extra, hi + extra];
        };
        const bx = pad(minX, maxX), by = pad(minY, maxY), bz = pad(minZ, maxZ);
        bounds = { xMin: bx[0], xMax: bx[1], yMin: by[0], yMax: by[1], zMin: bz[0], zMax: bz[1] };
      } else if (config.kind === "revolution") {
        const nx = Math.max(10, Math.min(64, Math.round(config.xSlices || 34)));
        const nTheta = Math.max(12, Math.min(80, Math.round(config.thetaSlices || 44)));
        const xMin = Number(config.xMin !== undefined ? config.xMin : 0);
        const xMax = Number(config.xMax !== undefined ? config.xMax : 2);
        const axis = config.axis || "x";
        const thetaStart = config.thetaStart !== undefined ? Number(config.thetaStart) : 0;
        const thetaEnd = config.thetaEnd !== undefined ? Number(config.thetaEnd) : Math.PI * 2;
        const radii = [];
        const xs = [];
        for (let i = 0; i <= nx; i += 1) {
          const x = xMin + (xMax - xMin) * i / nx;
          xs.push(x);
          radii.push(rawValue(paramFns.f(x)));
        }
        const validRadii = radii.filter(function (radius) { return Number.isFinite(radius); });
        const rMax = validRadii.length ? Math.max.apply(null, validRadii) : 1;
        const rMin = validRadii.length ? Math.min.apply(null, validRadii) : 0;
        const maxRadius = Math.max(Math.abs(rMax), Math.abs(rMin), 0.5);
        const maxAbsX = Math.max(Math.abs(xMin), Math.abs(xMax), 0.5);
        for (let i = 0; i <= nx; i += 1) {
          const x = xs[i];
          const radius = radii[i];
          const row = [];
          for (let j = 0; j <= nTheta; j += 1) {
            const theta = thetaStart + (thetaEnd - thetaStart) * j / nTheta;
            if (Number.isFinite(radius)) {
              if (axis === "y") {
                row.push({ x: x * Math.cos(theta), y: radius, z: x * Math.sin(theta) });
              } else if (axis === "z") {
                row.push({ x: x * Math.cos(theta), y: x * Math.sin(theta), z: radius });
              } else {
                row.push({ x: x, y: radius * Math.cos(theta), z: radius * Math.sin(theta) });
              }
            } else {
              row.push({ x: NaN, y: NaN, z: NaN });
            }
          }
          gridPoints.push(row);
        }
        if (axis === "y") {
          bounds = {
            xMin: -maxAbsX, xMax: maxAbsX,
            yMin: Math.min(0, Number.isFinite(rMin) ? rMin : 0), yMax: Math.max(0, Number.isFinite(rMax) ? rMax : 1),
            zMin: -maxAbsX, zMax: maxAbsX
          };
        } else if (axis === "z") {
          bounds = {
            xMin: -maxAbsX, xMax: maxAbsX,
            yMin: -maxAbsX, yMax: maxAbsX,
            zMin: Math.min(0, Number.isFinite(rMin) ? rMin : 0), zMax: Math.max(0, Number.isFinite(rMax) ? rMax : 1)
          };
        } else {
          bounds = {
            xMin: xMin, xMax: xMax === xMin ? xMin + 1 : xMax,
            yMin: -maxRadius, yMax: maxRadius,
            zMin: -maxRadius, zMax: maxRadius
          };
        }
      } else if (config.kind === "spacecurve") {
        const tMin = config.tMin !== undefined ? Number(config.tMin) : 0;
        const tMax = config.tMax !== undefined ? Number(config.tMax) : Math.PI * 2;
        const count = Math.max(60, Math.round(config.samples || 260));
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (let i = 0; i <= count; i += 1) {
          const t = tMin + (tMax - tMin) * i / count;
          const x = rawValue(paramFns.px(t));
          const y = rawValue(paramFns.py(t));
          const z = rawValue(paramFns.pz(t));
          if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
            curveSamples.push({ t: t, x: x, y: y, z: z });
            minX = Math.min(minX, x); maxX = Math.max(maxX, x);
            minY = Math.min(minY, y); maxY = Math.max(maxY, y);
            minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
          }
        }
        if (!curveSamples.length) {
          curveSamples.push({ t: 0, x: 0, y: 0, z: 0 });
          minX = maxX = minY = maxY = minZ = maxZ = 0;
        }
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
        const half = Math.max(0.5, (maxX - minX) / 2, (maxY - minY) / 2, (maxZ - minZ) / 2);
        bounds = { xMin: cx - half, xMax: cx + half, yMin: cy - half, yMax: cy + half, zMin: cz - half, zMax: cz + half };
        curveParam = params.t !== undefined ? Number(params.t) : tMin;
      } else if (config.kind === "vectorfield") {
        const box = config.box || {};
        const bx = {
          xMin: box.xMin !== undefined ? Number(box.xMin) : (config.xMin !== undefined ? Number(config.xMin) : -2),
          xMax: box.xMax !== undefined ? Number(box.xMax) : (config.xMax !== undefined ? Number(config.xMax) : 2),
          yMin: box.yMin !== undefined ? Number(box.yMin) : (config.yMin !== undefined ? Number(config.yMin) : -2),
          yMax: box.yMax !== undefined ? Number(box.yMax) : (config.yMax !== undefined ? Number(config.yMax) : 2),
          zMin: box.zMin !== undefined ? Number(box.zMin) : (config.zMin !== undefined ? Number(config.zMin) : -1.2),
          zMax: box.zMax !== undefined ? Number(box.zMax) : (config.zMax !== undefined ? Number(config.zMax) : 1.2)
        };
        const density = Math.max(2, Math.min(9, Math.round(config.density || 4)));
        const planeOnly = zRangeTiny(bx) || config.planeOnly === true;
        const nx = density, ny = density, nz = planeOnly ? 1 : Math.max(2, Math.min(4, Math.round(config.layers || 3)));
        let maxMag = 0;
        const samples = [];
        for (let k = 0; k < nz; k += 1) {
          const z = nz === 1 ? (bx.zMin + bx.zMax) / 2 : bx.zMin + (bx.zMax - bx.zMin) * (k + 0.5) / nz;
          for (let j = 0; j < ny; j += 1) {
            const y = bx.yMin + (bx.yMax - bx.yMin) * (j + 0.5) / ny;
            for (let i = 0; i < nx; i += 1) {
              const x = bx.xMin + (bx.xMax - bx.xMin) * (i + 0.5) / nx;
              const p = rawValue(paramFns.P(x, y, z));
              const q = rawValue(paramFns.Q(x, y, z));
              const r = rawValue(paramFns.R(x, y, z));
              if (!Number.isFinite(p) || !Number.isFinite(q) || !Number.isFinite(r)) continue;
              const magnitude = Math.sqrt(p * p + q * q + r * r);
              if (!Number.isFinite(magnitude)) continue;
              maxMag = Math.max(maxMag, magnitude);
              samples.push({ x: x, y: y, z: z, P: p, Q: q, R: r, magnitude: magnitude });
            }
          }
        }
        if (maxMag < 1e-9) maxMag = 1;
        const cell = Math.min((bx.xMax - bx.xMin) / nx, (bx.yMax - bx.yMin) / ny);
        vectorSamples = samples.map(function (item) {
          const norm = config.normalize === false ? 1 : (cell * 0.72 / maxMag);
          return Object.assign({}, item, { dx: item.P * norm, dy: item.Q * norm, dz: item.R * norm });
        });
        bounds = bx;
      }
      center = {
        x: (bounds.xMin + bounds.xMax) / 2,
        y: (bounds.yMin + bounds.yMax) / 2,
        z: (bounds.zMin + bounds.zMax) / 2
      };
      span = Math.max(bounds.xMax - bounds.xMin, bounds.yMax - bounds.yMin, bounds.zMax - bounds.zMin, 1e-6);
      hoverInfo = null;
      projectAll();
    }

    function zRangeTiny(box) {
      return Math.abs(box.zMax - box.zMin) < 1e-6;
    }

    function resize() {
      const rect = (stage || canvas).getBoundingClientRect();
      const cssWidth = Math.max(220, Math.round(rect.width));
      const cssHeight = Math.max(200, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = cssWidth;
      height = cssHeight;
      if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function viewScale() {
      return Math.min(width, height) * 0.58 / span * camera.zoom;
    }

    function projectRaw(x, y, z) {
      const dx = x - center.x;
      const dy = y - center.y;
      const dz = z - center.z;
      const cosY = Math.cos(camera.yaw);
      const sinY = Math.sin(camera.yaw);
      const cosP = Math.cos(camera.pitch);
      const sinP = Math.sin(camera.pitch);
      const rightX = -sinY;
      const rightY = cosY;
      const camX = cosY * cosP;
      const camY = sinY * cosP;
      const camZ = sinP;
      const upX = -cosY * sinP;
      const upY = -sinY * sinP;
      const upZ = cosP;
      const u = dx * rightX + dy * rightY;
      const v = dx * upX + dy * upY + dz * upZ;
      const depth = dx * camX + dy * camY + dz * camZ;
      const scale = viewScale();
      return {
        px: width / 2 + u * scale,
        py: height * 0.54 - v * scale,
        depth: depth,
        scale: scale
      };
    }

    function projectPoint(point) {
      return projectRaw(point.x, point.y, point.z);
    }

    function projectAll() {
      projectedPoints = gridPoints.map(function (row) {
        return row.map(function (point) {
          if (!Number.isFinite(point.z)) {
            return null;
          }
          const projected = projectPoint(point);
          return projected;
        });
      });
    }

    function heightColor(t, alpha, shade) {
      const value = M.clamp(Number.isFinite(t) ? t : 0.5, 0, 1);
      const stops = config.palette === 'indigo' ? INDIGO_STOPS : COLOR_STOPS;
      let low = stops[0];
      let high = stops[stops.length - 1];
      for (let i = 0; i < stops.length - 1; i += 1) {
        if (value >= stops[i].at && value <= stops[i + 1].at) {
          low = stops[i];
          high = stops[i + 1];
          break;
        }
      }
      const range = high.at - low.at || 1;
      const local = (value - low.at) / range;
      const brightness = shade === undefined ? 1 : shade;
      const rgb = [0, 1, 2].map(function (channel) {
        const mixed = low.rgb[channel] + (high.rgb[channel] - low.rgb[channel]) * local;
        return Math.round(M.clamp(mixed * brightness, 0, 255));
      });
      return "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + (alpha === undefined ? 1 : alpha) + ")";
    }

    function shadeFor(a, b, c, d) {
      if (!a || !b || !c) return 1;
      const ux = b.x - a.x, uy = b.y - a.y, uz = (b.z || 0) - (a.z || 0);
      const vx = c.x - a.x, vy = c.y - a.y, vz = (c.z || 0) - (a.z || 0);
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= length; ny /= length; nz /= length;
      const light = [-0.35, -0.55, 0.76];
      const dot = Math.abs(nx * light[0] + ny * light[1] + nz * light[2]);
      return 0.62 + 0.38 * dot;
    }

    function drawAxes() {
      if (!config.showAxes) return;
      const area = { left: 12, top: 12, right: width - 12, bottom: height - 16 };
      const x0 = bounds.xMin <= 0 && bounds.xMax >= 0 ? 0 : bounds.xMin;
      const y0 = bounds.yMin <= 0 && bounds.yMax >= 0 ? 0 : bounds.yMin;
      const z0 = bounds.zMin <= 0 && bounds.zMax >= 0 ? 0 : bounds.zMin;
      const axes = [
        { a: { x: bounds.xMin, y: y0, z: z0 }, b: { x: bounds.xMax, y: y0, z: z0 }, color: "rgba(31,26,61,0.36)", label: "x", labelPoint: { x: bounds.xMax, y: y0, z: z0 } },
        { a: { x: x0, y: bounds.yMin, z: z0 }, b: { x: x0, y: bounds.yMax, z: z0 }, color: "rgba(31,26,61,0.36)", label: "y", labelPoint: { x: x0, y: bounds.yMax, z: z0 } },
        { a: { x: x0, y: y0, z: bounds.zMin }, b: { x: x0, y: y0, z: bounds.zMax }, color: "rgba(31,26,61,0.30)", label: "z", labelPoint: { x: x0, y: y0, z: bounds.zMax } }
      ];
      ctx.save();
      if (config.showGrid) {
        const baseZ = bounds.zMin;
        ctx.strokeStyle = "rgba(31, 26, 61, 0.08)";
        ctx.lineWidth = 1;
        const steps = 5;
        for (let i = 0; i <= steps; i += 1) {
          const x = bounds.xMin + (bounds.xMax - bounds.xMin) * i / steps;
          const a = projectRaw(x, bounds.yMin, baseZ);
          const b = projectRaw(x, bounds.yMax, baseZ);
          ctx.beginPath();
          ctx.moveTo(a.px, a.py);
          ctx.lineTo(b.px, b.py);
          ctx.stroke();
          const y = bounds.yMin + (bounds.yMax - bounds.yMin) * i / steps;
          const c = projectRaw(bounds.xMin, y, baseZ);
          const d = projectRaw(bounds.xMax, y, baseZ);
          ctx.beginPath();
          ctx.moveTo(c.px, c.py);
          ctx.lineTo(d.px, d.py);
          ctx.stroke();
        }
      }
      axes.forEach(function (axis) {
        const pa = projectPoint(axis.a);
        const pb = projectPoint(axis.b);
        ctx.strokeStyle = axis.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pa.px, pa.py);
        ctx.lineTo(pb.px, pb.py);
        ctx.stroke();
        const lp = projectPoint(axis.labelPoint);
        ctx.font = "700 12px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.fillStyle = "#1F1A3D";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(axis.label, M.clamp(lp.px, area.left + 8, area.right - 8), M.clamp(lp.py - 9, area.top + 8, area.bottom - 8));
      });
      ctx.restore();
    }

    function quadListFromGrid() {
      const quads = [];
      if (!gridPoints.length) return quads;
      const rows = gridPoints.length;
      const cols = gridPoints[0].length;
      for (let j = 0; j < rows - 1; j += 1) {
        for (let i = 0; i < cols - 1; i += 1) {
          const a = gridPoints[j][i];
          const b = gridPoints[j][i + 1];
          const c = gridPoints[j + 1][i + 1];
          const d = gridPoints[j + 1][i];
          if (!Number.isFinite(a.z) || !Number.isFinite(b.z) || !Number.isFinite(c.z) || !Number.isFinite(d.z)) continue;
          const pa = projectedPoints[j][i];
          const pb = projectedPoints[j][i + 1];
          const pc = projectedPoints[j + 1][i + 1];
          const pd = projectedPoints[j + 1][i];
          if (!pa || !pb || !pc || !pd) continue;
          const zAvg = (a.z + b.z + c.z + d.z) / 4;
          quads.push({
            points: [pa, pb, pc, pd],
            depth: (pa.depth + pb.depth + pc.depth + pd.depth) / 4,
            z: zAvg,
            shade: shadeFor(a, b, c, d)
          });
        }
      }
      return quads;
    }

    function drawSurfaceQuads() {
      const quads = quadListFromGrid();
      quads.sort(function (a, b) { return a.depth - b.depth; });
      const zRange = Math.max(bounds.zMax - bounds.zMin, 1e-9);
      const edgeAlpha = config.kind === "revolution" ? 0.20 : 0.16;
      ctx.save();
      quads.forEach(function (quad) {
        const t = (quad.z - bounds.zMin) / zRange;
        ctx.beginPath();
        ctx.moveTo(quad.points[0].px, quad.points[0].py);
        ctx.lineTo(quad.points[1].px, quad.points[1].py);
        ctx.lineTo(quad.points[2].px, quad.points[2].py);
        ctx.lineTo(quad.points[3].px, quad.points[3].py);
        ctx.closePath();
        ctx.fillStyle = heightColor(t, config.opacity !== undefined ? Number(config.opacity) : 0.93, quad.shade);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, " + edgeAlpha + ")";
        ctx.lineWidth = 0.65;
        ctx.stroke();
      });
      ctx.restore();
    }

    function drawSpaceCurve() {
      if (!curveSamples.length) return;
      const projected = curveSamples.map(function (point) {
        return Object.assign({ px: 0, py: 0, depth: 0 }, projectPoint(point), { sample: point });
      });
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      projected.forEach(function (point, index) {
        if (index === 0) ctx.moveTo(point.px, point.py);
        else ctx.lineTo(point.px, point.py);
      });
      ctx.stroke();
      for (let i = 0; i < projected.length - 1; i += 1) {
        const a = projected[i];
        const b = projected[i + 1];
        const t = i / Math.max(1, projected.length - 1);
        ctx.strokeStyle = heightColor(0.15 + t * 0.75, 1, 1);
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
      const tMin = config.tMin !== undefined ? Number(config.tMin) : curveSamples[0].sample.t;
      const tMax = config.tMax !== undefined ? Number(config.tMax) : curveSamples[curveSamples.length - 1].sample.t;
      const tNow = M.clamp(curveParam, Math.min(tMin, tMax), Math.max(tMin, tMax));
      const xNow = rawValue(paramFns.px(tNow));
      const yNow = rawValue(paramFns.py(tNow));
      const zNow = rawValue(paramFns.pz(tNow));
      if ([xNow, yNow, zNow].every(Number.isFinite)) {
        const p = projectRaw(xNow, yNow, zNow);
        const h = Math.max(1e-4, Math.abs(tMax - tMin) * 1e-3);
        const vx = rawValue(paramFns.px(tNow + h)) - rawValue(paramFns.px(tNow - h));
        const vy = rawValue(paramFns.py(tNow + h)) - rawValue(paramFns.py(tNow - h));
        const vz = rawValue(paramFns.pz(tNow + h)) - rawValue(paramFns.pz(tNow - h));
        if ([vx, vy, vz].every(Number.isFinite)) {
          const vLen = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
          const arrowLen = span * 0.30;
          const tip = projectRaw(xNow + vx / vLen * arrowLen, yNow + vy / vLen * arrowLen, zNow + vz / vLen * arrowLen);
          ctx.strokeStyle = "#F97316";
          ctx.fillStyle = "#F97316";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(tip.px, tip.py);
          ctx.stroke();
          const angle = Math.atan2(tip.py - p.py, tip.px - p.px);
          ctx.beginPath();
          ctx.moveTo(tip.px, tip.py);
          ctx.lineTo(tip.px - 10 * Math.cos(angle - 0.4), tip.py - 10 * Math.sin(angle - 0.4));
          ctx.lineTo(tip.px - 10 * Math.cos(angle + 0.4), tip.py - 10 * Math.sin(angle + 0.4));
          ctx.closePath();
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.px, p.py, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#F97316";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.px, p.py, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = "#F97316";
        ctx.fill();
        ctx.font = "600 11px 'Be Vietnam Mono', 'JetBrains Mono', monospace";
        ctx.fillStyle = "#1F1A3D";
        ctx.textAlign = "left";
        ctx.fillText("t = " + M.format(tNow) + " · (" + M.format(xNow) + "; " + M.format(yNow) + "; " + M.format(zNow) + ")", M.clamp(p.px + 11, 12, width - 190), M.clamp(p.py - 10, 18, height - 18));
      }
      ctx.restore();
    }

    function drawVectorField() {
      if (!vectorSamples.length) return;
      let maxMag = 1;
      vectorSamples.forEach(function (item) { maxMag = Math.max(maxMag, item.magnitude); });
      const arrows = vectorSamples.map(function (item) {
        const base = projectPoint(item);
        const tip = projectRaw(item.x + item.dx, item.y + item.dy, item.z + item.dz);
        return { item: item, base: base, tip: tip, depth: base.depth };
      });
      arrows.sort(function (a, b) { return a.depth - b.depth; });
      ctx.save();
      arrows.forEach(function (arrow) {
        const t = arrow.item.magnitude / maxMag;
        const color = heightColor(0.1 + t * 0.8, 1, 1);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(arrow.base.px, arrow.base.py);
        ctx.lineTo(arrow.tip.px, arrow.tip.py);
        ctx.stroke();
        const angle = Math.atan2(arrow.tip.py - arrow.base.py, arrow.tip.px - arrow.base.px);
        const size = 7 + t * 3;
        ctx.beginPath();
        ctx.moveTo(arrow.tip.px, arrow.tip.py);
        ctx.lineTo(arrow.tip.px - size * Math.cos(angle - 0.42), arrow.tip.py - size * Math.sin(angle - 0.42));
        ctx.lineTo(arrow.tip.px - size * Math.cos(angle + 0.42), arrow.tip.py - size * Math.sin(angle + 0.42));
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    function drawHoverMarker() {
      if (!hoverInfo) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(hoverInfo.px, hoverInfo.py, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#F97316";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hoverInfo.px, hoverInfo.py, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#F97316";
      ctx.fill();
      ctx.restore();
    }

    function drawError() {
      ctx.save();
      ctx.fillStyle = "#B42318";
      ctx.font = "600 13px 'Be Vietnam Pro', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const text = "Không vẽ được hình 3D: " + compileError;
      const lines = [];
      let current = "";
      for (let i = 0; i < text.length; i += 1) {
        current += text.charAt(i);
        if (ctx.measureText(current).width > Math.max(160, width - 56)) {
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

    function defaultReadout() {
      if (compileError) {
        return "Không vẽ được hình 3D: " + compileError;
      }
      if (config.kind === "surface") {
        return "Mặt z = " + (config.expression || "") + " · kéo để xoay, cuộn để thu phóng · màu biểu diễn độ cao z.";
      }
      if (config.kind === "parametricSurface") {
        return "Mặt tham số r(u, v) · kéo để xoay, cuộn để thu phóng.";
      }
      if (config.kind === "revolution") {
        return "Mặt tròn xoay tạo bởi f(x) = " + (config.expression || "") + " quay quanh trục " + (config.axis || "Ox").toUpperCase().replace("X", "x") + ".";
      }
      if (config.kind === "spacecurve") {
        return "Đường cong không gian r(t) · kéo để xoay, nhấn Chạy để xem điểm chuyển động.";
      }
      if (config.kind === "vectorfield") {
        return "Trường vectơ F(x, y, z) · hướng mũi tên là hướng vectơ, độ dài và màu biểu diễn độ lớn.";
      }
      return "";
    }

    function drawSection() {
      const axis = config.sectionAxis;
      if (config.kind !== 'surface' || !['x', 'y'].includes(axis) || !Number.isFinite(config.sectionAt)) return;
      const fixed = config.sectionAt;
      const min = axis === 'x' ? bounds.yMin : bounds.xMin;
      const max = axis === 'x' ? bounds.yMax : bounds.xMax;
      if (axis === 'x' ? fixed < bounds.xMin || fixed > bounds.xMax : fixed < bounds.yMin || fixed > bounds.yMax) return;
      ctx.save();
      ctx.strokeStyle = config.sectionColor || '#FDBA74';
      ctx.lineWidth = 3;
      ctx.beginPath();
      let started = false;
      for (let step = 0; step <= 160; step++) {
        const variable = min + (max - min) * step / 160;
        const x = axis === 'x' ? fixed : variable;
        const y = axis === 'y' ? fixed : variable;
        const z = rawValue(paramFns.f(x, y));
        if (!Number.isFinite(z)) { started = false; continue; }
        const point = projectPoint({ x, y, z });
        if (started) ctx.lineTo(point.px, point.py);
        else ctx.moveTo(point.px, point.py);
        started = true;
      }
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      if (destroyed) return;
      resize();
      ctx.clearRect(0, 0, width, height);
      if (compileError) {
        drawError();
        setReadout("Không vẽ được hình 3D: " + compileError);
        return;
      }
      projectAll();
      if (config.kind === "surface" || config.kind === "parametricSurface" || config.kind === "revolution") {
        drawAxes();
        drawSurfaceQuads();
        drawSection();
        drawHoverMarker();
      } else if (config.kind === "spacecurve") {
        drawAxes();
        drawSpaceCurve();
      } else if (config.kind === "vectorfield") {
        drawAxes();
        drawVectorField();
      }
      setReadout(defaultReadout());
    }

    function setReadout(text) {
      if (readoutEl) {
        readoutEl.textContent = text;
      }
    }

    function scheduleDraw() {
      if (destroyed) return;
      window.requestAnimationFrame(function () {
        if (!destroyed) draw();
      });
    }

    function setParam(name, value) {
      params[name] = Number(value);
      Object.keys(sliderOutputs).forEach(function (key) {
        sliderOutputs[key].textContent = M.format(params[key], paramSpecs[key] && paramSpecs[key].digits !== undefined ? paramSpecs[key].digits : 2);
      });
      Object.keys(sliderInputs).forEach(function (key) {
        if (sliderInputs[key]) sliderInputs[key].value = params[key];
      });
      compileFunctions();
      scheduleDraw();
      if (typeof config.onParam === "function") {
        config.onParam(name, params[name]);
      }
    }

    function ensureControls() {
      if (controlsEl || destroyed || config.compact) {
        return;
      }
      const hasSliders = Array.isArray(config.sliders) && config.sliders.length > 0;
      if (!hasSliders && !config.animation) {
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
        name.textContent = slider.label || slider.name;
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
        sliderInputs[slider.name] = input;
        input.addEventListener("input", function () {
          setParam(slider.name, Number(input.value));
        });
        label.appendChild(head);
        label.appendChild(input);
        controlsEl.appendChild(label);
      });
      if (config.animation) {
        playButton = document.createElement("button");
        playButton.type = "button";
        playButton.className = "viz-play-btn";
        playButton.textContent = "▶ Chạy";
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

    function animateFrame(now) {
      if (!playing || destroyed) return;
      const anim = config.animation || {};
      const duration = anim.duration !== undefined ? Number(anim.duration) : 9000;
      if (!animationStart) animationStart = now;
      const raw = ((now - animationStart) % (duration * 1.35)) / duration;
      const phase = raw <= 1 ? raw : 1;
      const eased = phase < 0.5 ? 2 * phase * phase : 1 - Math.pow(-2 * phase + 2, 2) / 2;
      if (anim.type === "rotate" || (!anim.type && !anim.param)) {
        camera.yaw += 0.012;
      } else if ((anim.type === "param" || !anim.type) && anim.param) {
        const from = anim.from !== undefined ? Number(anim.from) : (paramSpecs[anim.param] ? paramSpecs[anim.param].min : 0);
        const to = anim.to !== undefined ? Number(anim.to) : (paramSpecs[anim.param] ? paramSpecs[anim.param].max : 1);
        params[anim.param] = from + (to - from) * eased;
        compileFunctions();
      } else if (anim.type === "trace") {
        if (config.kind === "spacecurve") {
          const tMin = config.tMin !== undefined ? Number(config.tMin) : 0;
          const tMax = config.tMax !== undefined ? Number(config.tMax) : Math.PI * 2;
          curveParam = tMin + (tMax - tMin) * eased;
        } else {
          camera.yaw += 0.012;
        }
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
      if (playButton) playButton.textContent = "⏸ Dừng";
      rafId = window.requestAnimationFrame(animateFrame);
    }

    function pause() {
      playing = false;
      if (playButton) playButton.textContent = "▶ Chạy";
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function togglePlay() {
      if (playing) pause();
      else play();
    }

    function eventPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return { px: event.clientX - rect.left, py: event.clientY - rect.top };
    }

    function nearestSurfacePoint(px, py) {
      let best = null;
      let bestDistance = 26 * 26;
      if (!projectedPoints.length || !gridPoints.length) return null;
      for (let j = 0; j < projectedPoints.length; j += 1) {
        for (let i = 0; i < projectedPoints[j].length; i += 1) {
          const projected = projectedPoints[j][i];
          if (!projected) continue;
          const dx = projected.px - px;
          const dy = projected.py - py;
          const distance = dx * dx + dy * dy;
          if (distance < bestDistance) {
            bestDistance = distance;
            best = { point: gridPoints[j][i], projected: projected, i: i, j: j };
          }
        }
      }
      return best;
    }

    function handlePointerDown(event) {
      if (!config.interactive) return;
      dragging = true;
      lastPointer = eventPoint(event);
      canvas.setPointerCapture && canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    }

    function handlePointerMove(event) {
      if (!config.interactive) return;
      const point = eventPoint(event);
      if (dragging && lastPointer) {
        const dx = point.px - lastPointer.px;
        const dy = point.py - lastPointer.py;
        camera.yaw -= dx * 0.008;
        camera.pitch = M.clamp(camera.pitch + dy * 0.006, -1.25, 1.35);
        lastPointer = point;
        hoverInfo = null;
        draw();
        return;
      }
      if (config.kind === "surface" || config.kind === "parametricSurface" || config.kind === "revolution") {
        const near = nearestSurfacePoint(point.px, point.py);
        if (near) {
          hoverInfo = near.projected;
          const p = near.point;
          const label = "x = " + M.format(p.x) + " · y = " + M.format(p.y) + " · z = " + M.format(p.z);
          setReadout(label + " · kéo để xoay, cuộn để thu phóng");
          if (typeof config.onHover === "function") {
            config.onHover({ x: p.x, y: p.y, z: p.z, label: label, px: point.px, py: point.py });
          }
          scheduleDraw();
        } else if (hoverInfo) {
          hoverInfo = null;
          setReadout(defaultReadout());
          scheduleDraw();
        }
      }
    }

    function handlePointerUp(event) {
      if (!dragging) return;
      dragging = false;
      lastPointer = null;
      canvas.style.cursor = config.interactive ? "grab" : "default";
      try {
        canvas.releasePointerCapture && canvas.releasePointerCapture(event.pointerId);
      } catch (error) {
        return;
      }
    }

    function handlePointerLeave() {
      hoverInfo = null;
      if (!dragging) {
        setReadout(defaultReadout());
        draw();
      }
    }

    function handleWheel(event) {
      if (!config.interactive) return;
      event.preventDefault();
      const factor = event.deltaY > 0 ? 0.9 : 1.1;
      camera.zoom = M.clamp(camera.zoom * factor, 0.35, 4.5);
      draw();
    }

    function resetView() {
      camera = Object.assign({}, initialCamera);
      scheduleDraw();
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

    compileFunctions();
    ensureControls();
    ensureReadout();
    bindEvents();
    canvas.style.cursor = config.interactive ? "grab" : "default";
    canvas.style.touchAction = "none";
    canvas.setAttribute("role", "img");
    if (!canvas.getAttribute("aria-label")) {
      canvas.setAttribute("aria-label", "Hình không gian ba chiều tương tác");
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
      if (controlsEl && controlsEl.parentNode) controlsEl.parentNode.removeChild(controlsEl);
      if (readoutEl && readoutEl.parentNode) readoutEl.parentNode.removeChild(readoutEl);
    }

    return {
      destroy: destroy,
      setParam: setParam,
      setExpression: function (expression) {
        config.expression = String(expression || "");
        compileFunctions();
        scheduleDraw();
      },
      play: play,
      pause: pause,
      togglePlay: togglePlay,
      isPlaying: function () { return playing; },
      redraw: scheduleDraw,
      resetView: resetView,
      getState: function () {
        return {
          kind: config.kind,
          params: Object.assign({}, params),
          camera: Object.assign({}, camera),
          bounds: Object.assign({}, bounds),
          error: compileError
        };
      },
      canvas: canvas
    };
  }

  function surfaceReady(expression) {
    return CLVizMath.compile(expression, ["x", "y"]).ok;
  }

  return { create: create, surfaceReady: surfaceReady };
})();
