import assert from "node:assert/strict";
import {
  CHAT_MODES,
  PROVIDERS,
  DEFAULT_API_KEY,
  DEFAULT_SYSTEM_PROMPT,
  EXECUTION_SYSTEM_PROMPT,
  ROLEPLAY_SYSTEM_PROMPT,
  CASUAL_SYSTEM_PROMPT,
  normalizeChatMode,
  isExecutionChatMode,
  canSwitchChatMode,
  getBasePromptForChatMode,
  getModelProvider,
  getModelFamily,
  supportsThinking,
  parseStopSequences,
  buildThinkingConfig,
  buildGenerationConfig,
  getCustomSystemPromptForChat,
  getInternalSystemPromptForChat,
  buildChatSystemInstruction,
  isLegacyHtmlPrompt
} from "../src/app-config.js";

assert.equal(DEFAULT_API_KEY, "", "el repositorio no debe incluir una API key predeterminada");
assert.match(DEFAULT_SYSTEM_PROMPT, /asistente de IA analítico/);
assert.match(ROLEPLAY_SYSTEM_PROMPT, /rolplay narrativo y participativo/);
assert.match(CASUAL_SYSTEM_PROMPT, /compañero conversacional amigable/);

assert.equal(Object.isFrozen(PROVIDERS), true);
assert.equal(PROVIDERS.google.id, "google");
assert.equal(PROVIDERS.opencode.id, "opencode");
assert.equal(getModelProvider("deepseek-r1"), "opencode");
assert.equal(getModelProvider("qwen-2.5-coder-32b"), "opencode");
assert.equal(getModelProvider("qwen4-max"), "opencode");
assert.equal(getModelProvider("glm-5.3"), "opencode");
assert.equal(getModelProvider("grok-4.7"), "opencode");
assert.equal(getModelProvider("gpt-5.6-luna"), "opencode");
assert.equal(getModelProvider("claude-haiku-5-5"), "opencode");
assert.equal(getModelProvider("gemini-4-argon"), "opencode");
assert.equal(getModelProvider("gemini-3.8-flash"), "google");
assert.equal(getModelProvider("gemma-4-31b-it"), "google");
assert.match(EXECUTION_SYSTEM_PROMPT, /REGLA DE EJECUCIÓN INMEDIATA/);

assert.equal(normalizeChatMode("study"), "study");
assert.equal(normalizeChatMode("roleplay"), "roleplay");
assert.equal(normalizeChatMode("casual"), "casual");
assert.equal(normalizeChatMode("desconocido"), "study");
assert.equal(Object.isFrozen(CHAT_MODES), true);

assert.equal(getBasePromptForChatMode("study"), DEFAULT_SYSTEM_PROMPT);
assert.equal(getBasePromptForChatMode("roleplay"), ROLEPLAY_SYSTEM_PROMPT);
assert.equal(getBasePromptForChatMode("casual"), CASUAL_SYSTEM_PROMPT);

// Test prompt resolution for chat modes
assert.equal(getInternalSystemPromptForChat({ chatMode: "roleplay" }), ROLEPLAY_SYSTEM_PROMPT);
assert.equal(getInternalSystemPromptForChat({ chatMode: "casual" }), CASUAL_SYSTEM_PROMPT);
assert.equal(getInternalSystemPromptForChat({ chatMode: "study" }), DEFAULT_SYSTEM_PROMPT);

const roleplayInstruction = buildChatSystemInstruction({ chat: { chatMode: "roleplay" } });
assert.ok(roleplayInstruction.includes("rolplay narrativo"));
assert.ok(roleplayInstruction.includes("herramientas del sistema y búsquedas en segundo plano"));

// Tests for Model Family and Capabilities
assert.equal(getModelFamily("gemini-3.8-flash"), "gemini-3");
assert.equal(getModelFamily("models/gemini-3.1-pro-preview"), "gemini-3");
assert.equal(getModelFamily("gemini-2.5-pro"), "gemini-2.5");
assert.equal(getModelFamily("gemma-4-31b-it"), "gemma");
assert.equal(getModelFamily("gemini-1.5-pro"), "gemini-other");

