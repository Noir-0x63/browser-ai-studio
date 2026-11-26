import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    html = f.read()

# 1. Update CSS: Add Right Sidebar styling, remove token badge styles, ensure 3-column layout
right_sidebar_css = """
    /* === RIGHT SIDEBAR (METRICS & MODEL DETAILS) === */
    #info-sidebar {
      width: 290px;
      background-color: var(--bg-sidebar);
      border-left: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: margin-right 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 20;
      user-select: none;
      overflow-y: auto;
    }

    #info-sidebar.collapsed {
      margin-right: -290px;
      display: none;
    }

    .info-header {
      padding: 18px 18px 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle);
    }

    .info-header-title {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--text-main);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .info-content {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .info-section {
      background: #121217;
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .info-section-title {
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
      font-weight: 600;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12.5px;
    }

    .info-label {
      color: var(--text-muted);
    }

    .info-val {
      color: var(--text-main);
      font-weight: 500;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
    }

    .token-meter-box {
      margin-top: 4px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .token-total-display {
      font-size: 22px;
      font-weight: 700;
      color: var(--text-main);
      letter-spacing: -0.02em;
    }

    .token-total-label {
      font-size: 11px;
      color: var(--text-faint);
    }
"""

# Insert right sidebar CSS before the closing style tag
html = html.replace("  </style>", right_sidebar_css + "\n  </style>")

# 2. Add Right Sidebar Toggle button to chat-header actions
old_header_actions = """      <div class="header-actions">
        <button id="btn-clear-chat" class="btn-icon" title="Limpiar conversación actual">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>"""

new_header_actions = """      <div class="header-actions">
        <button id="btn-clear-chat" class="btn-icon" title="Limpiar conversación actual">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
        <button id="btn-toggle-info" class="btn-icon" title="Detalles del modelo y tokens">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="15" y1="3" x2="15" y2="21"></line>
          </svg>
        </button>
      </div>"""

html = html.replace(old_header_actions, new_header_actions)

# 3. Add Right Sidebar HTML right after </main>
right_sidebar_html = """
  <!-- RIGHT SIDEBAR (DETAILS & TOKENS) -->
  <aside id="info-sidebar">
    <div class="info-header">
      <div class="info-header-title">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>Detalles y Métricas</span>
      </div>
      <button id="btn-close-info" class="btn-icon" title="Ocultar panel">
        &times;
      </button>
    </div>

    <div class="info-content">
      <!-- Section: Active Model -->
      <div class="info-section">
        <div class="info-section-title">Modelo en uso</div>
        <div class="info-row">
          <span class="info-label">Identificador</span>
          <span class="info-val" id="info-model-name">gemma-4-31b-it</span>
        </div>
        <div class="info-row">
          <span class="info-label">Temperatura</span>
          <span class="info-val" id="info-temp-val">0.7</span>
        </div>
        <div class="info-row">
          <span class="info-label">Proveedor</span>
          <span class="info-val">Google AI Studio</span>
        </div>
      </div>

      <!-- Section: Last Message Tokens -->
      <div class="info-section">
        <div class="info-section-title">Última respuesta</div>
        <div class="token-meter-box">
          <div class="token-total-display" id="info-last-total">0</div>
          <div class="token-total-label">tokens consumidos</div>
        </div>
        <div style="border-top: 1px solid var(--border-subtle); margin: 4px 0;"></div>
        <div class="info-row">
          <span class="info-label">Prompt</span>
          <span class="info-val" id="info-last-prompt">0</span>
        </div>
        <div class="info-row">
          <span class="info-label">Razonamiento</span>
          <span class="info-val" id="info-last-thought">0</span>
        </div>
        <div class="info-row">
          <span class="info-label">Candidatos / Salida</span>
          <span class="info-val" id="info-last-candidates">0</span>
        </div>
      </div>

      <!-- Section: Session Accumulator -->
      <div class="info-section">
        <div class="info-section-title">Sesión acumulada</div>
        <div class="info-row">
          <span class="info-label">Total sesión</span>
          <span class="info-val" id="info-session-total">0 tokens</span>
        </div>
        <div class="info-row">
          <span class="info-label">Mensajes totales</span>
          <span class="info-val" id="info-session-messages">0</span>
        </div>
      </div>
    </div>
  </aside>
"""

html = html.replace("</main>", "</main>\n" + right_sidebar_html)

# 4. Remove the inline token badge from messages
old_token_badge = """      if (msg.tokens) {
        const meta = document.createElement("div");
        meta.className = "token-badge";
        meta.textContent = `${msg.tokens} tokens totales · ${msg.model || state.model}`;
        block.appendChild(meta);
      }"""

# Replace with nothing (just don't append the token badge in the chat thread)
html = html.replace(old_token_badge, "")

# 5. Fix "Pensando..." duplicate in streaming:
old_live_block = """      const thoughtContainer = createThoughtElement("", false);
      thoughtContainer.style.display = "none";
      liveBlock.appendChild(thoughtContainer);

      const contentEl = document.createElement("div");
      contentEl.className = "message-content";
      contentEl.innerHTML = `<span style="color: var(--text-faint);">Pensando...</span>`;
      liveBlock.appendChild(contentEl);

      const metaEl = document.createElement("div");
      metaEl.className = "token-badge";
      metaEl.style.display = "none";
      liveBlock.appendChild(metaEl);"""

new_live_block = """      // Single unified thought/thinking container
      const thoughtContainer = createThoughtElement("", false);
      thoughtContainer.style.display = "block";
      thoughtContainer.querySelector(".thought-label").textContent = "Pensando...";
      liveBlock.appendChild(thoughtContainer);

      // Clean message content without fake "Pensando..." placeholder
      const contentEl = document.createElement("div");
      contentEl.className = "message-content";
      contentEl.innerHTML = "";
      liveBlock.appendChild(contentEl);"""

