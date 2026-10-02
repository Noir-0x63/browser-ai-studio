import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update HTML in #info-sidebar for Custom System Prompt
old_sb_prompt_html = """      <!-- Section: System Prompt -->
      <div class="info-section">
        <div class="info-section-title">Instrucción del Sistema</div>
        <textarea id="sb-system-prompt" class="ctrl-textarea" rows="4" placeholder="Instrucciones para el modelo..."></textarea>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
          <button id="btn-save-sb-prompt" class="btn-small" type="button">Guardar</button>
          <button id="btn-reset-sb-prompt" class="btn-ghost" type="button">Por defecto</button>
        </div>
      </div>"""

new_sb_prompt_html = """      <!-- Section: Custom User Prompt (appended to internal base prompt) -->
      <div class="info-section">
        <div class="info-section-title">Instrucción Personalizada</div>
        <textarea id="sb-system-prompt" class="ctrl-textarea" rows="3" placeholder="Instrucción adicional para el modelo (ej: responde con tono socrático)..."></textarea>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
          <button id="btn-save-sb-prompt" class="btn-small" type="button">Guardar</button>
          <button id="btn-clear-sb-prompt" class="btn-ghost" type="button">Limpiar</button>
        </div>
        <div style="font-size: 10.5px; color: var(--text-faint); margin-top: 2px;">
          Se añade de forma complementaria al marco analítico interno del sistema.
        </div>
      </div>"""

content = content.replace(old_sb_prompt_html, new_sb_prompt_html)

# 2. Update Settings Modal label as well
content = content.replace(
    '<label for="cfg-system-prompt">Instrucción del Sistema (Configuración de formato sofisticado)</label>',
    '<label for="cfg-system-prompt">Instrucción Personalizada (Adicional al sistema)</label>'
)
content = content.replace(
    '<textarea id="cfg-system-prompt" rows="5" placeholder="Instrucción previa para el modelo..."></textarea>',
    '<textarea id="cfg-system-prompt" rows="3" placeholder="Instrucción adicional para el modelo (opcional)..."></textarea>'
)

# 3. Update JavaScript constants and state
old_prompt_def = r"""const DEFAULT_SYSTEM_PROMPT = `.*?`;\s*// Check if system prompt should be updated.*?let state = \{"""

new_prompt_def = """// Internal immutable system prompt (formats, LaTeX, pertinent HTML, reasoning)
    const INTERNAL_SYSTEM_PROMPT = `Eres un asistente de IA analítico y riguroso.
1. Utiliza prosa limpia y Markdown estándar por defecto para respuestas conversacionales, explicaciones y código.
2. Emplea componentes HTML avanzados (<div class="callout">, <div class="ai-grid">, <div class="stat-box">, <span class="badge">) deliberada y exclusivamente cuando sea PERTINENTE (por ejemplo: informes técnicos estructurados, resúmenes ejecutivos, comparativas de métricas, alertas o paneles de datos donde la jerarquía visual aporte valor real). No fuerces tarjetas ni estilos para respuestas sencillas o prosa continua.
3. Para cualquier formulación física, matemática o cuantitativa, usa LaTeX riguroso ($inline$ y $$block$$).
4. Prioriza siempre precisión conceptual, rigor lógico y concisión sobre el artificio visual innecesario.`;

    let state = {"""

content = re.sub(old_prompt_def, new_prompt_def, content, flags=re.DOTALL)

# Update state.customSystemPrompt
content = content.replace(
    'systemPrompt: localStorage.getItem("agy_system_prompt") || DEFAULT_SYSTEM_PROMPT,',
    'customSystemPrompt: localStorage.getItem("agy_custom_prompt") || "",'
)

# Update sendMessage() to combine INTERNAL_SYSTEM_PROMPT and state.customSystemPrompt
old_sys_send = """        if (state.systemPrompt && state.systemPrompt.trim()) {
          bodyData.systemInstruction = {
            parts: [{ text: state.systemPrompt.trim() }]
          };
        }"""

new_sys_send = """        // Combine internal system prompt with user custom prompt
        let finalSystemInstruction = INTERNAL_SYSTEM_PROMPT;
        if (state.customSystemPrompt && state.customSystemPrompt.trim()) {
          finalSystemInstruction += "\\n\\n[Instrucción adicional personalizada del usuario]:\\n" + state.customSystemPrompt.trim();
        }
        bodyData.systemInstruction = {
          parts: [{ text: finalSystemInstruction }]
        };"""

content = content.replace(old_sys_send, new_sys_send)

# Update control binding for prompt save and clear
old_prompt_bind = """      if (btnSaveSbPrompt) {
        btnSaveSbPrompt.addEventListener("click", () => {
          state.systemPrompt = sbSystemPrompt.value.trim();
          cfgSystemPrompt.value = state.systemPrompt;
          localStorage.setItem("agy_system_prompt", state.systemPrompt);
          const orig = btnSaveSbPrompt.textContent;
          btnSaveSbPrompt.textContent = "Guardado ✓";
          setTimeout(() => { btnSaveSbPrompt.textContent = orig; }, 1800);
        });
      }

      if (btnResetSbPrompt) {
        btnResetSbPrompt.addEventListener("click", () => {
          if (confirm("¿Restablecer la instrucción del sistema a la versión recomendada?")) {
            state.systemPrompt = DEFAULT_SYSTEM_PROMPT;
            sbSystemPrompt.value = state.systemPrompt;
            cfgSystemPrompt.value = state.systemPrompt;
            localStorage.setItem("agy_system_prompt", state.systemPrompt);
          }
        });
      }"""

new_prompt_bind = """      const btnClearSbPrompt = document.getElementById("btn-clear-sb-prompt");

      if (btnSaveSbPrompt) {
        btnSaveSbPrompt.addEventListener("click", () => {
          state.customSystemPrompt = sbSystemPrompt.value.trim();
          cfgSystemPrompt.value = state.customSystemPrompt;
          localStorage.setItem("agy_custom_prompt", state.customSystemPrompt);
          const orig = btnSaveSbPrompt.textContent;
          btnSaveSbPrompt.textContent = "Guardado ✓";
          setTimeout(() => { btnSaveSbPrompt.textContent = orig; }, 1800);
        });
      }

      if (btnClearSbPrompt) {
        btnClearSbPrompt.addEventListener("click", () => {
          state.customSystemPrompt = "";
          sbSystemPrompt.value = "";
          cfgSystemPrompt.value = "";
          localStorage.removeItem("agy_custom_prompt");
        });
      }"""

content = content.replace(old_prompt_bind, new_prompt_bind)

# Also update settings modal save
content = content.replace(
    'state.systemPrompt = cfgSystemPrompt.value.trim();',
    'state.customSystemPrompt = cfgSystemPrompt.value.trim();\n      if (sbSystemPrompt) sbSystemPrompt.value = state.customSystemPrompt;'
)
content = content.replace(
    'localStorage.setItem("agy_system_prompt", state.systemPrompt);',
    'localStorage.setItem("agy_custom_prompt", state.customSystemPrompt);'
)
content = content.replace(
    'cfgSystemPrompt.value = state.systemPrompt;',
    'cfgSystemPrompt.value = state.customSystemPrompt;'
)
content = content.replace(
    'if (sbSystemPrompt) sbSystemPrompt.value = state.systemPrompt;',
    'if (sbSystemPrompt) sbSystemPrompt.value = state.customSystemPrompt;'
)

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated internal base prompt and user custom prompt successfully.")
