import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update state object
old_state = """    let state = {
      apiKey: localStorage.getItem("agy_api_key") || DEFAULT_API_KEY,
      model: localStorage.getItem("agy_model") || "gemma-4-31b-it",
      systemPrompt: localStorage.getItem("agy_system_prompt") !== null ? localStorage.getItem("agy_system_prompt") : DEFAULT_SYSTEM_PROMPT,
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
    };"""

new_state = """    // Check if system prompt should be updated to pertinent-only v2 default
    if (!localStorage.getItem("agy_prompt_v2_applied")) {
      localStorage.setItem("agy_system_prompt", DEFAULT_SYSTEM_PROMPT);
      localStorage.setItem("agy_prompt_v2_applied", "true");
    }

    let state = {
      apiKey: localStorage.getItem("agy_api_key") || DEFAULT_API_KEY,
      model: localStorage.getItem("agy_model") || "gemma-4-31b-it",
      systemPrompt: localStorage.getItem("agy_system_prompt") || DEFAULT_SYSTEM_PROMPT,
      temperature: parseFloat(localStorage.getItem("agy_temp") || "0.7"),
      topP: parseFloat(localStorage.getItem("agy_top_p") || "0.95"),
      topK: parseInt(localStorage.getItem("agy_top_k") || "40", 10),
      maxOutputTokens: parseInt(localStorage.getItem("agy_max_tokens") || "0", 10),
      presencePenalty: parseFloat(localStorage.getItem("agy_presence") || "0.0"),
      frequencyPenalty: parseFloat(localStorage.getItem("agy_frequency") || "0.0"),
      safetyLevel: localStorage.getItem("agy_safety_level") || "BLOCK_NONE",
      conversations: JSON.parse(localStorage.getItem("agy_conversations") || "[]"),
      currentChatId: null,
      isGenerating: false,
      abortController: null,
      allModels: [
        { group: "Gemma 4", models: ["gemma-4-31b-it", "gemma-4-26b-a4b-it"] },
        { group: "Gemini 3", models: ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite"] },
        { group: "Gemini 2.5", models: ["gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite"] }
      ]
    };"""

content = content.replace(old_state, new_state)

# 2. Update bodyData construction in sendMessage()
old_body_data = """        const bodyData = {
          contents: contentsPayload,
          generationConfig: {
            temperature: state.temperature
          }
        };"""

new_body_data = """        const genConfig = {
          temperature: state.temperature,
          topP: state.topP,
          presencePenalty: state.presencePenalty,
          frequencyPenalty: state.frequencyPenalty
        };
        if (state.topK > 0) genConfig.topK = state.topK;
        if (state.maxOutputTokens > 0) genConfig.maxOutputTokens = state.maxOutputTokens;

        const safetyCategories = [
          "HARM_CATEGORY_HARASSMENT",
          "HARM_CATEGORY_HATE_SPEECH",
          "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          "HARM_CATEGORY_DANGEROUS_CONTENT"
        ];
        const safetySettings = safetyCategories.map(cat => ({
          category: cat,
          threshold: state.safetyLevel || "BLOCK_NONE"
        }));

        const bodyData = {
          contents: contentsPayload,
          generationConfig: genConfig,
          safetySettings: safetySettings
        };"""

content = content.replace(old_body_data, new_body_data)

# 3. Add JS bindings for all right sidebar controls
controls_js = """
    // Right Sidebar Controls & Listeners
    const sbSystemPrompt = document.getElementById("sb-system-prompt");
    const btnSaveSbPrompt = document.getElementById("btn-save-sb-prompt");
    const btnResetSbPrompt = document.getElementById("btn-reset-sb-prompt");
    const sbTemp = document.getElementById("sb-temp");
    const lblTemp = document.getElementById("lbl-temp");
    const sbTopP = document.getElementById("sb-top-p");
    const lblTopP = document.getElementById("lbl-top-p");
    const sbTopK = document.getElementById("sb-top-k");
    const lblTopK = document.getElementById("lbl-top-k");
    const sbMaxTokens = document.getElementById("sb-max-tokens");
    const sbPresence = document.getElementById("sb-presence");
    const lblPresence = document.getElementById("lbl-presence");
    const sbFrequency = document.getElementById("sb-frequency");
    const lblFrequency = document.getElementById("lbl-frequency");
    const sbSafetyLevel = document.getElementById("sb-safety-level");

    function initSidebarControls() {
      if (sbSystemPrompt) sbSystemPrompt.value = state.systemPrompt;
      if (sbTemp) { sbTemp.value = state.temperature; lblTemp.textContent = state.temperature; }
      if (sbTopP) { sbTopP.value = state.topP; lblTopP.textContent = state.topP; }
      if (sbTopK) { sbTopK.value = state.topK; lblTopK.textContent = state.topK; }
      if (sbMaxTokens) sbMaxTokens.value = state.maxOutputTokens.toString();
      if (sbPresence) { sbPresence.value = state.presencePenalty; lblPresence.textContent = state.presencePenalty; }
      if (sbFrequency) { sbFrequency.value = state.frequencyPenalty; lblFrequency.textContent = state.frequencyPenalty; }
      if (sbSafetyLevel) sbSafetyLevel.value = state.safetyLevel;

      // Event Listeners
      if (sbTemp) {
        sbTemp.addEventListener("input", (e) => {
          state.temperature = parseFloat(e.target.value);
          lblTemp.textContent = state.temperature;
          badgeTemp.textContent = `TEMP: ${state.temperature}`;
          cfgTemp.value = state.temperature;
          tempValLabel.textContent = state.temperature;
          localStorage.setItem("agy_temp", state.temperature.toString());
        });
      }

      if (sbTopP) {
        sbTopP.addEventListener("input", (e) => {
          state.topP = parseFloat(e.target.value);
          lblTopP.textContent = state.topP;
          localStorage.setItem("agy_top_p", state.topP.toString());
        });
      }

      if (sbTopK) {
        sbTopK.addEventListener("input", (e) => {
          state.topK = parseInt(e.target.value, 10);
          lblTopK.textContent = state.topK;
          localStorage.setItem("agy_top_k", state.topK.toString());
        });
      }

      if (sbMaxTokens) {
        sbMaxTokens.addEventListener("change", (e) => {
          state.maxOutputTokens = parseInt(e.target.value, 10);
          localStorage.setItem("agy_max_tokens", state.maxOutputTokens.toString());
        });
      }

      if (sbPresence) {
        sbPresence.addEventListener("input", (e) => {
          state.presencePenalty = parseFloat(e.target.value);
          lblPresence.textContent = state.presencePenalty;
          localStorage.setItem("agy_presence", state.presencePenalty.toString());
        });
      }

      if (sbFrequency) {
        sbFrequency.addEventListener("input", (e) => {
          state.frequencyPenalty = parseFloat(e.target.value);
          lblFrequency.textContent = state.frequencyPenalty;
          localStorage.setItem("agy_frequency", state.frequencyPenalty.toString());
        });
      }

      if (sbSafetyLevel) {
        sbSafetyLevel.addEventListener("change", (e) => {
          state.safetyLevel = e.target.value;
          localStorage.setItem("agy_safety_level", state.safetyLevel);
        });
      }

      if (btnSaveSbPrompt) {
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
      }
    }
"""

content = content.replace("function init() {", controls_js + "\n    function init() {\n      initSidebarControls();")

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated index.html with wired controls.")