assert.equal(supportsThinking("gemini-3.8-flash"), true);
assert.equal(supportsThinking("gemini-2.5-pro"), true);
assert.equal(supportsThinking("gemma-4-31b-it"), false);

// Tests for Stop Sequences parsing
assert.deepEqual(parseStopSequences("FIN, Humano:, ---"), ["FIN", "Humano:", "---"]);
assert.deepEqual(parseStopSequences(["A", "B", "C", "D", "E", "F"]), ["A", "B", "C", "D", "E"]);
assert.deepEqual(parseStopSequences(""), []);

// Tests for Thinking Config
assert.deepEqual(
  buildThinkingConfig({ model: "gemini-3.8-flash", thinkingLevel: "high", includeThoughts: true }),
  { thinkingLevel: "high", includeThoughts: true }
);
assert.deepEqual(
  buildThinkingConfig({ model: "gemini-3.8-flash", thinkingLevel: "auto", includeThoughts: true }),
  { includeThoughts: true }
);
assert.deepEqual(
  buildThinkingConfig({ model: "gemini-2.5-pro", thinkingBudget: 8192, includeThoughts: false }),
  { thinkingBudget: 8192, includeThoughts: false }
);
assert.deepEqual(
  buildThinkingConfig({ model: "gemini-2.5-flash", thinkingBudget: -1, includeThoughts: true }),
  { includeThoughts: true }
);
assert.equal(buildThinkingConfig({ model: "gemma-4-31b-it" }), null);

// Tests for Generation Config
const geminiConfig = buildGenerationConfig({
  model: "gemini-3.8-flash",
  temperature: 0.8,
  topP: 0.9,
  topK: 50,
  maxOutputTokens: 2048,
  presencePenalty: 0.5,
  frequencyPenalty: 0.2,
  seed: 42,
  stopSequences: "END, STOP",
  responseMimeType: "application/json",
  responseSchema: '{"type":"object"}',
  thinkingConfig: { thinkingLevel: "medium", includeThoughts: true }
});
assert.equal(geminiConfig.temperature, 0.8);
assert.equal(geminiConfig.topP, 0.9);
assert.equal(geminiConfig.topK, 50);
assert.equal(geminiConfig.maxOutputTokens, 2048);
assert.equal(geminiConfig.presencePenalty, 0.5);
assert.equal(geminiConfig.frequencyPenalty, 0.2);
assert.equal(geminiConfig.seed, 42);
assert.deepEqual(geminiConfig.stopSequences, ["END", "STOP"]);
assert.equal(geminiConfig.responseMimeType, "application/json");
assert.deepEqual(geminiConfig.responseSchema, { type: "object" });
assert.deepEqual(geminiConfig.thinkingConfig, { thinkingLevel: "medium", includeThoughts: true });

// Gemma excludes presence/frequency penalties and thinkingConfig
const gemmaConfig = buildGenerationConfig({
  model: "gemma-4-31b-it",
  temperature: 0.7,
  presencePenalty: 0.5,
  frequencyPenalty: 0.2,
  thinkingConfig: { thinkingLevel: "high" }
});
assert.equal(gemmaConfig.temperature, 0.7);
assert.equal(gemmaConfig.presencePenalty, undefined);
assert.equal(gemmaConfig.frequencyPenalty, undefined);
assert.equal(gemmaConfig.thinkingConfig, undefined);

// Tests for Per-Chat System Prompt Isolation
const chatA = { id: "chat-a", customSystemPrompt: "Instrucción de Chat A", internalSystemPrompt: "Base de Chat A" };
const chatB = { id: "chat-b", customSystemPrompt: "Instrucción de Chat B" };
const chatC = { id: "chat-c", customSystemPrompt: "" };
const chatLegacy = { id: "chat-legacy" };
const chatLegacyOldProp = { id: "chat-old", systemPrompt: "Prompt en propiedad antigua" };

