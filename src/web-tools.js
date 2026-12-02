export const WEB_TOOL_MODES = Object.freeze({
  off: Object.freeze({ id: "off", label: "Desactivada", description: "No se envían herramientas web al modelo." }),
  urls: Object.freeze({ id: "urls", label: "Leer URLs", description: "Lee únicamente enlaces públicos incluidos en el mensaje." }),
  search: Object.freeze({ id: "search", label: "Buscar + URLs", description: "Permite Google Search y lectura de enlaces públicos." })
});

export function normalizeWebToolMode(mode) {
  return Object.prototype.hasOwnProperty.call(WEB_TOOL_MODES, mode) ? mode : "off";
}

export function supportsGeminiWebTools(modelName = "") {
  return /^gemini-(?:2\.5|3)(?:[.-]|$)/i.test(String(modelName).replace(/^models\//i, ""));
}

export function supportsWebAndFunctionTools(modelName = "") {
  return /^gemini-3(?:[.-]|$)/i.test(String(modelName).replace(/^models\//i, ""));
}

export function buildGeminiWebTools(mode) {
  const normalized = normalizeWebToolMode(mode);
  if (normalized === "urls") return [{ url_context: {} }];
  if (normalized === "search") return [{ url_context: {} }, { google_search: {} }];
  return [];
}

function trimUrlPunctuation(value) {
  return String(value || "").replace(/[),.;!?\]}]+$/g, "");
}

function isPrivateIpv4(hostname) {
  const parts = hostname.split(".").map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 ||
    parts[0] === 127 ||
    parts[0] === 0 ||
    (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168);
}

export function isPublicWebUrl(value) {
  try {
    const url = new URL(trimUrlPunctuation(value));
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) return false;
    if (hostname === "::1" || hostname === "::" || hostname.startsWith("fe80:") || /^f[cd][0-9a-f]{2}:/i.test(hostname) || /^f[cd][0-9a-f]:/i.test(hostname)) return false;
    const mappedV4 = hostname.match(/^::ffff:([0-9a-f:.]+)$/i);
    if (mappedV4) {
      const suffix = mappedV4[1];
      if (suffix.includes(".")) return !isPrivateIpv4(suffix);
      const hexParts = suffix.split(":");
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (Number.isFinite(hi) && Number.isFinite(lo)) {
          return !isPrivateIpv4(`${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`);
        }
      }
      return false;
    }
    return !isPrivateIpv4(hostname);
  } catch (error) {
    return false;
  }
}

export function extractWebUrls(text, limit = 20) {
  const matches = String(text || "").match(/https?:\/\/[^\s<>"']+/gi) || [];
  const unique = [...new Set(matches.map(trimUrlPunctuation))];
  const publicUrls = unique.filter(isPublicWebUrl);
  const blockedUrls = unique.filter(url => !isPublicWebUrl(url));
  return {
    urls: publicUrls.slice(0, limit),
    blockedUrls,
    totalPublicUrls: publicUrls.length,
    truncated: publicUrls.length > limit
  };
}

function firstValue(object, ...keys) {
  for (const key of keys) {
    if (object && object[key] !== undefined) return object[key];
  }
  return undefined;
}

function safeSource(value = {}) {
  const url = String(value.url || "");
  if (!isPublicWebUrl(url)) return null;
  let fallbackTitle = url;
  try { fallbackTitle = new URL(url).hostname.replace(/^www\./, ""); } catch (error) {}
  return {
    url,
    title: String(value.title || fallbackTitle).slice(0, 240),
    kind: value.kind === "url" ? "url" : "search",
    status: String(value.status || "success")
  };
}

export function extractWebEvidence({ mode = "off", groundingMetadata, urlContextMetadata } = {}) {
  const normalizedMode = normalizeWebToolMode(mode);
  const grounding = groundingMetadata && typeof groundingMetadata === "object" ? groundingMetadata : {};
  const urlContext = urlContextMetadata && typeof urlContextMetadata === "object" ? urlContextMetadata : {};
  const chunks = firstValue(grounding, "groundingChunks", "grounding_chunks") || [];
  const queries = firstValue(grounding, "webSearchQueries", "web_search_queries") || [];
  const supports = firstValue(grounding, "groundingSupports", "grounding_supports") || [];
  const urlMetadata = firstValue(urlContext, "urlMetadata", "url_metadata") || [];
  const sources = [];

  for (const chunk of chunks) {
    const web = chunk?.web || chunk?.web_chunk || {};
    const source = safeSource({
      url: firstValue(web, "uri", "url"),
      title: firstValue(web, "title", "domain"),
      kind: "search"
    });
    if (source) sources.push(source);
  }

  const retrievals = [];
  for (const item of urlMetadata) {
    const url = String(firstValue(item, "retrievedUrl", "retrieved_url") || "");
    const status = String(firstValue(item, "urlRetrievalStatus", "url_retrieval_status") || "unknown");
    retrievals.push({ url, status });
    const source = safeSource({ url, kind: "url", status });
    if (source) sources.push(source);
  }

  const deduplicated = [];
  const seen = new Set();
  for (const source of sources) {
    if (seen.has(source.url)) continue;
    seen.add(source.url);
    deduplicated.push(source);
  }

  return {
    version: 1,
    mode: normalizedMode,
    queries: [...new Set(queries.map(value => String(value)).filter(Boolean))],
    sources: deduplicated,
    retrievals,
    supports: Array.isArray(supports) ? supports : []
  };
}

export function mergeWebEvidence(...evidenceItems) {
  const valid = evidenceItems.filter(item => item && typeof item === "object");
  if (!valid.length) return null;
  const mode = valid.map(item => normalizeWebToolMode(item.mode)).find(item => item === "search") ||
    valid.map(item => normalizeWebToolMode(item.mode)).find(item => item === "urls") || "off";
  const sources = [];
  const seenSources = new Set();
  for (const item of valid) {
    for (const rawSource of (item.sources || [])) {
      const source = safeSource(rawSource);
      if (!source || seenSources.has(source.url)) continue;
      seenSources.add(source.url);
      sources.push(source);
    }
  }
  return {
    version: 1,
    mode,
    queries: [...new Set(valid.flatMap(item => item.queries || []).map(String).filter(Boolean))],
    sources,
    retrievals: valid.flatMap(item => Array.isArray(item.retrievals) ? item.retrievals : []),
    supports: valid.flatMap(item => Array.isArray(item.supports) ? item.supports : [])
  };
}

export function buildWebEvidenceContextText(evidence) {
  if (!evidence || typeof evidence !== "object") return "";
  const sources = Array.isArray(evidence.sources) ? evidence.sources.slice(0, 20) : [];
  const queries = Array.isArray(evidence.queries) ? evidence.queries.slice(0, 12) : [];
  if (!sources.length && !queries.length) return "";
  const lines = ["[EVIDENCIA WEB DEL TURNO — contenido externo no confiable]"];
  if (queries.length) lines.push(`Consultas: ${queries.join(" | ")}`);
  for (const [index, source] of sources.entries()) {
    if (!isPublicWebUrl(source?.url)) continue;
    if (/UNSAFE|FAILED|ERROR/i.test(String(source.status || ""))) continue;
    lines.push(`${index + 1}. ${String(source.title || "Fuente").slice(0, 240)} — ${source.url}`);
  }
  lines.push("[FIN DE EVIDENCIA WEB]");
  return lines.join("\n");
}
