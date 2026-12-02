/**
 * Reverie Studio - Artifact Engine (Canvas Lateral & Diff Patching)
 * Handles full artifact creation, deterministic SEARCH/REPLACE patch application,
 * version history, and sandbox runtime payload generation.
 */

/**
 * Normalizes line endings to LF.
 */
export function normalizeLineEndings(text = "") {
  return String(text).replace(/\r\n/g, "\n");
}

/**
 * Computes line-level diff statistics between old and new code.
 */
export function computeLineDiffStats(oldCode = "", newCode = "") {
  const oldLines = normalizeLineEndings(oldCode).split("\n");
  const newLines = normalizeLineEndings(newCode).split("\n");

  const oldSet = new Set(oldLines);
  const newSet = new Set(newLines);

  let added = 0;
  let removed = 0;

  for (const line of newLines) {
    if (!oldSet.has(line)) added++;
  }
  for (const line of oldLines) {
    if (!newSet.has(line)) removed++;
  }

  return { addedLines: added, removedLines: removed };
}

/**
 * Parses SEARCH/REPLACE blocks from a patch text.
 * Expected format:
 * <<<<<<< SEARCH
 * [exact lines to find]
 * =======
 * [replacement lines]
 * >>>>>>> REPLACE
 */
export function parseSearchReplaceBlocks(patchText = "") {
  const normalized = normalizeLineEndings(patchText);
  const regex = /<{5,9}\s*SEARCH\s*\n([\s\S]*?)\n={5,9}\s*\n([\s\S]*?)\n>{5,9}\s*REPLACE/g;
  const blocks = [];

  let match;
  while ((match = regex.exec(normalized)) !== null) {
    blocks.push({
      search: match[1],
      replace: match[2]
    });
  }

  return blocks;
}

/**
 * Applies one or more SEARCH/REPLACE blocks deterministically to source code.
 */
export function applySearchReplacePatch(sourceCode = "", patchText = "") {
  const source = normalizeLineEndings(sourceCode);
  const blocks = parseSearchReplaceBlocks(patchText);

  if (blocks.length === 0) {
    return {
      success: false,
      updatedCode: source,
      appliedBlocks: 0,
      diffStats: { addedLines: 0, removedLines: 0 },
      error: "No se encontraron bloques válidos con delimitadores SEARCH/REPLACE."
    };
  }

  let currentCode = source;
  let appliedCount = 0;

  for (let i = 0; i < blocks.length; i++) {
    const { search, replace } = blocks[i];
    if (!search || !search.trim()) {
      return {
        success: false,
        updatedCode: source,
        appliedBlocks: appliedCount,
        diffStats: { addedLines: 0, removedLines: 0 },
        error: `Bloque SEARCH vacío en parche #${i + 1}.`
      };
    }

    // 1. Direct exact match (callback prevents $&/$1 replacement pattern corruption)
    if (currentCode.includes(search)) {
      currentCode = currentCode.replace(search, () => replace);
      appliedCount++;
      continue;
    }

    // 2. Trimmed trailing whitespace per line match
    const searchTrimmedLines = search.split("\n").map(l => l.trimEnd()).join("\n");
    const currentTrimmed = currentCode.split("\n").map(l => l.trimEnd()).join("\n");

    const matchIndex = currentTrimmed.indexOf(searchTrimmedLines);
    if (matchIndex !== -1) {
      // Reconstruct replacement while respecting original file line boundaries
      const beforeTrimmed = currentTrimmed.slice(0, matchIndex);
      const beforeLineCount = beforeTrimmed.length === 0 ? 0 : beforeTrimmed.split("\n").length - 1;
      const searchLineCount = search.split("\n").length;

      const sourceLines = currentCode.split("\n");
      const replaceLines = replace.split("\n");

      sourceLines.splice(beforeLineCount, searchLineCount, ...replaceLines);
      currentCode = sourceLines.join("\n");
      appliedCount++;
      continue;
    }

    // 3. Normalized whitespace fallback
    const collapseWs = (str) => str.replace(/[ \t]+/g, " ").trim();
    const searchCollapsed = collapseWs(search);

    const sourceLines = currentCode.split("\n");
    let foundLineIdx = -1;
    const searchFirstLine = collapseWs(search.split("\n")[0] || "");

    for (let l = 0; l < sourceLines.length; l++) {
      if (collapseWs(sourceLines[l]) === searchFirstLine) {
        // Test block matching from this line
        const candidateSlice = sourceLines.slice(l, l + search.split("\n").length);
        if (collapseWs(candidateSlice.join("\n")) === searchCollapsed) {
          foundLineIdx = l;
          break;
        }
      }
    }

    if (foundLineIdx !== -1) {
      sourceLines.splice(foundLineIdx, search.split("\n").length, ...replace.split("\n"));
      currentCode = sourceLines.join("\n");
      appliedCount++;
      continue;
    }

    // Block could not be matched
    return {
      success: false,
      updatedCode: sourceCode,
      appliedBlocks: appliedCount,
      diffStats: { addedLines: 0, removedLines: 0 },
      error: `No se pudo encontrar el bloque ${i + 1} para reemplazar en el código original.`
    };
  }

  const diffStats = computeLineDiffStats(source, currentCode);

  return {
    success: true,
    updatedCode: currentCode,
    appliedBlocks: appliedCount,
    diffStats,
    error: null
  };
}

