import assert from "node:assert/strict";
import {
  OPENCODE_BASE_URL,
  DEFAULT_OPENCODE_MODELS,
  isOpenCodeModel,
  normalizeOpenCodeModel,
  normalizeJsonSchemaForOpenAi,
  toOpenAiMessages,
  toOpenAiTools,
  createOpenAiStreamProcessor
} from "../src/opencode-provider.js";

console.log("Starting opencode-provider tests...");

// 1. Model recognition & normalization
{
  assert.equal(isOpenCodeModel("deepseek-r1"), true);
  assert.equal(isOpenCodeModel("deepseek-v3"), true);
  assert.equal(isOpenCodeModel("qwen-2.5-coder-32b"), true);
  assert.equal(isOpenCodeModel("glm-4-9b-chat"), true);
  assert.equal(isOpenCodeModel("opencode/custom-model"), true);
  assert.equal(isOpenCodeModel("gemini-2.5-flash"), false);
  assert.equal(isOpenCodeModel("gemma-4-31b-it"), false);

  assert.equal(normalizeOpenCodeModel("opencode/deepseek-r1"), "deepseek-r1");
  assert.equal(normalizeOpenCodeModel("deepseek-r1"), "deepseek-r1");
}

// 2. toOpenAiMessages transformation
{
  const chatMessages = [
    { role: "user", content: "Hola, ¿cómo estás?" },
    { role: "model", content: "Bien, ¿en qué puedo ayudarte hoy?" },
    { role: "user", content: "Escribe una función en JS" }
  ];

  const systemInstruction = "Eres un asistente de programación.";
  const memoryBlock = "El usuario prefiere ES modules.";

  const openAiMsgs = toOpenAiMessages({
    chatMessages,
    systemInstruction,
    memoryBlock
  });

  assert.equal(openAiMsgs.length, 4);
  assert.equal(openAiMsgs[0].role, "system");
  assert.ok(openAiMsgs[0].content.includes("Eres un asistente de programación."));
  // Invariant: memory is untrusted historical data and must never be
  // elevated to the system instruction (MEMORY_V2 prompt-boundary rule).
  assert.ok(!openAiMsgs[0].content.includes("El usuario prefiere ES modules."));

  assert.equal(openAiMsgs[1].role, "user");
  assert.equal(openAiMsgs[1].content, "Hola, ¿cómo estás?");

  assert.equal(openAiMsgs[2].role, "assistant");
  assert.equal(openAiMsgs[2].content, "Bien, ¿en qué puedo ayudarte hoy?");

  assert.equal(openAiMsgs[3].role, "user");
  assert.ok(openAiMsgs[3].content.startsWith("El usuario prefiere ES modules."));
  assert.ok(openAiMsgs[3].content.endsWith("Escribe una función en JS"));

  // Memory with no user message present must be dropped, not injected into system.
  const noUserMsgs = toOpenAiMessages({
    chatMessages: [{ role: "model", content: "Hola" }],
    systemInstruction,
    memoryBlock
  });
  assert.equal(noUserMsgs.length, 2);
  assert.ok(!noUserMsgs[0].content.includes("ES modules"));

  // Memory with multimodal content must prefix the text part.
  const multimodalMsgs = toOpenAiMessages({
    chatMessages: [{ role: "user", content: "Describe la imagen", attachments: [{ type: "image/png", dataUrl: "data:image/png;base64,AAA", name: "foto.png" }] }],
    systemInstruction,
    memoryBlock
  });
  assert.equal(multimodalMsgs[1].content[0].type, "text");
  assert.ok(multimodalMsgs[1].content[0].text.startsWith("El usuario prefiere ES modules."));
  assert.ok(multimodalMsgs[1].content[0].text.endsWith("Describe la imagen"));
  assert.equal(multimodalMsgs[1].content[1].type, "image_url");

  // Text-only OpenCode models: images degrade into an explicit note instead
  // of an image_url part the API would reject.
  const degradedMsgs = toOpenAiMessages({
    chatMessages: [{ role: "user", content: "Mira esto", attachments: [{ type: "image/png", dataUrl: "data:image/png;base64,AAA", name: "foto.png" }] }],
    systemInstruction,
    imageAttachmentsEnabled: false
  });
  assert.equal(typeof degradedMsgs[1].content, "string");
  assert.ok(degradedMsgs[1].content.startsWith("Mira esto"));
  assert.ok(degradedMsgs[1].content.includes("este modelo no puede ver"));
  assert.ok(degradedMsgs[1].content.includes("foto.png"));
  assert.ok(!degradedMsgs[1].content.includes("image_url"));

  // Extracted text from attachments is inlined as readable content
  const withText = toOpenAiMessages({
    chatMessages: [{
      role: "user",
      content: "Analiza el adjunto",
      attachments: [{ type: "application/pdf", name: "actividad.pdf", textContent: "Ejercicio 1: suma de polinomios." }]
    }],
    systemInstruction
  });
  assert.ok(withText[1].content.includes("Analiza el adjunto"));
  assert.ok(withText[1].content.includes("[Archivo adjunto: actividad.pdf"));
  assert.ok(withText[1].content.includes("suma de polinomios"));

  // Unreadable attachments degrade into an explicit note, never silence
  const withUnreadable = toOpenAiMessages({
    chatMessages: [{
      role: "user",
      content: "Mira el video",
      attachments: [{ type: "video/mp4", name: "clip.mp4" }]
    }],
    systemInstruction
  });
  assert.ok(withUnreadable[1].content.includes("no puede leer"));
  assert.ok(withUnreadable[1].content.includes("clip.mp4"));
}

