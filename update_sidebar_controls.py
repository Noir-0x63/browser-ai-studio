import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update the DEFAULT_SYSTEM_PROMPT to require HTML only when pertinent
old_prompt_pattern = r'const DEFAULT_SYSTEM_PROMPT = `.*?\`;'
new_prompt = '''const DEFAULT_SYSTEM_PROMPT = `Eres un asistente de IA analítico y riguroso.
1. Utiliza prosa limpia y Markdown estándar por defecto para respuestas conversacionales, explicaciones y código.
2. Emplea componentes HTML avanzados (<div class="callout">, <div class="ai-grid">, <div class="stat-box">, <span class="badge">) deliberada y exclusivamente cuando sea PERTINENTE (por ejemplo: informes técnicos estructurados, resúmenes ejecutivos, comparativas de métricas, alertas o paneles de datos donde la jerarquía visual aporte valor real). No fuerces tarjetas ni estilos para respuestas sencillas o prosa continua.
3. Para cualquier formulación física, matemática o cuantitativa, usa LaTeX riguroso ($inline$ y $$block$$).
4. Prioriza siempre precisión conceptual, rigor lógico y concisión sobre el artificio visual innecesario.`;'''

content = re.sub(old_prompt_pattern, new_prompt, content, flags=re.DOTALL)

# 2. Add styles for sliders, inputs, and controls inside the right sidebar
extra_css = """
    /* Sidebar Controls Styling */
    .ctrl-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .ctrl-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11.5px;
      color: var(--text-muted);
    }

    .ctrl-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: var(--text-main);
      font-weight: 500;
      font-size: 11px;
    }

    .ctrl-slider {
      -webkit-appearance: none;
      width: 100%;
      height: 4px;
      border-radius: 999px;
      background: #20202a;
      outline: none;
      cursor: pointer;
    }

    .ctrl-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #e2e2ec;
      cursor: pointer;
      transition: transform 0.1s, background 0.15s;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
    }

    .ctrl-slider::-webkit-slider-thumb:hover {
      transform: scale(1.15);
      background: #ffffff;
    }

    .ctrl-select,
    .ctrl-textarea {
      width: 100%;
      background: #101015;
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      padding: 7px 10px;
      color: var(--text-main);
      font-size: 12px;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s;
    }

    .ctrl-select:focus,
    .ctrl-textarea:focus {
      border-color: var(--border-active);
    }

    .ctrl-textarea {
      resize: vertical;
      min-height: 70px;
      line-height: 1.5;
    }

    .btn-small {
      background: #1a1a23;
      border: 1px solid var(--border-subtle);
      color: var(--text-main);
      font-size: 11px;
      font-weight: 500;
      padding: 4px 10px;
      border-radius: 5px;
      cursor: pointer;
      transition: all 0.15s;
    }

    .btn-small:hover {
      background: var(--bg-surface-hover);
      border-color: var(--border-active);
    }

    .btn-ghost {
      background: transparent;
      border: none;
      color: var(--text-faint);
      font-size: 11px;
      cursor: pointer;
      padding: 4px 6px;
    }

    .btn-ghost:hover {
      color: var(--text-main);
    }
"""

content = content.replace("  </style>", extra_css + "\n  </style>")

# 3. Replace the contents of #info-sidebar with comprehensive controls & telemetry
old_info_content = r"""<div class="info-content">.*?<!-- Section: Session Accumulator -->.*?</div>\s*</div>\s*</aside>"""

