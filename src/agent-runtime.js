// Tool traces remain available to the user, but only a bounded payload is sent
// back into the model loop. This prevents one verbose command or file from
// consuming the entire per-minute input-token budget on every following step.
const MAX_MODEL_RESULT_CHARS = 48_000;
const MAX_STORED_WRITE_CONTENT = 32_000;

const TOOL_DEFINITIONS = Object.freeze({
  list_directory: Object.freeze({
    name: "list_directory",
    description: "Lista los archivos y carpetas inmediatos de una ruta. Las rutas relativas se resuelven desde el workspace concedido.",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        path: Object.freeze({ type: "STRING", description: "Ruta absoluta o relativa. Usa . para la raíz del workspace." })
      }),
      required: Object.freeze(["path"])
    })
  }),
  read_text_file: Object.freeze({
    name: "read_text_file",
    description: "Lee un archivo de texto. Úsala antes de modificar un archivo existente.",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        path: Object.freeze({ type: "STRING", description: "Ruta absoluta o relativa del archivo." }),
        max_bytes: Object.freeze({ type: "INTEGER", description: "Máximo de bytes a leer, entre 1 y 200000." })
      }),
      required: Object.freeze(["path"])
    })
  }),
  write_text_file: Object.freeze({
    name: "write_text_file",
    description: "Crea o reemplaza atómicamente un archivo de texto. Solo está disponible cuando el modo permite escritura.",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        path: Object.freeze({ type: "STRING", description: "Ruta absoluta o relativa del archivo." }),
        content: Object.freeze({ type: "STRING", description: "Contenido UTF-8 completo que se escribirá." })
      }),
      required: Object.freeze(["path", "content"])
    })
  }),
  run_command: Object.freeze({
    name: "run_command",
    description: "Ejecuta un programa con argumentos separados. No uses operadores de shell; pasa cada argumento en args.",
    parameters: Object.freeze({
      type: "OBJECT",
      properties: Object.freeze({
        program: Object.freeze({ type: "STRING", description: "Ejecutable, por ejemplo rg, git, npm o cargo." }),
        args: Object.freeze({ type: "ARRAY", items: Object.freeze({ type: "STRING" }), description: "Argumentos separados del programa." }),
        cwd: Object.freeze({ type: "STRING", description: "Directorio de trabajo; se usa el workspace cuando se omite." }),
        network: Object.freeze({ type: "BOOLEAN", description: "Indica si el comando necesita red. En modo Agente requiere aprobación." }),
        timeout_ms: Object.freeze({ type: "INTEGER", description: "Tiempo máximo entre 1000 y 120000 ms." })
      }),
      required: Object.freeze(["program"])
    })
  })
});

