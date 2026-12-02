/**
 * Reverie Studio - Declarative Interface Layer (DIL) Engine
 * Implements ChatGPT-compatible DIL visual components, reactive local state,
 * SVG chart rendering, Lucide icons, Mermaid diagrams, and structural layout.
 */

import * as lucide from "lucide";
import mermaid from "mermaid";

// Initialize Mermaid once with sleek monochromatic theme strictly matching Reverie Studio
try {
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    themeVariables: {
      darkMode: true,
      background: "#0c0c10",
      mainBkg: "#141419",
      nodeBorder: "#2a2a38",
      nodeTextColor: "#f0f0f5",
      primaryColor: "#141419",
      primaryTextColor: "#f0f0f5",
      primaryBorderColor: "#2a2a38",
      lineColor: "#666678",
      secondaryColor: "#111116",
      tertiaryColor: "#0a0a0d",
      edgeLabelBackground: "#141419",
      clusterBkg: "#0e0e13",
      clusterBorder: "#23232f",
      defaultLinkColor: "#666678",
      titleColor: "#f0f0f5",
      fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      fontSize: "13px"
    },
    securityLevel: "strict"
  });
} catch (e) {
  console.warn("[DIL/Mermaid] No se pudo inicializar Mermaid:", e);
}

// Allowed tags and attributes for DOMPurify
export const DIL_ALLOWED_TAGS = [
  // Layout and composition
  "div", "span", "hr", "p", "a", "img", "br",
  "table", "thead", "tbody", "tr", "th", "td",
  "ul", "ol", "li",
  // Interactive controls
  "input", "button", "label",
  // SVG Vector tags
  "svg", "g", "defs", "linearGradient", "radialGradient", "stop",
  "circle", "ellipse", "rect", "line", "polyline", "polygon", "path",
  "text", "tspan", "use", "marker", "clipPath", "mask"
];

export const DIL_ALLOWED_ATTRS = [
  "class", "id", "style", "title", "alt", "src", "href", "target", "rel",
  // Data binding and DIL metadata
  "data-chart", "data-query", "data-aspect-ratio", "data-dil-expr",
  "data-bind-state", "data-setter", "data-icon", "data-size", "data-rendered",
  // Interactive control attributes
  "type", "min", "max", "step", "value", "checked", "disabled", "name",
  // SVG geometry and styling attributes
  "viewBox", "xmlns", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2",
  "width", "height", "d", "fill", "stroke", "stroke-width", "strokeWidth",
  "stroke-dasharray", "strokeDasharray", "stroke-linecap", "strokeLinecap",
  "stroke-linejoin", "strokeLinejoin", "stroke-opacity", "strokeOpacity",
  "fill-opacity", "fillOpacity", "fill-rule", "fillRule",
  "offset", "stop-color", "stopColor", "stop-opacity", "stopOpacity",
  "text-anchor", "textAnchor", "font-size", "fontSize", "font-weight", "fontWeight",
  "transform", "gradientTransform", "gradientUnits", "clip-path", "clipPath",
  "aria-hidden", "role"
];

/**
 * Renders a Lucide icon as sanitized SVG string.
 */
export function renderLucideIcon(iconName = "", { size = 18, strokeWidth = 2, className = "dil-icon" } = {}) {
  if (!iconName || typeof iconName !== "string") return "";
  const cleanName = iconName.trim();
  const pascalName = cleanName
    .split(/[-_]/)
    .map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join("");

  const iconDef = lucide[pascalName] || lucide[cleanName];
  if (!iconDef || !Array.isArray(iconDef)) {
    return `<span class="${className} dil-icon-missing" title="${escapeHtml(cleanName)}">●</span>`;
  }

  const innerSvg = iconDef
    .map(([tag, attrs]) => {
      const attrStr = Object.entries(attrs)
        .map(([k, v]) => `${k}="${escapeHtml(String(v))}"`)
        .join(" ");
      return `<${tag} ${attrStr}></${tag}>`;
    })
    .join("");

  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${innerSvg}</svg>`;
}

const SAFE_MATH_PROPS = Object.freeze({
  E: Math.E, LN2: Math.LN2, LN10: Math.LN10, LOG2E: Math.LOG2E, LOG10E: Math.LOG10E,
  PI: Math.PI, SQRT1_2: Math.SQRT1_2, SQRT2: Math.SQRT2,
  abs: Math.abs, acos: Math.acos, acosh: Math.acosh, asin: Math.asin, asinh: Math.asinh,
  atan: Math.atan, atan2: Math.atan2, atanh: Math.atanh, cbrt: Math.cbrt, ceil: Math.ceil,
  cos: Math.cos, cosh: Math.cosh, exp: Math.exp, expm1: Math.expm1, floor: Math.floor,
  hypot: Math.hypot, log: Math.log, log10: Math.log10, log2: Math.log2, max: Math.max,
  min: Math.min, pow: Math.pow, round: Math.round, sign: Math.sign, sin: Math.sin,
  sinh: Math.sinh, sqrt: Math.sqrt, tan: Math.tan, tanh: Math.tanh, trunc: Math.trunc
});

const SAFE_GLOBAL_CALLS = Object.freeze({
  Number: (v) => Number(v),
  String: (v) => String(v),
  Boolean: (v) => Boolean(v),
  parseInt: (v, r) => Number.parseInt(v, r),
  parseFloat: (v) => Number.parseFloat(v),
  Math: SAFE_MATH_PROPS
});

const BLOCKED_PROP_KEYS = new Set(["constructor", "__proto__", "prototype", "__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__"]);

function tokenizeSafeExpr(input) {
  const tokens = [];
  let i = 0;
  const n = input.length;
  while (i < n) {
    const ch = input[i];
    if (/\s/.test(ch)) { i++; continue; }
    // Numbers (int, float, scientific)
    if (/\d/.test(ch) || (ch === "." && i + 1 < n && /\d/.test(input[i + 1]))) {
      const m = input.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) throw new Error("Invalid number");
      tokens.push({ type: "number", value: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    // Strings
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i++;
      let str = "";
      while (i < n && input[i] !== quote) {
        if (input[i] === "\\" && i + 1 < n) {
          i++;
          const esc = input[i];
          if (esc === "n") str += "\n";
          else if (esc === "t") str += "\t";
          else str += esc;
        } else {
          str += input[i];
        }
        i++;
      }
      if (i >= n) throw new Error("Unterminated string");
      i++;
      tokens.push({ type: "string", value: str });
      continue;
    }
    // Identifiers
    if (/[a-zA-Z_$]/.test(ch)) {
      const m = input.slice(i).match(/^[a-zA-Z_$][a-zA-Z0-9_$]*/);
      tokens.push({ type: "ident", value: m[0] });
      i += m[0].length;
      continue;
    }
    // Multi-char operators
    const three = input.slice(i, i + 3);
    if (three === "===" || three === "!==") {
      tokens.push({ type: "op", value: three });
      i += 3;
      continue;
    }
    const two = input.slice(i, i + 2);
    if (["**", "<=", ">=", "==", "!=", "&&", "||"].includes(two)) {
      tokens.push({ type: "op", value: two });
      i += 2;
      continue;
    }
    if ("+-*/%<>!?:().,".includes(ch)) {
      tokens.push({ type: ch === "(" || ch === ")" || ch === "," || ch === "." || ch === "?" || ch === ":" ? ch : "op", value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected token: ${ch}`);
  }
  tokens.push({ type: "eof", value: "" });
  return tokens;
}

