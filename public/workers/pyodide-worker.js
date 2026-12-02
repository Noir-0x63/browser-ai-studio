/**
 * Reverie Studio — Client-side Python Execution Worker (Pyodide WebAssembly)
 * Runs isolated CPython inside a Web Worker with an in-memory /mnt/data filesystem.
 */

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/";
const PYODIDE_MODULE_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`;

const BUILTIN_IMPORT_MAP = {
  numpy: "numpy",
  np: "numpy",
  pandas: "pandas",
  pd: "pandas",
  matplotlib: "matplotlib",
  plt: "matplotlib",
  scipy: "scipy",
  sympy: "sympy",
  PIL: "pillow",
  Image: "pillow",
  lxml: "lxml"
};

const MICROPIP_IMPORT_MAP = {
  docx: "python-docx",
  openpyxl: "openpyxl",
  pptx: "python-pptx",
  fpdf: "fpdf2",
  fpdf2: "fpdf2",
  pypdf: "pypdf",
  PyPDF2: "pypdf",
  pdfminer: "pdfminer.six",
  reportlab: "reportlab",
  xlsxwriter: "XlsxWriter",
  bs4: "beautifulsoup4",
  markdown: "markdown",
  seaborn: "seaborn",
  sns: "seaborn",
  tabulate: "tabulate",
  jinja2: "Jinja2",
  chardet: "chardet"
};

let pyodide = null;
let initPromise = null;
const loadedBuiltins = new Set();
const installedMicropip = new Set();

function emitStatus(id, status) {
  self.postMessage({ type: "status", id, status });
}

async function ensurePyodide(id) {
  if (pyodide) return pyodide;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    emitStatus(id, "Cargando motor Python (WebAssembly)…");
    const mod = await import(/* @vite-ignore */ PYODIDE_MODULE_URL);
    const instance = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });

    emitStatus(id, "Inicializando gestor de paquetes y sistema /mnt/data…");
    await instance.loadPackage("micropip");

    instance.FS.mkdirTree("/mnt/data/input");
    instance.FS.mkdirTree("/mnt/data/output");

    await instance.runPythonAsync(`
import os, sys, builtins
os.chdir("/mnt/data")
os.environ["MPLBACKEND"] = "Agg"

# Isolate outbound network from Python stdlib
import urllib.request
def _blocked_urlopen(*args, **kwargs):
    raise PermissionError("El acceso directo a red está deshabilitado dentro del sandbox de ejecución.")
