import re

html = """<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Studio</title>
  <script src="marked.min.js"></script>
  <style>
    :root {
      --bg-root: #0a0a0d;
      --bg-sidebar: #0e0e12;
      --bg-surface: #141419;
      --bg-surface-hover: #1b1b23;
      --bg-card: #121217;
      --border-subtle: #1e1e26;
      --border-active: #2f2f3d;
      --text-main: #f0f0f5;
      --text-muted: #888896;
      --text-faint: #525260;
      --accent: #f0f0f5;
      --accent-text: #0a0a0d;
      --thought-bg: #0d0d12;
      --thought-border: #22222d;
      --code-bg: #07070a;
      --sidebar-width: 270px;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", "Helvetica Neue", sans-serif;
      background-color: var(--bg-root);
      color: var(--text-main);
      display: flex;
      height: 100vh;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }

    /* === SIDEBAR === */
    #sidebar {
      width: var(--sidebar-width);
      background-color: var(--bg-sidebar);
      border-right: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: margin-left 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 20;
      user-select: none;
    }

    #sidebar.collapsed {
      margin-left: calc(-1 * var(--sidebar-width));
    }

    .sidebar-header {
      padding: 18px 16px 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 600;
      font-size: 15px;
      letter-spacing: -0.01em;
      color: var(--text-main);
    }

    .brand-svg {
      width: 18px;
      height: 18px;
      color: var(--text-main);
    }

    .btn-icon {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s, color 0.15s;
    }

    .btn-icon:hover {
      background: var(--bg-surface-hover);
      color: var(--text-main);
    }

    .sidebar-top {
      padding: 0 16px 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .btn-new-chat {
      background: #15151c;
      border: 1px solid var(--border-subtle);
      color: var(--text-main);
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13.5px;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.15s;
    }

    .btn-new-chat:hover {
      background: var(--bg-surface-hover);
      border-color: var(--border-active);
    }

    /* CUSTOM MODEL SELECTOR DROPDOWN */
    .custom-select-wrap {
      position: relative;
    }

    .custom-select-btn {
      width: 100%;
      background: #131318;
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 9px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--text-main);
      font-size: 13px;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.15s;
    }

    .custom-select-btn:hover {
      border-color: var(--border-active);
      background: #16161d;
    }

    .custom-select-btn .model-name {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-weight: 500;
    }

    .custom-select-btn .chevron {
      color: var(--text-muted);
      transition: transform 0.2s ease;
      flex-shrink: 0;
      margin-left: 6px;
    }

    .custom-select-wrap.open .chevron {
      transform: rotate(180deg);
    }

    .custom-dropdown-menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      background: #14141b;
      border: 1px solid var(--border-active);
      border-radius: 10px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6);
      z-index: 100;
      max-height: 380px;
      display: none;
      flex-direction: column;
      overflow: hidden;
    }

    .custom-select-wrap.open .custom-dropdown-menu {
      display: flex;
    }

    .dropdown-search {
      padding: 10px;
      border-bottom: 1px solid var(--border-subtle);
      background: #111116;
    }

    .dropdown-search input {
      width: 100%;
      background: #181820;
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      padding: 6px 10px;
      color: var(--text-main);
      font-size: 12.5px;
      font-family: inherit;
      outline: none;
    }

    .dropdown-search input:focus {
      border-color: var(--border-active);
    }

    .dropdown-list {
      overflow-y: auto;
      padding: 6px 0;
      flex: 1;
    }

    .dropdown-group-title {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      padding: 8px 12px 4px 12px;
      font-weight: 600;
    }

    .dropdown-option {
      padding: 7px 12px;
      font-size: 13px;
      color: var(--text-muted);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      transition: background 0.12s, color 0.12s;
    }

    .dropdown-option:hover {
      background: var(--bg-surface-hover);
      color: var(--text-main);
    }

    .dropdown-option.selected {
      color: var(--text-main);
      background: #1c1c26;
      font-weight: 500;
    }

    .dropdown-option .check {
      display: none;
      font-size: 12px;
    }

    .dropdown-option.selected .check {
      display: inline-block;
    }

    /* CONVERSATION LIST */
    .sidebar-section-title {
      padding: 14px 18px 8px 18px;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      font-weight: 600;
    }

    .chat-list {
      flex: 1;
      overflow-y: auto;
      padding: 0 10px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .chat-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 13px;
      color: var(--text-muted);
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
    }

    .chat-item:hover {
      background: var(--bg-surface-hover);
      color: var(--text-main);
    }

    .chat-item.active {
      background: #181822;
      color: var(--text-main);
      font-weight: 500;
    }

    .chat-item-title {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }

    .chat-item-del {
      opacity: 0;
      background: none;
      border: none;
      color: var(--text-faint);
      cursor: pointer;
      padding: 2px 6px;
      font-size: 14px;
      border-radius: 4px;
      transition: all 0.15s;
    }

    .chat-item:hover .chat-item-del {
      opacity: 1;
    }

    .chat-item-del:hover {
      color: #ff6b6b;
      background: rgba(255, 107, 107, 0.1);
    }

    .sidebar-footer {
      padding: 12px 18px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      color: var(--text-muted);
    }

    .sidebar-footer button {
      background: none;
      border: none;
      color: var(--text-muted);
      font-size: 12px;
      cursor: pointer;
      padding: 4px 6px;
      border-radius: 4px;
      transition: all 0.15s;
    }

    .sidebar-footer button:hover {
      color: var(--text-main);
      background: var(--bg-surface-hover);
    }

    /* === MAIN VIEWPORT === */
    #main {
      flex: 1;
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
      background: var(--bg-root);
      position: relative;
    }

    /* Clean Header */
    .chat-header {
      padding: 18px 32px 14px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(10, 10, 13, 0.8);
      backdrop-filter: blur(10px);
      z-index: 10;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .header-title-box {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .header-meta {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      display: flex;
      gap: 8px;
      align-items: center;
      font-weight: 500;
    }

    .header-meta span.sep {
      opacity: 0.3;
    }

    .header-title {
      font-size: 17px;
      font-weight: 600;
      color: var(--text-main);
      letter-spacing: -0.01em;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Messages Thread */
    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 24px 32px 160px 32px;
      scroll-behavior: smooth;
    }

    .messages-inner {
      max-width: 760px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    .empty-state {
      text-align: left;
      margin-top: 14vh;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .empty-state h2 {
      font-size: 22px;
      font-weight: 600;
      color: var(--text-main);
      letter-spacing: -0.02em;
    }

    .empty-state p {
      font-size: 14.5px;
      line-height: 1.6;
      color: var(--text-muted);
      max-width: 500px;
    }

    .message-block {
      display: flex;
      flex-direction: column;
      gap: 8px;
      animation: fadeIn 0.15s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(3px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .message-author {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
    }

    .message-content {
      font-size: 15px;
      line-height: 1.7;
      color: var(--text-main);
      overflow-wrap: break-word;
    }

    .message-user .message-content {
      color: #f0f0f5;
      background: #131319;
      border: 1px solid var(--border-subtle);
      padding: 14px 18px;
      border-radius: 10px;
      white-space: pre-wrap;
    }

    .message-model .message-content {
      padding: 2px 0;
    }

    /* Markdown styling */
    .message-model .message-content p {
      margin-bottom: 14px;
    }

    .message-model .message-content p:last-child {
      margin-bottom: 0;
    }

    .message-model .message-content h1,
    .message-model .message-content h2,
    .message-model .message-content h3 {
      margin: 20px 0 10px 0;
      color: #ffffff;
      font-weight: 600;
    }

    .message-model .message-content ul,
    .message-model .message-content ol {
      margin: 10px 0 14px 22px;
    }

    .message-model .message-content li {
      margin-bottom: 4px;
    }

    .message-model .message-content code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13.5px;
      background: #171720;
      padding: 2px 6px;
      border-radius: 4px;
      color: #e2a281;
    }

    .message-model .message-content pre {
      background: var(--code-bg);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 14px;
      overflow-x: auto;
      margin: 14px 0;
    }

    .message-model .message-content pre code {
      background: transparent;
      padding: 0;
      color: #dedee6;
      font-size: 13.5px;
      line-height: 1.5;
    }

    .message-model .message-content blockquote {
      border-left: 2px solid #3d3d4e;
      padding-left: 14px;
      color: var(--text-muted);
      margin: 12px 0;
    }

    .message-model .message-content table {
      border-collapse: collapse;
      width: 100%;
      margin: 14px 0;
      font-size: 14px;
    }

    .message-model .message-content th,
    .message-model .message-content td {
      border: 1px solid var(--border-subtle);
      padding: 8px 12px;
      text-align: left;
    }

    .message-model .message-content th {
      background: var(--bg-surface);
      font-weight: 600;
    }

    /* Thought block */
    .thought-container {
      background: var(--thought-bg);
      border: 1px solid var(--thought-border);
      border-radius: 8px;
      margin-bottom: 12px;
      overflow: hidden;
    }

    .thought-container summary {
      padding: 8px 12px;
      font-size: 12px;
      color: var(--text-muted);
      cursor: pointer;
      user-select: none;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .thought-container summary:hover {
      color: var(--text-main);
    }

    .thought-text {
      padding: 10px 14px;
      font-size: 13px;
      line-height: 1.6;
      color: #8f8f9e;
      white-space: pre-wrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      border-top: 1px solid var(--thought-border);
      max-height: 280px;
      overflow-y: auto;
    }

    .token-badge {
      font-size: 11px;
      color: var(--text-faint);
      margin-top: 6px;
    }

    /* === BOTTOM DOCK (FLOATING INPUT) === */
    .input-dock {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 0 32px 24px 32px;
      background: linear-gradient(to top, var(--bg-root) 70%, transparent 100%);
      pointer-events: none;
    }

    .input-dock-inner {
      max-width: 760px;
      margin: 0 auto;
      pointer-events: auto;
    }

    .dock-label {
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      margin-bottom: 6px;
      padding-left: 2px;
      font-weight: 600;
    }

    .input-card {
      background: var(--bg-card);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 12px 14px 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
      transition: border-color 0.15s;
    }

    .input-card:focus-within {
      border-color: var(--border-active);
    }

    .prompt-textarea {
      width: 100%;
      background: transparent;
      border: none;
      outline: none;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14.5px;
      line-height: 1.5;
      resize: none;
      min-height: 48px;
      max-height: 200px;
    }

    .prompt-textarea::placeholder {
      color: var(--text-faint);
    }

    .card-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end; /* Clean, no noisy status dots */
      padding-top: 4px;
    }

    .btn-send {
      background: var(--accent);
      color: var(--accent-text);
      border: none;
      border-radius: 20px;
      padding: 6px 18px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: opacity 0.15s, transform 0.1s;
    }

    .btn-send:hover {
      opacity: 0.9;
    }

    .btn-send:active {
      transform: scale(0.98);
    }

    .btn-send.btn-stop {
      background: #e11d48;
      color: white;
    }

    /* MODAL */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(4px);
      z-index: 50;
      display: none;
      align-items: center;
      justify-content: center;
    }

    .modal-overlay.open {
      display: flex;
    }

    .modal-card {
      background: #14141b;
      border: 1px solid var(--border-active);
      border-radius: 12px;
      width: 90%;
      max-width: 460px;
      padding: 22px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .modal-title {
      font-size: 15px;
      font-weight: 600;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .setting-group label {
      font-size: 12px;
      color: var(--text-muted);
      font-weight: 500;
    }

    .setting-group input,
    .setting-group textarea {
      background: #0d0d12;
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      padding: 8px 10px;
      color: var(--text-main);
      font-size: 13px;
      font-family: inherit;
      outline: none;
    }

    .setting-group input:focus,
    .setting-group textarea:focus {
      border-color: var(--border-active);
    }

    @media (max-width: 768px) {
      #sidebar {
        position: fixed;
        height: 100%;
        box-shadow: 4px 0 20px rgba(0, 0, 0, 0.6);
      }
      .chat-header {
        padding: 14px 18px;
      }
      .messages-container {
        padding: 18px 18px 160px 18px;
      }
      .input-dock {
        padding: 0 18px 16px 18px;
      }
    }
  </style>
</head>
<body>

  <!-- SIDEBAR -->
  <aside id="sidebar">
    <div class="sidebar-header">
      <div class="brand">
        <svg class="brand-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M12 3a9 9 0 0 1 9 9 9 9 0 0 1-9 9"></path>
        </svg>
        <span>Studio</span>
      </div>
      <button id="btn-toggle-sidebar" class="btn-icon" title="Ocultar barra lateral">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="9" y1="3" x2="9" y2="21"></line>
        </svg>
      </button>
    </div>

    <div class="sidebar-top">
      <button id="btn-new-chat" class="btn-new-chat">
        <span>+ Nueva conversación</span>
      </button>

      <!-- CUSTOM MODEL SELECTOR -->
      <div class="custom-select-wrap" id="model-dropdown-wrap">
        <button class="custom-select-btn" id="custom-select-btn" type="button">
          <span class="model-name" id="selected-model-text">gemma-4-31b-it</span>
          <svg class="chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <div class="custom-dropdown-menu" id="custom-dropdown-menu">
          <div class="dropdown-search">
            <input type="text" id="model-search-input" placeholder="Buscar modelo...">
          </div>
          <div class="dropdown-list" id="dropdown-list">
            <!-- Items injected by JS -->
          </div>
        </div>
      </div>
    </div>

    <div class="sidebar-section-title">Conversaciones</div>
    <div id="chat-list" class="chat-list">
      <!-- Chat history items -->
    </div>

    <div class="sidebar-footer">
      <button id="btn-settings">Ajustes</button>
      <button id="btn-clear-all" title="Eliminar todo">Limpiar todo</button>
    </div>
  </aside>

  <!-- MAIN AREA -->
  <main id="main">
    <header class="chat-header">
      <div class="header-left">
        <button id="btn-expand-sidebar" class="btn-icon" style="display: none;" title="Mostrar barra lateral">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="9" y1="3" x2="9" y2="21"></line>
          </svg>
        </button>
        <div class="header-title-box">
          <div class="header-meta">
            <span id="badge-model">GEMMA-4-31B-IT</span>
            <span class="sep">·</span>
            <span id="badge-temp">TEMP: 0.7</span>
          </div>
          <div id="conversation-title" class="header-title">Nueva conversación</div>
        </div>
      </div>
      <div class="header-actions">
        <button id="btn-clear-chat" class="btn-icon" title="Limpiar conversación actual">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    </header>

    <div id="messages-container" class="messages-container">
      <div id="messages-inner" class="messages-inner">
        <!-- Messages rendered here -->
      </div>
    </div>

    <!-- FLOATING INPUT DOCK -->
    <div class="input-dock">
      <div class="input-dock-inner">
        <div class="dock-label">Mensaje</div>
        <div class="input-card">
          <textarea 
            id="prompt-input" 
            class="prompt-textarea" 
            placeholder="Escribe tu mensaje... (Enter para enviar, Shift+Enter para salto de línea)" 
            rows="1"
          ></textarea>
          <div class="card-footer">
            <button id="btn-send" class="btn-send">
              <span id="btn-send-label">Enviar ↑</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </main>

  <!-- SETTINGS MODAL -->
  <div id="settings-modal" class="modal-overlay">
    <div class="modal-card">
      <div class="modal-title">
        <span>Ajustes</span>
        <button id="btn-close-settings" class="btn-icon">&times;</button>
      </div>
      <div class="setting-group">
        <label for="cfg-api-key">API Key</label>
        <input type="password" id="cfg-api-key">
      </div>
      <div class="setting-group">
        <label for="cfg-system-prompt">Instrucción del Sistema (System Prompt)</label>
        <textarea id="cfg-system-prompt" rows="3" placeholder="Instrucción previa opcional..."></textarea>
      </div>
      <div class="setting-group">
        <label for="cfg-temp">Temperatura: <span id="temp-val-label">0.7</span></label>
        <input type="range" id="cfg-temp" min="0" max="2" step="0.05" value="0.7">
      </div>
      <button id="btn-save-settings" class="btn-new-chat" style="margin-top: 8px;">Guardar cambios</button>
    </div>
  </div>

  <script>
    const DEFAULT_API_KEY = "";

    let state = {
      apiKey: localStorage.getItem("agy_api_key") || DEFAULT_API_KEY,
      model: localStorage.getItem("agy_model") || "gemma-4-31b-it",
      systemPrompt: localStorage.getItem("agy_system_prompt") || "",
      temperature: parseFloat(localStorage.getItem("agy_temp") || "0.7"),
      conversations: JSON.parse(localStorage.getItem("agy_conversations") || "[]"),
      currentChatId: null,
      isGenerating: false,
      abortController: null,
      allModels: [
        { group: "Gemma 4", models: ["gemma-4-31b-it", "gemma-4-26b-a4b-it"] },
        { group: "Gemini 3", models: ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite"] },
        { group: "Gemini 2.5", models: ["gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite"] }
      ]
    };

    // DOM Elements
    const sidebar = document.getElementById("sidebar");
    const btnToggleSidebar = document.getElementById("btn-toggle-sidebar");
    const btnExpandSidebar = document.getElementById("btn-expand-sidebar");
    const btnNewChat = document.getElementById("btn-new-chat");
    const modelDropdownWrap = document.getElementById("model-dropdown-wrap");
    const customSelectBtn = document.getElementById("custom-select-btn");
    const selectedModelText = document.getElementById("selected-model-text");
    const modelSearchInput = document.getElementById("model-search-input");
    const dropdownList = document.getElementById("dropdown-list");
    const chatListEl = document.getElementById("chat-list");
    const messagesContainer = document.getElementById("messages-container");
    const messagesInner = document.getElementById("messages-inner");
    const promptInput = document.getElementById("prompt-input");
    const btnSend = document.getElementById("btn-send");
    const btnSendLabel = document.getElementById("btn-send-label");
    const badgeModel = document.getElementById("badge-model");
    const badgeTemp = document.getElementById("badge-temp");
    const conversationTitle = document.getElementById("conversation-title");
    const btnClearChat = document.getElementById("btn-clear-chat");
    const btnClearAll = document.getElementById("btn-clear-all");
    const btnSettings = document.getElementById("btn-settings");
    const settingsModal = document.getElementById("settings-modal");
    const btnCloseSettings = document.getElementById("btn-close-settings");
    const btnSaveSettings = document.getElementById("btn-save-settings");
    const cfgApiKey = document.getElementById("cfg-api-key");
    const cfgSystemPrompt = document.getElementById("cfg-system-prompt");
    const cfgTemp = document.getElementById("cfg-temp");
    const tempValLabel = document.getElementById("temp-val-label");

    if (window.marked) {
      window.marked.setOptions({ breaks: true, gfm: true });
    }

    function init() {
      selectedModelText.textContent = state.model;
      badgeModel.textContent = state.model.toUpperCase();
      badgeTemp.textContent = `TEMP: ${state.temperature}`;

      cfgApiKey.value = state.apiKey;
      cfgSystemPrompt.value = state.systemPrompt;
      cfgTemp.value = state.temperature;
      tempValLabel.textContent = state.temperature;

      renderCustomDropdown();
      fetchAvailableModels();

      if (state.conversations.length === 0) {
        createNewChat();
      } else {
        const lastId = localStorage.getItem("agy_last_chat_id");
        const found = state.conversations.find(c => c.id === lastId);
        selectChat(found ? found.id : state.conversations[0].id);
      }
      renderChatList();
    }

    // Custom Dropdown Builder
    function renderCustomDropdown(filter = "") {
      dropdownList.innerHTML = "";
      const lower = filter.toLowerCase().trim();

      state.allModels.forEach(group => {
        const filtered = group.models.filter(m => m.toLowerCase().includes(lower));
        if (filtered.length === 0) return;

        const title = document.createElement("div");
        title.className = "dropdown-group-title";
        title.textContent = group.group;
        dropdownList.appendChild(title);

        filtered.forEach(m => {
          const opt = document.createElement("div");
          opt.className = `dropdown-option ${m === state.model ? 'selected' : ''}`;
          opt.innerHTML = `<span>${m}</span><span class="check">✓</span>`;
          opt.onclick = () => {
            selectModel(m);
            modelDropdownWrap.classList.remove("open");
          };
          dropdownList.appendChild(opt);
        });
      });
    }

    function selectModel(modelName) {
      state.model = modelName;
      localStorage.setItem("agy_model", state.model);
      selectedModelText.textContent = state.model;
      badgeModel.textContent = state.model.toUpperCase();
      renderCustomDropdown(modelSearchInput.value);
    }

    // Toggle dropdown
    customSelectBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      modelDropdownWrap.classList.toggle("open");
      if (modelDropdownWrap.classList.contains("open")) {
        modelSearchInput.focus();
      }
    });

    modelSearchInput.addEventListener("input", (e) => {
      renderCustomDropdown(e.target.value);
    });

    document.addEventListener("click", (e) => {
      if (!modelDropdownWrap.contains(e.target)) {
        modelDropdownWrap.classList.remove("open");
      }
    });

    // Fetch dynamic models from API
    async function fetchAvailableModels() {
      try {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${state.apiKey}`);
        if (!resp.ok) return;
        const data = await resp.json();
        const models = (data.models || [])
          .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent"))
          .map(m => m.name.replace("models/", ""));

        const known = new Set();
        state.allModels.forEach(g => g.models.forEach(m => known.add(m)));

        const others = models.filter(m => !known.has(m));
        if (others.length > 0) {
          const existingOther = state.allModels.find(g => g.group === "Otros modelos API");
          if (existingOther) {
            existingOther.models = others;
          } else {
            state.allModels.push({ group: "Otros modelos API", models: others });
          }
          renderCustomDropdown(modelSearchInput.value);
        }
      } catch (e) {
        console.warn("Could not fetch models:", e);
      }
    }

    function persist() {
      localStorage.setItem("agy_conversations", JSON.stringify(state.conversations));
      localStorage.setItem("agy_last_chat_id", state.currentChatId);
    }

    function createNewChat() {
      const id = "chat_" + Date.now();
      const newChat = {
        id,
        title: "Nueva conversación",
        createdAt: new Date().toISOString(),
        messages: []
      };
      state.conversations.unshift(newChat);
      state.currentChatId = id;
      persist();
      renderChatList();
      renderMessages();
      promptInput.focus();
    }

    function selectChat(id) {
      state.currentChatId = id;
      localStorage.setItem("agy_last_chat_id", id);
      renderChatList();
      renderMessages();
    }

    function deleteChat(id, e) {
      if (e) e.stopPropagation();
      state.conversations = state.conversations.filter(c => c.id !== id);
      if (state.conversations.length === 0) {
        createNewChat();
      } else if (state.currentChatId === id) {
        selectChat(state.conversations[0].id);
      } else {
        persist();
        renderChatList();
      }
    }

    function renderChatList() {
      chatListEl.innerHTML = "";
      state.conversations.forEach(c => {
        const item = document.createElement("div");
        item.className = `chat-item ${c.id === state.currentChatId ? 'active' : ''}`;
        
        const titleSpan = document.createElement("span");
        titleSpan.className = "chat-item-title";
        titleSpan.textContent = c.title || "Nueva conversación";
        
        const delBtn = document.createElement("button");
        delBtn.className = "chat-item-del";
        delBtn.innerHTML = "&times;";
        delBtn.title = "Eliminar conversación";
        delBtn.onclick = (e) => deleteChat(c.id, e);

        item.appendChild(titleSpan);
        item.appendChild(delBtn);
        item.onclick = () => selectChat(c.id);

        chatListEl.appendChild(item);
      });
    }

    function getCurrentChat() {
      return state.conversations.find(c => c.id === state.currentChatId);
    }

    function renderMessages() {
      const chat = getCurrentChat();
      if (!chat) return;

      conversationTitle.textContent = chat.title || "Nueva conversación";
      messagesInner.innerHTML = "";

      if (chat.messages.length === 0) {
        messagesInner.innerHTML = `
          <div class="empty-state">
            <h2>Studio</h2>
            <p>Selecciona un modelo y escribe un mensaje para iniciar la conversación.</p>
          </div>
        `;
        return;
      }

      chat.messages.forEach(msg => appendMessageElement(msg));
      scrollToBottom();
    }

    function appendMessageElement(msg) {
      const block = document.createElement("div");
      block.className = `message-block message-${msg.role}`;

      const author = document.createElement("div");
      author.className = "message-author";
      author.textContent = msg.role === "user" ? "Tú" : (msg.model || state.model).toUpperCase();
      block.appendChild(author);

      if (msg.thought && msg.thought.trim()) {
        const thoughtEl = document.createElement("details");
        thoughtEl.className = "thought-container";
        thoughtEl.innerHTML = `
          <summary>💭 Razonamiento interno (clic para ver)</summary>
          <div class="thought-text">${escapeHtml(msg.thought.trim())}</div>
        `;
        block.appendChild(thoughtEl);
      }

      const content = document.createElement("div");
      content.className = "message-content";

      if (msg.role === "user") {
        content.textContent = msg.content;
      } else {
        if (window.marked) {
          content.innerHTML = window.marked.parse(msg.content || "");
        } else {
          content.innerHTML = escapeHtml(msg.content || "").replace(/\\n/g, "<br>");
        }
      }
      block.appendChild(content);

      if (msg.tokens) {
        const meta = document.createElement("div");
        meta.className = "token-badge";
        meta.textContent = `${msg.tokens} tokens totales · ${msg.model || state.model}`;
        block.appendChild(meta);
      }

      messagesInner.appendChild(block);
      return block;
    }

    function escapeHtml(text) {
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    }

    function scrollToBottom() {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    async function sendMessage() {
      const text = promptInput.value.trim();
      if (!text || state.isGenerating) return;

      const chat = getCurrentChat();
      if (!chat) return;

      if (chat.messages.length === 0) {
        chat.title = text.slice(0, 32) + (text.length > 32 ? "..." : "");
        conversationTitle.textContent = chat.title;
        renderChatList();
      }

      const userMsg = {
        role: "user",
        content: text,
        timestamp: new Date().toISOString()
      };
      chat.messages.push(userMsg);
      promptInput.value = "";
      autoResizeTextarea();

      const emptyState = messagesInner.querySelector(".empty-state");
      if (emptyState) emptyState.remove();

      appendMessageElement(userMsg);
      scrollToBottom();
      persist();

      setGeneratingState(true);
      state.abortController = new AbortController();

      const assistantMsg = {
        role: "model",
        model: state.model,
        thought: "",
        content: "",
        tokens: null,
        timestamp: new Date().toISOString()
      };

      const liveBlock = document.createElement("div");
      liveBlock.className = "message-block message-model";
      
      const author = document.createElement("div");
      author.className = "message-author";
      author.textContent = state.model.toUpperCase();
      liveBlock.appendChild(author);

      const thoughtDetails = document.createElement("details");
      thoughtDetails.className = "thought-container";
      thoughtDetails.style.display = "none";
      thoughtDetails.open = true;
      thoughtDetails.innerHTML = `
        <summary>💭 Razonando en tiempo real...</summary>
        <div class="thought-text" id="live-thought-text"></div>
      `;
      liveBlock.appendChild(thoughtDetails);

      const contentEl = document.createElement("div");
      contentEl.className = "message-content";
      contentEl.innerHTML = `<span style="color: var(--text-faint);">Pensando...</span>`;
      liveBlock.appendChild(contentEl);

      const metaEl = document.createElement("div");
      metaEl.className = "token-badge";
      metaEl.style.display = "none";
      liveBlock.appendChild(metaEl);

      messagesInner.appendChild(liveBlock);
      scrollToBottom();

      try {
        const contentsPayload = chat.messages.map(m => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }]
        }));

        const bodyData = {
          contents: contentsPayload,
          generationConfig: {
            temperature: state.temperature
          }
        };

        if (state.systemPrompt && state.systemPrompt.trim()) {
          bodyData.systemInstruction = {
            parts: [{ text: state.systemPrompt.trim() }]
          };
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(state.model)}:streamGenerateContent?alt=sse&key=${state.apiKey}`;

        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyData),
          signal: state.abortController.signal
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Error API (${response.status}): ${errText}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\\n");
          buffer = lines.pop();

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr) continue;

            try {
              const chunk = JSON.parse(jsonStr);
              const candidate = chunk.candidates && chunk.candidates[0];
              
              if (candidate && candidate.content && candidate.content.parts) {
                for (const part of candidate.content.parts) {
                  if (part.thought) {
                    assistantMsg.thought += part.text;
                    thoughtDetails.style.display = "block";
                    thoughtDetails.querySelector("#live-thought-text").textContent = assistantMsg.thought;
                  } else if (part.text) {
                    assistantMsg.content += part.text;
                    if (window.marked) {
                      contentEl.innerHTML = window.marked.parse(assistantMsg.content);
                    } else {
                      contentEl.innerHTML = escapeHtml(assistantMsg.content).replace(/\\n/g, "<br>");
                    }
                  }
                }
              }

              if (chunk.usageMetadata && chunk.usageMetadata.totalTokenCount) {
                assistantMsg.tokens = chunk.usageMetadata.totalTokenCount;
                metaEl.textContent = `${assistantMsg.tokens} tokens totales · ${state.model}`;
                metaEl.style.display = "block";
              }

              scrollToBottom();
            } catch (err) {
              console.warn("Error parsing chunk:", err);
            }
          }
        }

        if (assistantMsg.thought) {
          thoughtDetails.open = false;
          thoughtDetails.querySelector("summary").textContent = "💭 Razonamiento interno (clic para ver)";
        }

        chat.messages.push(assistantMsg);
        persist();

      } catch (err) {
        if (err.name === "AbortError") {
          contentEl.innerHTML += `<br><em style="color: var(--text-faint); font-size: 13px;">[Detenido por el usuario]</em>`;
          if (assistantMsg.content) {
            chat.messages.push(assistantMsg);
            persist();
          }
        } else {
          contentEl.innerHTML = `<span style="color: #ff6b6b; font-size: 13px;">⚠️ ${escapeHtml(err.message)}</span>`;
        }
      } finally {
        setGeneratingState(false);
      }
    }

    function setGeneratingState(generating) {
      state.isGenerating = generating;
      if (generating) {
        btnSend.classList.add("btn-stop");
        btnSendLabel.textContent = "Detener ◼";
      } else {
        btnSend.classList.remove("btn-stop");
        btnSendLabel.textContent = "Enviar ↑";
        state.abortController = null;
      }
    }

    function autoResizeTextarea() {
      promptInput.style.height = "auto";
      promptInput.style.height = Math.min(promptInput.scrollHeight, 200) + "px";
    }

    promptInput.addEventListener("input", autoResizeTextarea);
    promptInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    btnSend.addEventListener("click", () => {
      if (state.isGenerating) {
        if (state.abortController) state.abortController.abort();
      } else {
        sendMessage();
      }
    });

    btnNewChat.addEventListener("click", createNewChat);

    btnToggleSidebar.addEventListener("click", () => {
      sidebar.classList.add("collapsed");
      btnExpandSidebar.style.display = "flex";
    });

    btnExpandSidebar.addEventListener("click", () => {
      sidebar.classList.remove("collapsed");
      btnExpandSidebar.style.display = "none";
    });

    btnClearChat.addEventListener("click", () => {
      const chat = getCurrentChat();
      if (!chat) return;
      if (confirm("¿Limpiar los mensajes de esta conversación?")) {
        chat.messages = [];
        persist();
        renderMessages();
      }
    });

    btnClearAll.addEventListener("click", () => {
      if (confirm("¿Eliminar todas las conversaciones guardadas?")) {
        state.conversations = [];
        createNewChat();
      }
    });

    btnSettings.addEventListener("click", () => {
      settingsModal.classList.add("open");
    });

    btnCloseSettings.addEventListener("click", () => {
      settingsModal.classList.remove("open");
    });

    cfgTemp.addEventListener("input", (e) => {
      tempValLabel.textContent = e.target.value;
    });

    btnSaveSettings.addEventListener("click", () => {
      state.apiKey = cfgApiKey.value.trim() || DEFAULT_API_KEY;
      state.systemPrompt = cfgSystemPrompt.value.trim();
      state.temperature = parseFloat(cfgTemp.value);

      localStorage.setItem("agy_api_key", state.apiKey);
      localStorage.setItem("agy_system_prompt", state.systemPrompt);
      localStorage.setItem("agy_temp", state.temperature.toString());

      badgeTemp.textContent = `TEMP: ${state.temperature}`;
      settingsModal.classList.remove("open");
      fetchAvailableModels();
    });

    settingsModal.addEventListener("click", (e) => {
      if (e.target === settingsModal) {
        settingsModal.classList.remove("open");
      }
    });

    window.addEventListener("DOMContentLoaded", init);
  </script>
</body>
</html>
"""

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Saved new index.html cleanly. Size:", len(html))
