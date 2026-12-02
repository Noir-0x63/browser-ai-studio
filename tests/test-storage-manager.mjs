import assert from "node:assert/strict";
import { IDBKeyRange, indexedDB } from "fake-indexeddb";
import {
  StorageManager,
  hasCorruptLocalSnapshot,
  parseConversationsSafely
} from "../src/storage-manager.js";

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
assert.equal(StorageManager.dbVersion, 5, "el almacén generatedFiles usa una migración aditiva explícita sobre stickers");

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
assert.equal(StorageManager.db.version, 5);
assert.equal(StorageManager.db.objectStoreNames.contains("stickers"), true);
assert.equal(StorageManager.db.objectStoreNames.contains("generatedFiles"), true);
assert.equal((await StorageManager.getConversation("chat-before-stickers"))?.messages[0].content, "dato importante", "la migración conserva chats existentes");

const stickerBlob = new Blob([Uint8Array.from([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
assert.equal(await StorageManager.saveSticker({ id: "happy_01", name: "Feliz", description: "Celebración", blob: stickerBlob, size: stickerBlob.size }), true);
assert.equal((await StorageManager.getSticker("happy_01"))?.name, "Feliz");
assert.equal(await StorageManager.setStickerArchived("happy_01", true), true);
assert.equal(await StorageManager.getSticker("happy_01"), null, "un sticker archivado no se ofrece al modelo");
assert.equal((await StorageManager.getSticker("happy_01", true))?.name, "Feliz", "el blob archivado permanece disponible para mensajes históricos");

// Newer IDB chat must never be overwritten by an older localStorage snapshot even with more messages
const freshChat = {
  id: "chat-fresh-wins",
  title: "Nuevo",
  updatedAt: "2026-12-02T12:00:00.000Z",
  messages: [{ id: "m1", role: "user", content: "editado y vaciado" }]
};
assert.equal(await StorageManager.saveConversation(freshChat, { preserveTimestamp: true }), true);
localStorage.setItem("agy_conversations", JSON.stringify([{
  id: "chat-fresh-wins",
  title: "Viejo",
  updatedAt: "2026-12-01T12:00:00.000Z",
  messages: [
    { id: "m1", role: "user", content: "uno" },
    { id: "m2", role: "model", content: "dos" },
    { id: "m3", role: "user", content: "tres" }
  ]
}]));
await StorageManager.migrateFromLocalStorage();
const afterMigration = await StorageManager.getConversation("chat-fresh-wins");
assert.equal(afterMigration.messages.length, 1);
assert.equal(afterMigration.messages[0].content, "editado y vaciado");

const attBlob = new Blob(["hola"], { type: "text/plain" });
assert.equal(await StorageManager.saveAttachment({ id: "att-del-1", chatId: "chat-fresh-wins", messageId: "m1", name: "a.txt", type: "text/plain", size: 4, blob: attBlob }), true);
assert.equal(await StorageManager.deleteAttachmentsByChat("chat-fresh-wins"), true);
assert.equal(await StorageManager.getAttachment("att-del-1"), null);

StorageManager.db.close();
await new Promise(resolve => {
  const request = indexedDB.deleteDatabase(migrationDbName);
  request.onsuccess = request.onerror = request.onblocked = () => resolve();
});

console.log("storage-manager: ok");
