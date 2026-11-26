/**
 * Proxy Worker para Cloudflare Workers AI con CORS.
 *
 * api.cloudflare.com rechaza el preflight CORS del navegador (405 en OPTIONS),
 * así que la PWA desplegada estáticamente no puede llamarlo directamente.
 * Despliega este Worker y pon su URL en Ajustes → Cloudflare → "API base".
 *
 * Despliegue (cuenta gratuita, ~2 minutos):
 *   1. dash.cloudflare.com → Workers & Pages → Create Worker → nombre
 *      "reverie-image-proxy" → Deploy (con el Hello World por defecto).
 *   2. Edit code → pega este archivo → Deploy.
 *   3. Copia la URL que te da (https://reverie-image-proxy.<subdomain>.workers.dev)
 *      y pégala en Ajustes → Cloudflare → API base.
 *
 * El Worker solo reenvía la petición con tu Authorization; no guarda nada.
 * El token vive en tu navegador, igual que las demás claves de la app.
 */

const ALLOWED_ORIGIN = "*";

export default {
  async fetch(request) {
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const incoming = new URL(request.url);
    const target = `https://api.cloudflare.com/client/v4${incoming.pathname}${incoming.search}`;
    const proxied = new Request(target, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      redirect: "manual"
    });
    const response = await fetch(proxied);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(cors)) headers.set(key, value);
    return new Response(response.body, { status: response.status, headers });
  }
};