new_info_content = """<div class="info-content">

      <!-- Section: System Prompt -->
      <div class="info-section">
        <div class="info-section-title">Instrucción del Sistema</div>
        <textarea id="sb-system-prompt" class="ctrl-textarea" rows="4" placeholder="Instrucciones para el modelo..."></textarea>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
          <button id="btn-save-sb-prompt" class="btn-small" type="button">Guardar</button>
          <button id="btn-reset-sb-prompt" class="btn-ghost" type="button">Por defecto</button>
        </div>
      </div>

      <!-- Section: Sampling Parameters -->
      <div class="info-section">
        <div class="info-section-title">Parámetros de Muestreo</div>
        
        <!-- Temperature -->
        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Temperatura</span>
            <span class="ctrl-val" id="lbl-temp">0.7</span>
          </div>
          <input type="range" id="sb-temp" class="ctrl-slider" min="0" max="2" step="0.05" value="0.7">
        </div>

        <!-- Top-P -->
        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Top-P (Nucleus)</span>
            <span class="ctrl-val" id="lbl-top-p">0.95</span>
          </div>
          <input type="range" id="sb-top-p" class="ctrl-slider" min="0" max="1" step="0.01" value="0.95">
        </div>

        <!-- Top-K -->
        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Top-K</span>
            <span class="ctrl-val" id="lbl-top-k">40</span>
          </div>
          <input type="range" id="sb-top-k" class="ctrl-slider" min="1" max="64" step="1" value="40">
        </div>

        <!-- Max Output Tokens -->
        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Tokens Máximos de Salida</span>
          </div>
          <select id="sb-max-tokens" class="ctrl-select">
            <option value="0" selected>Automático (Sin límite)</option>
            <option value="1024">1,024 tokens</option>
            <option value="2048">2,048 tokens</option>
            <option value="4096">4,096 tokens</option>
            <option value="8192">8,192 tokens</option>
            <option value="16384">16,384 tokens</option>
            <option value="32768">32,768 tokens</option>
          </select>
        </div>

        <!-- Penalties -->
        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Presence Penalty</span>
            <span class="ctrl-val" id="lbl-presence">0.0</span>
          </div>
          <input type="range" id="sb-presence" class="ctrl-slider" min="-2" max="2" step="0.1" value="0.0">
        </div>

        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Frequency Penalty</span>
            <span class="ctrl-val" id="lbl-frequency">0.0</span>
          </div>
          <input type="range" id="sb-frequency" class="ctrl-slider" min="-2" max="2" step="0.1" value="0.0">
        </div>
      </div>

      <!-- Section: Safety Guardrails -->
      <div class="info-section">
        <div class="info-section-title">Filtros de Seguridad (Guardrails)</div>
        <div class="ctrl-group">
          <div class="ctrl-header">
            <span>Nivel de Restricción</span>
          </div>
          <select id="sb-safety-level" class="ctrl-select">
            <option value="BLOCK_NONE" selected>Desactivado (Sin bloqueo)</option>
            <option value="BLOCK_ONLY_HIGH">Poco restrictivo (Solo riesgo alto)</option>
            <option value="BLOCK_MEDIUM_AND_ABOVE">Moderado (Riesgo medio y alto)</option>
            <option value="BLOCK_LOW_AND_ABOVE">Estricto (Máxima protección)</option>
          </select>
        </div>
        <div style="font-size: 11px; color: var(--text-faint); line-height: 1.4;">
          Aplica a acoso, discurso de odio, contenido explícito y actividades peligrosas según la API de Google.
        </div>
      </div>

      <!-- Section: Telemetry & Tokens -->
      <div class="info-section">
        <div class="info-section-title">Métricas de Consumo</div>
        <div class="token-meter-box">
          <div class="token-total-display" id="info-last-total">0</div>
          <div class="token-total-label">tokens última respuesta</div>
        </div>
        <div style="border-top: 1px solid var(--border-subtle); margin: 6px 0;"></div>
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
        <div style="border-top: 1px solid var(--border-subtle); margin: 6px 0;"></div>
        <div class="info-row">
          <span class="info-label">Total sesión acumulada</span>
          <span class="info-val" id="info-session-total">0 tokens</span>
        </div>
        <div class="info-row">
          <span class="info-label">Mensajes totales</span>
          <span class="info-val" id="info-session-messages">0</span>
        </div>
      </div>

    </div>
  </aside>"""

content = re.sub(old_info_content, new_info_content, content, flags=re.DOTALL)

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated HTML with sidebar controls successfully.")