assert.equal(getCustomSystemPromptForChat(chatA), "Instrucción de Chat A");
assert.equal(getCustomSystemPromptForChat(chatB), "Instrucción de Chat B");
assert.equal(getCustomSystemPromptForChat(chatC, "fallback default"), "", "cadena vacía explícita no debe ser reemplazada por fallback");
assert.equal(getCustomSystemPromptForChat(chatLegacy, "fallback default"), "fallback default");
assert.equal(getCustomSystemPromptForChat(chatLegacyOldProp), "Prompt en propiedad antigua", "debe soportar propiedad legacy chat.systemPrompt");

assert.equal(getInternalSystemPromptForChat(chatA), "Base de Chat A");
assert.equal(getInternalSystemPromptForChat(chatB, "fallback base"), "fallback base");
assert.equal(getInternalSystemPromptForChat(chatLegacy), DEFAULT_SYSTEM_PROMPT);

const chatLegacyWithHtmlPrompt = { id: "chat-html", internalSystemPrompt: "2. Emplea componentes HTML avanzados (<div class=\"callout\">, <div class=\"ai-grid\">)" };
assert.equal(isLegacyHtmlPrompt(chatLegacyWithHtmlPrompt.internalSystemPrompt), true);
assert.equal(getInternalSystemPromptForChat(chatLegacyWithHtmlPrompt), DEFAULT_SYSTEM_PROMPT, "chats con prompt HTML obsoleto deben migrar a DEFAULT_SYSTEM_PROMPT");

const promptA = buildChatSystemInstruction({ chat: chatA });
assert.match(promptA, /Base de Chat A/);
assert.match(promptA, /Instrucción de Chat A/);

const promptB = buildChatSystemInstruction({
  chat: chatB,
  internalFallback: "Base común",
  webToolsText: "Herramientas web activas",
  stickerPolicyText: "Stickers permitidos: 1"
});
assert.match(promptB, /Base común/);
assert.match(promptB, /Instrucción de Chat B/);
assert.doesNotMatch(promptB, /Instrucción de Chat A/, "Chat B no debe contener la instrucción de Chat A");
assert.match(promptB, /Herramientas web activas/);
assert.match(promptB, /Stickers permitidos: 1/);

const promptC = buildChatSystemInstruction({ chat: chatC, internalFallback: "Base limpia" });
assert.match(promptC, /Base limpia/);
assert.doesNotMatch(promptC, /Instrucción adicional personalizada del usuario/);

// Tests for Execution Mode & Immutability
assert.equal(normalizeChatMode("execution"), "execution");
assert.equal(isExecutionChatMode("execution"), true);
assert.equal(isExecutionChatMode("study"), false);
assert.equal(CHAT_MODES.execution.immutable, true);
assert.match(EXECUTION_SYSTEM_PROMPT, /\/mnt\/data\/output/);
assert.equal(getBasePromptForChatMode("execution"), EXECUTION_SYSTEM_PROMPT);

assert.equal(canSwitchChatMode("study", "execution", 0), false);
assert.equal(canSwitchChatMode("execution", "study", 0), false);
assert.equal(canSwitchChatMode("study", "execution", 1), false);
assert.equal(canSwitchChatMode("execution", "study", 1), false);
assert.equal(canSwitchChatMode("execution", "execution", 5), true);
assert.equal(canSwitchChatMode("study", "roleplay", 3), true);

const execChat = { id: "chat-exec", chatMode: "execution" };
const execPrompt = buildChatSystemInstruction({ chat: execChat, internalFallback: DEFAULT_SYSTEM_PROMPT });
assert.match(execPrompt, /sandbox Python/i);
assert.doesNotMatch(execPrompt, /puramente conversacional o narrativa/);

console.log("app-config: ok");