urllib.request.urlopen = _blocked_urlopen
    `);

    pyodide = instance;
    return pyodide;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

function detectRequiredPackages(code = "", explicitPackages = []) {
  const builtinsNeeded = new Set();
  const pipNeeded = new Set();

  const registerModule = (rawPkg) => {
    if (!rawPkg) return;
    const cleanPkg = String(rawPkg).trim();
    const lowerPkg = cleanPkg.toLowerCase();
    const matchedBuiltin = BUILTIN_IMPORT_MAP[cleanPkg] || BUILTIN_IMPORT_MAP[lowerPkg];
    const matchedPip = MICROPIP_IMPORT_MAP[cleanPkg] || MICROPIP_IMPORT_MAP[lowerPkg];
    if (matchedBuiltin) builtinsNeeded.add(matchedBuiltin);
    if (matchedPip) pipNeeded.add(matchedPip);
  };

  const fromRegex = /(?:^|[\n;])\s*from\s+([a-zA-Z0-9_]+)/g;
  let match;
  while ((match = fromRegex.exec(code)) !== null) {
    registerModule(match[1]);
  }

  const importLineRegex = /(?:^|[\n;])\s*import\s+([^\n#;]+)/g;
  while ((match = importLineRegex.exec(code)) !== null) {
    const items = match[1].split(",");
    for (const rawItem of items) {
      const modName = rawItem.trim().split(/[\s.]/)[0];
      if (modName) registerModule(modName);
    }
  }

  for (const pkg of Array.isArray(explicitPackages) ? explicitPackages : []) {
    const clean = String(pkg || "").trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (BUILTIN_IMPORT_MAP[clean] || BUILTIN_IMPORT_MAP[lower]) {
      builtinsNeeded.add(BUILTIN_IMPORT_MAP[clean] || BUILTIN_IMPORT_MAP[lower]);
    } else if (MICROPIP_IMPORT_MAP[clean] || MICROPIP_IMPORT_MAP[lower]) {
      pipNeeded.add(MICROPIP_IMPORT_MAP[clean] || MICROPIP_IMPORT_MAP[lower]);
    } else if (Object.values(BUILTIN_IMPORT_MAP).includes(lower)) {
      builtinsNeeded.add(lower);
    } else {
      pipNeeded.add(clean);
    }
  }

  // python-docx and python-pptx depend on lxml and pillow in Pyodide
  if (pipNeeded.has("python-docx") || pipNeeded.has("python-pptx")) {
    builtinsNeeded.add("lxml");
    builtinsNeeded.add("pillow");
  }
  if (pipNeeded.has("seaborn")) {
    builtinsNeeded.add("numpy");
    builtinsNeeded.add("pandas");
    builtinsNeeded.add("matplotlib");
  }
  if (pipNeeded.has("reportlab") || pipNeeded.has("fpdf2") || pipNeeded.has("pdfplumber")) {
    builtinsNeeded.add("pillow");
  }

  return {
    builtins: [...builtinsNeeded].filter(p => !loadedBuiltins.has(p)),
    pip: [...pipNeeded].filter(p => !installedMicropip.has(p))
  };
}

async function ensurePackagesForCode(id, instance, code, explicitPackages = []) {
  const { builtins, pip } = detectRequiredPackages(code, explicitPackages);

  if (builtins.length > 0) {
    emitStatus(id, `Cargando librerías científicas: ${builtins.join(", ")}…`);
    await instance.loadPackage(builtins);
    for (const pkg of builtins) loadedBuiltins.add(pkg);
  }

  if (pip.length > 0) {
    emitStatus(id, `Instalando paquetes de documentos: ${pip.join(", ")}…`);
    const micropip = instance.pyimport("micropip");
    for (const pkg of pip) {
      let lastErr = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await micropip.install(pkg);
          installedMicropip.add(pkg);
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt === 0) await new Promise(r => setTimeout(r, 600));
        }
      }
      if (lastErr) {
        throw new Error(`No se pudo instalar "${pkg}" en el sandbox WebAssembly: ${lastErr?.message || lastErr}`);
      }
    }
  }
}

function normalizeSandboxPath(rawPath = "") {
  const cleaned = String(rawPath || "").replace(/\\/g, "/").trim();
  if (!cleaned || cleaned === "." || cleaned === "/mnt/data") return "/mnt/data";
  let target = cleaned.startsWith("/") ? cleaned : `/mnt/data/${cleaned}`;
  const segments = [];
  for (const part of target.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (segments.length > 2) segments.pop();
      continue;
    }
    segments.push(part);
  }
  const normalized = "/" + segments.join("/");
  if (normalized !== "/mnt/data" && !normalized.startsWith("/mnt/data/")) {
    throw new Error(`Ruta fuera de /mnt/data no permitida: ${rawPath}`);
  }
  return normalized;
}

function clearDirectoryFiles(FS, dir) {
  let entries = [];
  try {
    entries = FS.readdir(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (name === "." || name === "..") continue;
    const fullPath = `${dir}/${name}`;
    try {
      const stat = FS.stat(fullPath);
      if (FS.isDir(stat.mode)) {
        clearDirectoryFiles(FS, fullPath);
        FS.rmdir(fullPath);
      } else {
        FS.unlink(fullPath);
      }
    } catch {}
  }
}

function listDirectoryTree(FS, root = "/mnt/data") {
  const results = [];
  function walk(dir) {
    let entries = [];
    try {
      entries = FS.readdir(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (name === "." || name === "..") continue;
      const fullPath = `${dir}/${name}`;
      let stat;
      try {
        stat = FS.stat(fullPath);
      } catch {
        continue;
      }
      if (FS.isDir(stat.mode)) {
        walk(fullPath);
      } else {
        results.push({
          name,
          path: fullPath,
          size: Number(stat.size || 0),
          mtime: stat.mtime ? new Date(stat.mtime).getTime() : 0
        });
      }
    }
  }
  walk(root);
  return results;
}

function hashBytes(bytes) {
  let hash = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function snapshotOutputs(FS) {
  const map = new Map();
  for (const entry of listDirectoryTree(FS, "/mnt/data/output")) {
    try {
      const bytes = FS.readFile(entry.path);
      map.set(entry.path, `${entry.size}:${hashBytes(bytes)}`);
    } catch {
      map.set(entry.path, `${entry.size}:${entry.mtime}`);
    }
  }
  return map;
}

function writeBinaryFile(FS, fullPath, uint8) {
  const parent = fullPath.slice(0, fullPath.lastIndexOf("/")) || "/mnt/data";
  FS.mkdirTree(parent);
  FS.writeFile(fullPath, uint8);
}

self.onmessage = async (event) => {
  const { id, action, payload } = event.data || {};
  try {
    const instance = await ensurePyodide(id);
    const FS = instance.FS;

    if (action === "mount_files") {
      const inputs = Array.isArray(payload?.inputs) ? payload.inputs : [];
      const outputs = Array.isArray(payload?.outputs) ? payload.outputs : [];
      clearDirectoryFiles(FS, "/mnt/data/input");
      FS.mkdirTree("/mnt/data/input");
      FS.mkdirTree("/mnt/data/output");
      for (const file of inputs) {
        if (!file?.name || !file?.bytes) continue;
        const safeName = String(file.name).replace(/[/\\]/g, "_");
        writeBinaryFile(FS, `/mnt/data/input/${safeName}`, new Uint8Array(file.bytes));
      }
      for (const file of outputs) {
        if (!file?.name || !file?.bytes) continue;
        const rawRel = String(file.relativePath || file.name).replace(/\\/g, "/").replace(/^\/+/, "");
        const safeSegments = rawRel.split("/").filter(seg => seg && seg !== "." && seg !== "..");
        if (!safeSegments.length) continue;
        writeBinaryFile(FS, `/mnt/data/output/${safeSegments.join("/")}`, new Uint8Array(file.bytes));
      }
      self.postMessage({ type: "result", id, ok: true });
      return;
    }

    if (action === "list_files") {
      const target = normalizeSandboxPath(payload?.path || "/mnt/data");
      const files = listDirectoryTree(FS, target);
      self.postMessage({ type: "result", id, ok: true, data: { path: target, files } });
      return;
    }

    if (action === "read_file") {
      const target = normalizeSandboxPath(payload?.path || "");
      const bytes = FS.readFile(target);
      if (payload?.asText) {
        const decoder = new TextDecoder("utf-8", { fatal: false });
        const fullText = decoder.decode(bytes);
        const maxChars = Number(payload?.maxChars || 24000);
        self.postMessage({
          type: "result",
          id,
          ok: true,
          data: {
            path: target,
            size: bytes.byteLength,
            truncated: fullText.length > maxChars,
            content: fullText.slice(0, maxChars)
          }
        });
      } else {
        const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        self.postMessage({
          type: "result",
          id,
          ok: true,
          data: { path: target, size: bytes.byteLength, buffer }
        }, [buffer]);
      }
      return;
    }

    if (action === "write_file") {
      const target = normalizeSandboxPath(payload?.path || "");
      const bytes = payload?.bytes
        ? new Uint8Array(payload.bytes)
        : new TextEncoder().encode(String(payload?.content ?? ""));
      writeBinaryFile(FS, target, bytes);
      self.postMessage({
        type: "result",
        id,
        ok: true,
        data: { path: target, size: bytes.byteLength }
      });
      return;
    }

    if (action === "execute_python") {
      const code = String(payload?.code || "");
      const explicitPackages = Array.isArray(payload?.packages) ? payload.packages : [];

      await ensurePackagesForCode(id, instance, code, explicitPackages);

      const beforeOutputs = snapshotOutputs(FS);
      const stdoutChunks = [];
      const stderrChunks = [];

      instance.setStdout({
        batched: (text) => {
          const line = `${text}\n`;
          stdoutChunks.push(line);
          self.postMessage({ type: "stream", id, stream: "stdout", text: line });
        }
      });
      instance.setStderr({
        batched: (text) => {
          const line = `${text}\n`;
          stderrChunks.push(line);
          self.postMessage({ type: "stream", id, stream: "stderr", text: line });
        }
      });

      emitStatus(id, "Ejecutando código Python…");
      const startedAt = performance.now();
      let execError = null;

      try {
        FS.mkdirTree("/mnt/data/input");
        FS.mkdirTree("/mnt/data/output");
        await instance.runPythonAsync(`
