import assert from "node:assert/strict";
import {
  normalizeLineEndings,
  computeLineDiffStats,
  parseSearchReplaceBlocks,
  applySearchReplacePatch,
  extractArtifactsFromMessage,
  prepareSandboxIframePayload,
  createArtifactManager
} from "../src/artifact-engine.js";

console.log("Starting artifact-engine tests...");

// 1. normalizeLineEndings
{
  assert.equal(normalizeLineEndings("foo\r\nbar\r\nbaz"), "foo\nbar\nbaz");
  assert.equal(normalizeLineEndings("hello\nworld"), "hello\nworld");
}

// 2. computeLineDiffStats
{
  const oldCode = "line1\nline2\nline3";
  const newCode = "line1\nline2_modified\nline3\nline4";
  const stats = computeLineDiffStats(oldCode, newCode);
  assert.equal(stats.addedLines, 2); // line2_modified, line4
  assert.equal(stats.removedLines, 1); // line2
}

// 3. parseSearchReplaceBlocks
{
  const patchText = `
<<<<<<< SEARCH
function greet() {
  console.log("hello");
}
=======
function greet() {
  console.log("welcome to reverie");
}
>>>>>>> REPLACE
`;
  const blocks = parseSearchReplaceBlocks(patchText);
  assert.equal(blocks.length, 1);
  assert.ok(blocks[0].search.includes('console.log("hello");'));
  assert.ok(blocks[0].replace.includes('console.log("welcome to reverie");'));
}

// 4. applySearchReplacePatch - Exact match
{
  const initialCode = `<!DOCTYPE html>
<html>
<head>
  <title>Old Title</title>
</head>
<body>
  <h1>Counter</h1>
  <button id="btn">Click me</button>
</body>
</html>`;

  const patch = `<<<<<<< SEARCH
  <title>Old Title</title>
=======
  <title>New Workbench Title</title>
>>>>>>> REPLACE`;

  const res = applySearchReplacePatch(initialCode, patch);
  assert.equal(res.success, true);
  assert.ok(res.updatedCode.includes("<title>New Workbench Title</title>"));
  assert.ok(!res.updatedCode.includes("<title>Old Title</title>"));
  assert.equal(res.appliedBlocks, 1);
}

// 5. applySearchReplacePatch - Trailing whitespace tolerance
{
  const initialCode = `function test() {   \n  return 42;  \n}`;
  const patch = `<<<<<<< SEARCH
function test() {
  return 42;
}
=======
function test() {
  return 100;
}
>>>>>>> REPLACE`;

  const res = applySearchReplacePatch(initialCode, patch);
  assert.equal(res.success, true);
  assert.ok(res.updatedCode.includes("return 100;"));
}

// 6. applySearchReplacePatch - Multi-block
{
  const initialCode = `const a = 1;\nconst b = 2;\nconst c = 3;`;
  const patch = `<<<<<<< SEARCH
const a = 1;
=======
const a = 10;
>>>>>>> REPLACE
<<<<<<< SEARCH
const c = 3;
=======
const c = 30;
>>>>>>> REPLACE`;

  const res = applySearchReplacePatch(initialCode, patch);
  assert.equal(res.success, true);
  assert.equal(res.appliedBlocks, 2);
  assert.equal(res.updatedCode, `const a = 10;\nconst b = 2;\nconst c = 30;`);
}

// 7. applySearchReplacePatch - Missing block failure
{
  const initialCode = `const foo = "bar";`;
  const patch = `<<<<<<< SEARCH
const nonexistent = true;
=======
const replacement = false;
>>>>>>> REPLACE`;

  const res = applySearchReplacePatch(initialCode, patch);
  assert.equal(res.success, false);
  assert.ok(res.error.includes("No se pudo encontrar el bloque"));
}

// 8. extractArtifactsFromMessage
{
  const message = `
Aquí está tu aplicación interactiva:

<artifact id="calc_v1" title="Calculadora Estadística" type="html">
<!DOCTYPE html>
<html>
<body>
  <h1>Estadísticas</h1>
</body>
</html>
</artifact>

Y ahora aplicamos un cambio:

<artifact-patch id="calc_v1">
<<<<<<< SEARCH
  <h1>Estadísticas</h1>
=======
  <h1>Estadísticas Avanzadas</h1>
>>>>>>> REPLACE
</artifact-patch>
`;

  const extracted = extractArtifactsFromMessage(message);
  assert.equal(extracted.artifacts.length, 1);
  assert.equal(extracted.artifacts[0].id, "calc_v1");
  assert.equal(extracted.artifacts[0].title, "Calculadora Estadística");
  assert.equal(extracted.artifacts[0].type, "html");
  assert.ok(extracted.artifacts[0].content.includes("Estadísticas"));

  assert.equal(extracted.patches.length, 1);
  assert.equal(extracted.patches[0].id, "calc_v1");
  assert.ok(extracted.patches[0].patchContent.includes("Estadísticas Avanzadas"));
}

// 9. prepareSandboxIframePayload
{
  const htmlDoc = `<!DOCTYPE html><html><head><title>Test</title></head><body><h1>Hello</h1></body></html>`;
  const preparedHtml = prepareSandboxIframePayload(htmlDoc, "html");
  assert.ok(preparedHtml.includes("reverie_canvas_console"));
  assert.ok(preparedHtml.includes("<head>"));

  const svgDoc = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="red"/></svg>`;
  const preparedSvg = prepareSandboxIframePayload(svgDoc, "svg");
  assert.ok(preparedSvg.includes("reverie_canvas_console"));
  assert.ok(preparedSvg.includes("<circle"));
}

// 10. createArtifactManager
{
  const manager = createArtifactManager();
  const created = manager.create({
    id: "app_demo",
    title: "Demo Canvas",
    type: "html",
    content: "<h1>Version 1</h1>"
  });

  assert.equal(created.id, "app_demo");
  assert.equal(created.version, 1);
  assert.equal(manager.getActive().id, "app_demo");

  // Update with patch
  const patchRes = manager.updateWithPatch({
    id: "app_demo",
    patchContent: `<<<<<<< SEARCH\n<h1>Version 1</h1>\n=======\n<h1>Version 2</h1>\n>>>>>>> REPLACE`
  });

  assert.equal(patchRes.success, true);
  assert.equal(patchRes.version, 2);
  assert.equal(manager.get("app_demo").currentCode, "<h1>Version 2</h1>");
  assert.equal(manager.get("app_demo").versions.length, 2);

  // Rollback / switch version
  const rolledBack = manager.setVersion("app_demo", 1);
  assert.equal(rolledBack.currentCode, "<h1>Version 1</h1>");
}

// 11. applySearchReplacePatch edge cases (literal $&, $1, $$ and empty SEARCH rejection)
{
  const dollarSource = "const price = 10;\nconsole.log(price);";
  const dollarRes = applySearchReplacePatch(
    dollarSource,
    `<<<<<<< SEARCH\nconst price = 10;\n=======\nconst price = "$& $1 $$";\n>>>>>>> REPLACE`
  );
  assert.equal(dollarRes.success, true);
  assert.equal(dollarRes.updatedCode, "const price = \"$& $1 $$\";\nconsole.log(price);");

  const emptySearchRes = applySearchReplacePatch(
    dollarSource,
    `<<<<<<< SEARCH\n\n=======\nfoo\n>>>>>>> REPLACE`
  );
  assert.equal(emptySearchRes.success, false);
}

console.log("artifact-engine: ok");
