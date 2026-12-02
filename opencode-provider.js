/**
 * Reverie Studio - OpenCode Go Provider Integration
 * Handles OpenAI-compatible payload transformation, SSE stream parsing,
 * reasoning/thought capture, and model discovery for OpenCode Go.
 */

export const OPENCODE_BASE_URL = "https://opencode.ai/inference/go/openai/v1";

export function resolveOpenCodeEndpoint(baseUrl = OPENCODE_BASE_URL) {
  let clean = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!clean || clean.includes("opencode.ai/zen/go/v1")) {
    clean = OPENCODE_BASE_URL;
  }
  if (typeof window !== "undefined" && window.location) {
    const isHttpOrigin = window.location.protocol === "http:" || window.location.protocol === "https:";
    if (isHttpOrigin && !window.__TAURI_INTERNALS__ && (clean.includes("opencode.ai/inference/go/openai/v1") || clean.includes("opencode.ai") || clean === "/api/opencode")) {
      return "/api/opencode";
    }
  }
  return clean;
}

export const DEFAULT_OPENCODE_MODELS = [
  { id: "deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash", description: "Razonamiento y código de alta velocidad" },
  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", description: "Modelo insignia para razonamiento y código" },
  { id: "qwen4-max", name: "Qwen 4 Max", description: "Programación, herramientas y análisis avanzado" },
  { id: "qwen3.8-max", name: "Qwen 3.8 Max", description: "Análisis complejo y generación de código" },
  { id: "glm-5.3", name: "GLM 5.3", description: "Razonamiento estructurado y proyectos complejos" },
  { id: "glm-5.3-flash", name: "GLM 5.3 Flash", description: "Respuestas ágiles con herramientas" },
  { id: "kimi-k3.1-pro", name: "Kimi K3.1 Pro", description: "Razonamiento avanzado de contexto largo" },
  { id: "minimax-m3", name: "MiniMax M3", description: "Síntesis y razonamiento de contexto muy largo" },
  { id: "grok-4.7", name: "Grok 4.7", description: "Razonamiento rápido y ejecución de herramientas" },
  { id: "gpt-5.6-luna", name: "GPT 5.6 Luna", description: "Propósito general y herramientas agénticas" },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", description: "Ejecución rápida de código y herramientas" }
];

export const OPENCODE_MODEL_SPECS = {
  "deepseek-r1": { inputTokenLimit: 64000, outputTokenLimit: 8192, thinking: true, displayName: "DeepSeek R1" },
  "deepseek-v4.1-flash": { inputTokenLimit: 1000000, outputTokenLimit: 384000, thinking: true, displayName: "DeepSeek V4.1 Flash" },
  "deepseek-v4-pro": { inputTokenLimit: 1000000, outputTokenLimit: 384000, thinking: true, displayName: "DeepSeek V4 Pro" },
  "deepseek-v3": { inputTokenLimit: 64000, outputTokenLimit: 8192, thinking: false, displayName: "DeepSeek V3" },
  "qwen4-max": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Qwen 4 Max" },
  "qwen3.8-max": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Qwen 3.8 Max" },
  "qwen3.8-flash": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Qwen 3.8 Flash" },
  "qwen-2.5-coder-32b": { inputTokenLimit: 32768, outputTokenLimit: 8192, thinking: false, displayName: "Qwen 2.5 Coder 32B" },
  "glm-5.3": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "GLM 5.3" },
  "glm-5.3-flash": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "GLM 5.3 Flash" },
  "glm-4-9b-chat": { inputTokenLimit: 128000, outputTokenLimit: 4096, thinking: false, displayName: "GLM-4 9B Chat" },
  "kimi-k3.1-pro": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Kimi K3.1 Pro" },
  "kimi-k1.5": { inputTokenLimit: 128000, outputTokenLimit: 4096, thinking: false, displayName: "Kimi K1.5" },
  "minimax-m3": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "MiniMax M3" },
  "minimax-01": { inputTokenLimit: 1000000, outputTokenLimit: 8192, thinking: false, displayName: "MiniMax-01" },
  "grok-4.7": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Grok 4.7" },
  "gpt-5.6-luna": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "GPT 5.6 Luna" },
  "gpt-6-luna": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "GPT 6 Luna" },
  "claude-haiku-5-5": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Claude Haiku 5.5" },
  "gemini-4-argon": { inputTokenLimit: 1000000, outputTokenLimit: 131072, thinking: true, displayName: "Gemini 4 Argon" }
};