function evalAstExpr(tokens, scope) {
  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  const matchOp = (...ops) => {
    const t = peek();
    if (t.type === "op" && ops.includes(t.value)) { pos++; return t.value; }
    return null;
  };
  const guardDepth = () => {
    if (++depth > 64) throw new Error("Expression too deep");
  };

  function parseTernary() {
    guardDepth();
    const cond = parseOr();
    if (peek().type === "?") {
      consume();
      const whenTrue = parseTernary();
      if (peek().type !== ":") throw new Error("Expected :");
      consume();
      const whenFalse = parseTernary();
      return cond ? whenTrue : whenFalse;
    }
    return cond;
  }

  function parseOr() {
    let left = parseAnd();
    while (matchOp("||")) {
      const right = parseAnd();
      left = left || right;
    }
    return left;
  }

  function parseAnd() {
    let left = parseEquality();
    while (matchOp("&&")) {
      const right = parseEquality();
      left = left && right;
    }
    return left;
  }

  function parseEquality() {
    let left = parseComparison();
    let op;
    while ((op = matchOp("===", "!==", "==", "!="))) {
      const right = parseComparison();
      if (op === "===") left = left === right;
      else if (op === "!==") left = left !== right;
      else if (op === "==") left = left == right;
      else left = left != right;
    }
    return left;
  }

  function parseComparison() {
    let left = parseAdditive();
    let op;
    while ((op = matchOp("<", "<=", ">", ">="))) {
      const right = parseAdditive();
      if (op === "<") left = left < right;
      else if (op === "<=") left = left <= right;
      else if (op === ">") left = left > right;
      else left = left >= right;
    }
    return left;
  }

  function parseAdditive() {
    let left = parseMultiplicative();
    let op;
    while ((op = matchOp("+", "-"))) {
      const right = parseMultiplicative();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMultiplicative() {
    let left = parseExponent();
    let op;
    while ((op = matchOp("*", "/", "%"))) {
      const right = parseExponent();
      if (op === "*") left = left * right;
      else if (op === "/") left = left / right;
      else left = left % right;
    }
    return left;
  }

  function parseExponent() {
    const base = parseUnary();
    if (matchOp("**")) {
      return Math.pow(base, parseExponent());
    }
    return base;
  }

  function parseUnary() {
    const op = matchOp("+", "-", "!");
    if (op === "+") return +parseUnary();
    if (op === "-") return -parseUnary();
    if (op === "!") return !parseUnary();
    return parsePostfix();
  }

  function callSafeMethod(target, methodName, args) {
    if (typeof target === "number") {
      if (methodName === "toFixed") {
        const digits = args.length ? Math.min(20, Math.max(0, Math.trunc(Number(args[0]) || 0))) : 0;
        return target.toFixed(digits);
      }
      if (methodName === "toPrecision") {
        if (!args.length) return target.toPrecision();
        const p = Math.min(21, Math.max(1, Math.trunc(Number(args[0]) || 1)));
        return target.toPrecision(p);
      }
      if (methodName === "toExponential") {
        return args.length ? target.toExponential(Math.min(20, Math.max(0, Math.trunc(Number(args[0]) || 0)))) : target.toExponential();
      }
      if (methodName === "toLocaleString") return target.toLocaleString("es-ES");
      if (methodName === "toString") return target.toString();
    }
    if (typeof target === "string") {
      if (methodName === "trim") return target.trim();
      if (methodName === "toUpperCase") return target.toUpperCase();
      if (methodName === "toLowerCase") return target.toLowerCase();
      if (methodName === "slice") return target.slice(args[0], args[1]);
      if (methodName === "toString") return target;
    }
    throw new Error(`Unsupported method: ${methodName}`);
  }

  function parsePostfix() {
    let val = parsePrimary();
    let parentObj = null;
    let memberKey = null;

    while (true) {
      if (peek().type === ".") {
        consume();
        const propTok = consume();
        if (propTok.type !== "ident" || BLOCKED_PROP_KEYS.has(propTok.value)) {
          throw new Error("Blocked property");
        }
        parentObj = val;
        memberKey = propTok.value;
        if (val === null || val === undefined) {
          throw new Error("Null member access");
        }
        if (typeof val === "object" && Object.prototype.hasOwnProperty.call(val, memberKey)) {
          val = val[memberKey];
        } else if (typeof val === "string" && memberKey === "length") {
          val = val.length;
        } else if ((typeof val === "number" || typeof val === "string") && peek().type === "(") {
          // Bound safe method on primitive, resolved at call below
          val = null;
        } else {
          throw new Error("Disallowed property access");
        }
        continue;
      }
      if (peek().type === "(") {
        consume();
        const args = [];
        if (peek().type !== ")") {
          while (true) {
            args.push(parseTernary());
            if (peek().type === ",") { consume(); continue; }
            break;
          }
        }
        if (peek().type !== ")") throw new Error("Expected )");
        consume();

        if (memberKey !== null && (typeof parentObj === "number" || typeof parentObj === "string")) {
          val = callSafeMethod(parentObj, memberKey, args);
        } else if (typeof val === "function" && (parentObj === SAFE_MATH_PROPS || Object.values(SAFE_GLOBAL_CALLS).includes(val))) {
          val = val.apply(parentObj, args);
        } else {
          throw new Error("Disallowed call");
        }
        parentObj = null;
        memberKey = null;
        continue;
      }
      break;
    }
    return val;
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === "number" || t.type === "string") { consume(); return t.value; }
    if (t.type === "ident") {
      consume();
      if (t.value === "true") return true;
      if (t.value === "false") return false;
      if (t.value === "null") return null;
      if (t.value === "undefined") return undefined;
      if (BLOCKED_PROP_KEYS.has(t.value)) throw new Error("Blocked identifier");
      if (scope && Object.prototype.hasOwnProperty.call(scope, t.value)) return scope[t.value];
      if (Object.prototype.hasOwnProperty.call(SAFE_GLOBAL_CALLS, t.value)) return SAFE_GLOBAL_CALLS[t.value];
      throw new Error(`Unknown identifier: ${t.value}`);
    }
    if (t.type === "(") {
      consume();
      const expr = parseTernary();
      if (peek().type !== ")") throw new Error("Expected )");
      consume();
      return expr;
    }
    throw new Error("Invalid expression");
  }

  const res = parseTernary();
  if (peek().type !== "eof") throw new Error("Trailing tokens");
  return res;
}

/**
 * Safely evaluates mathematical and string expressions without eval/Function or access to global/DOM APIs.
 * Returns raw typed value (e.g. Number, Boolean, String).
 */
export function evaluateSafeRaw(expr = "", scope = {}) {
  if (!expr || typeof expr !== "string") return undefined;
  const trimmed = expr.trim();
  if (!trimmed || trimmed.length > 512) return undefined;

  try {
    const tokens = tokenizeSafeExpr(trimmed);
    const result = evalAstExpr(tokens, scope && typeof scope === "object" ? scope : {});
    if (typeof result === "number" && !Number.isInteger(result) && Number.isFinite(result)) {
      return Number(result.toFixed(8));
    }
    return result;
  } catch {
    return undefined;
  }
}

/**
 * Safely evaluates expression and formats for DOM display.
 */
export function evaluateSafeExpression(expr = "", scope = {}) {
  const result = evaluateSafeRaw(expr, scope);
  if (result === undefined || result === null) return "";
  return typeof result === "number" && !Number.isInteger(result)
    ? Number(result.toFixed(4)).toString()
    : String(result);
}

/**
 * Escapes HTML characters.
 */
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Renders an SVG chart from a declarative Chart specification.
 * Supports "line", "bar", "scatter", "area", and "pie".
 */
export function renderChartSVG(spec = {}) {
  const chartType = String(spec.chartType || "line").toLowerCase();
  const title = spec.meta?.title || "";
  const description = spec.meta?.description || "";
  const xKey = spec.xKey || "x";

  const defaultColors = ["#F0F0F5", "#A0A0B0", "#707080", "#4A4A58", "#D6D6E2", "#8A8A9A"];
  const data = Array.isArray(spec.data) ? spec.data : [];

  // Robust Series Resolution & Key Normalization
  let rawSeries = Array.isArray(spec.series) && spec.series.length > 0 ? spec.series : [];
  if (rawSeries.length === 0 && data.length > 0) {
    const sample = data[0];
    const detected = Object.keys(sample).filter(k => k !== xKey && !isNaN(Number(sample[k])));
    rawSeries = detected.map((k, i) => ({ dataKey: k, label: k, color: defaultColors[i % defaultColors.length] }));
  }
  const series = (rawSeries.length > 0 ? rawSeries : [{ dataKey: "y", label: "Valor", color: defaultColors[0] }]).map((s, idx) => {
    if (typeof s === "string") return { dataKey: s, label: s, color: defaultColors[idx % defaultColors.length] };
    const key = s.dataKey || s.key || s.yKey || s.valueKey || s.field || s.id || "y";
    return { ...s, dataKey: key, label: s.label || s.title || key, color: defaultColors[idx % defaultColors.length] };
  });

  const width = 620;
  const height = 280;
  const padLeft = 55;
  const padRight = 25;
  const padTop = title || description ? 45 : 25;
  const padBottom = 40;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  // Header SVG if title or description exists
  let headerSvg = "";
  if (title) {
    headerSvg += `<text x="${padLeft}" y="22" fill="#F0F0F5" font-size="13" font-weight="600">${escapeHtml(title)}</text>`;
  }
  if (description) {
    headerSvg += `<text x="${padLeft}" y="36" fill="#888896" font-size="10.5">${escapeHtml(description)}</text>`;
  }

  // Handle Pie Chart separately
  if (chartType === "pie") {
    return renderPieChartSVG({ title, description, series, data, width, height });
  }

  if (data.length === 0) {
    return `
      <div class="dil-chart-wrapper">
        <svg viewBox="0 0 ${width} ${height}" class="dil-chart-svg">
          ${headerSvg}
          <text x="${width / 2}" y="${height / 2}" fill="#525260" font-size="12" text-anchor="middle">Sin datos para graficar</text>
        </svg>
      </div>
    `;
  }

  // Determine Y range
  let yMin = Number.isFinite(spec.yAxisMin) ? Number(spec.yAxisMin) : Infinity;
  let yMax = Number.isFinite(spec.yAxisMax) ? Number(spec.yAxisMax) : -Infinity;

  for (const row of data) {
    for (const s of series) {
      const val = Number(row[s.dataKey]);
      if (Number.isFinite(val)) {
        if (!Number.isFinite(spec.yAxisMin)) yMin = Math.min(yMin, val);
        if (!Number.isFinite(spec.yAxisMax)) yMax = Math.max(yMax, val);
      }
    }
  }

  if (!Number.isFinite(yMin) || yMin === Infinity) yMin = 0;
  if (!Number.isFinite(yMax) || yMax === -Infinity) yMax = 1;
  if (chartType === "bar" && yMin > 0) yMin = 0;
  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }


  // Y Scale & X Scale functions
  const getY = (val) => padTop + plotHeight - ((val - yMin) / (yMax - yMin)) * plotHeight;
  const getX = (idx) => padLeft + (idx / Math.max(1, data.length - 1)) * plotWidth;

  // Gridlines and Y ticks
  let gridSvg = "";
  const ySteps = 4;
  for (let i = 0; i <= ySteps; i++) {
    const fraction = i / ySteps;
    const yVal = yMin + fraction * (yMax - yMin);
    const yPos = padTop + plotHeight - fraction * plotHeight;
    gridSvg += `
      <line x1="${padLeft}" y1="${yPos}" x2="${width - padRight}" y2="${yPos}" stroke="#1E1E28" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${padLeft - 8}" y="${yPos + 3.5}" fill="#707082" font-size="9.5" text-anchor="end">${Number(yVal.toFixed(2))}</text>
    `;
  }

  // X ticks and labels
  let xTicksSvg = "";
  const xStep = Math.max(1, Math.floor(data.length / 6));
  for (let i = 0; i < data.length; i += xStep) {
    const xPos = getX(i);
    const label = String(data[i][xKey] ?? i);
    xTicksSvg += `
      <line x1="${xPos}" y1="${padTop + plotHeight}" x2="${xPos}" y2="${padTop + plotHeight + 5}" stroke="#2A2A38" stroke-width="1"/>
      <text x="${xPos}" y="${padTop + plotHeight + 17}" fill="#888896" font-size="9.5" text-anchor="middle">${escapeHtml(label)}</text>
    `;
  }

  // Series drawings
  let seriesSvg = "";
  let defsSvg = "";

  series.forEach((s, sIdx) => {
    const color = defaultColors[sIdx % defaultColors.length];
    const gradId = `dil-grad-${sIdx}-${Math.random().toString(36).substring(2, 7)}`;

    defsSvg += `
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0.0"/>
      </linearGradient>
    `;

    if (chartType === "bar") {
      const totalSeries = series.length;
      const slotWidth = plotWidth / data.length;
      const barWidth = Math.max(4, (slotWidth * 0.7) / totalSeries);
      const groupOffset = (slotWidth - barWidth * totalSeries) / 2;

      data.forEach((row, rIdx) => {
        const val = Number(row[s.dataKey]) || 0;
        const bY = getY(Math.max(0, val));
        const zeroY = getY(0);
        let bHeight = Math.abs(zeroY - bY);
        if (val > 0 && bHeight < 4) bHeight = 4;
        const bX = padLeft + rIdx * slotWidth + groupOffset + sIdx * barWidth;
        const actualY = bY > zeroY ? zeroY : (zeroY - bHeight);

        seriesSvg += `
          <rect x="${bX}" y="${actualY}" width="${barWidth}" height="${bHeight}" fill="${color}" rx="2" opacity="0.88">
            <title>${escapeHtml(s.label || s.dataKey)}: ${val}</title>
          </rect>
        `;
      });
    } else {
      // Line, Scatter, Area
      let pathD = "";
      let areaD = "";
      let pointsSvg = "";

      data.forEach((row, rIdx) => {
        const val = Number(row[s.dataKey]);
        if (!Number.isFinite(val)) return;
        const xPos = getX(rIdx);
        const yPos = getY(val);

        if (!pathD) {
          pathD = `M ${xPos} ${yPos}`;
          areaD = `M ${xPos} ${padTop + plotHeight} L ${xPos} ${yPos}`;
        } else {
          pathD += ` L ${xPos} ${yPos}`;
          areaD += ` L ${xPos} ${yPos}`;
        }

        pointsSvg += `
          <circle cx="${xPos}" cy="${yPos}" r="3.5" fill="#0A0A0E" stroke="${color}" stroke-width="2">
            <title>${escapeHtml(String(row[xKey] ?? ""))}: ${val}</title>
          </circle>
        `;
      });

      if (chartType === "area" || chartType === "line") {
        if (chartType === "area" && areaD) {
          const lastX = getX(data.length - 1);
          areaD += ` L ${lastX} ${padTop + plotHeight} Z`;
          seriesSvg += `<path d="${areaD}" fill="url(#${gradId})"/>`;
        }
        seriesSvg += `<path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      }

      seriesSvg += pointsSvg;
    }
  });

  // Legend at bottom
  let legendSvg = "";
  if (series.length > 1) {
    let legX = padLeft;
    series.forEach((s, idx) => {
      const color = defaultColors[idx % defaultColors.length];
      const label = s.label || s.dataKey;
      legendSvg += `
        <circle cx="${legX + 5}" cy="${height - 8}" r="4" fill="${color}"/>
        <text x="${legX + 13}" y="${height - 5}" fill="#94A3B8" font-size="10">${escapeHtml(label)}</text>
      `;
      legX += label.length * 6.5 + 30;
    });
  }

  return `
    <div class="dil-chart-wrapper">
      <svg viewBox="0 0 ${width} ${height}" class="dil-chart-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>${defsSvg}</defs>
        ${headerSvg}
        ${gridSvg}
        ${xTicksSvg}
        ${seriesSvg}
        ${legendSvg}
      </svg>
    </div>
  `;
}

function renderPieChartSVG({ title, description, series, data, width, height }) {
  const cx = width / 2;
  const cy = height / 2 + 10;
  const r = Math.min(plotHeight(height), width) * 0.35;
  const defaultColors = ["#F0F0F5", "#A0A0B0", "#707080", "#4A4A58", "#D6D6E2", "#8A8A9A"];

  function plotHeight(h) { return h - 60; }

  const total = data.reduce((acc, row) => acc + (Number(row.value ?? row[series[0]?.dataKey] ?? 0) || 0), 0);
  let currentAngle = -Math.PI / 2;
  let slicesSvg = "";
  let legendSvg = "";
  let legX = 30;

  data.forEach((row, idx) => {
    const val = Number(row.value ?? row[series[0]?.dataKey] ?? 0) || 0;
    if (val <= 0 || total <= 0) return;
    const sliceAngle = (val / total) * 2 * Math.PI;
    const endAngle = currentAngle + sliceAngle;
    const color = defaultColors[idx % defaultColors.length];

    const x1 = cx + r * Math.cos(currentAngle);
    const y1 = cy + r * Math.sin(currentAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = sliceAngle > Math.PI ? 1 : 0;

    const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    slicesSvg += `
      <path d="${pathData}" fill="${color}" opacity="0.9" stroke="#0A0A0D" stroke-width="1.5">
        <title>${escapeHtml(String(row.label || row.name || idx))}: ${val} (${((val / total) * 100).toFixed(1)}%)</title>
      </path>
    `;

    const labelText = `${escapeHtml(String(row.label || row.name || idx))} (${((val / total) * 100).toFixed(0)}%)`;
    legendSvg += `
      <circle cx="${legX}" cy="${height - 10}" r="3.5" fill="${color}"/>
      <text x="${legX + 8}" y="${height - 7}" fill="#888896" font-size="9.5">${labelText}</text>
    `;
    legX += labelText.length * 6 + 24;
    currentAngle = endAngle;
  });

  return `
    <div class="dil-chart-wrapper">
      <svg viewBox="0 0 ${width} ${height}" class="dil-chart-svg" xmlns="http://www.w3.org/2000/svg">
        ${title ? `<text x="25" y="24" fill="#F0F0F5" font-size="13" font-weight="600">${escapeHtml(title)}</text>` : ""}
        ${slicesSvg}
        ${legendSvg}
      </svg>
    </div>
  `;
}

/**
 * Preprocesses DIL tags and reactive expressions in raw model output before Markdown parsing.
 */
export function preprocessDIL(rawText = "") {
  if (!rawText || typeof rawText !== "string") return { text: "", states: [], derivations: [] };

  const states = [];
  const derivations = [];

  let text = rawText;

  // 0. Protect code blocks, inline code, and <svg>...</svg> from DIL tag collisions
  const protectedCodeBlocks = [];
  let codeProtIdx = 0;

  // Convert Mermaid components before protecting fenced code blocks
  text = text.replace(/<CodeBlock\s+language=["']mermaid["'][^>]*>([\s\S]*?)<\/CodeBlock>/gi, (_, code) => {
    return `\n\`\`\`mermaid\n${code.trim()}\n\`\`\`\n`;
  });

  // Protect multi-line fenced code blocks ``` ... ```
  text = text.replace(/(```[\s\S]*?```)/g, (match) => {
    const key = `XXDILCODEBLOCK${codeProtIdx++}END`;
    protectedCodeBlocks.push({ key, content: match });
    return key;
  });

  // Protect inline code spans ` ... `
  text = text.replace(/(`[^`\n]+`)/g, (match) => {
    const key = `XXDILCODEINLINE${codeProtIdx++}END`;
    protectedCodeBlocks.push({ key, content: match });
    return key;
  });

  // Protect inline <svg>...</svg> blocks from DIL tag collisions
  text = text.replace(/<svg\b[\s\S]*?<\/svg>/gi, (match) => {
    const key = `XXDILSVG${codeProtIdx++}END`;
    protectedCodeBlocks.push({ key, content: match });
    return key;
  });

  // Normalize indentation: remove all leading spaces on lines starting with tags
  // to prevent Marked from treating indented components as indented code blocks
  text = text.replace(/^[ \t]+(?=<)/gm, "");

  // Clean mathematical delimiters wrapping DIL state expressions:
  // e.g. \({radius.toFixed(2)}\) or ${radius.toFixed(2)}$ or ${radius.toFixed(2)}
  text = text.replace(/\\\((\s*\{[a-zA-Z0-9_$.()]+\}\s*)\\\)/g, "$1");
  text = text.replace(/\$(\s*\{[a-zA-Z0-9_$.()]+\}\s*)\$/g, "$1");
  text = text.replace(/\$\{(\s*[a-zA-Z0-9_$.()]+\s*)\}/g, "{$1}");

  // 1. Extract reactive useState declarations:
  // {@body const [mass, setMass] = DIL.useState(10)}
  const stateRegex = /\{\s*@body\s+const\s+\[([a-zA-Z0-9_$]+)\s*,\s*([a-zA-Z0-9_$]+)\]\s*=\s*(?:DIL\.|React\.)?useState\(([^)]+)\)\s*\}\s*\)?\}?/g;
  text = text.replace(stateRegex, (_, name, setter, initialRaw) => {
    const trimmedInit = initialRaw.trim();
    const numInit = Number(trimmedInit);
    const initial = Number.isFinite(numInit) ? numInit : trimmedInit.replace(/^["']|["']$/g, "");
    states.push({ name, setter, initial });
    return "";
  });

  // 2. Extract reactive derivations:
  // {@body const radiusKm = mass * 2.953}
  const derivRegex = /\{\s*@body\s+const\s+([a-zA-Z0-9_$]+)\s*=\s*([^}]+)\}\s*\)?\}?/g;
  text = text.replace(derivRegex, (_, name, exprRaw) => {
    if (!exprRaw.includes("useState")) {
      derivations.push({ name, expr: exprRaw.trim() });
    }
    return "";
  });

  // Clean stray isolated brackets/parentheses left over by model state blocks (e.g. \n)}\n or \n)\n)
  text = text.replace(/^\s*[\)\}]+\s*$/gm, "");

  // 3. Preprocess Mermaid code blocks:
  // <CodeBlock language="mermaid" editable> ... </CodeBlock> -> ```mermaid ... ```
  text = text.replace(/<CodeBlock\s+language=["']mermaid["'][^>]*>([\s\S]*?)<\/CodeBlock>/gi, (_, code) => {
    return `\n\`\`\`mermaid\n${code.trim()}\n\`\`\`\n`;
  });

  // 4. Preprocess <Chart content={{...}} />
  text = text.replace(/<Chart\s+content=\{\{([\s\S]*?)\}\}\s*\/>/gi, (_, jsonInner) => {
    try {
      const jsonStr = `{${jsonInner}}`;
      const spec = JSON.parse(jsonStr);
      return `\n<div class="dil-chart-mount" data-chart="${escapeHtml(JSON.stringify(spec))}"></div>\n`;
    } catch {
      // Loose JSON parser attempt
      try {
        const cleaned = jsonInner
          .replace(/([{,]\s*)([a-zA-Z0-9_$]+)\s*:/g, '$1"$2":')
          .replace(/'/g, '"');
        const spec = JSON.parse(`{${cleaned}}`);
        return `\n<div class="dil-chart-mount" data-chart="${escapeHtml(JSON.stringify(spec))}"></div>\n`;
      } catch {
        return `<div class="dil-chart-mount" data-chart="{}"></div>`;
      }
    }
  });

  // 5. Preprocess <slider ... />
  // <slider min={1} max={100} step={1} value={mass} onChange={setMass} />
  text = text.replace(/<slider\s+([^>]*)\/>/gi, (_, attrsStr) => {
    const minM = attrsStr.match(/min=\{?([0-9.]+)\}?/i);
    const maxM = attrsStr.match(/max=\{?([0-9.]+)\}?/i);
    const stepM = attrsStr.match(/step=\{?([0-9.]+)\}?/i);
    const valM = attrsStr.match(/value=\{?([a-zA-Z0-9_$.]+)\}?/i);
    const onChangeM = attrsStr.match(/onChange=\{?([a-zA-Z0-9_$]+)\}?/i);

    const min = minM ? minM[1] : "0";
    const max = maxM ? maxM[1] : "100";
    const step = stepM ? stepM[1] : "1";
    const bindState = valM ? valM[1] : (states[0]?.name || "value");
    const setter = onChangeM ? onChangeM[1] : (states[0]?.setter || "setValue");

    if (!states.some(s => s.name === bindState)) {
      states.push({ name: bindState, setter, initial: Number(min) || 0 });
    }

    return `\n<div class="dil-slider-control" data-bind-state="${bindState}" data-setter="${setter}">
      <input type="range" class="dil-slider" min="${min}" max="${max}" step="${step}" value="${min}" data-bind-state="${bindState}" data-setter="${setter}">
      <span class="dil-slider-bubble" data-dil-expr="${bindState}"></span>
    </div>\n`;
  });

  // 6. Preprocess <icon name="..." size="..."/>
  text = text.replace(/<icon\s+name=["']([^"']+)["'](?:\s+size=["']([^"']+)["'])?[^>]*\/>/gi, (_, iconName, size) => {
    let px = 18;
    if (size === "sm") px = 14;
    else if (size === "lg") px = 22;
    else if (size === "xl") px = 28;
    else if (size === "2xl") px = 34;
    return renderLucideIcon(iconName, { size: px });
  });

  // 7. Preprocess <badge color="..."> ... </badge>
  text = text.replace(/<badge(?:\s+color=["']([^"']+)["'])?[^>]*>([\s\S]*?)<\/badge>/gi, (_, color, content) => {
    const colClass = color ? `dil-badge-${color}` : "dil-badge-subtle";
    return `<span class="dil-badge ${colClass}">${content.trim()}</span>`;
  });

  // 8. Preprocess Layout tags: <box>, <card>, <row>, <col>, <grid>, <grid-item>
  text = text.replace(/<box\b([^>]*)>/gi, (_, attrs) => {
    const border = /\bborder\b/i.test(attrs) ? "dil-border" : "";
    const radiusM = attrs.match(/radius=["']?([a-z0-9]+)["']?/i);
    const padM = attrs.match(/padding=\{?([0-9]+)\}?/i);
    const gapM = attrs.match(/gap=\{?([0-9]+)\}?/i);
    const radiusClass = radiusM ? `dil-radius-${radiusM[1]}` : "dil-radius-md";
    const padClass = padM ? `dil-p-${padM[1]}` : "dil-p-3";
    const gapClass = gapM ? `dil-gap-${gapM[1]}` : "";
    return `\n<div class="dil-box ${border} ${radiusClass} ${padClass} ${gapClass}">\n`;
  });
  text = text.replace(/<\/box>/gi, "\n</div>\n");

  text = text.replace(/<card\b([^>]*)>/gi, '\n<div class="dil-card">\n');
  text = text.replace(/<\/card>/gi, "\n</div>\n");

  text = text.replace(/<row\b([^>]*)>/gi, (_, attrs) => {
    const justifyM = attrs.match(/justify=["']?([a-z-]+)["']?/i);
    const alignM = attrs.match(/align=["']?([a-z-]+)["']?/i);
    const gapM = attrs.match(/gap=\{?([0-9]+)\}?/i);
    const justify = justifyM ? `dil-justify-${justifyM[1]}` : "";
    const align = alignM ? `dil-align-${alignM[1]}` : "";
    const gap = gapM ? `dil-gap-${gapM[1]}` : "";
    return `\n<div class="dil-row ${justify} ${align} ${gap}">\n`;
  });
  text = text.replace(/<\/row>/gi, "\n</div>\n");

  text = text.replace(/<col\b([^>]*)>/gi, (_, attrs) => {
    const gapM = attrs.match(/gap=\{?([0-9]+)\}?/i);
    const gap = gapM ? `dil-gap-${gapM[1]}` : "";
    return `\n<div class="dil-col ${gap}">\n`;
  });
  text = text.replace(/<\/col>/gi, "\n</div>\n");

  text = text.replace(/<grid(?=[\s>])([^>]*)>/gi, (_, attrs) => {
    const colsM = attrs.match(/columns=\{?([0-9]+)\}?/i);
    const gapM = attrs.match(/gap=\{?([0-9]+)\}?/i);
    const cols = colsM ? colsM[1] : "2";
    const gap = gapM ? `${Number(gapM[1]) * 4}px` : "12px";
    return `\n<div class="dil-grid" style="--dil-cols: ${cols}; --dil-gap: ${gap};">\n`;
  });
  text = text.replace(/<\/grid>/gi, "\n</div>\n");

  text = text.replace(/<grid-item>/gi, '\n<div class="dil-grid-item">\n');
  text = text.replace(/<\/grid-item>/gi, "\n</div>\n");

  // 9. Preprocess Micro components: <divider>, <spacer>, <title>, <caption>, <text>
  text = text.replace(/<divider(?:\s+color=["']([^"']+)["'])?[^>]*\/>/gi, (_, color) => {
    return `<hr class="dil-divider dil-divider-${color || "subtle"}"/>`;
  });

  text = text.replace(/<spacer(?:\s+size=["']([^"']+)["'])?[^>]*\/>/gi, (_, size) => {
    return `<div class="dil-spacer dil-spacer-${size || "md"}"></div>`;
  });

  text = text.replace(/<title(?:\s+size=["']([^"']+)["'])?[^>]*>([\s\S]*?)<\/title>/gi, (_, size, content) => {
    return `<div class="dil-title dil-title-${size || "md"}">${content.trim()}</div>`;
  });

  text = text.replace(/<caption>([\s\S]*?)<\/caption>/gi, (_, content) => {
    return `<div class="dil-caption">${content.trim()}</div>`;
  });

  text = text.replace(/<text(?:\s+weight=["']([^"']+)["'])?(?:\s+color=["']([^"']+)["'])?[^>]*>([\s\S]*?)<\/text>/gi, (_, weight, color, content) => {
    const wClass = weight ? `dil-weight-${weight}` : "";
    const cClass = color ? `dil-color-${color}` : "";
    return `<span class="dil-text ${wClass} ${cClass}">${content.trim()}</span>`;
  });

  // 10. Preprocess Connected Lists: <list connector="solid" marker="number">
  text = text.replace(/<list(?=[\s>])([^>]*)>/gi, (_, attrs) => {
    const connM = attrs.match(/connector=["']?([a-z]+)["']?/i);
    const markerM = attrs.match(/marker=["']?([a-z]+)["']?/i);
    const conn = connM ? `dil-list-connector-${connM[1]}` : "dil-list-connector-solid";
    const marker = markerM ? `dil-list-marker-${markerM[1]}` : "dil-list-marker-number";
    return `\n<div class="dil-list ${conn} ${marker}">\n`;
  });
  text = text.replace(/<\/list>/gi, "\n</div>\n");

  text = text.replace(/<list-item>/gi, '\n<div class="dil-list-item">\n');
  text = text.replace(/<\/list-item>/gi, "\n</div>\n");

  // 11. Preprocess Structured Tables: <table-section header>, <table-row>, <table-cell>
  text = text.replace(/<table-section\s+header>/gi, "<thead>");
  text = text.replace(/<\/table-section>/gi, "</thead>");
  text = text.replace(/<table-row>/gi, "<tr>");
  text = text.replace(/<\/table-row>/gi, "</tr>");
  text = text.replace(/<table-cell\b([^>]*)>([\s\S]*?)<\/table-cell>/gi, (_, rawAttrs, content) => {
    const allowedAttrs = [];
    const colspanM = rawAttrs.match(/\bcolspan\s*=\s*["']?(\d{1,3})["']?/i);
    const rowspanM = rawAttrs.match(/\browspan\s*=\s*["']?(\d{1,3})["']?/i);
    const alignM = rawAttrs.match(/\balign\s*=\s*["'](left|center|right|justify)["']/i);
    if (colspanM) allowedAttrs.push(`colspan="${colspanM[1]}"`);
    if (rowspanM) allowedAttrs.push(`rowspan="${rowspanM[1]}"`);
    if (alignM) allowedAttrs.push(`align="${alignM[1]}"`);
    return `<td${allowedAttrs.length ? ` ${allowedAttrs.join(" ")}` : ""}>${content}</td>`;
  });

  // 12. Preprocess <AsyncImage query="..." /> and <AsyncImageGroup ... />
  text = text.replace(/<AsyncImage\s+([^>]*)\/>/gi, (_, attrs) => {
    const qM = attrs.match(/query=["']([^"']+)["']/i);
    const arM = attrs.match(/aspectRatio=["']([^"']+)["']/i);
    const query = qM ? qM[1] : "Imagen de referencia";
    const rawAspect = arM ? arM[1].trim() : "16:9";
    const safeAspect = /^\d{1,3}(?::|\/)\d{1,3}$/.test(rawAspect) ? rawAspect : "16:9";
    return `\n<div class="dil-async-image-card" data-query="${escapeHtml(query)}" data-aspect-ratio="${safeAspect}">
      <div class="dil-async-image-header">
        <span class="dil-async-badge">REFERENCIA VISUAL</span>
        <span class="dil-async-query">${escapeHtml(query)}</span>
      </div>
      <div class="dil-async-placeholder" style="aspect-ratio: ${safeAspect.replace(":", "/")};">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
        <span>${escapeHtml(query)}</span>
      </div>
    </div>\n`;
  });

  // 13. Dynamic text binding expressions: e.g. {mass} or {radiusKm.toFixed(1)}
  // Only match inside text outside HTML tags and math blocks
  if (states.length > 0 || derivations.length > 0) {
    const allVarNames = [...states.map(s => s.name), ...derivations.map(d => d.name)];
    const varPattern = new RegExp(`\\{([a-zA-Z0-9_$]+(?:\\.[a-zA-Z0-9_$]+(?:\\([^)]*\\))?)*)\\}`, "g");
    text = text.replace(varPattern, (match, expr) => {
      const rootVar = expr.split(/[.(]/)[0];
      if (allVarNames.includes(rootVar)) {
        return `<span class="dil-bind-expr" data-dil-expr="${escapeHtml(expr)}">...</span>`;
      }
      return match;
    });
  }

  // Strip all leading indentation on lines starting with HTML tags
  // This completely eliminates Marked turning indented DIL markup into code blocks
  text = text.replace(/^[ \t]+(?=<)/gm, "");

  // Restore protected code blocks, inline code, and SVG blocks in reverse order
  for (let i = protectedCodeBlocks.length - 1; i >= 0; i--) {
    const item = protectedCodeBlocks[i];
    text = text.replace(item.key, () => item.content);
  }

  return { text, states, derivations };
}

/**
 * Hydrates interactive DIL components (reactive sliders, Charts, Mermaid, Lucide)
 * inside a rendered message element.
 */
export async function hydrateDILMessage(containerEl, { states = [], derivations = [] } = {}) {
  if (!containerEl || !(containerEl instanceof HTMLElement)) return;

  // 1. Render all Mermaid diagrams
  const mermaidNodes = containerEl.querySelectorAll(".mermaid-diagram");
  if (mermaidNodes.length > 0) {
    try {
      await mermaid.run({ nodes: mermaidNodes });
      mermaidNodes.forEach(node => {
        node.querySelectorAll("script, iframe, object, embed, foreignObject a[href^='javascript:' i]").forEach(el => el.remove());
        node.querySelectorAll("*").forEach(el => {
          for (const attr of [...el.attributes]) {
            if (attr.name.toLowerCase().startsWith("on")) {
              el.removeAttribute(attr.name);
            }
          }
        });
      });
    } catch (err) {
      console.warn("[DIL/Mermaid] Error renderizando diagrama:", err);
      mermaidNodes.forEach(node => {
        if (!node.querySelector("svg")) {
          node.innerHTML = `<pre class="mermaid-fallback"><code>${escapeHtml(node.getAttribute("data-source") || "")}</code></pre>`;
        }
      });
    }
  }

  // 2. Render all <Chart> containers
  const chartMounts = containerEl.querySelectorAll(".dil-chart-mount");
  chartMounts.forEach(mount => {
    try {
      const rawSpec = mount.getAttribute("data-chart");
      if (rawSpec) {
        const spec = JSON.parse(rawSpec);
        mount.innerHTML = renderChartSVG(spec);
      }
    } catch (err) {
      console.warn("[DIL/Chart] Error al renderizar gráfico:", err);
      mount.innerHTML = `<div class="dil-chart-error">Error al procesar la especificación del gráfico.</div>`;
    }
  });

  // 3. Initialize Reactive State for interactive controls (Sliders, calculations)
  if (states.length > 0 || derivations.length > 0) {
    const reactiveScope = {};

    // Initialize state values
    states.forEach(s => {
      reactiveScope[s.name] = s.initial;
    });

    // Function to re-evaluate all derivations and update DOM
    const updateScopeAndDOM = () => {
      // Re-evaluate derivations preserving raw types (numbers remain numbers)
      derivations.forEach(d => {
        const raw = evaluateSafeRaw(d.expr, reactiveScope);
        reactiveScope[d.name] = raw !== undefined ? raw : 0;
      });

      // Update all bound text spans
      const boundSpans = containerEl.querySelectorAll(".dil-bind-expr, .dil-slider-bubble");
      boundSpans.forEach(span => {
        const expr = span.getAttribute("data-dil-expr");
        if (expr) {
          const val = evaluateSafeExpression(expr, reactiveScope);
          span.textContent = val !== "" ? val : "0";
        }
      });

      // Update dynamic slider values
      const sliders = containerEl.querySelectorAll("input.dil-slider");
      sliders.forEach(slider => {
        const bindState = slider.getAttribute("data-bind-state");
        if (bindState && reactiveScope[bindState] !== undefined) {
          slider.value = reactiveScope[bindState];
        }
      });
    };

    // Initial evaluation
    updateScopeAndDOM();

    // Attach listeners to sliders
    const sliders = containerEl.querySelectorAll("input.dil-slider");
    sliders.forEach(slider => {
      slider.addEventListener("input", (e) => {
        const bindState = slider.getAttribute("data-bind-state");
        if (bindState) {
          reactiveScope[bindState] = parseFloat(e.target.value);
          updateScopeAndDOM();
        }
      });
    });
  }
}