html = html.replace(old_live_block, new_live_block)

# 6. Stream logic updates:
# When non-thought text arrives, finalize thought container label
old_stream_text_part = """                  } else if (part.text) {
                    assistantMsg.content += part.text;
                    contentEl.innerHTML = formatMessageContent(assistantMsg.content);
                  }"""

new_stream_text_part = """                  } else if (part.text) {
                    assistantMsg.content += part.text;
                    // If thought was active, update label to Razonamiento
                    if (assistantMsg.thought) {
                      thoughtContainer.querySelector(".thought-label").textContent = "Razonamiento";
                      thoughtContainer.classList.remove("open");
                    } else {
                      // Model does not have thoughts, hide thought container
                      thoughtContainer.style.display = "none";
                    }
                    contentEl.innerHTML = formatMessageContent(assistantMsg.content);
                  }"""

html = html.replace(old_stream_text_part, new_stream_text_part)

# 7. Update usageMetadata handling to update right sidebar:
old_meta_handle = """              if (chunk.usageMetadata && chunk.usageMetadata.totalTokenCount) {
                assistantMsg.tokens = chunk.usageMetadata.totalTokenCount;
                metaEl.textContent = `${assistantMsg.tokens} tokens totales · ${state.model}`;
                metaEl.style.display = "block";
              }"""

new_meta_handle = """              if (chunk.usageMetadata) {
                assistantMsg.tokens = chunk.usageMetadata.totalTokenCount || 0;
                assistantMsg.promptTokens = chunk.usageMetadata.promptTokenCount || 0;
                assistantMsg.candidatesTokens = chunk.usageMetadata.candidatesTokenCount || 0;
                assistantMsg.thoughtsTokens = chunk.usageMetadata.thoughtsTokenCount || 0;
                updateMetricsSidebar(assistantMsg);
              }"""

html = html.replace(old_meta_handle, new_meta_handle)

# 8. Add JS for right sidebar controls and metric updates
sidebar_js = """
    // Right Info Sidebar Elements
    const infoSidebar = document.getElementById("info-sidebar");
    const btnToggleInfo = document.getElementById("btn-toggle-info");
    const btnCloseInfo = document.getElementById("btn-close-info");
    const infoModelName = document.getElementById("info-model-name");
    const infoTempVal = document.getElementById("info-temp-val");
    const infoLastTotal = document.getElementById("info-last-total");
    const infoLastPrompt = document.getElementById("info-last-prompt");
    const infoLastThought = document.getElementById("info-last-thought");
    const infoLastCandidates = document.getElementById("info-last-candidates");
    const infoSessionTotal = document.getElementById("info-session-total");
    const infoSessionMessages = document.getElementById("info-session-messages");

    let isInfoSidebarOpen = localStorage.getItem("agy_info_sidebar_open") !== "false";
    if (!isInfoSidebarOpen) {
      infoSidebar.classList.add("collapsed");
    }

    function toggleInfoSidebar() {
      infoSidebar.classList.toggle("collapsed");
      isInfoSidebarOpen = !infoSidebar.classList.contains("collapsed");
      localStorage.setItem("agy_info_sidebar_open", isInfoSidebarOpen);
    }

    btnToggleInfo.addEventListener("click", toggleInfoSidebar);
    btnCloseInfo.addEventListener("click", toggleInfoSidebar);

    function updateMetricsSidebar(lastMsg = null) {
      infoModelName.textContent = state.model;
      infoTempVal.textContent = state.temperature;

      if (lastMsg) {
        infoLastTotal.textContent = lastMsg.tokens || (lastMsg.promptTokens + lastMsg.candidatesTokens + lastMsg.thoughtsTokens) || 0;
        infoLastPrompt.textContent = lastMsg.promptTokens || 0;
        infoLastThought.textContent = lastMsg.thoughtsTokens || 0;
        infoLastCandidates.textContent = lastMsg.candidatesTokens || 0;
      }

      // Calculate session totals
      const chat = getCurrentChat();
      if (chat) {
        let total = 0;
        let count = chat.messages.length;
        chat.messages.forEach(m => {
          if (m.tokens) total += m.tokens;
        });
        infoSessionTotal.textContent = `${total} tokens`;
        infoSessionMessages.textContent = count;
      }
    }
"""

# Insert JS before window.addEventListener("DOMContentLoaded", init);
html = html.replace('window.addEventListener("DOMContentLoaded", init);', sidebar_js + '\n    window.addEventListener("DOMContentLoaded", () => { init(); updateMetricsSidebar(); });')

# Also update selectChat & renderMessages to refresh the metrics sidebar
html = html.replace('conversationTitle.textContent = chat.title || "Nueva conversación";', 'conversationTitle.textContent = chat.title || "Nueva conversación";\n      updateMetricsSidebar(chat.messages.filter(m => m.role === "model").pop());')

# Also on stream completion, if there were no thoughts at all, remove thoughtContainer
old_stream_completion = """        if (assistantMsg.thought) {
          thoughtContainer.querySelector(".thought-label").textContent = "Razonamiento";
          thoughtContainer.classList.remove("open");
        }"""

new_stream_completion = """        if (assistantMsg.thought) {
          thoughtContainer.querySelector(".thought-label").textContent = "Razonamiento";
          thoughtContainer.classList.remove("open");
        } else {
          thoughtContainer.remove();
        }"""

html = html.replace(old_stream_completion, new_stream_completion)

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Updated index.html with right sidebar and unified thought container successfully.")