const KNOWN_OPENCODE_PREFIXES = [
  "opencode/",
  "deepseek-",
  "qwen",
  "glm-",
  "kimi",
  "minimax-",
  "grok-",
  "gpt-",
  "claude-",
  "mimo-",
  "hy3",
  "hy4",
  "longcat-",
  "step-",
  "muse-spark-",
  "iceman-",
  "beam-"
];

/**
 * Determines whether a model name belongs to OpenCode Go.
 */
export function isOpenCodeModel(modelName = "") {
  if (typeof modelName !== "string") return false;
  const clean = modelName.trim().toLowerCase();
  if (KNOWN_OPENCODE_PREFIXES.some(prefix => clean.startsWith(prefix))) return true;
  if (Object.prototype.hasOwnProperty.call(OPENCODE_MODEL_SPECS, clean)) return true;
  return DEFAULT_OPENCODE_MODELS.some(m => m.id === clean);
}

/**
 * Normalizes model identifier for OpenCode Go API.
 */
export function normalizeOpenCodeModel(modelName = "") {
  const clean = String(modelName || "").trim();
  if (clean.toLowerCase().startsWith("opencode/")) {
    return clean.slice(9);
  }
  return clean;
}

/**
 * Transforms Reverie chat messages and system instruction to OpenAI-compatible messages array.
 */
export function toOpenAiMessages({ chatMessages = [], systemInstruction = "", memoryBlock = "", imageAttachmentsEnabled = true } = {}) {
  const messages = [];

  // 1. System message. Memory is never concatenated here: it is untrusted
  // historical data and must stay in the user layer, mirroring the Gemini
  // path (injectMemoryContext), so it never gains system authority.
  const fullSystem = String(systemInstruction || "").trim();
  if (fullSystem) {
    messages.push({ role: "system", content: fullSystem });
  }

  // 2. Chat history
  for (const msg of chatMessages) {
    if (!msg || typeof msg !== "object") continue;
    const role = msg.role === "model" ? "assistant" : "user";
    const baseText = String(msg.content || "");

    // If message contains image attachments, format as multi-part content.
    // When the target model cannot see images, they degrade into an explicit
    // textual note instead of an image_url part that the API would reject.
    const imageAttachments = Array.isArray(msg.attachments)
      ? msg.attachments.filter(att => att && att.type && att.type.startsWith("image/") && att.dataUrl)
      : [];

    // Non-image attachments travel as extracted text (plain files read
    // directly, PDFs/audio/video turned into text upstream). Attachments
    // that could not be read degrade into an explicit note instead of
    // disappearing silently.
    const textAttachments = Array.isArray(msg.attachments)
      ? msg.attachments.filter(att => att && typeof att.textContent === "string" && att.textContent.trim())
      : [];
    const unreadableAttachments = Array.isArray(msg.attachments)
      ? msg.attachments.filter(att => att && !att.textContent && !(att.type || "").startsWith("image/"))
      : [];

    let textContent = baseText;
    for (const att of textAttachments) {
      const block = `[Archivo adjunto: ${att.name || "documento"}${att.type ? ` · ${att.type}` : ""}]\n${String(att.textContent)}`;
      textContent = `${textContent}${textContent ? "\n\n" : ""}${block}`;
    }
    if (unreadableAttachments.length) {
      const note = unreadableAttachments
        .map(att => `[Archivo adjunto que este modelo no puede leer: ${att.name || "archivo"}${att.type ? ` (${att.type})` : ""}.]`)
        .join(" ");
      textContent = `${textContent}${textContent ? "\n\n" : ""}${note}`;
    }

    if (imageAttachments.length > 0 && role === "user") {
      if (!imageAttachmentsEnabled) {
        const note = `[${imageAttachments.length === 1 ? "Imagen adjunta" : `${imageAttachments.length} imágenes adjuntas`} que este modelo no puede ver${imageAttachments[0]?.name ? ` (${imageAttachments.map(img => img.name).join(", ")})` : ""}.]`;
        messages.push({ role, content: `${textContent}${textContent ? "\n\n" : ""}${note}` });
        continue;
      }
      const parts = [{ type: "text", text: textContent }];
      for (const img of imageAttachments) {
        parts.push({
          type: "image_url",
          image_url: { url: img.dataUrl }
        });
      }
      messages.push({ role, content: parts });
    } else {
      messages.push({ role, content: textContent });
    }
  }

  // 3. Memory injection: prefixed to the last user message as untrusted
  // historical data. If no user message exists, the block is dropped.
  const trimmedMemory = String(memoryBlock || "").trim();
  if (trimmedMemory) {
    for (let index = messages.length - 1; index >= 0; index--) {
      const candidate = messages[index];
      if (candidate.role !== "user") continue;
      if (typeof candidate.content === "string") {
        candidate.content = `${trimmedMemory}\n\n${candidate.content}`;
      } else if (Array.isArray(candidate.content)) {
        const firstTextPart = candidate.content.find(part => part?.type === "text");
        if (firstTextPart) {
          firstTextPart.text = `${trimmedMemory}\n\n${firstTextPart.text}`;
        } else {
          candidate.content.unshift({ type: "text", text: trimmedMemory });
        }
      }
      break;
    }
  }

  return messages;
}

