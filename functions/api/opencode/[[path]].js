const UPSTREAM_BASE = "https://opencode.ai/inference/go/openai/v1";
const ALLOWED_METHODS = new Set(["GET", "POST", "OPTIONS"]);
const ALLOWED_ENDPOINTS = new Set(["chat/completions", "models", "usage"]);
const STRIPPED_RESPONSE_HEADERS = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "te", "trailer", "transfer-encoding", "upgrade", "set-cookie", "location"
]);

function resolveAllowedCorsOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return new URL(request.url).origin;
  const reqOrigin = new URL(request.url).origin;
  if (origin === reqOrigin) return origin;
  if (/^https:\/\/(?:[a-z0-9-]+\.)?(?:browser-ai-studio|reverie-studio)\.pages\.dev$/i.test(origin) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(origin)) {
    return origin;
  }
  return reqOrigin;
}

function jsonError(status, message, corsOrigin) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": corsOrigin,
      "Cache-Control": "no-store",
      "Vary": "Origin"
    }
  });
}

export async function onRequest(context) {
  const { request, params } = context;
  const corsOrigin = resolveAllowedCorsOrigin(request);

  if (!ALLOWED_METHODS.has(request.method)) {
    return jsonError(405, "Método HTTP no permitido", corsOrigin);
  }

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": corsOrigin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Opencode-Session",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
      }
    });
  }

  const incomingUrl = new URL(request.url);
  const pathSegments = Array.isArray(params?.path) ? params.path : (params?.path ? [params.path] : []);
  if (pathSegments.some(seg => !seg || seg === "." || seg === ".." || /(?:^|\/)\.\.?(?:\/|$)|%2e/i.test(seg))) {
    return jsonError(400, "Ruta inválida", corsOrigin);
  }
  const suffix = pathSegments.join("/");
  if (!ALLOWED_ENDPOINTS.has(suffix)) {
    return jsonError(403, "Endpoint no permitido", corsOrigin);
  }
  if (suffix === "chat/completions" && request.method !== "POST") {
    return jsonError(405, "Se requiere POST para chat/completions", corsOrigin);
  }

  const targetUrl = new URL(`${UPSTREAM_BASE}/${suffix}${incomingUrl.search}`);
  if (!targetUrl.pathname.startsWith("/inference/go/openai/v1/")) {
    return jsonError(403, "Ruta fuera de ámbito", corsOrigin);
  }

  const headers = new Headers();
  for (const key of ["authorization", "content-type", "accept", "x-opencode-session"]) {
    const val = request.headers.get(key);
    if (val) headers.set(key, val);
  }
  headers.set("user-agent", "browser-ai-studio/1.0");

  const init = {
    method: request.method,
    headers,
    redirect: "manual"
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(targetUrl.toString(), init);
  } catch (err) {
    return new Response(JSON.stringify({ error: `Error al conectar con OpenCode Go: ${err?.message || "red"}` }), {
      status: 502,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": corsOrigin,
        "Cache-Control": "no-store",
        "Vary": "Origin"
      }
    });
  }

  const responseHeaders = new Headers();
  for (const [k, v] of upstreamResponse.headers.entries()) {
    if (!STRIPPED_RESPONSE_HEADERS.has(k.toLowerCase())) {
      responseHeaders.set(k, v);
    }
  }
  responseHeaders.set("Access-Control-Allow-Origin", corsOrigin);
  responseHeaders.set("Cache-Control", "no-store");
  responseHeaders.set("Vary", "Origin");

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    headers: responseHeaders
  });
}
