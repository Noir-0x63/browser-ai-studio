import assert from "node:assert/strict";
import {
  preprocessDIL,
  evaluateSafeRaw,
  evaluateSafeExpression,
  renderChartSVG,
  renderLucideIcon,
  DIL_ALLOWED_TAGS,
  DIL_ALLOWED_ATTRS
} from "../src/dil-engine.js";

// 1. Tests for evaluateSafeRaw and evaluateSafeExpression
assert.equal(evaluateSafeRaw("10 * 2.953"), 29.53);
assert.equal(typeof evaluateSafeRaw("10 * 2.953"), "number");
assert.equal(evaluateSafeExpression("10 * 2.953"), "29.53");
assert.equal(evaluateSafeExpression("Math.sqrt(16)"), "4");
assert.equal(evaluateSafeExpression("Math.max(10, 20)"), "20");
assert.equal(evaluateSafeExpression("mass * 2", { mass: 5 }), "10");
assert.equal(evaluateSafeExpression("val > 50 ? 'Alto' : 'Bajo'", { val: 75 }), "Alto");
assert.equal(evaluateSafeExpression("val > 50 ? 'Alto' : 'Bajo'", { val: 25 }), "Bajo");
assert.equal(evaluateSafeExpression("radius.toFixed(1)", { radius: 29.53 }), "29.5");

// Derivation chaining test: number returned by derivation must support .toFixed()
const testScope = { mass: 10 };
testScope.radiusKm = evaluateSafeRaw("mass * 2.953", testScope);
assert.equal(typeof testScope.radiusKm, "number");
assert.equal(evaluateSafeExpression("radiusKm.toFixed(1)", testScope), "29.5");

testScope.mass = 40;
testScope.radiusKm = evaluateSafeRaw("mass * 2.953", testScope);
assert.equal(evaluateSafeExpression("radiusKm.toFixed(1)", testScope), "118.1");

// Security sandbox assertions (forbidden keywords must return empty string)
assert.equal(evaluateSafeExpression("window.alert(1)", {}), "");
assert.equal(evaluateSafeExpression("document.body", {}), "");
assert.equal(evaluateSafeExpression("globalThis.process", {}), "");
assert.equal(evaluateSafeExpression("process.exit(1)", {}), "");
assert.equal(evaluateSafeExpression("fetch('https://evil.com')", {}), "");
assert.equal(evaluateSafeExpression("eval('1+1')", {}), "");
assert.equal(evaluateSafeExpression("new Function('return 1')()", {}), "");
assert.equal(evaluateSafeExpression("this.constructor.constructor('return 1')()", {}), "");
assert.equal(evaluateSafeExpression("({}).__proto__", {}), "");

// 2. Tests for renderLucideIcon
const orbitIcon = renderLucideIcon("orbit", { size: 20 });
assert.match(orbitIcon, /<svg class="dil-icon" width="20" height="20"/);
assert.match(orbitIcon, /viewBox="0 0 24 24"/);

const arrowDownIcon = renderLucideIcon("arrow-down");
assert.match(arrowDownIcon, /<svg class="dil-icon"/);

const missingIcon = renderLucideIcon("non-existent-icon-xyz");
assert.match(missingIcon, /dil-icon-missing/);