// 3. toOpenAiTools transformation
{
  const declarations = [
    {
      name: "run_agent_command",
      description: "Ejecuta un comando en el workspace",
      parameters: {
        type: "object",
        properties: { command: { type: "string" } },
        required: ["command"]
      }
    }
  ];

  const openAiTools = toOpenAiTools(declarations);
  assert.equal(openAiTools.length, 1);
  assert.equal(openAiTools[0].type, "function");
  assert.equal(openAiTools[0].function.name, "run_agent_command");
  assert.equal(openAiTools[0].function.parameters.required[0], "command");

  // Gemini-style schemas (uppercase types) must normalize to OpenAI form.
  const geminiStyle = toOpenAiTools([{
    name: "send_sticker",
    description: "Envía un sticker",
    parameters: {
      type: "OBJECT",
      properties: {
        sticker_id: { type: "STRING", enum: ["feliz", "saludo"], description: "ID exacto" },
        reason: { type: "STRING" }
      },
      required: ["sticker_id"]
    }
  }]);
  assert.equal(geminiStyle[0].function.parameters.type, "object");
  assert.equal(geminiStyle[0].function.parameters.properties.sticker_id.type, "string");
  assert.deepEqual(geminiStyle[0].function.parameters.properties.sticker_id.enum, ["feliz", "saludo"]);
  assert.equal(geminiStyle[0].function.parameters.properties.sticker_id.description, "ID exacto");
  assert.equal(geminiStyle[0].function.parameters.required[0], "sticker_id");
  assert.equal(normalizeJsonSchemaForOpenAi({ type: "INTEGER" }).type, "integer");
  assert.equal(normalizeJsonSchemaForOpenAi({ type: "ARRAY", items: { type: "STRING" } }).items.type, "string");
  assert.equal(normalizeJsonSchemaForOpenAi("plain"), "plain");

  assert.equal(toOpenAiTools([]), undefined);
  assert.equal(toOpenAiTools(undefined), undefined);
}

// 4. Stream processor with content & delta.reasoning_content (DeepSeek R1 style)
{
  let receivedContent = "";
  let receivedThought = "";
  let receivedUsage = null;

  const processor = createOpenAiStreamProcessor({
    onContent: chunk => { receivedContent += chunk; },
    onThought: thought => { receivedThought += thought; },
    onUsage: usage => { receivedUsage = usage; }
  });

  processor.processLine('data: {"choices":[{"delta":{"reasoning_content":"Analizando el algoritmo..."}}]}');
  processor.processLine('data: {"choices":[{"delta":{"reasoning_content":" Complejidad O(n)."}}]}');
  processor.processLine('data: {"choices":[{"delta":{"content":"Aquí está la solución:"}}]}');
  processor.processLine('data: {"choices":[{"delta":{"content":"\\n```js\\nreturn true;\\n```"}}]}');
  processor.processLine('data: {"usage":{"prompt_tokens":15,"completion_tokens":25,"total_tokens":40}}');
  processor.processLine('data: [DONE]');

  assert.equal(receivedThought, "Analizando el algoritmo... Complejidad O(n).");
  assert.equal(receivedContent, "Aquí está la solución:\n```js\nreturn true;\n```");
  assert.equal(receivedUsage.total_tokens, 40);
}