import os
os.makedirs("/mnt/data/input", exist_ok=True)
os.makedirs("/mnt/data/output", exist_ok=True)
os.chdir("/mnt/data")
if "matplotlib" in __import__("sys").modules:
    import matplotlib
    matplotlib.use("Agg")
        `);
        await instance.runPythonAsync(code);
        await instance.runPythonAsync("import sys\nsys.stdout.flush()\nsys.stderr.flush()");

        // Auto-capture any un-saved open matplotlib figures
        await instance.runPythonAsync(`
import sys, time
if "matplotlib.pyplot" in sys.modules:
    import matplotlib.pyplot as plt
    fignums = plt.get_fignums()
    if fignums:
        stamp = int(time.time() * 1000)
        for idx, num in enumerate(fignums, start=1):
            fig = plt.figure(num)
            fig.savefig(f"/mnt/data/output/grafica_{stamp}_{idx}.png", dpi=150, bbox_inches="tight")
        plt.close("all")
        `);
      } catch (err) {
        execError = err?.message || String(err);
        stderrChunks.push(`${execError}\n`);
        self.postMessage({ type: "stream", id, stream: "stderr", text: `${execError}\n` });
        await instance.runPythonAsync(`
import sys
if "matplotlib.pyplot" in sys.modules:
    import matplotlib.pyplot as plt
    plt.close("all")
        `).catch(() => {});
      }

      const durationMs = Math.round(performance.now() - startedAt);
      const afterOutputs = listDirectoryTree(FS, "/mnt/data/output");
      const createdOrModified = [];
      const transferables = [];

      for (const entry of afterOutputs) {
        const bytes = FS.readFile(entry.path);
        const prevSig = beforeOutputs.get(entry.path);
        const curSig = `${entry.size}:${hashBytes(bytes)}`;
        // Include if new or changed during this execution
        if (!prevSig || prevSig !== curSig) {
          const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
          transferables.push(buffer);
          createdOrModified.push({
            name: entry.name,
            path: entry.path,
            size: entry.size,
            buffer
          });
        }
      }

      self.postMessage({
        type: "result",
        id,
        ok: !execError,
        data: {
          ok: !execError,
          error: execError,
          stdout: stdoutChunks.join(""),
          stderr: stderrChunks.join(""),
          duration_ms: durationMs,
          files_created: createdOrModified
        }
      }, transferables);
      return;
    }

    throw new Error(`Acción de worker desconocida: ${action}`);
  } catch (err) {
    self.postMessage({
      type: "result",
      id,
      ok: false,
      error: err?.message || String(err)
    });
  }
};