// 3. Tests for renderChartSVG
const lineChart = renderChartSVG({
  chartType: "line",
  meta: { title: "Curva de Schwarzschild", description: "Factor temporal" },
  xKey: "distancia",
  series: [{ dataKey: "factor", label: "Ritmo", color: "#38BDF8" }],
  data: [
    { distancia: "1.5", factor: 0.577 },
    { distancia: "2.0", factor: 0.707 },
    { distancia: "3.0", factor: 0.816 }
  ]
});
assert.match(lineChart, /<svg viewBox="0 0 620 280"/);
assert.match(lineChart, /Curva de Schwarzschild/);
assert.match(lineChart, /Factor temporal/);
assert.match(lineChart, /<path d="M/);
assert.match(lineChart, /<circle cx="/);

const barChart = renderChartSVG({
  chartType: "bar",
  meta: { title: "Distribución de masas" },
  xKey: "tipo",
  series: [{ dataKey: "cantidad", label: "Objetos" }],
  data: [
    { tipo: "Estelar", cantidad: 10 },
    { tipo: "Intermedio", cantidad: 4 },
    { tipo: "Supermasivo", cantidad: 1 }
  ]
});
assert.match(barChart, /<rect x="/);

const pieChart = renderChartSVG({
  chartType: "pie",
  meta: { title: "Composición de Materia" },
  data: [
    { label: "Materia oscura", value: 27 },
    { label: "Energía oscura", value: 68 },
    { label: "Materia ordinaria", value: 5 }
  ]
});
assert.match(pieChart, /<path d="M 310/);

// 4. Tests for preprocessDIL
const sampleDIL = `
# Panel de Schwarzschild

{@body const [mass, setMass] = DIL.useState(10)}
{@body const radiusKm = mass * 2.953}

<box border radius="xl" padding={3} gap={2}>
  <title size="lg">Panel de información</title>
  <row justify="between">
    Masa del agujero negro
    <badge color="info">Ejemplo</badge>
  </row>
  <slider min={1} max={100} step={1} value={mass} onChange={setMass} />
  <title size="2xl">{mass} M☉</title>
  <divider color="subtle"/>
  <caption>Radio: {radiusKm.toFixed(1)} km</caption>
</box>

<grid columns={3} gap={2}>
  <grid-item>
    <box padding={2}>
      <icon name="orbit" size="lg"/>
      **Órbita**
    </box>
  </grid-item>
</grid>

<list connector="solid" marker="number">
  <list-item>Colapso gravitacional</list-item>
  <list-item>Formación del horizonte</list-item>
</list>

<Chart content={{
  "chartType": "line",
  "xKey": "x",
  "series": [{"dataKey": "y"}],
  "data": [{"x": 1, "y": 2}]
}} />
`;

const processed = preprocessDIL(sampleDIL);

// States & derivations extracted
assert.equal(processed.states.length, 1);
assert.equal(processed.states[0].name, "mass");
assert.equal(processed.states[0].setter, "setMass");
assert.equal(processed.states[0].initial, 10);

assert.equal(processed.derivations.length, 1);
assert.equal(processed.derivations[0].name, "radiusKm");
assert.equal(processed.derivations[0].expr, "mass * 2.953");

// {@body ...} removed from output text
assert.doesNotMatch(processed.text, /\{@body/);

// Tags converted to classes
assert.match(processed.text, /class="dil-box dil-border dil-radius-xl dil-p-3 dil-gap-2"/);
assert.match(processed.text, /class="dil-title dil-title-lg"/);
assert.match(processed.text, /class="dil-row dil-justify-between/);
assert.match(processed.text, /class="dil-badge dil-badge-info"/);
assert.match(processed.text, /class="dil-slider-control"/);
assert.match(processed.text, /<input type="range" class="dil-slider"/);
assert.match(processed.text, /class="dil-divider dil-divider-subtle"/);
assert.match(processed.text, /class="dil-caption"/);
assert.match(processed.text, /class="dil-grid" style="--dil-cols: 3; --dil-gap: 8px;"/);
assert.match(processed.text, /class="dil-grid-item"/);
assert.match(processed.text, /class="dil-list dil-list-connector-solid dil-list-marker-number"/);
assert.match(processed.text, /class="dil-list-item"/);
assert.match(processed.text, /class="dil-chart-mount"/);
assert.match(processed.text, /<svg class="dil-icon"/, "el icono lucide orbit debe estar renderizado");
assert.match(processed.text, /data-dil-expr="radiusKm\.toFixed\(1\)"/);

// 5. Allowed tags and attributes
assert.equal(DIL_ALLOWED_TAGS.includes("svg"), true);
assert.equal(DIL_ALLOWED_TAGS.includes("circle"), true);
assert.equal(DIL_ALLOWED_TAGS.includes("path"), true);
assert.equal(DIL_ALLOWED_TAGS.includes("input"), true);
assert.equal(DIL_ALLOWED_ATTRS.includes("viewBox"), true);
assert.equal(DIL_ALLOWED_ATTRS.includes("data-dil-expr"), true);
assert.equal(DIL_ALLOWED_ATTRS.includes("data-bind-state"), true);

// 6. SVG and Code tag protection test (SVG <text> and inline `<grid>` must never be corrupted)
const svgWithText = `
<svg viewBox="0 0 100 100">
  <text x="50" y="50" text-anchor="middle">BH_LABEL</text>
</svg>
<text weight="bold">Texto DIL normal</text>
La estructura \`<grid columns={2}>\` permite diagramar.
\`\`\`html
<box padding={2}>
  <title>Tutorial</title>
</box>
\`\`\`
`;
const processedSvg = preprocessDIL(svgWithText);
assert.match(processedSvg.text, /<text x="50" y="50" text-anchor="middle">BH_LABEL<\/text>/);
assert.match(processedSvg.text, /<span class="dil-text dil-weight-bold ">Texto DIL normal<\/span>/);
assert.match(processedSvg.text, /`\<grid columns=\{2\}\>`/, "inline code with DIL tags must be protected");
assert.match(processedSvg.text, /```html\n<box padding=\{2\}>\n  <title>Tutorial<\/title>\n<\/box>\n```/, "fenced code blocks must not be converted to divs");

// 7. Pure AST evaluator security blocks (zero Function/eval/prototype escape)
assert.equal(evaluateSafeRaw("self"), undefined);
assert.equal(evaluateSafeRaw("top"), undefined);
assert.equal(evaluateSafeRaw("globalThis"), undefined);
assert.equal(evaluateSafeRaw("x['constructor']", { x: 1 }), undefined);
assert.equal(evaluateSafeRaw("(1)['constructor']['constructor']('return 1')()"), undefined);
assert.equal(evaluateSafeRaw("Math.round(Math.PI * 100) / 100"), 3.14);

console.log("dil-engine: ok");
