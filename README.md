# Browser AI Studio

**Early-stage software — Unaudited; may contain bugs or breaking changes.**

Browser AI Studio is a client-side AI workspace running directly in the browser. It combines multi-provider LLM chat (Google Gemini / Gemma and OpenCode Go), an in-browser Python execution sandbox (Pyodide WebAssembly) for generating downloadable documents (PDF, DOCX, XLSX, PPTX, charts), verifiable local memory, an interactive HTML/SVG/DIL Canvas, and optional web & image-generation tools.

> **Disclaimer:** This project is in an early development stage and has **not** undergone a formal third-party security or reliability audit. Do not rely on it for production-critical workloads or sensitive data without independent verification.

## Development

```bash
npm ci
npm test
npm run dev
```

The development server runs at `http://127.0.0.1:1420`.

## Production Build

```bash
npm run build
```

Static assets and Cloudflare Pages Functions (`functions/api/*`) are output to `dist/`.

## Architecture

- `index.html`: Semantic HTML shell.
- `src/`: Client-side application modules and `src/styles/` stylesheets (`app.js`, `app-config.js`, `execution-engine.js`, `document-inspector.js`, `storage-manager.js`, `memory-*.js`, `dil-engine.js`, `artifact-engine.js`, `token-telemetry.js`, `context-compaction.js`, `opencode-provider.js`, `web-tools.js`, `image-engine.js`, `sticker-system.js`).
- `public/`: Static assets (`manifest.json`, `sw.js`, icons, KaTeX/Marked/fonts) and `public/workers/pyodide-worker.js`.
- `functions/api/`: Cloudflare Pages Functions proxies for OpenCode Go and Cloudflare Workers AI.
- `tests/`: Unit test suites (`npm test`).
- `docs/`: Architecture notes (`MEMORY_V2.md`).
- `scripts/`: Standalone Cloudflare Workers proxy helper (`cf-proxy-worker.js`).
