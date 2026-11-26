import os

html_content = '''<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Studio</title>
  <script src="marked.min.js"></script>
  <style>
    :root {
      --bg-root: #0b0b0e;
      --bg-sidebar: #0f0f13;
      --bg-surface: #141418;
      --bg-surface-hover: #1c1c23;
      --bg-card: #121217;
      --border-subtle: #202029;
      --border-focus: #3b3b4a;
      --text-main: #f0f0f4;
      --text-muted: #8b8b98;
      --text-faint: #565664;
      --accent: #f0f0f4;
      --accent-text: #0b0b0e;
      --thought-bg: #111116;
      --thought-border: #282835;
      --code-bg: #09090c;
      --sidebar-width: 280px;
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
      transition: transform 0.2s ease, width 0.2s ease, margin-left 0.2s ease;
      z-index: 20;
    }

    #sidebar.collapsed {
      margin-left: calc(-1 * var(--sidebar-width));
    }

    .sidebar-header {
      padding: 16px;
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
    }

    .brand-icon {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      background: #ededf2;
      color: #0b0b0e;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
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

    .sidebar-actions {
      padding: 0 16px 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .btn-new-chat {
      background: #17171e;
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
      border-color: var(--border-focus);
    }

    .model-selector-container {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 6px 10px;
    }

    .section-label {
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      margin-bottom: 4px;
      font-weight: 600;
    }

    select.model-select {
      width: 100%;
      background: transparent;
      border: none;
      color: var(--text-main);
      font-size: 12.5px;
      font-family: inherit;
      outline: none;
      cursor: pointer;
    }

    select.model-select option {
      background: #16161c;
      color: #ededf2;
    }

    .sidebar-section-title {
      padding: 16px 16px 8px 16px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      font-weight: 600;
    }

    .chat-list {
      flex: 1;
      overflow-y: auto;
      padding: 0 8px;
      display: flex;
      flex-direction: column;
      gap: 2px;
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
      text-decoration: none;
      transition: background 0.15s, color 0.15s;
      group: relative;
    }

    .chat-item:hover {
      background: var(--bg-surface-hover);
      color: var(--text-main);
    }

    .chat-item.active {
      background: #1b1b24;
      color: var(--text-main);
      font-weight: 500;
      border: 1px solid #282836;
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
      padding: 12px 16px;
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

    /* === MAIN CONTAINER === */
    #main {
      flex: 1;
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
      background: var(--bg-root);
      position: relative;
    }

    /* Header */
    .chat-header {
      padding: 14px 28px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(11, 11, 14, 0.85);
      backdrop-filter: blur(8px);
      z-index: 10;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header-meta {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .header-meta span.separator {
      opacity: 0.4;
    }

    .header-title-box {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .header-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--text-main);
      letter-spacing: -0.01em;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Chat Messages */
    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 28px 24px 160px 24px;
      scroll-behavior: smooth;
    }

    .messages-inner {
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    .empty-state {
      text-align: center;
      margin-top: 15vh;
      color: var(--text-muted);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .empty-state h2 {
      font-size: 20px;
      font-weight: 500;
      color: var(--text-main);
    }

    .empty-state p {
      font-size: 14px;
      max-width: 440px;
      line-height: 1.6;
      color: var(--text-muted);
    }

    .message-block {
      display: flex;
      flex-direction: column;
      gap: 8px;
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .message-author {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .message-content {
      font-size: 15px;
      line-height: 1.7;
      color: var(--text-main);
      overflow-wrap: break-word;
    }

    .message-user .message-content {
      color: #ededf4;
      background: #14141a;
      border: 1px solid #202029;
      padding: 14px 18px;
      border-radius: 12px;
      white-space: pre-wrap;
    }

    .message-model .message-content {
      padding-left: 2px;
    }

    /* Markdown Styling */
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
      margin: 10px 0 14px 24px;
    }

    .message-model .message-content li {
      margin-bottom: 4px;
    }

    .message-model .message-content code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13.5px;
      background: #191922;
      padding: 2px 6px;
      border-radius: 4px;
      color: #f29e74;
    }

    .message-model .message-content pre {
      background: var(--code-bg);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 14px;
      overflow-x: auto;
      margin: 14px 0;
      position: relative;
    }

    .message-model .message-content pre code {
      background: transparent;
      padding: 0;
      color: #e5e5eb;
      font-size: 13.5px;
      line-height: 1.5;
    }

    .message-model .message-content blockquote {
      border-left: 3px solid #3d3d4e;
      padding-left: 14px;
      color: var(--text-muted);
      margin: 12px 0;
      font-style: italic;
    }

    .message-model .message-content table {
      border-collapse: collapse;
      width: 100%;
      margin: 14px 0;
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

    /* Thought block for reasoning models */
    .thought-container {
      background: var(--thought-bg);
      border: 1px solid var(--thought-border);
      border-radius: 8px;
      margin-bottom: 14px;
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
      background: rgba(255, 255, 255, 0.02);
    }

    .thought-container summary:hover {
      color: var(--text-main);
      background: rgba(255, 255, 255, 0.04);
    }

    .thought-text {
      padding: 10px 14px;
      font-size: 13px;
      line-height: 1.6;
      color: #9898a6;
      white-space: pre-wrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      border-top: 1px solid var(--thought-border);
      max-height: 320px;
      overflow-y: auto;
    }

    .token-badge {
      font-size: 11px;
      color: var(--text-faint);
      margin-top: 6px;
      display: flex;
      gap: 12px;
    }

    /* === BOTTOM DOCK (FLOATING INPUT) === */
    .input-dock {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 0 24px 20px 24px;
      background: linear-gradient(to top, var(--bg-root) 70%, transparent 100%);
      pointer-events: none;
    }

    .input-dock-inner {
      max-width: 820px;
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
      border-color: var(--border-focus);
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
      justify-content: space-between;
      border-top: 1px solid rgba(255, 255, 255, 0.04);
      padding-top: 8px;
    }

    .status-hint {
      font-size: 12px;
      color: var(--text-faint);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #4ade80;
    }

    .status-dot.busy {
      background: #f59e0b;
      animation: pulse 1s infinite;
    }

    @keyframes pulse {
      0% { opacity: 0.4; }
      50% { opacity: 1; }
      100% { opacity: 0.4; }
    }

    .btn-send {
      background: var(--accent);
      color: var(--accent-text);
      border: none;
      border-radius: 20px;
      padding: 6px 16px;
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

    /* Modal / Drawer for Settings */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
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
      background: #15151b;
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      width: 90%;
      max-width: 480px;
      padding: 22px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .modal-title {
      font-size: 16px;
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
      background: #0f0f13;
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
      border-color: var(--border-focus);
    }

    /* Responsive */
    @media (max-width: 768px) {
      #sidebar {
        position: fixed;
        height: 100%;
        box-shadow: 4px 0 20px rgba(0, 0, 0, 0.5);
      }
    }
  </style>
</head>
<body>

  <!-- SIDEBAR -->
  <aside id="sidebar">
    <div class="sidebar-header">
      <div class="brand">
        <div class="brand-icon">Δ</div>
        <span>AI Studio</span>
      </div>
      <button id="btn-toggle-sidebar" class="btn-icon" title="Ocultar barra lateral">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="9" y1="3" x2="9" y2="21"></line>
        </svg>
      </button>
    </div>

    <div class="sidebar-actions">
      <button id="btn-new-chat" class="btn-new-chat">
        <span>+</span>
        <span>Nueva conversación</span>
      </button>

      <div class="model-selector-container">
        <div class="section-label">Modelo activo</div>
        <select id="model-select" class="model-select">
          <optgroup label="Gemma (Modelos abiertos de Google)">
            <option value="gemma-4-31b-it" selected>gemma-4-31b-it</option>
            <option value="gemma-4-26b-a4b-it">gemma-4-26b-a4b-it</option>
          </optgroup>
          <optgroup label="Gemini 3">
            <option value="gemini-3.8-flash">gemini-3.8-flash</option>
            <option value="gemini-3.7-flash">gemini-3.7-flash</option>
            <option value="gemini-3.5-flash">gemini-3.5-flash</option>
            <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview</option>
            <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
          </optgroup>
          <optgroup label="Gemini 2.5">
            <option value="gemini-2.5-pro">gemini-2.5-pro</option>
            <option value="gemini-2.5-flash">gemini-2.5-flash</option>
            <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
          </optgroup>
          <optgroup id="other-models-group" label="Otros modelos de la API">
            <!-- Cargados dinámicamente -->
          </optgroup>
        </select>
      </div>
    </div>

    <div class="sidebar-section-title">Conversaciones</div>
    <div id="chat-list" class="chat-list">
      <!-- Chat history items rendered here -->
    </div>

    <div class="sidebar-footer">
      <button id="btn-settings">Ajustes</button>
      <button id="btn-clear-all" title="Eliminar todas las conversaciones">Limpiar todo</button>
    </div>
  </aside>

  <!-- MAIN AREA -->
  <main id="main">
    <header class="chat-header">
      <div class="header-left">
        <button id="btn-expand-sidebar" class="btn-icon" style="display: none;" title="Mostrar barra lateral">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="9" y1="3" x2="9" y2="21"></line>
          </svg>
        </button>
        <div class="header-title-box">
          <div class="header-meta">
            <span id="badge-model">GEMMA-4-31B-IT</span>
            <span class="separator">·</span>
            <span id="badge-temp">TEMP: 0.7</span>
            <span class="separator">·</span>
            <span>ACTIVO</span>
          </div>
          <div id="conversation-title" class="header-title">Nueva conversación</div>
        </div>
      </div>
      <div class="header-actions">
        <button id="btn-clear-chat" class="btn-icon" title="Limpiar mensajes actuales">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    </header>

    <div id="messages-container" class="messages-container">
      <div id="messages-inner" class="messages-inner">
        <!-- Messages will be injected here -->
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
            placeholder="Escribe tu mensaje o instrucción... (Enter para enviar, Shift+Enter para salto de línea)" 
            rows="1"
          ></textarea>
          <div class="card-footer">
            <div class="status-hint">
              <div id="status-indicator" class="status-dot"></div>
              <span id="status-text">Listo</span>
            </div>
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
        <label for="cfg-api-key">API Key (Google AI Studio)</label>
        <input type="password" id="cfg-api-key">
      </div>
      <div class="setting-group">
        <label for="cfg-system-prompt">Instrucción del Sistema (System Prompt)</label>
        <textarea id="cfg-system-prompt" rows="3" placeholder="Instrucción previa para el modelo..."></textarea>
      </div>
      <div class="setting-group">
        <label for="cfg-temp">Temperatura: <span id="temp-val-label">0.7</span></label>
        <input type="range" id="cfg-temp" min="0" max="2" step="0.05" value="0.7">
      </div>
      <button id="btn-save-settings" class="btn-new-chat" style="margin-top: 8px;">Guardar cambios</button>
    </div>
  </div>

  <script>
    // Configuration & State
    const DEFAULT_API_KEY = "";
    
    let state = {
      apiKey: localStorage.getItem("agy_api_key") || DEFAULT_API_KEY,
      model: localStorage.getItem("agy_model") || "gemma-4-31b-it",
      systemPrompt: localStorage.getItem("agy_system_prompt") || "",
      temperature: parseFloat(localStorage.getItem("agy_temp") || "0.7"),
      conversations: JSON.parse(localStorage.getItem("agy_conversations") || "[]"),
      currentChatId: null,
      isGenerating: false,
      abortController: null
    };

    // DOM Elements
    const sidebar = document.getElementById("sidebar");
    const btnToggleSidebar = document.getElementById("btn-toggle-sidebar");
    const btnExpandSidebar = document.getElementById("btn-expand-sidebar");
    const btnNewChat = document.getElementById("btn-new-chat");
    const modelSelect = document.getElementById("model-select");
    const otherModelsGroup = document.getElementById("other-models-group");
    const chatListEl = document.getElementById("chat-list");
    const messagesContainer = document.getElementById("messages-container");
    const messagesInner = document.getElementById("messages-inner");
    const promptInput = document.getElementById("prompt-input");
    const btnSend = document.getElementById("btn-send");
    const btnSendLabel = document.getElementById("btn-send-label");
    const statusIndicator = document.getElementById("status-indicator");
    const statusText = document.getElementById("status-text");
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

    // Init Marked options
    if (window.marked) {
      window.marked.setOptions({
        breaks: true,
        gfm: true
      });
    }

    // Initialize App
    function init() {
      modelSelect.value = state.model;
      badgeModel.textContent = state.model.toUpperCase();
      badgeTemp.textContent = `TEMP: ${state.temperature}`;
      
      cfgApiKey.value = state.apiKey;
      cfgSystemPrompt.value = state.systemPrompt;
      cfgTemp.value = state.temperature;
      tempValLabel.textContent = state.temperature;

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

    // Fetch dynamic model list from API
    async function fetchAvailableModels() {
      try {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${state.apiKey}`);
        if (!resp.ok) return;
        const data = await resp.json();
        const models = (data.models || [])
          .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent"))
          .map(m => m.name.replace("models/", ""));

        // Known models already in groups
        const known = new Set([
          "gemma-4-31b-it", "gemma-4-26b-a4b-it",
          "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite",
          "gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite"
        ]);

        otherModelsGroup.innerHTML = "";
        models.forEach(m => {
          if (!known.has(m)) {
            const opt = document.createElement("option");
            opt.value = m;
            opt.textContent = m;
            otherModelsGroup.appendChild(opt);
          }
        });
      } catch (e) {
        console.warn("Could not fetch models from API:", e);
      }
    }

    // Save conversations to localStorage
    function persist() {
      localStorage.setItem("agy_conversations", JSON.stringify(state.conversations));
      localStorage.setItem("agy_last_chat_id", state.currentChatId);
    }

    // Create a new chat session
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

    // Select a chat
    function selectChat(id) {
      state.currentChatId = id;
      localStorage.setItem("agy_last_chat_id", id);
      renderChatList();
      renderMessages();
    }

    // Delete a chat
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

    // Render Chat List in Sidebar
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

    // Get current chat object
    function getCurrentChat() {
      return state.conversations.find(c => c.id === state.currentChatId);
    }

    // Render Messages in Main View
    function renderMessages() {
      const chat = getCurrentChat();
      if (!chat) return;

      conversationTitle.textContent = chat.title || "Nueva conversación";
      messagesInner.innerHTML = "";

      if (chat.messages.length === 0) {
        messagesInner.innerHTML = `
          <div class="empty-state">
            <h2>AI Studio</h2>
            <p>Conectado directamente a la API de Google. Selecciona cualquier variante de Gemma o Gemini y escribe tu mensaje para comenzar.</p>
          </div>
        `;
        return;
      }

      chat.messages.forEach(msg => {
        appendMessageElement(msg);
      });

      scrollToBottom();
    }

    // Helper: append a message element to DOM
    function appendMessageElement(msg) {
      const block = document.createElement("div");
      block.className = `message-block message-${msg.role}`;

      const author = document.createElement("div");
      author.className = "message-author";
      if (msg.role === "user") {
        author.textContent = "Tú";
      } else {
        author.textContent = (msg.model || state.model).toUpperCase();
      }
      block.appendChild(author);

      // If model provided thought/reasoning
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

    // Send Prompt & Stream Response
    async function sendMessage() {
      const text = promptInput.value.trim();
      if (!text || state.isGenerating) return;

      const chat = getCurrentChat();
      if (!chat) return;

      // First message defines conversation title
      if (chat.messages.length === 0) {
        chat.title = text.slice(0, 32) + (text.length > 32 ? "..." : "");
        conversationTitle.textContent = chat.title;
        renderChatList();
      }

      // Add user message
      const userMsg = {
        role: "user",
        content: text,
        timestamp: new Date().toISOString()
      };
      chat.messages.push(userMsg);
      promptInput.value = "";
      autoResizeTextarea();

      // Clear empty state if needed
      const emptyState = messagesInner.querySelector(".empty-state");
      if (emptyState) emptyState.remove();

      appendMessageElement(userMsg);
      scrollToBottom();
      persist();

      // Setup streaming model response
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

      // Create live block in DOM
      const liveBlock = document.createElement("div");
      liveBlock.className = "message-block message-model";
      
      const author = document.createElement("div");
      author.className = "message-author";
      author.textContent = state.model.toUpperCase();
      liveBlock.appendChild(author);

      const thoughtDetails = document.createElement("details");
      thoughtDetails.className = "thought-container";
      thoughtDetails.style.display = "none";
      thoughtDetails.open = true; // open while generating thoughts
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
        // Build payload for Google AI Studio generateContent / streamGenerateContent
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
          buffer = lines.pop(); // keep partial line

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
                metaEl.style.display = "flex";
              }

              scrollToBottom();
            } catch (err) {
              console.warn("Error parsing chunk:", err);
            }
          }
        }

        // Finalize thought box label
        if (assistantMsg.thought) {
          thoughtDetails.open = false; // collapse when done for clean view
          thoughtDetails.querySelector("summary").textContent = "💭 Razonamiento interno (clic para ver)";
        }

        chat.messages.push(assistantMsg);
        persist();

      } catch (err) {
        if (err.name === "AbortError") {
          contentEl.innerHTML += `<br><em style="color: var(--text-faint); font-size: 13px;">[Generación detenida por el usuario]</em>`;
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
        statusIndicator.className = "status-dot busy";
        statusText.textContent = `Generando con ${state.model}...`;
        btnSend.classList.add("btn-stop");
        btnSendLabel.textContent = "Detener ◼";
      } else {
        statusIndicator.className = "status-dot";
        statusText.textContent = "Listo";
        btnSend.classList.remove("btn-stop");
        btnSendLabel.textContent = "Enviar ↑";
        state.abortController = null;
      }
    }

    // Textarea Auto-resize
    function autoResizeTextarea() {
      promptInput.style.height = "auto";
      promptInput.style.height = Math.min(promptInput.scrollHeight, 200) + "px";
    }

    // Event Listeners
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

    modelSelect.addEventListener("change", (e) => {
      state.model = e.target.value;
      localStorage.setItem("agy_model", state.model);
      badgeModel.textContent = state.model.toUpperCase();
    });

    // Sidebar Toggle
    btnToggleSidebar.addEventListener("click", () => {
      sidebar.classList.add("collapsed");
      btnExpandSidebar.style.display = "flex";
    });

    btnExpandSidebar.addEventListener("click", () => {
      sidebar.classList.remove("collapsed");
      btnExpandSidebar.style.display = "none";
    });

    // Clear current chat
    btnClearChat.addEventListener("click", () => {
      const chat = getCurrentChat();
      if (!chat) return;
      if (confirm("¿Limpiar los mensajes de esta conversación?")) {
        chat.messages = [];
        persist();
        renderMessages();
      }
    });

    // Clear all chats
    btnClearAll.addEventListener("click", () => {
      if (confirm("¿Eliminar todas las conversaciones guardadas?")) {
        state.conversations = [];
        createNewChat();
      }
    });

    // Settings Modal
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

    // Close modal on click outside
    settingsModal.addEventListener("click", (e) => {
      if (e.target === settingsModal) {
        settingsModal.classList.remove("open");
      }
    });

    // Run on startup
    window.addEventListener("DOMContentLoaded", init);
  </script>
</body>
</html>
'''

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(html_content)

print("Updated index.html successfully. Size:", len(html_content))