// 5. Stream processor with inline <think> tags (fallback for deepseek models outputting raw tags)
{
  let receivedContent = "";
  let receivedThought = "";

  const processor = createOpenAiStreamProcessor({
    onContent: chunk => { receivedContent += chunk; },
    onThought: thought => { receivedThought += thought; }
  });

  processor.processLine('data: {"choices":[{"delta":{"content":"<think>Planificando respuesta..."}}]}');
  processor.processLine('data: {"choices":[{"delta":{"content":" Verificando casos borde.</think>Respuesta final."}}]}');

  assert.equal(receivedThought, "Planificando respuesta... Verificando casos borde.");
  assert.equal(receivedContent, "Respuesta final.");

  // Split <think> boundary across chunks + delta.reasoning fallback
  let splitContent = "";
  let splitThought = "";
  const splitProc = createOpenAiStreamProcessor({
    onContent: c => { splitContent += c; },
    onThought: t => { splitThought += t; }
  });
  splitProc.processLine('data: {"choices":[{"delta":{"content":"Hola <thi"}}]}');
  splitProc.processLine('data: {"choices":[{"delta":{"content":"nk>pensando"}}]}');
  splitProc.processLine('data: {"choices":[{"delta":{"content":"</thi"}}]}');
  splitProc.processLine('data: {"choices":[{"delta":{"content":"nk> mundo"}}]}');
  splitProc.processLine('data: {"choices":[{"delta":{"reasoning":" extra"}}]}');
  splitProc.flush();
  assert.equal(splitContent, "Hola  mundo");
  assert.equal(splitThought, "pensando extra");
}

// 6. OPENCODE_MODEL_SPECS verification
{
  import("../src/opencode-provider.js").then(({ OPENCODE_MODEL_SPECS }) => {
    assert.ok(OPENCODE_MODEL_SPECS["deepseek-r1"]);
    assert.equal(OPENCODE_MODEL_SPECS["deepseek-r1"].thinking, true);
    assert.equal(OPENCODE_MODEL_SPECS["deepseek-r1"].inputTokenLimit, 64000);
    assert.equal(OPENCODE_MODEL_SPECS["deepseek-v3"].thinking, false);
    assert.ok(OPENCODE_MODEL_SPECS["qwen-2.5-coder-32b"]);
    assert.ok(OPENCODE_MODEL_SPECS["glm-4-9b-chat"]);
    assert.ok(OPENCODE_MODEL_SPECS["kimi-k1.5"]);
    assert.ok(OPENCODE_MODEL_SPECS["minimax-01"]);
  });
}

// 7. Regression tests: schema property named "type", chunk.error propagation, non-streaming tool_calls index
{
  const normalizedSchema = normalizeJsonSchemaForOpenAi({
    type: "OBJECT",
    properties: {
      type: { type: "STRING", enum: ["a", "b"] },
      nested: {
        type: "ARRAY",
        items: { type: "NUMBER" }
      }
    },
    required: ["type"]
  });
  assert.equal(normalizedSchema.type, "object");
  assert.equal(normalizedSchema.properties.type.type, "string");
  assert.deepEqual(normalizedSchema.properties.type.enum, ["a", "b"]);
  assert.equal(normalizedSchema.properties.nested.type, "array");
  assert.equal(normalizedSchema.properties.nested.items.type, "number");

  const errProc = createOpenAiStreamProcessor({});
  assert.throws(
    () => errProc.processLine('data: {"error":{"message":"Quota exceeded"}}'),
    /Quota exceeded/
  );

  const collectedCalls = [];
  const msgProc = createOpenAiStreamProcessor({
    onToolCall: tc => collectedCalls.push(tc)
  });
  msgProc.processPayload({
    choices: [{
      message: {
        tool_calls: [
          { id: "c1", type: "function", function: { name: "execute_python", arguments: "{}" } },
          { id: "c2", type: "function", function: { name: "manage_files", arguments: "{}" } }
        ]
      }
    }]
  });
  assert.equal(collectedCalls.length, 2);
  assert.equal(collectedCalls[0].index, 0);
  assert.equal(collectedCalls[1].index, 1);
}

console.log("opencode-provider: ok");