/**
 * Extracts artifact creations and updates from an LLM response string.
 */
export function extractArtifactsFromMessage(messageText = "") {
  const text = normalizeLineEndings(messageText);
  const artifacts = [];
  const patches = [];

  // Match full artifact: <artifact id="..." title="..." type="...">...</artifact>
  const artifactRegex = /<artifact\b([^>]*)>([\s\S]*?)<\/artifact>/gi;
  let match;
  while ((match = artifactRegex.exec(text)) !== null) {
    const attrsStr = match[1];
    const content = match[2].trim();

    const idM = attrsStr.match(/id=["']([^"']+)["']/i);
    const titleM = attrsStr.match(/title=["']([^"']+)["']/i);
    const typeM = attrsStr.match(/type=["']([^"']+)["']/i);

    const id = idM ? idM[1] : `art_${Math.random().toString(36).slice(2, 9)}`;
    const title = titleM ? titleM[1] : "Aplicación web";
    const type = typeM ? typeM[1].toLowerCase() : "html";

    artifacts.push({
      id,
      title,
      type,
      content,
      rawTag: match[0]
    });
  }

  // Match artifact patch: <artifact-patch id="...">...</artifact-patch>
  const patchRegex = /<artifact-patch\b([^>]*)>([\s\S]*?)<\/artifact-patch>/gi;
  while ((match = patchRegex.exec(text)) !== null) {
    const attrsStr = match[1];
    const patchContent = match[2].trim();

    const idM = attrsStr.match(/id=["']([^"']+)["']/i);
    const id = idM ? idM[1] : "";

    patches.push({
      id,
      patchContent,
      rawTag: match[0]
    });
  }

  return { artifacts, patches };
}

/**
 * Formats a self-contained HTML payload to be executed securely inside an iframe sandbox.
 * Injects a console/error capturing shim that communicates with Reverie via postMessage.
 */