const OPENAI_SCHEMA_TYPE_MAP = Object.freeze({
  OBJECT: "object", ARRAY: "array", STRING: "string",
  INTEGER: "integer", NUMBER: "number", BOOLEAN: "boolean"
});

/**
 * Converts a Gemini-style JSON schema (uppercase "OBJECT"/"STRING"/...)
 * into the lowercase form the OpenAI-compatible endpoint expects.
 * String fields like description, enum and property names pass through.
 */
export function normalizeJsonSchemaForOpenAi(schema) {
  if (Array.isArray(schema)) return schema.map(normalizeJsonSchemaForOpenAi);
  if (!schema || typeof schema !== "object") return schema;
  const normalized = {};
  const hasStringType = typeof schema.type === "string" && schema.type.trim().length > 0;
  if (hasStringType) {
    normalized.type = OPENAI_SCHEMA_TYPE_MAP[schema.type.toUpperCase()] || schema.type.toLowerCase();
  }
  for (const [key, value] of Object.entries(schema)) {
    if (key === "type" && hasStringType) continue;
    normalized[key] = normalizeJsonSchemaForOpenAi(value);
  }
  return normalized;
}

/**
 * Transforms function declarations into OpenAI tools format.
 */
export function toOpenAiTools(functionDeclarations = []) {
  if (!Array.isArray(functionDeclarations) || functionDeclarations.length === 0) return undefined;
  return functionDeclarations.map(fn => ({
    type: "function",
    function: {
      name: fn.name,
      description: fn.description || "",
      parameters: normalizeJsonSchemaForOpenAi(fn.parameters) || { type: "object", properties: {} }
    }
  }));
}

/**
 * Parses an SSE text chunk from OpenCode Go / OpenAI compatible endpoint.
 * Handles both delta.reasoning_content and inline <think>...</think> tags.
 */
