# Reverie Studio

PWA de chat con frontend compartido por una aplicación nativa Tauri. Incluye adjuntos, persistencia robusta en IndexedDB, permisos agentic, telemetría de tokens, control TPM, compactación incremental de contexto, herramientas web opcionales y un banco local de stickers invocable por la IA.

## Desarrollo

```bash
npm ci
npm test
npm run dev
```

La aplicación queda disponible en `http://127.0.0.1:1420`.

## Build

```bash
npm run build
npm run native:build
```

## Arquitectura del frontend

- `index.html`: estructura semántica, sin CSS ni lógica de aplicación inline.
- `app.js`: coordinación de UI y flujo de conversación.
- `app-config.js`: prompt base y políticas descriptivas de permisos.
- `storage-manager.js`: IndexedDB, revisiones, adjuntos y recuperación.
- `agent-runtime.js`: declaraciones y normalización de herramientas.
- `token-telemetry.js`: medición, ventanas de contexto y límites TPM.
- `context-compaction.js`: memoria incremental y trazabilidad del resumen.
- `web-tools.js`: modos web, validación de URLs y evidencia de Google Search/URL Context.
- `sticker-system.js`: catálogo semántico, validación de imágenes y declaración de la herramienta `send_sticker`.
- `image-engine.js`: modos de frecuencia de ilustraciones, ancla de estilo artístico, referencias de personaje/escenario y clientes REST de Cloudflare Workers AI (FLUX.1 schnell y FLUX.2 klein 4B).
- `styles/`: cascada dividida por responsabilidad.
- `src-tauri/`: broker nativo y aplicación de permisos efectivos.

## Herramientas web

- Permanecen desactivadas por defecto y se configuran por conversación desde **Detalles**.
- **Leer URLs** solo acepta enlaces públicos `http(s)` escritos en el mensaje actual, con un máximo de 20.
- **Google Search + URLs** permite al modelo buscar y también consultar los enlaces proporcionados.
- Las consultas, fuentes y estados de recuperación se conservan junto a la respuesta y sobreviven a la compactación.
- El contenido web se trata como evidencia externa no confiable y su consumo se refleja en la telemetría de tokens.
- En modelos Gemini 2.5 las herramientas locales se pausan durante un turno web; Gemini 3 permite combinarlas.

## Ilustraciones (Cloudflare Workers AI)

- La herramienta `generate_image` está disponible en cualquier modo de conversación y en ambos proveedores (Gemini y OpenCode Go); se activa por conversación desde **Detalles**.
- Modos de frecuencia: ocasional (1 por respuesta), narrativa (2) y cinematográfica (3). El free tier de Cloudflare permite 10.000 neurons al día.
- El **estilo artístico** fijado en la conversación se antepone automáticamente a cada prompt para que el estilo no drifta entre ilustraciones.
- Las imágenes generadas pueden fijarse como **referencia de personaje o escenario**: las ilustraciones siguientes pasan esas referencias al motor para mantener identidades idénticas. Motor seleccionable por conversación: **Cloudflare FLUX.1 schnell / FLUX.2 klein 4B** (neurons) o **Google Nano Banana 2** (`gemini-3.1-flash-image` vía Interactions API, reutiliza la API key de Google del chat, hasta 14 referencias nativas, `store:false`). Automático usa FLUX rápido y klein con referencias.
- Cada ilustración se persiste como attachment del mensaje y se muestra como preview limpia bajo la respuesta, con acciones de fijar referencia al pasar el cursor.
- El Account ID y el API token de Cloudflare se guardan solo en localStorage y no se incluyen en los respaldos.
- `api.cloudflare.com` bloquea llamadas directas de navegador (405 en preflight OPTIONS). En desarrollo el proxy de Vite (`/api/cf` en `vite.config.js`) lo resuelve automáticamente; para la PWA desplegada, publica el Worker de `scripts/cf-proxy-worker.js` (añade CORS y reenvía tal cual) y fija su URL en Ajustes → API base.

## Stickers

- El banco acepta PNG, JPEG, GIF y WebP de hasta 5 MB; SVG se rechaza para evitar contenido activo.
- Cada sticker tiene un ID estable, nombre, significado y etiquetas. El modelo solo recibe esos metadatos, nunca el archivo.
- La función es desactivable por conversación y ofrece modos ocasional, expresivo y roleplay con límites aplicados por la interfaz.
- Archivar un sticker lo retira del catálogo activo, pero conserva su blob para que los mensajes históricos sigan renderizándolo.
- El respaldo completo exporta e importa el banco de forma aditiva y remapea IDs cuando encuentra conflictos.

## Invariantes de datos

- La base local usa `StudioAI_DB`, versión 4.
- Los chats completos permanecen en `conversations`; la compactación no elimina mensajes.
- Los campos web son aditivos: no requieren migrar la base ni reescribir chats existentes.
- El almacén `stickers` se crea mediante una migración aditiva; no reescribe conversaciones, adjuntos, revisiones ni memoria.
- Las escrituras importantes generan revisiones recuperables.
- La importación de respaldos combina datos y nunca vacía la base existente.
- Las credenciales se guardan localmente y no deben incorporarse al repositorio.

El tag `pre-refactor-2026-10-02` conserva el estado estable anterior a la modularización.
