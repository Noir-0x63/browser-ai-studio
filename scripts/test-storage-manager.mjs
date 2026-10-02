import assert from "node:assert/strict";
import {
  StorageManager,
  hasCorruptLocalSnapshot,
  parseConversationsSafely
} from "../storage-manager.js";

const valid = parseConversationsSafely(JSON.stringify([
  { id: "chat-1", messages: [], title: "Prueba" },
  { id: 42, messages: [] },
  { id: "chat-2", messages: "inválido" }
]), "backup");

assert.equal(valid.length, 1);
assert.equal(valid[0].id, "chat-1");
assert.equal(hasCorruptLocalSnapshot(), false);

const originalConsoleError = console.error;
console.error = () => {};
assert.deepEqual(parseConversationsSafely("{json roto", "backup"), []);
assert.equal(hasCorruptLocalSnapshot(), false, "un respaldo importado inválido no bloquea el snapshot local");
assert.deepEqual(parseConversationsSafely("{json roto"), []);
console.error = originalConsoleError;
assert.equal(hasCorruptLocalSnapshot(), true, "un snapshot local corrupto se conserva y bloquea sobrescrituras");

const original = { nested: { messages: ["dato"] } };
const cloned = StorageManager.clone(original);
cloned.nested.messages.push("nuevo");
assert.deepEqual(original, { nested: { messages: ["dato"] } });
assert.equal(StorageManager.dbVersion, 3, "Memory V2 usa una migración aditiva explícita");

console.log("storage-manager: ok");