export function createOpenAiStreamProcessor({ onContent, onThought, onToolCall, onUsage } = {}) {
  let inThinkTag = false;
  let tagCarry = "";

  function emitSegmentedText(rawText, { isFinal = false } = {}) {
    let text = `${tagCarry}${String(rawText || "")}`;
    tagCarry = "";

    while (text) {
      const openIdx = inThinkTag ? -1 : text.indexOf("<think>");
      const closeIdx = inThinkTag ? text.indexOf("</think>") : -1;

      if (!inThinkTag && openIdx >= 0) {
        const before = text.slice(0, openIdx);
        if (before) onContent?.(before);
        inThinkTag = true;
        text = text.slice(openIdx + 7);
        continue;
      }

      if (inThinkTag && closeIdx >= 0) {
        const thoughtPart = text.slice(0, closeIdx);
        if (thoughtPart) onThought?.(thoughtPart);
        inThinkTag = false;
        text = text.slice(closeIdx + 8);
        continue;
      }

      // Hold a trailing partial tag (e.g. "<thi" or "</thin") until the next chunk
      if (!isFinal) {
        const expectedTag = inThinkTag ? "</think>" : "<think>";
        for (let len = Math.min(text.length, expectedTag.length - 1); len >= 1; len--) {
          if (expectedTag.startsWith(text.slice(-len))) {
            tagCarry = text.slice(-len);
            text = text.slice(0, -len);
            break;
          }
        }
      }

      if (text) {
        if (inThinkTag) onThought?.(text);
        else onContent?.(text);
      }
      break;
    }
  }

  function applyMessagePayload(payloadObj) {
    if (!payloadObj || typeof payloadObj !== "object") return;
    const reasoning = payloadObj.reasoning_content ?? payloadObj.reasoning;
    if (typeof reasoning === "string" && reasoning) {
      onThought?.(reasoning);
    }
    if (typeof payloadObj.content === "string" && payloadObj.content) {
      emitSegmentedText(payloadObj.content);
    }
    if (Array.isArray(payloadObj.tool_calls)) {
      payloadObj.tool_calls.forEach((tc, idx) => {
        if (!tc || typeof tc !== "object") return;
        const normalizedTc = tc.index === undefined ? { ...tc, index: idx } : tc;
        onToolCall?.(normalizedTc);
      });
    }
  }

  return {
    flush() {
      if (tagCarry) emitSegmentedText("", { isFinal: true });
    },
    processPayload(chunk) {
      if (!chunk || typeof chunk !== "object") return;
      if (chunk.error) {
        throw new Error(`Error API OpenCode Go: ${chunk.error.message || JSON.stringify(chunk.error)}`);
      }
      const choice = chunk.choices?.[0];
      if (choice?.delta) {
        applyMessagePayload(choice.delta);
      } else if (choice?.message) {
        applyMessagePayload(choice.message);
      }
      if (chunk.usage) {
        onUsage?.(chunk.usage);
      }
    },
    processLine(line = "") {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (trimmed === "data: [DONE]" || trimmed === "[DONE]") {
        if (tagCarry) emitSegmentedText("", { isFinal: true });
        return;
      }
      const jsonStr = trimmed.startsWith("data:") ? trimmed.slice(5).trim() : (trimmed.startsWith("{") ? trimmed : "");
      if (!jsonStr || jsonStr === "[DONE]") {
        if (jsonStr === "[DONE]" && tagCarry) emitSegmentedText("", { isFinal: true });
        return;
      }

      let chunk;
      try {
        chunk = JSON.parse(jsonStr);
      } catch (e) {
        // Ignore unparseable fragments
        return;
      }
      this.processPayload(chunk);
    }
  };
}

function readChunkWithTimeout(reader, timeoutMs, signal) {
  if (!timeoutMs || timeoutMs <= 0) return reader.read();
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new DOMException("Detenido", "AbortError"));
    };
    if (signal?.aborted) return onAbort();
    if (signal) signal.addEventListener("abort", onAbort, { once: true });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reader.cancel().catch(() => {});
      reject(new Error(`La conexión con OpenCode Go se detuvo sin recibir datos durante ${Math.round(timeoutMs / 1000)} s.`));
    }, timeoutMs);

    reader.read().then(
      (res) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(res);
      },
      (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      }
    );
  });
}

/**
 * Streams a chat turn from OpenCode Go.
 */
