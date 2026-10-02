import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# Replace Thought CSS
old_css_pattern = r"/\* Thought block \*/.*?\.token-badge \{"
new_css = """/* Thought block (Minimalist & Elegant) */
    .thought-container {
      margin: 4px 0 10px 0;
    }

    .thought-toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: none;
      color: var(--text-faint);
      font-size: 12px;
      font-weight: 500;
      letter-spacing: 0.02em;
      cursor: pointer;
      padding: 4px 0;
      transition: color 0.15s ease;
      font-family: inherit;
      user-select: none;
    }

    .thought-toggle:hover {
      color: var(--text-muted);
    }

    .thought-icon {
      width: 12px;
      height: 12px;
      stroke: currentColor;
      opacity: 0.8;
      flex-shrink: 0;
    }

    .thought-chevron {
      width: 10px;
      height: 10px;
      stroke: currentColor;
      opacity: 0.6;
      transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      flex-shrink: 0;
    }

    .thought-container.open .thought-chevron {
      transform: rotate(180deg);
    }

    .thought-content {
      display: none;
      margin: 8px 0 6px 4px;
      padding-left: 14px;
      border-left: 1.5px solid #23232c;
    }

    .thought-container.open .thought-content {
      display: block;
      animation: fadeIn 0.15s ease;
    }

    .thought-text {
      font-size: 12.5px;
      line-height: 1.65;
      color: #7a7a88;
      white-space: pre-wrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      max-height: 260px;
      overflow-y: auto;
    }

    .token-badge {"""

content = re.sub(old_css_pattern, new_css, content, flags=re.DOTALL)

# Now update the DOM creation for saved / rendered messages:
old_render_msg = r"""if \(msg\.thought && msg\.thought\.trim\(\)\) \{.*?block\.appendChild\(thoughtEl\);\s*\}"""
new_render_msg = """if (msg.thought && msg.thought.trim()) {
        const thoughtEl = createThoughtElement(msg.thought.trim(), false);
        block.appendChild(thoughtEl);
      }"""

content = re.sub(old_render_msg, new_render_msg, content, flags=re.DOTALL)

# Now update the live streaming thought container setup
old_live_setup = r"""const thoughtDetails = document\.createElement\("details"\);.*?liveBlock\.appendChild\(thoughtDetails\);"""
new_live_setup = """const thoughtContainer = createThoughtElement("", false);
      thoughtContainer.style.display = "none";
      liveBlock.appendChild(thoughtContainer);"""

content = re.sub(old_live_setup, new_live_setup, content, flags=re.DOTALL)

# Update the streaming chunk handler and completion handler
old_stream_handling = r"""if \(part\.thought\) \{.*?thoughtDetails\.querySelector\("#live-thought-text"\)\.textContent = assistantMsg\.thought;"""
new_stream_handling = """if (part.thought) {
                    assistantMsg.thought += part.text;
                    thoughtContainer.style.display = "block";
                    thoughtContainer.querySelector(".thought-text").textContent = assistantMsg.thought;
                    thoughtContainer.querySelector(".thought-label").textContent = "Razonando...";"""

content = re.sub(old_stream_handling, new_stream_handling, content, flags=re.DOTALL)

old_stream_done = r"""if \(assistantMsg\.thought\) \{.*?thoughtDetails\.querySelector\("summary"\)\.textContent = ".*?";\s*\}"""
new_stream_done = """if (assistantMsg.thought) {
          thoughtContainer.querySelector(".thought-label").textContent = "Razonamiento";
          thoughtContainer.classList.remove("open");
        }"""

content = re.sub(old_stream_done, new_stream_done, content, flags=re.DOTALL)

# Add createThoughtElement helper before init
helper_func = """
    function createThoughtElement(text = "", isOpen = false) {
      const container = document.createElement("div");
      container.className = `thought-container ${isOpen ? 'open' : ''}`;
      
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "thought-toggle";
      btn.innerHTML = `
        <svg class="thought-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3m-3.5-6.5l-2.1 2.1m-8.8 8.8l-2.1 2.1m0-13l2.1 2.1m8.8 8.8l2.1 2.1"></path>
        </svg>
        <span class="thought-label">Razonamiento</span>
        <svg class="thought-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      `;

      const content = document.createElement("div");
      content.className = "thought-content";
      
      const textDiv = document.createElement("div");
      textDiv.className = "thought-text";
      textDiv.textContent = text;
      content.appendChild(textDiv);

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        container.classList.toggle("open");
      });

      container.appendChild(btn);
      container.appendChild(content);
      return container;
    }
"""

content = content.replace("function init() {", helper_func + "\n    function init() {")

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated index.html successfully.")
