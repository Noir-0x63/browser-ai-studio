    import { MemoryStore, installMemoryStores } from "./memory-store.js";

    // ==========================================
    // ROBUST INDEXEDDB STORAGE MANAGER
    // ==========================================
    let localSnapshotCorrupt = false;

    function parseConversationsSafely(raw, source = "localStorage") {
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error("El respaldo no contiene una lista de conversaciones");
        return parsed.filter(chat => chat && typeof chat.id === "string" && Array.isArray(chat.messages));
      } catch (error) {
        if (source === "localStorage") localSnapshotCorrupt = true;
        console.error(`[Storage] Respaldo ${source} inválido; se conserva intacto y no se sobrescribe.`, error);
        return [];
      }
    }

    const StorageManager = {
      dbName: "StudioAI_DB",
      dbVersion: 4,
      db: null,
      writeQueues: new Map(),
      persistenceGranted: false,

      clone(value) {
        if (typeof structuredClone === "function") return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
      },

      enqueue(key, operation) {
        const previous = this.writeQueues.get(key) || Promise.resolve();
        const next = previous.catch(() => {}).then(operation);
        this.writeQueues.set(key, next);
        return next.finally(() => {
          if (this.writeQueues.get(key) === next) this.writeQueues.delete(key);
        });
      },

      async flush() {
        await Promise.allSettled([...this.writeQueues.values()]);
      },

      async init() {
        if (navigator.storage?.persist) {
          try {
            this.persistenceGranted = await navigator.storage.persist();
          } catch (error) {
            console.warn("[Storage] El navegador no concedió persistencia explícita:", error);
          }
        }

        return new Promise((resolve) => {
          const request = indexedDB.open(this.dbName, this.dbVersion);

          request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains("conversations")) {
              const store = db.createObjectStore("conversations", { keyPath: "id" });
              store.createIndex("updatedAt", "updatedAt", { unique: false });
              store.createIndex("createdAt", "createdAt", { unique: false });
            }
            if (!db.objectStoreNames.contains("settings")) {
              db.createObjectStore("settings", { keyPath: "key" });
            }
            if (!db.objectStoreNames.contains("attachments")) {
              const attachments = db.createObjectStore("attachments", { keyPath: "id" });
              attachments.createIndex("chatId", "chatId", { unique: false });
              attachments.createIndex("messageId", "messageId", { unique: false });
              attachments.createIndex("createdAt", "createdAt", { unique: false });
            }
            if (!db.objectStoreNames.contains("stickers")) {
              const stickers = db.createObjectStore("stickers", { keyPath: "id" });
              stickers.createIndex("updatedAt", "updatedAt", { unique: false });
              stickers.createIndex("deletedAt", "deletedAt", { unique: false });
            }
            if (!db.objectStoreNames.contains("revisions")) {
              const revisions = db.createObjectStore("revisions", { keyPath: "revisionId" });
              revisions.createIndex("chatId", "chatId", { unique: false });
              revisions.createIndex("savedAt", "savedAt", { unique: false });
            }
            if (!db.objectStoreNames.contains("meta")) {
              db.createObjectStore("meta", { keyPath: "key" });
            }
            // Memory V2 and stickers are additive stores. Existing conversation,
            // attachment and revision records are intentionally never rewritten here.
            installMemoryStores(db);
          };

          request.onsuccess = async (event) => {
            this.db = event.target.result;
            this.db.onversionchange = () => {
              this.db.close();
              this.db = null;
            };
            await this.migrateFromLocalStorage();
            resolve(this.db);
          };

          request.onblocked = () => {
            console.warn("[Storage] La actualización está esperando a que se cierre otra pestaña antigua.");
          };

          request.onerror = (event) => {
            console.error("[Storage] No se pudo abrir IndexedDB:", event.target.error);
            resolve(null);
          };
        });
      },

      async migrateFromLocalStorage() {
        if (!this.db) return;
        const localChats = parseConversationsSafely(localStorage.getItem("agy_conversations"));
        for (const localChat of localChats) {
          const stored = await this.getConversation(localChat.id, true);
          const localDate = new Date(localChat.updatedAt || localChat.createdAt || 0).getTime();
          const storedDate = new Date(stored?.updatedAt || stored?.createdAt || 0).getTime();
          if (!stored || localDate > storedDate || (localChat.messages?.length || 0) > (stored.messages?.length || 0)) {
            if (!localChat.updatedAt) localChat.updatedAt = localChat.createdAt || new Date().toISOString();
            await this.saveConversation(localChat, { history: Boolean(stored), preserveTimestamp: true });
          }
        }
      },

      getConversation(id, includeDeleted = false) {
        return new Promise((resolve) => {
          if (!this.db || !id) return resolve(null);
          try {
            const request = this.db.transaction("conversations", "readonly").objectStore("conversations").get(id);
            request.onsuccess = () => {
              const chat = request.result || null;
              resolve(chat && (!chat.deletedAt || includeDeleted) ? chat : null);
            };
            request.onerror = () => resolve(null);
          } catch (error) {
            resolve(null);
          }
        });
      },

      getAllConversations(includeDeleted = false) {
        return new Promise((resolve) => {
          if (!this.db) {
            const fallback = parseConversationsSafely(localStorage.getItem("agy_conversations"));
            return resolve(includeDeleted ? fallback : fallback.filter(chat => !chat.deletedAt));
          }
          try {
            const request = this.db.transaction("conversations", "readonly").objectStore("conversations").getAll();
            request.onsuccess = () => {
              const list = (request.result || []).filter(chat => includeDeleted || !chat.deletedAt);
              list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
              resolve(list);
            };
            request.onerror = () => resolve([]);
          } catch (error) {
            console.warn("[Storage] Error leyendo conversaciones:", error);
            resolve([]);
          }
        });
      },

      countConversations(includeDeleted = false) {
        return this.getAllConversations(includeDeleted).then(list => list.length);
      },

      saveConversation(chat, { history = true, preserveTimestamp = false } = {}) {
        if (!chat?.id) return Promise.resolve(false);
        if (!preserveTimestamp) chat.updatedAt = new Date().toISOString();
        chat.revision = Math.max(1, Number(chat.revision || 0) + (preserveTimestamp ? 0 : 1));
        const payload = this.clone(chat);

        if (!this.db) return Promise.resolve(false);
        return this.enqueue(`chat:${chat.id}`, () => new Promise((resolve) => {
          try {
            const stores = history ? ["conversations", "revisions"] : ["conversations"];
            const tx = this.db.transaction(stores, "readwrite", { durability: "strict" });
            const conversations = tx.objectStore("conversations");
            const existingRequest = conversations.get(payload.id);

            existingRequest.onsuccess = () => {
              const existing = existingRequest.result;
              if (history && existing) {
                tx.objectStore("revisions").put({
                  revisionId: `rev_${payload.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                  chatId: payload.id,
                  savedAt: new Date().toISOString(),
                  chat: existing
                });
              }
              conversations.put(payload);
            };
            existingRequest.onerror = () => conversations.put(payload);
            tx.oncomplete = () => {
              if (history) this.pruneRevisions(payload.id).catch(() => {});
              resolve(true);
            };
            tx.onerror = () => {
              console.error("[Storage] Escritura atómica fallida:", tx.error);
              resolve(false);
            };
            tx.onabort = () => resolve(false);
          } catch (error) {
            console.error("[Storage] No se pudo iniciar la escritura:", error);
            resolve(false);
          }
        }));
      },

      pruneRevisions(chatId, keep = 24) {
        return new Promise((resolve) => {
          if (!this.db) return resolve();
          const tx = this.db.transaction("revisions", "readwrite");
          const index = tx.objectStore("revisions").index("chatId");
          const request = index.getAll(IDBKeyRange.only(chatId));
          request.onsuccess = () => {
            const revisions = request.result.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
            for (const revision of revisions.slice(keep)) tx.objectStore("revisions").delete(revision.revisionId);
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      },

      getLatestRevision(chatId) {
        return new Promise((resolve) => {
          if (!this.db || !chatId) return resolve(null);
          const request = this.db.transaction("revisions", "readonly").objectStore("revisions").index("chatId").getAll(IDBKeyRange.only(chatId));
          request.onsuccess = () => {
            const list = (request.result || []).sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
            resolve(list[0] || null);
          };
          request.onerror = () => resolve(null);
        });
      },

      getAllRevisions() {
        return new Promise((resolve) => {
          if (!this.db) return resolve([]);
          const request = this.db.transaction("revisions", "readonly").objectStore("revisions").getAll();
          request.onsuccess = () => resolve(request.result || []);
          request.onerror = () => resolve([]);
        });
      },

      saveRevisionRecord(revision) {
        if (!this.db || !revision?.revisionId || !revision?.chatId || !revision?.chat) return Promise.resolve(false);
        return new Promise((resolve) => {
          const tx = this.db.transaction("revisions", "readwrite");
          tx.objectStore("revisions").put(revision);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        });
      },

      async restoreLatestRevision(chatId) {
        const revision = await this.getLatestRevision(chatId);
        if (!revision?.chat) return false;
        const restored = this.clone(revision.chat);
        delete restored.deletedAt;
        restored.updatedAt = new Date().toISOString();
        return this.saveConversation(restored, { history: true });
      },

      async deleteConversation(id) {
        const chat = await this.getConversation(id, true);
        if (!chat) return false;
        chat.deletedAt = new Date().toISOString();
        return this.saveConversation(chat, { history: true });
      },

      async restoreConversation(id) {
        const chat = await this.getConversation(id, true);
        if (!chat) return false;
        delete chat.deletedAt;
        return this.saveConversation(chat, { history: true });
      },

      async clearAllConversations() {
        const chats = await this.getAllConversations(false);
        const results = [];
        for (const chat of chats) results.push(await this.deleteConversation(chat.id));
        return results.every(Boolean);
      },

      getDeletedConversations() {
        return this.getAllConversations(true).then(list => list.filter(chat => chat.deletedAt));
      },

      saveAttachment(record) {
        if (!record?.id || !record?.blob || !this.db) return Promise.resolve(false);
        return this.enqueue(`attachment:${record.id}`, () => new Promise((resolve) => {
          try {
            const tx = this.db.transaction("attachments", "readwrite", { durability: "strict" });
            tx.objectStore("attachments").put(record);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
            tx.onabort = () => resolve(false);
          } catch (error) {
            resolve(false);
          }
        }));
      },

      getAttachment(id) {
        return new Promise((resolve) => {
          if (!this.db || !id) return resolve(null);
          const request = this.db.transaction("attachments", "readonly").objectStore("attachments").get(id);
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => resolve(null);
        });
      },

      getAllAttachments() {
        return new Promise((resolve) => {
          if (!this.db) return resolve([]);
          const request = this.db.transaction("attachments", "readonly").objectStore("attachments").getAll();
          request.onsuccess = () => resolve(request.result || []);
          request.onerror = () => resolve([]);
        });
      },

      getDraftAttachments(chatId) {
        return new Promise((resolve) => {
          if (!this.db || !chatId) return resolve([]);
          const request = this.db.transaction("attachments", "readonly").objectStore("attachments").index("chatId").getAll(IDBKeyRange.only(chatId));
          request.onsuccess = () => resolve((request.result || []).filter(item => !item.messageId));
          request.onerror = () => resolve([]);
        });
      },

      linkAttachments(ids, messageId) {
        if (!this.db || !ids?.length) return Promise.resolve(true);
        return new Promise((resolve) => {
          const tx = this.db.transaction("attachments", "readwrite", { durability: "strict" });
          const store = tx.objectStore("attachments");
          for (const id of ids) {
            const request = store.get(id);
            request.onsuccess = () => {
              if (!request.result) return;
              request.result.messageId = messageId;
              store.put(request.result);
            };
          }
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        });
      },

      deleteDraftAttachment(id) {
        return new Promise((resolve) => {
          if (!this.db || !id) return resolve(false);
          const tx = this.db.transaction("attachments", "readwrite");
          const store = tx.objectStore("attachments");
          const request = store.get(id);
          request.onsuccess = () => {
            if (request.result && !request.result.messageId) store.delete(id);
          };
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        });
      },

      saveSticker(record) {
        if (!record?.id || !record?.blob || !this.db) return Promise.resolve(false);
        const now = new Date().toISOString();
        const payload = {
          ...record,
          createdAt: record.createdAt || now,
          updatedAt: now
        };
        delete payload.deletedAt;
        return this.enqueue(`sticker:${record.id}`, () => new Promise((resolve) => {
          try {
            const tx = this.db.transaction("stickers", "readwrite", { durability: "strict" });
            tx.objectStore("stickers").put(payload);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
            tx.onabort = () => resolve(false);
          } catch (error) {
            resolve(false);
          }
        }));
      },

      getSticker(id, includeDeleted = false) {
        return new Promise((resolve) => {
          if (!this.db || !id || !this.db.objectStoreNames.contains("stickers")) return resolve(null);
          const request = this.db.transaction("stickers", "readonly").objectStore("stickers").get(id);
          request.onsuccess = () => {
            const sticker = request.result || null;
            resolve(sticker && (includeDeleted || !sticker.deletedAt) ? sticker : null);
          };
          request.onerror = () => resolve(null);
        });
      },

      getAllStickers(includeDeleted = false) {
        return new Promise((resolve) => {
          if (!this.db || !this.db.objectStoreNames.contains("stickers")) return resolve([]);
          const request = this.db.transaction("stickers", "readonly").objectStore("stickers").getAll();
          request.onsuccess = () => {
            const list = (request.result || []).filter(sticker => includeDeleted || !sticker.deletedAt);
            list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
            resolve(list);
          };
          request.onerror = () => resolve([]);
        });
      },

      setStickerArchived(id, archived = true) {
        if (!this.db || !id || !this.db.objectStoreNames.contains("stickers")) return Promise.resolve(false);
        return this.enqueue(`sticker:${id}`, () => new Promise((resolve) => {
          const tx = this.db.transaction("stickers", "readwrite", { durability: "strict" });
          const store = tx.objectStore("stickers");
          const request = store.get(id);
          request.onsuccess = () => {
            if (!request.result) return;
            const record = request.result;
            record.updatedAt = new Date().toISOString();
            if (archived) record.deletedAt = record.updatedAt;
            else delete record.deletedAt;
            store.put(record);
          };
          tx.oncomplete = () => resolve(Boolean(request.result));
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        }));
      },

      async getHealth() {
        const [active, deleted, attachments, stickers, estimate, persisted] = await Promise.all([
          this.countConversations(false),
          this.getDeletedConversations().then(list => list.length),
          this.getAllAttachments(),
          this.getAllStickers(true),
          navigator.storage?.estimate?.().catch(() => null),
          navigator.storage?.persisted?.().catch(() => false)
        ]);
        return {
          ready: Boolean(this.db),
          persisted: Boolean(persisted || this.persistenceGranted),
          active,
          deleted,
          attachments: attachments.length,
          attachmentBytes: attachments.reduce((total, item) => total + Number(item.size || item.blob?.size || 0), 0),
          stickers: stickers.filter(item => !item.deletedAt).length,
          archivedStickers: stickers.filter(item => item.deletedAt).length,
          stickerBytes: stickers.reduce((total, item) => total + Number(item.size || item.blob?.size || 0), 0),
          usage: estimate?.usage || 0,
          quota: estimate?.quota || 0
        };
      }
    };


export { MemoryStore, StorageManager, parseConversationsSafely };

export function hasCorruptLocalSnapshot() {
  return localSnapshotCorrupt;
}
