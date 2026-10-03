import assert from "node:assert/strict";
import { IDBKeyRange, indexedDB } from "fake-indexeddb";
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
assert.equal(StorageManager.dbVersion, 4, "el banco de stickers usa una migración aditiva explícita");

globalThis.indexedDB = indexedDB;
globalThis.IDBKeyRange = IDBKeyRange;
globalThis.localStorage = {
  values: new Map(),
  getItem(key) { return this.values.get(key) ?? null; },
  setItem(key, value) { this.values.set(key, String(value)); },
  removeItem(key) { this.values.delete(key); }
};

const migrationDbName = `StudioAI_DB_sticker_test_${Date.now()}`;
await new Promise((resolve, reject) => {
  const request = indexedDB.open(migrationDbName, 3);
  request.onupgradeneeded = () => {
    const conversations = request.result.createObjectStore("conversations", { keyPath: "id" });
    conversations.put({ id: "chat-before-stickers", title: "Conservar", messages: [{ role: "user", content: "dato importante" }] });
  };
  request.onsuccess = () => { request.result.close(); resolve(); };
  request.onerror = () => reject(request.error);
});

StorageManager.dbName = migrationDbName;
StorageManager.db = null;
await StorageManager.init();
assert.equal(StorageManager.db.version, 4);
assert.equal(StorageManager.db.objectStoreNames.contains("stickers"), true);
assert.equal((await StorageManager.getConversation("chat-before-stickers"))?.messages[0].content, "dato importante", "la migración conserva chats existentes");

const stickerBlob = new Blob([Uint8Array.from([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
assert.equal(await StorageManager.saveSticker({ id: "happy_01", name: "Feliz", description: "Celebración", blob: stickerBlob, size: stickerBlob.size }), true);
assert.equal((await StorageManager.getSticker("happy_01"))?.name, "Feliz");
assert.equal(await StorageManager.setStickerArchived("happy_01", true), true);
assert.equal(await StorageManager.getSticker("happy_01"), null, "un sticker archivado no se ofrece al modelo");
assert.equal((await StorageManager.getSticker("happy_01", true))?.name, "Feliz", "el blob archivado permanece disponible para mensajes históricos");
StorageManager.db.close();
await new Promise(resolve => {
  const request = indexedDB.deleteDatabase(migrationDbName);
  request.onsuccess = request.onerror = request.onblocked = () => resolve();
});

console.log("storage-manager: ok");