export async function streamOpenCodeChatTurn({
  apiKey = "",
  baseUrl = OPENCODE_BASE_URL,
  model = "deepseek-v3",
  messages = [],
  tools = undefined,
  temperature = 0.7,
  topP = 0.95,
  maxTokens = 0,
  presencePenalty = 0.0,
  frequencyPenalty = 0.0,
  seed = null,
  stopSequences = null,
  responseFormat = null,
  sessionId = null,
  signal = null,
  idleTimeoutMs = 120000,
  onContent = null,
  onThought = null,
  onToolCall = null,
  onUsage = null
} = {}) {
  if (!apiKey) throw new Error("Falta la clave de API de OpenCode Go. Configúrala en Ajustes.");

  const targetModel = normalizeOpenCodeModel(model);
  const resolvedBase = resolveOpenCodeEndpoint(baseUrl);
  const endpoint = `${resolvedBase.replace(/\/+$/, "")}/chat/completions`;

  const payload = {
    model: targetModel,
    messages,
    temperature: Number(temperature),
    top_p: Number(topP),
    stream: true,
    stream_options: { include_usage: true }
  };

  if (Number(maxTokens) > 0) {
    payload.max_tokens = Math.trunc(Number(maxTokens));
  }
  if (typeof presencePenalty === "number" && presencePenalty !== 0) {
    payload.presence_penalty = presencePenalty;
  }
  if (typeof frequencyPenalty === "number" && frequencyPenalty !== 0) {
    payload.frequency_penalty = frequencyPenalty;
  }
  if (seed !== null && seed !== undefined && !Number.isNaN(Number(seed))) {
    payload.seed = Number(seed);
  }
  if (Array.isArray(stopSequences) && stopSequences.length > 0) {
    payload.stop = stopSequences.map(s => String(s).trim()).filter(Boolean).slice(0, 5);
  } else if (typeof stopSequences === "string" && stopSequences.trim()) {
    payload.stop = stopSequences.split(/[,\n]/).map(s => s.trim()).filter(Boolean).slice(0, 5);
  }
  if (responseFormat) {
    payload.response_format = typeof responseFormat === "object" ? responseFormat : { type: "json_object" };
  }
  if (Array.isArray(tools) && tools.length > 0) {
    payload.tools = tools;
  }

  const sid = sessionId || `ses_${Math.random().toString(36).slice(2, 12)}`;
  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${apiKey.trim()}`,
    "x-opencode-session": sid
  };
  const usesDefaultOpenCodeHost = isDefaultOpenCodeBase(baseUrl, resolvedBase);

  async function sendCompletionRequest(bodyPayload) {
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(bodyPayload),
        signal
      });
    } catch (err) {
      if (err.name === "AbortError") throw err;
      // Automatic fallback to local Vite/Pages proxy only when targeting OpenCode Go host
      if (usesDefaultOpenCodeHost && !endpoint.startsWith("/api/opencode") && typeof window !== "undefined") {
        try {
          response = await fetch("/api/opencode/chat/completions", {
            method: "POST",
            headers,
            body: JSON.stringify(bodyPayload),
            signal
          });
        } catch (fallbackErr) {
          if (fallbackErr.name === "AbortError") throw fallbackErr;
          throw new Error(`Error de conexión con OpenCode Go: ${err.message}. Comprueba tu conexión o endpoint en Ajustes.`);
        }
      } else {
        throw new Error(`Error de conexión con OpenCode Go: ${err.message}. Comprueba tu conexión o endpoint en Ajustes.`);
      }
    }
    return response;
  }

  let response = await sendCompletionRequest(payload);

  // Some strict gateways reject optional OpenAI fields (stream_options, seed, penalties, stop)
  if (!response.ok && (response.status === 400 || response.status === 422)) {
    const firstErrText = (await response.text()).slice(0, 3000);
    if (/stream_options|seed|presence_penalty|frequency_penalty|stop|unsupported|unrecognized|extra inputs/i.test(firstErrText)) {
      const compatPayload = { ...payload };
      delete compatPayload.stream_options;
      delete compatPayload.seed;
      delete compatPayload.presence_penalty;
      delete compatPayload.frequency_penalty;
      if (/stop/i.test(firstErrText)) delete compatPayload.stop;
      response = await sendCompletionRequest(compatPayload);
    } else {
      throw new Error(`Error API OpenCode Go (${response.status}): ${firstErrText}`);
    }
  }

  if (!response.ok) {
    const errorText = (await response.text()).slice(0, 3000);
    if (response.status === 401) {
      throw new Error("Clave de API de OpenCode Go no válida (401). Verifica tu suscripción o API key en opencode.ai.");
    }
    if (response.status === 429) {
      throw new Error("Límite de tasa excedido en OpenCode Go (429). Espera unos segundos antes de reintentar.");
    }
    throw new Error(`Error API OpenCode Go (${response.status}): ${errorText}`);
  }

  const processor = createOpenAiStreamProcessor({
    onContent,
    onThought,
    onToolCall,
    onUsage
  });

  const contentType = String(response.headers?.get?.("content-type") || "").toLowerCase();
  if (contentType.includes("application/json")) {
    const json = await response.json();
    if (json?.error) {
      throw new Error(`Error API OpenCode Go: ${json.error.message || JSON.stringify(json.error)}`);
    }
    processor.processPayload(json);
    processor.flush();
    return { success: true };
  }

  if (!response.body) throw new Error("La API de OpenCode Go no devolvió un flujo de respuesta (stream).");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await readChunkWithTimeout(reader, idleTimeoutMs, signal);
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      processor.processLine(line);
    }
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    processor.processLine(buffer);
  }
  processor.flush();

  return { success: true };
}

function isDefaultOpenCodeBase(baseUrl, resolvedBase) {
  if (!baseUrl || resolvedBase === "/api/opencode") return true;
  try {
    const parsed = new URL(String(baseUrl).trim());
    return parsed.hostname === "opencode.ai" || parsed.hostname.endsWith(".opencode.ai");
  } catch {
    return false;
  }
}

/**
 * Fetches available models from OpenCode Go.
 */
export async function fetchOpenCodeModels(apiKey = "", baseUrl = OPENCODE_BASE_URL) {
  const resolvedBase = resolveOpenCodeEndpoint(baseUrl);
  const endpoint = `${resolvedBase.replace(/\/+$/, "")}/models`;
  const headers = {};
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey.trim()}`;
  const usesDefaultOpenCodeHost = isDefaultOpenCodeBase(baseUrl, resolvedBase);

  let response;
  try {
    response = await fetch(endpoint, { headers });
  } catch (err) {
    if (usesDefaultOpenCodeHost && !endpoint.startsWith("/api/opencode") && typeof window !== "undefined") {
      try {
        response = await fetch("/api/opencode/models", { headers });
      } catch {
        return DEFAULT_OPENCODE_MODELS.map(m => m.id);
      }
    } else {
      return DEFAULT_OPENCODE_MODELS.map(m => m.id);
    }
  }

  if (!response.ok) return DEFAULT_OPENCODE_MODELS.map(m => m.id);
  try {
    const data = await response.json();
    if (Array.isArray(data.data)) {
      return data.data.map(item => item.id).filter(Boolean);
    }
    return DEFAULT_OPENCODE_MODELS.map(m => m.id);
  } catch {
    return DEFAULT_OPENCODE_MODELS.map(m => m.id);
  }
}

/**
 * Fetches remaining subscription usage from OpenCode Go.
 */
export async function fetchOpenCodeUsage(apiKey = "", baseUrl = OPENCODE_BASE_URL) {
  if (!apiKey) return null;
  const resolvedBase = resolveOpenCodeEndpoint(baseUrl);
  const endpoint = `${resolvedBase.replace(/\/+$/, "")}/usage`;
  const headers = { "Authorization": `Bearer ${apiKey.trim()}` };
  const usesDefaultOpenCodeHost = isDefaultOpenCodeBase(baseUrl, resolvedBase);

  let response;
  try {
    response = await fetch(endpoint, { headers });
  } catch (err) {
    if (usesDefaultOpenCodeHost && !endpoint.startsWith("/api/opencode") && typeof window !== "undefined") {
      try {
        response = await fetch("/api/opencode/usage", { headers });
      } catch {
        return null;
      }
    } else {
      return null;
    }
  }

  if (!response.ok) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}
