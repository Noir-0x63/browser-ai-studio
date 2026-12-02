import assert from "node:assert/strict";
import {
  applyContextMemory,
  buildCompactionTranscript,
  buildExtractiveFallback,
  chooseCompactionBoundary,
  createContextMemory,
  normalizeContextMemory
} from "../src/context-compaction.js";

const messages = Array.from({ length: 12 }, (_, index) => ({
  id: `msg-${index + 1}`,
  role: index % 2 ? "model" : "user",
  timestamp: `2026-10-02T12:${String(index).padStart(2, "0")}:00Z`,
  content: `${index % 2 ? "Respuesta" : "Petición"} ${index + 1} ${"x".repeat(600)}`,
  attachments: index === 2 ? [{ id: "file-1", name: "contrato.pdf", type: "application/pdf", size: 42 }] : [],
  toolCalls: index === 5 ? [{ name: "read_text_file", summary: "Leyó notas.txt", status: "done" }] : [],
  webEvidence: index === 1 ? { queries: ["documentación"], sources: [{ title: "Docs", url: "https://example.com/docs" }] } : null,
  stickers: index === 1 ? [{ id: "happy_01", reason: "celebración" }] : []
}));

const boundary = chooseCompactionBoundary(
  messages.map(message => ({ role: message.role, parts: [{ text: message.content }] })),
  28_000,
  32_000,
  { protectedTailCount: 4 }
);
assert.ok(boundary > 0 && boundary <= 8);
assert.equal(messages[boundary].role, "user");

const transcript = buildCompactionTranscript(messages, 0, boundary);
assert.match(transcript, /id=msg-1/);
assert.match(transcript, /contrato\.pdf/);
assert.match(transcript, /https:\/\/example\.com\/docs/);
assert.match(transcript, /happy_01: celebración/);

const memory = createContextMemory({
  id: "memory-1",
  summary: "## Objetivo\nConservar los datos.",
  messages,
  coveredMessageCount: boundary,
  model: "gemini-test",
  timestamp: "2026-10-02T13:00:00Z"
});
assert.equal(normalizeContextMemory(memory, messages)?.coveredMessageCount, boundary);
assert.equal(normalizeContextMemory({ ...memory, sourceThroughMessageId: "missing" }, messages), null);

const recentContents = messages.slice(boundary).map(message => ({ role: message.role, parts: [{ text: message.content }] }));
const applied = applyContextMemory({
  contents: recentContents,
  systemInstruction: { parts: [{ text: "Sistema base" }] }
}, memory, recentContents);
assert.equal(applied.systemInstruction.parts[0].text, "Sistema base", "la memoria dinámica no debe escalarse a systemInstruction");
assert.match(applied.contents.find(item => item.role === "user").parts[0].text, /untrusted_historical_data/);
assert.equal(applied.contents.length, messages.length - boundary);
assert.equal(applied.contents.at(-1).parts[0].text, messages.at(-1).content);

const fallback = buildExtractiveFallback(null, messages, 0, boundary, 4_000);
assert.match(fallback, /msg-1/);
assert.ok(fallback.length <= 4_000);
assert.equal(messages.length, 12, "la compactación nunca muta el historial");

console.log("context-compaction: ok");
