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

- `index.html`, `styles/`: Semantic HTML and modular CSS (`main.css`, `sidebar.css`, `conversation.css`, `panels.css`, `mobile.css`, `dil.css`).
- `app.js`: Core UI state, multi-chat concurrency isolation, streaming loops, and Canvas/tool orchestration.
- `app-config.js`: Provider definitions, model metadata, and mode-specific system prompts (`study`, `casual`, `roleplay`, `execution`).
- `execution-engine.js` & `public/workers/pyodide-worker.js`: Per-chat isolated Pyodide Web Workers with `/mnt/data` virtual filesystem and IndexedDB file persistence.
- `document-inspector.js`: Structural inspection for PDF, DOCX, XLSX, PPTX, and CSV/TSV files.
- `storage-manager.js`: IndexedDB persistence for conversations, revisions, attachments, generated files, and stickers.
- `memory-store.js`, `memory-core.js`, `memory-import.js`: Verifiable local memory extraction, provenance validation, and retrieval.
- `dil-engine.js` & `artifact-engine.js`: Dynamic Interactive Layout (DIL) renderer with AST expression evaluation and sandboxed Canvas preview.
- `token-telemetry.js` & `context-compaction.js`: Token accounting, TPM rate limiting, and incremental context compaction.
- `opencode-provider.js`, `web-tools.js`, `image-engine.js`, `sticker-system.js`: Provider adapters and tool integrations.
- `functions/api/`: Cloudflare Pages Functions proxies for OpenCode Go and Cloudflare Workers AI.
