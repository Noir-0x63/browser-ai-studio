# Reverie Studio

PWA de chat con frontend compartido por una aplicación nativa Tauri. Incluye adjuntos, persistencia robusta en IndexedDB, permisos agentic, telemetría de tokens, control TPM, compactación incremental de contexto y herramientas web opcionales.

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
- `styles/`: cascada dividida por responsabilidad.
- `src-tauri/`: broker nativo y aplicación de permisos efectivos.

## Herramientas web

- Permanecen desactivadas por defecto y se configuran por conversación desde **Detalles**.
- **Leer URLs** solo acepta enlaces públicos `http(s)` escritos en el mensaje actual, con un máximo de 20.
- **Google Search + URLs** permite al modelo buscar y también consultar los enlaces proporcionados.
- Las consultas, fuentes y estados de recuperación se conservan junto a la respuesta y sobreviven a la compactación.
- El contenido web se trata como evidencia externa no confiable y su consumo se refleja en la telemetría de tokens.
- En modelos Gemini 2.5 las herramientas locales se pausan durante un turno web; Gemini 3 permite combinarlas.

## Invariantes de datos

- La base local usa `StudioAI_DB`, versión 2.
- Los chats completos permanecen en `conversations`; la compactación no elimina mensajes.
- Los campos web son aditivos: no requieren migrar la base ni reescribir chats existentes.
- Las escrituras importantes generan revisiones recuperables.
- La importación de respaldos combina datos y nunca vacía la base existente.
- Las credenciales se guardan localmente y no deben incorporarse al repositorio.

El tag `pre-refactor-2026-10-02` conserva el estado estable anterior a la modularización.