function cloneJson(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

export function getToolDeclarations(mode) {
  if (mode === "read") {
    return [cloneJson(TOOL_DEFINITIONS.list_directory), cloneJson(TOOL_DEFINITIONS.read_text_file)];
  }
  if (mode === "agent" || mode === "full") {
    return Object.values(TOOL_DEFINITIONS).map(cloneJson);
  }
  return [];
}

export function extractFunctionCalls(parts = []) {
  return parts
    .filter(part => part && typeof part.functionCall?.name === "string")
    .map(part => ({
      id: typeof part.functionCall.id === "string" ? part.functionCall.id : undefined,
      name: part.functionCall.name,
      args: part.functionCall.args && typeof part.functionCall.args === "object" ? cloneJson(part.functionCall.args) : {}
    }));
}

export function makeFunctionResponsePart(call, response) {
  const functionResponse = {
    name: call.name,
    response: cloneJson(response)
  };
  if (call.id) functionResponse.id = call.id;
  return { functionResponse };
}

function clipText(value, limit) {
  const text = String(value ?? "");
  return text.length > limit ? `${text.slice(0, limit)}\n…[resultado recortado]` : text;
}

export function compactToolResult(name, value) {
  if (name === "list_directory" && Array.isArray(value)) {
    return {
      entries: value.slice(0, 500),
      totalEntries: value.length,
      truncated: value.length > 500
    };
  }
  if (name === "read_text_file" && value && typeof value === "object") {
    return { ...value, content: clipText(value.content, MAX_MODEL_RESULT_CHARS) };
  }
  if (name === "run_command" && value && typeof value === "object") {
    return {
      ...value,
      stdout: clipText(value.stdout, 24_000),
      stderr: clipText(value.stderr, 12_000)
    };
  }
  if (name === "execute_python" && value && typeof value === "object") {
    return {
      ...value,
      stdout: clipText(value.stdout, 12_000),
      stderr: clipText(value.stderr, 8_000)
    };
  }
  if (name === "sandbox_files" && value && typeof value === "object") {
    return {
      ...value,
      content: typeof value.content === "string" ? clipText(value.content, 24_000) : value.content,
      files: Array.isArray(value.files) ? value.files.slice(0, 300) : value.files
    };
  }
  if (name === "inspect_generated_document" && value && typeof value === "object") {
    const clean = { ...value };
    if (Array.isArray(clean.renderedImages)) {
      clean.renderedPageCount = clean.renderedImages.length;
      delete clean.renderedImages;
    }
    return clean;
  }
  const cloned = cloneJson(value);
  const serialized = JSON.stringify(cloned);
  if (!serialized) return cloned ?? null;
  if (serialized.length <= MAX_MODEL_RESULT_CHARS) return cloned;
  return {
    truncated: true,
    preview: clipText(serialized, MAX_MODEL_RESULT_CHARS)
  };
}

export function persistableParts(parts = []) {
  const cloned = cloneJson(parts) || [];
  for (const part of cloned) {
    const call = part?.functionCall;
    if (call?.name === "write_text_file" && typeof call.args?.content === "string" && call.args.content.length > MAX_STORED_WRITE_CONTENT) {
      const length = call.args.content.length;
      call.args.content = `${call.args.content.slice(0, MAX_STORED_WRITE_CONTENT)}\n…[${length - MAX_STORED_WRITE_CONTENT} caracteres omitidos del historial]`;
    }
  }
  return cloned;
}

export function summarizeToolCall(call) {
  const args = call?.args || {};
  if (call?.name === "send_sticker") return `Sticker ${String(args.sticker_id || args.stickerId || "")}`.trim();
  if (call?.name === "generate_image") return `Generar imagen`;
  if (call?.name === "execute_python") return `Ejecutar Python`;
  if (call?.name === "sandbox_files") return `Archivos (${String(args.action || "list")}) ${String(args.path || "/mnt/data")}`;
  if (call?.name === "inspect_generated_document") return `Inspeccionar ${String(args.path || "documento")}`;
  if (call?.name === "list_directory") return `Listar ${String(args.path || ".")}`;
  if (call?.name === "read_text_file") return `Leer ${String(args.path || "archivo")}`;
  if (call?.name === "write_text_file") return `Escribir ${String(args.path || "archivo")}`;
  if (call?.name === "run_command") {
    const command = [args.program, ...(Array.isArray(args.args) ? args.args : [])].filter(Boolean).join(" ");
    return `Ejecutar ${clipText(command, 120)}`;
  }
  return `Herramienta ${String(call?.name || "desconocida")}`;
}

export function mergeUsage(target, usage = {}) {
  const fields = ["totalTokenCount", "promptTokenCount", "candidatesTokenCount", "thoughtsTokenCount"];
  for (const field of fields) target[field] = Number(target[field] || 0) + Number(usage[field] || 0);
  return target;
}

const publicApi = Object.freeze({
  getToolDeclarations,
  extractFunctionCalls,
  makeFunctionResponsePart,
  compactToolResult,
  persistableParts,
  summarizeToolCall,
  mergeUsage
});

if (typeof window !== "undefined") {
  window.ReverieAgentRuntime = publicApi;
  document.documentElement.dataset.agentRuntime = "ready";
}
