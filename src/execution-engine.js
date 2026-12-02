/**
 * Reverie Studio — Client-side Execution Engine
 * Orchestrates the lazy Pyodide Web Worker, /mnt/data synchronization with IndexedDB,
 * timeout/abort termination, and client-side document inspection.
 */

import { buildOfficeInspectionPython, inspectPdfBuffer } from "./document-inspector.js";

export const EXECUTION_TOOL_DEFINITIONS = Object.freeze({
  execute_python: Object.freeze({
    name: "execute_python",
    description:
      "Ejecuta código Python en un sandbox WebAssembly aislado (/mnt/data). Lee archivos subidos en /mnt/data/input/ y guarda cualquier archivo entregable (PDF, DOCX, XLSX, PPTX, PNG, CSV) en /mnt/data/output/.",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        code: Object.freeze({
          type: "STRING",
          description: "Código Python completo a ejecutar. Configura salida de archivos en /mnt/data/output/."
        }),
        timeout_sec: Object.freeze({
          type: "INTEGER",
          description: "Tiempo límite en segundos entre 5 y 90 (por defecto 35)."
        }),
        packages: Object.freeze({
          type: "ARRAY",
          items: Object.freeze({ type: "STRING" }),
          description: "Lista opcional de paquetes pure-Python o científicos adicionales a asegurar antes de ejecutar."
        })
      }),
      required: Object.freeze(["code"])
    })
  }),
  sandbox_files: Object.freeze({
    name: "sandbox_files",
    description:
      "Gestiona archivos dentro del directorio aislado /mnt/data (/mnt/data/input para adjuntos y /mnt/data/output para entregables).",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        action: Object.freeze({
          type: "STRING",
          description: "Operación a realizar: list, read o write."
        }),
        path: Object.freeze({
          type: "STRING",
          description: "Ruta dentro de /mnt/data (por defecto /mnt/data para list)."
        }),
        content: Object.freeze({
          type: "STRING",
          description: "Contenido UTF-8 a escribir cuando action='write'."
        })
      }),
      required: Object.freeze(["action"])
    })
  }),
  inspect_generated_document: Object.freeze({
    name: "inspect_generated_document",
    description:
      "Inspecciona un archivo generado o subido (.pdf, .docx, .xlsx, .pptx, .csv) para validar páginas, texto, tablas, errores de fórmulas y rasterizar páginas PDF para revisión visual.",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        path: Object.freeze({
          type: "STRING",
          description: "Ruta completa del documento en /mnt/data (ej: /mnt/data/output/reporte.pdf)."
        }),
        pages: Object.freeze({
          type: "ARRAY",
          items: Object.freeze({ type: "INTEGER" }),
          description: "Números de página (base 1) a inspeccionar en PDFs (máx 4 por llamada)."
        })
      }),
      required: Object.freeze(["path"])
    })
  })
});

export function getExecutionToolDeclarations() {
  return Object.values(EXECUTION_TOOL_DEFINITIONS).map(def => JSON.parse(JSON.stringify(def)));
}

const MIME_BY_EXT = Object.freeze({
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  json: "application/json",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  html: "text/html",
  txt: "text/plain",
  md: "text/markdown",
  py: "text/x-python",
  zip: "application/zip"
});

export function inferMimeTypeFromName(filename = "") {
  const ext = String(filename).split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXT[ext] || "application/octet-stream";
}