export function prepareSandboxIframePayload(code = "", type = "html", options = {}) {
  const safeCode = String(code || "");
  const sandboxCspMeta = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com; style-src \'unsafe-inline\' https:; img-src data: blob: https:; font-src data: https:; connect-src https:;">';

  const consoleShim = `
<script>
(function() {
  function serialize(arg) {
    if (arg === null) return "null";
    if (arg === undefined) return "undefined";
    if (typeof arg === "object") {
      try { return JSON.stringify(arg); } catch(e) { return String(arg); }
    }
    return String(arg);
  }
  function send(level, args) {
    try {
      const msg = args.map(serialize).join(" ");
      window.parent.postMessage({
        type: "reverie_canvas_console",
        level: level,
        message: msg,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      }, "*");
    } catch(e) {}
  }
  const origLog = console.log;
  const origWarn = console.warn;
  const origError = console.error;
  const origInfo = console.info;

  console.log = function(...args) { send("log", args); origLog.apply(console, args); };
  console.warn = function(...args) { send("warn", args); origWarn.apply(console, args); };
  console.error = function(...args) { send("error", args); origError.apply(console, args); };
  console.info = function(...args) { send("info", args); origInfo.apply(console, args); };

  window.addEventListener("error", function(evt) {
    send("error", [evt.message + (evt.lineno ? " (línea " + evt.lineno + ")" : "")]);
  });
  window.addEventListener("unhandledrejection", function(evt) {
    send("error", ["Promesa no capturada: " + (evt.reason ? (evt.reason.message || evt.reason) : "error desconocido")]);
  });
})();
</script>
`;

  if (type === "svg") {
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
${sandboxCspMeta}
<style>
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: #0d0d12; display: flex; align-items: center; justify-content: center;
    overflow: hidden;
  }
  svg { max-width: 95%; max-height: 95%; }
</style>
${consoleShim}
</head>
<body>
${safeCode}
</body>
</html>`;
  }

  if (type === "html") {
    // Only match real document <head>/<html> tags appearing before any <script> element
    const firstScriptIdx = safeCode.search(/<script\b/i);
    const headMatch = safeCode.match(/<head\b[^>]*>/i);
    if (headMatch && (firstScriptIdx === -1 || headMatch.index < firstScriptIdx)) {
      return `${safeCode.slice(0, headMatch.index + headMatch[0].length)}${sandboxCspMeta}${consoleShim}${safeCode.slice(headMatch.index + headMatch[0].length)}`;
    }
    const htmlMatch = safeCode.match(/<html\b[^>]*>/i);
    if (htmlMatch && (firstScriptIdx === -1 || htmlMatch.index < firstScriptIdx)) {
      return `${safeCode.slice(0, htmlMatch.index + htmlMatch[0].length)}<head>${sandboxCspMeta}${consoleShim}</head>${safeCode.slice(htmlMatch.index + htmlMatch[0].length)}`;
    }
    // Simple fragment
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${sandboxCspMeta}
<style>
  body {
    margin: 0; padding: 16px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #0d0d12; color: #f0f0f5;
  }
</style>
${consoleShim}
</head>
<body>
${safeCode}
</body>
</html>`;
  }

  // Fallback for code/markdown
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
${sandboxCspMeta}
<style>
  body { margin: 16px; background: #0d0d12; color: #f0f0f5; font-family: monospace; white-space: pre-wrap; }
</style>
${consoleShim}
</head>
<body>${safeCode.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</body>
</html>`;
}

/**
 * Creates an in-memory artifact manager with revision history.
 */
export function createArtifactManager() {
  const artifacts = new Map();
  let activeArtifactId = null;

  return {
    get(id) {
      return artifacts.get(id) || null;
    },

    getAll() {
      return Array.from(artifacts.values());
    },

    getActive() {
      return activeArtifactId ? artifacts.get(activeArtifactId) || null : null;
    },

    setActive(id) {
      if (artifacts.has(id)) {
        activeArtifactId = id;
        return true;
      }
      return false;
    },

    create(artifact) {
      const id = artifact.id || `art_${Math.random().toString(36).slice(2, 9)}`;
      const now = new Date().toISOString();
      const record = {
        id,
        title: artifact.title || "Aplicación web",
        type: artifact.type || "html",
        currentCode: artifact.content || "",
        version: 1,
        versions: [
          {
            version: 1,
            code: artifact.content || "",
            timestamp: now,
            description: "Creación inicial"
          }
        ],
        createdAt: now,
        updatedAt: now,
        chatId: artifact.chatId || null
      };

      artifacts.set(id, record);
      activeArtifactId = id;
      return record;
    },

    updateWithPatch(patch) {
      const existing = artifacts.get(patch.id);
      if (!existing) {
        return {
          success: false,
          error: `No se encontró ningún artefacto con el id "${patch.id}" para aplicar el parche.`
        };
      }

      const result = applySearchReplacePatch(existing.currentCode, patch.patchContent);
      if (!result.success) {
        return result;
      }

      const now = new Date().toISOString();
      existing.version += 1;
      existing.currentCode = result.updatedCode;
      existing.updatedAt = now;
      existing.versions.push({
        version: existing.version,
        code: result.updatedCode,
        timestamp: now,
        diffStats: result.diffStats,
        description: `Actualización v${existing.version} (+${result.diffStats.addedLines} / -${result.diffStats.removedLines})`
      });

      activeArtifactId = existing.id;

      return {
        success: true,
        artifact: existing,
        diffStats: result.diffStats,
        version: existing.version
      };
    },

    setVersion(id, versionNumber) {
      const existing = artifacts.get(id);
      if (!existing) return null;
      const targetVersion = existing.versions.find(v => v.version === versionNumber);
      if (!targetVersion) return null;

      existing.currentCode = targetVersion.code;
      existing.version = targetVersion.version;
      existing.updatedAt = new Date().toISOString();
      return existing;
    },

    clear() {
      artifacts.clear();
      activeArtifactId = null;
    }
  };
}
