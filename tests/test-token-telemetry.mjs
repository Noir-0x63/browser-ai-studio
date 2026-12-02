import assert from "node:assert/strict";
import {
  cacheHitRate,
  completeRequestRecord,
  createRequestRecord,
  createTelemetryEnvelope,
  getEnvelopeContext,
  normalizeModelInfo,
  normalizePreflight,
  normalizeUsage,
  outputTokensPerSecond,
  isGemmaModel,
  planInputTpmReservation,
  recalculateEnvelope,
  resolveInputTpmLimit,
  selectRecentContents,
  summarizeConversation
} from "../src/token-telemetry.js";

const geminiUsage = normalizeUsage({
  promptTokenCount: 80,
  candidatesTokenCount: 20,
  thoughtsTokenCount: 15,
  cachedContentTokenCount: 30,
  totalTokenCount: 115,
  promptTokensDetails: [{ modality: "TEXT", tokenCount: 80 }]
});
assert.deepEqual(geminiUsage.inputByModality, [{ modality: "text", tokens: 80 }]);
assert.equal(geminiUsage.totalTokens, 115);
assert.equal(geminiUsage.exact, true);
assert.equal(cacheHitRate(geminiUsage), 0.375);

const webUsage = normalizeUsage({
  promptTokenCount: 100,
  toolUsePromptTokenCount: 900,
  candidatesTokenCount: 50
});
assert.equal(webUsage.toolUseInputTokens, 900);
assert.equal(webUsage.totalTokens, 1050);

const webRequest = createRequestRecord({ id: "web-call", step: 1, preflight: { totalTokens: 100 } });
completeRequestRecord(webRequest, { usage: webUsage });
assert.equal(getEnvelopeContext({ requests: [webRequest], modelLimits: { inputTokenLimit: 2000 } }).latest.inputTokens, 1000);

const openAiUsage = normalizeUsage({
  input_tokens: 80,
  output_tokens: 35,
  output_tokens_details: { reasoning_tokens: 15 },
  total_tokens: 115
}, "openai");
assert.equal(openAiUsage.totalTokens, 115);
assert.equal(openAiUsage.reasoningTokens, 15);

assert.deepEqual(normalizePreflight({ totalTokens: 91 }), {
  inputTokens: 91,
  cachedTokens: 0,
  inputByModality: [],
  cacheByModality: [],
  exact: true
});

const modelInfo = normalizeModelInfo({
  name: "models/gemini-test",
  inputTokenLimit: 1000,
  outputTokenLimit: 200
});
const envelope = createTelemetryEnvelope({ requestId: "req-1", model: "gemini-test", modelInfo });
const first = createRequestRecord({ id: "call-1", step: 1, preflight: { totalTokens: 90 } });
completeRequestRecord(first, { usage: geminiUsage, durationMs: 2000, finishReason: "STOP" });
envelope.requests.push(first);
const second = createRequestRecord({ id: "call-2", step: 2, preflight: { totalTokens: 120 } });
completeRequestRecord(second, {
  usage: { promptTokenCount: 120, candidatesTokenCount: 10, totalTokenCount: 130 },
  durationMs: 1000
});
envelope.requests.push(second);
recalculateEnvelope(envelope);

assert.equal(envelope.totals.inputTokens, 200);
assert.equal(envelope.totals.outputTokens, 30);
assert.equal(envelope.totals.reasoningTokens, 15);
assert.equal(envelope.totals.totalTokens, 245);
assert.equal(getEnvelopeContext(envelope).latest.percentage, 12);
assert.equal(outputTokensPerSecond(first), 10);

assert.equal(isGemmaModel("models/gemma-3-27b-it"), true);
assert.equal(isGemmaModel("gemini-3.8-flash"), false);
assert.equal(resolveInputTpmLimit("gemma-3-27b-it", 120_000), 14_000);
assert.equal(resolveInputTpmLimit("gemma-3-27b-it", 10_000), 10_000);
assert.equal(resolveInputTpmLimit("gemini-3.8-flash", 120_000), 120_000);
const tpmEvents = [
  { model: "gemma-3-27b-it", inputTokens: 8_000, at: 10_000 },
  { model: "gemma-3-27b-it", inputTokens: 4_000, at: 30_000 }
];
const waitingPlan = planInputTpmReservation(tpmEvents, "gemma-3-27b-it", 5_000, 14_000, 40_000);
assert.equal(waitingPlan.allowed, false);
assert.equal(waitingPlan.impossible, false);
assert.equal(waitingPlan.waitMs, 30_150);
assert.equal(planInputTpmReservation(tpmEvents, "gemma-3-27b-it", 15_000, 14_000, 40_000).impossible, true);

const compacted = selectRecentContents([
  { role: "user", parts: [{ text: "a".repeat(1000) }] },
  { role: "model", parts: [{ text: "b".repeat(1000) }] },
  { role: "user", parts: [{ text: "c".repeat(1000) }] },
  { role: "model", parts: [{ text: "d".repeat(1000) }] },
  { role: "user", parts: [{ text: "latest" }] }
], 1000, 250, 1);
assert.ok(compacted.omittedCount >= 2);
assert.equal(compacted.contents.at(-1).parts[0].text, "latest");
assert.notEqual(compacted.contents[0].role, "model");

const conversation = summarizeConversation([
  { role: "user", content: "Hola" },
  { role: "model", tokenTelemetry: envelope },
  { role: "model", tokens: 50, promptTokens: 30, candidatesTokens: 20 }
]);
assert.equal(conversation.totals.totalTokens, 295);
assert.equal(conversation.requestCount, 3);

console.log("token-telemetry: ok");