function makeFileId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `file_${crypto.randomUUID()}`;
  }
  return `file_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createExecutionEngine({
  storageManager,
  workerUrl = "./workers/pyodide-worker.js",
  onStatus = null,
  onStream = null,
  pdfInspector = inspectPdfBuffer
} = {}) {
  const sessions = new Map();
  const MAX_ACTIVE_WORKERS = 3;

  function normalizeSessionKey(chatId) {
    if (chatId === null || chatId === undefined) return "__default__";
    return String(chatId).trim() || "__default__";
  }

  function evictIdleWorkers(excludeKey) {
    let activeCount = 0;
    const idleSessions = [];
    for (const [k, s] of sessions.entries()) {
      if (s.worker) {
        activeCount++;
        if (k !== excludeKey && s.pendingRequests.size === 0) {
          idleSessions.push(s);
        }
      }
    }
    idleSessions.sort((a, b) => a.lastUsedAt - b.lastUsedAt);
    while (activeCount >= MAX_ACTIVE_WORKERS && idleSessions.length > 0) {
      const victim = idleSessions.shift();
      terminateSessionWorker(victim, "Límite de entornos Python activos; se liberó memoria inactiva.");
      activeCount--;
    }
  }

  function getSession(chatId) {
    const key = normalizeSessionKey(chatId);
    let session = sessions.get(key);
    if (!session || session.disposed) {
      session = {
        chatId: key,
        worker: null,
        disposed: false,
        lastUsedAt: Date.now(),
        mountedInputSig: "",
        mountedOutputsLoaded: false,
        requestSeq: 0,
        queue: Promise.resolve(),
        pendingRequests: new Map()
      };
      sessions.set(key, session);
    }
    session.lastUsedAt = Date.now();
    return session;
  }

  function terminateSessionWorker(session, reason = "Ejecución cancelada", errorOverride = null) {
    if (!session) return;
    if (session.worker) {
      session.worker.terminate();
      session.worker = null;
    }
    session.mountedInputSig = "";
    session.mountedOutputsLoaded = false;
    for (const [, entry] of session.pendingRequests) {
      clearTimeout(entry.timer);
      entry.reject(errorOverride || new Error(reason));
    }
    session.pendingRequests.clear();
  }

  function terminate(chatId = null, reason = "Ejecución cancelada") {
    if (chatId !== null && chatId !== undefined && chatId !== "") {
      const key = normalizeSessionKey(chatId);
      const session = sessions.get(key);
      if (session) {
        session.disposed = true;
        terminateSessionWorker(session, reason, new DOMException(reason, "AbortError"));
        sessions.delete(key);
      }
      return;
    }
    for (const session of sessions.values()) {
      session.disposed = true;
      terminateSessionWorker(session, reason, new DOMException(reason, "AbortError"));
    }
    sessions.clear();
  }

  function ensureWorker(session) {
    if (session.worker) return session.worker;
    if (typeof Worker === "undefined") {
      throw new Error("Web Workers no están disponibles en este entorno.");
    }
    evictIdleWorkers(session.chatId);
    const instance = new Worker(workerUrl, { type: "module" });
    instance.onmessage = (event) => {
      const msg = event.data || {};
      const entry = session.pendingRequests.get(msg.id);
      if (!entry) return;
      if (msg.type === "status") {
        entry.onStatus?.(msg.status, session.chatId);
        onStatus?.(msg.status, session.chatId);
        return;
      }
      if (msg.type === "stream") {
        entry.onStream?.(msg.stream, msg.text, session.chatId);
        onStream?.(msg.stream, msg.text, session.chatId);
        return;
      }
      if (msg.type === "result") {
        clearTimeout(entry.timer);
        session.pendingRequests.delete(msg.id);
        if (msg.ok === false && msg.error) {
          entry.reject(new Error(msg.error));
        } else {
          entry.resolve(msg.data ?? msg);
        }
      }
    };
    instance.onerror = (err) => {
      const message = err?.message || "Error interno en el Worker de Python";
      terminateSessionWorker(session, message);
    };
    session.worker = instance;
    return instance;
  }

  function callWorker(session, action, payload = {}, { timeoutMs = 45000, signal = null, transfer = [], localOnStatus = null, localOnStream = null } = {}) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        return reject(new DOMException("Detenido", "AbortError"));
      }
      const instance = ensureWorker(session);
      const id = `req_${++session.requestSeq}`;

      const abortHandler = () => {
        terminateSessionWorker(session, "Detenido por el usuario", new DOMException("Detenido por el usuario", "AbortError"));
        reject(new DOMException("Detenido", "AbortError"));
      };
      if (signal) {
        signal.addEventListener("abort", abortHandler, { once: true });
      }

      const timer = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", abortHandler);
        terminateSessionWorker(session, `Tiempo de espera excedido (${Math.round(timeoutMs / 1000)} s). El entorno Python se reinició.`);
      }, timeoutMs);

      session.pendingRequests.set(id, {
        timer,
        onStatus: localOnStatus,
        onStream: localOnStream,
        resolve: (val) => {
          if (signal) signal.removeEventListener("abort", abortHandler);
          resolve(val);
        },
        reject: (err) => {
          if (signal) signal.removeEventListener("abort", abortHandler);
          reject(err);
        }
      });

      instance.postMessage({ id, action, payload }, transfer);
    });
  }

  async function syncSessionFiles(session, chat, { signal = null } = {}) {
    if (!chat?.id) return;
    const attachmentMeta = [];
    const usedInputNames = new Set();
    for (const msg of (chat.messages || [])) {
      if (msg.role === "user" && Array.isArray(msg.attachments)) {
        for (const att of msg.attachments) {
          if (att?.id && att?.name) attachmentMeta.push(att);
        }
      }
    }
    const inputSig = `${chat.id}:${attachmentMeta.map(a => a.id).join(",")}`;
    if (session.worker && session.mountedOutputsLoaded && session.mountedInputSig === inputSig) return;

    const hadWorker = Boolean(session.worker);
    const inputs = [];
    const outputs = [];
    const transfer = [];

    if (storageManager) {
      for (const att of attachmentMeta) {
        const record = await storageManager.getAttachment(att.id);
        if (record?.blob) {
          const buf = await record.blob.arrayBuffer();
          transfer.push(buf);
          const safeBase = String(att.name || "archivo").replace(/[/\\]/g, "_") || "archivo";
          let mountName = safeBase;
          let count = 2;
          while (usedInputNames.has(mountName)) {
            mountName = `${count++}_${safeBase}`;
          }
          usedInputNames.add(mountName);
          inputs.push({ name: mountName, bytes: buf });
        }
      }

      if (!session.mountedOutputsLoaded) {
        const existingOutputs = await storageManager.getGeneratedFilesByChat(chat.id);
        for (const out of existingOutputs) {
          if (out?.blob && out?.name) {
            const buf = await out.blob.arrayBuffer();
            transfer.push(buf);
            const relPath = String(out.path || "").startsWith("/mnt/data/output/")
              ? String(out.path).slice("/mnt/data/output/".length)
              : out.name;
            outputs.push({ name: out.name, relativePath: relPath, bytes: buf });
          }
        }
      }
    }

    await callWorker(session, "mount_files", { inputs, outputs }, { timeoutMs: hadWorker ? 90000 : 150000, signal, transfer });
    session.mountedOutputsLoaded = true;
    session.mountedInputSig = inputSig;
  }

  function runExclusive(chatId, task) {
    const session = getSession(chatId);
    const next = session.queue.catch(() => {}).then(() => {
      if (session.disposed) {
        throw new DOMException("Sesión cancelada", "AbortError");
      }
      session.lastUsedAt = Date.now();
      return task(session);
    });
    session.queue = next;
    return next;
  }

  return {
    terminate,

    async executePython({ chat, messageId, code, timeoutSec = 35, packages = [], signal = null, onStatus: localStatus = null, onStream: localStream = null } = {}) {
      return runExclusive(chat?.id, async (session) => {
        const hadWorker = Boolean(session.worker);
        await syncSessionFiles(session, chat, { signal });
        const clampedSec = Math.max(5, Math.min(90, Number(timeoutSec) || 35));
        // Allow extra startup & micropip download time on first Pyodide load
        const timeoutMs = (clampedSec + (hadWorker ? 25 : 120)) * 1000;

        const raw = await callWorker(session, "execute_python", {
          code: String(code || ""),
          packages: Array.isArray(packages) ? packages : []
        }, {
          timeoutMs,
          signal,
          localOnStatus: localStatus,
          localOnStream: localStream
        });

        const savedFiles = [];
        const existingForChat = raw?.ok && storageManager && chat?.id
          ? await storageManager.getGeneratedFilesByChat(chat.id)
          : [];
        if (raw?.ok) {
          for (const item of (raw?.files_created || [])) {
            const mime = inferMimeTypeFromName(item.name);
            const blob = new Blob([item.buffer], { type: mime });
            const matchedExisting = existingForChat.find(e => (e.path && item.path) ? e.path === item.path : e.name === item.name);
            const fileId = matchedExisting?.fileId || makeFileId();
            const record = {
              fileId,
              chatId: chat?.id || "",
              messageId: messageId || "",
              name: item.name,
              path: item.path,
              mime,
              size: Number(item.size || blob.size || 0),
              createdAt: new Date().toISOString(),
              blob
            };
            if (storageManager) {
              await storageManager.saveGeneratedFile(record);
            }
            savedFiles.push({
              fileId,
              name: record.name,
              path: record.path,
              mime: record.mime,
              size: record.size,
              isImage: mime.startsWith("image/")
            });
          }
        }

        return {
          ok: Boolean(raw?.ok),
          error: raw?.error || null,
          stdout: String(raw?.stdout || ""),
          stderr: String(raw?.stderr || ""),
          duration_ms: Number(raw?.duration_ms || 0),
          files_created: savedFiles
        };
      });
    },

    async manageFiles({ chat, action = "list", path = "/mnt/data", content = "", signal = null } = {}) {
      return runExclusive(chat?.id, async (session) => {
        await syncSessionFiles(session, chat, { signal });
        const normalizedAction = String(action || "list").toLowerCase();
        if (normalizedAction === "list") {
          return callWorker(session, "list_files", { path }, { timeoutMs: 25000, signal });
        }
        if (normalizedAction === "read") {
          return callWorker(session, "read_file", { path, asText: true, maxChars: 24000 }, { timeoutMs: 25000, signal });
        }
        if (normalizedAction === "write") {
          const writeRes = await callWorker(session, "write_file", { path, content }, { timeoutMs: 25000, signal });
          if (writeRes?.path?.startsWith("/mnt/data/output/") && storageManager && chat?.id) {
            const fileName = writeRes.path.split("/").pop() || "archivo";
            const mime = inferMimeTypeFromName(fileName);
            const blob = new Blob([String(content ?? "")], { type: mime });
            const existing = (await storageManager.getGeneratedFilesByChat(chat.id)).find(e => e.path === writeRes.path);
            const fileId = existing?.fileId || makeFileId();
            const createdAt = new Date().toISOString();
            await storageManager.saveGeneratedFile({
              fileId,
              chatId: chat.id,
              messageId: "",
              name: fileName,
              path: writeRes.path,
              mime,
              size: blob.size,
              createdAt,
              blob
            });
            return {
              ...writeRes,
              savedFile: { fileId, name: fileName, path: writeRes.path, mime, size: blob.size, createdAt }
            };
          }
          return writeRes;
        }
        throw new Error(`Acción sandbox_files no soportada: ${action}`);
      });
    },

    async inspectDocument({ chat, path = "", pages = [1, 2, 3], renderImages = true, signal = null } = {}) {
      return runExclusive(chat?.id, async (session) => {
        const hadWorker = Boolean(session.worker);
        await syncSessionFiles(session, chat, { signal });
        const cleanPath = String(path || "").trim();
        if (!cleanPath) throw new Error("Debes especificar la ruta del documento en /mnt/data.");
        const lower = cleanPath.toLowerCase();

        if (lower.endsWith(".pdf")) {
          const fileData = await callWorker(session, "read_file", { path: cleanPath, asText: false }, { timeoutMs: 30000, signal });
          const inspection = await pdfInspector(fileData.buffer, {
            pages,
            maxPages: 4,
            scale: 1.4,
            renderImages
          });
          return {
            ok: true,
            path: fileData.path,
            size_bytes: fileData.size,
            ...inspection
          };
        }

        // DOCX, XLSX, PPTX, CSV, TSV inspected in Pyodide
        const script = buildOfficeInspectionPython(cleanPath);
        const raw = await callWorker(session, "execute_python", { code: script }, { timeoutMs: hadWorker ? 75000 : 150000, signal });
        if (!raw?.ok) {
          throw new Error(raw?.error || raw?.stderr || "No se pudo inspeccionar el documento.");
        }
        try {
          const parsed = JSON.parse(String(raw.stdout || "{}").trim().split("\n").pop() || "{}");
          return { ok: true, ...parsed, renderedImages: [] };
        } catch {
          return { ok: true, path: cleanPath, raw: raw.stdout, renderedImages: [] };
        }
      });
    }
  };
}
