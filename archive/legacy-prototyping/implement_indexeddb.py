import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Define the robust StorageManager with IndexedDB
idb_module = """
    // ==========================================
    // ROBUST INDEXEDDB STORAGE MANAGER
    // ==========================================
    const StorageManager = {
      dbName: "StudioAI_DB",
      dbVersion: 1,
      db: null,

      async init() {
        // Request persistent storage from browser engine
        if (navigator.storage && navigator.storage.persist) {
          try {
            const isPersisted = await navigator.storage.persist();
            if (isPersisted) {
              console.log("[Storage] Persistencia garantizada por el navegador.");
            }
          } catch (e) {
            console.warn("[Storage] No se pudo solicitar persistencia:", e);
          }
        }

        return new Promise((resolve, reject) => {
          const request = indexedDB.open(this.dbName, this.dbVersion);

          request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains("conversations")) {
              const store = db.createObjectStore("conversations", { keyPath: "id" });
              store.createIndex("updatedAt", "updatedAt", { unique: false });
              store.createIndex("createdAt", "createdAt", { unique: false });
            }
            if (!db.objectStoreNames.contains("settings")) {
              db.createObjectStore("settings", { keyPath: "key" });
            }
          };

          request.onsuccess = async (e) => {
            this.db = e.target.result;
            console.log("[Storage] IndexedDB inicializada correctamente.");
            await this.migrateFromLocalStorage();
            resolve(this.db);
          };

          request.onerror = (e) => {
            console.error("[Storage] Error abriendo IndexedDB:", e.target.error);
            resolve(null); // Fallback gracefully to memory/localStorage
          };
        });
      },

      async migrateFromLocalStorage() {
        try {
          const count = await this.countConversations();
          if (count === 0) {
            const localData = localStorage.getItem("agy_conversations");
            if (localData) {
              const parsed = JSON.parse(localData);
              if (Array.isArray(parsed) && parsed.length > 0) {
                console.log(`[Storage] Migrando ${parsed.length} conversaciones desde localStorage a IndexedDB...`);
                for (const chat of parsed) {
                  if (!chat.updatedAt) chat.updatedAt = chat.createdAt || new Date().toISOString();
                  await this.saveConversation(chat);
                }
                console.log("[Storage] Migración completada.");
              }
            }
          }
        } catch (e) {
          console.warn("[Storage] Error durante migración:", e);
        }
      },

      countConversations() {
        return new Promise((resolve) => {
          if (!this.db) return resolve(0);
          try {
            const tx = this.db.transaction("conversations", "readonly");
            const req = tx.objectStore("conversations").count();
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(0);
          } catch (e) {
            resolve(0);
          }
        });
      },

      getAllConversations() {
        return new Promise((resolve) => {
          if (!this.db) {
            const fallback = localStorage.getItem("agy_conversations");
            return resolve(fallback ? JSON.parse(fallback) : []);
          }
          try {
            const tx = this.db.transaction("conversations", "readonly");
            const store = tx.objectStore("conversations");
            const req = store.getAll();
            req.onsuccess = () => {
              const list = req.result || [];
              // Sort by updatedAt descending
              list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
              resolve(list);
            };
            req.onerror = () => resolve([]);
          } catch (e) {
            console.warn("[Storage] Error obteniendo conversaciones:", e);
            resolve([]);
          }
        });
      },

      saveConversation(chat) {
        if (!chat || !chat.id) return Promise.resolve();
        chat.updatedAt = new Date().toISOString();

        return new Promise((resolve) => {
          if (!this.db) {
            return resolve();
          }
          try {
            const tx = this.db.transaction("conversations", "readwrite");
            const store = tx.objectStore("conversations");
            const req = store.put(chat);
            req.onsuccess = () => resolve();
            req.onerror = (e) => {
              console.warn("[Storage] Error guardando chat:", e.target.error);
              resolve();
            };
          } catch (e) {
            console.warn("[Storage] Error en transacción guardar:", e);
            resolve();
          }
        });
      },

      deleteConversation(id) {
        return new Promise((resolve) => {
          if (!this.db) return resolve();
          try {
            const tx = this.db.transaction("conversations", "readwrite");
            const store = tx.objectStore("conversations");
            const req = store.delete(id);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      },

      clearAllConversations() {
        return new Promise((resolve) => {
          if (!this.db) return resolve();
          try {
            const tx = this.db.transaction("conversations", "readwrite");
            const store = tx.objectStore("conversations");
            const req = store.clear();
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      }
    };
"""

# Place StorageManager right before state definition
content = content.replace("    // Check if system prompt should be updated", idb_module + "\n    // Check if system prompt should be updated")

# 2. Update persist() function to use StorageManager
old_persist = """    function persist() {
      localStorage.setItem("agy_conversations", JSON.stringify(state.conversations));
      localStorage.setItem("agy_last_chat_id", state.currentChatId);
    }"""

new_persist = """    function persist() {
      const currentChat = getCurrentChat();
      if (currentChat) {
        StorageManager.saveConversation(currentChat);
      }
      localStorage.setItem("agy_last_chat_id", state.currentChatId);
      // Keep small metadata sync in localStorage as fallback
      try {
        const compactList = state.conversations.map(c => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updatedAt || c.createdAt,
          createdAt: c.createdAt
        }));
        localStorage.setItem("agy_conversations_index", JSON.stringify(compactList));
      } catch (e) {}
    }"""

content = content.replace(old_persist, new_persist)

# 3. Update createNewChat, deleteChat, and clearAll to await/sync with StorageManager
old_delete_chat = """    function deleteChat(id, e) {
      if (e) e.stopPropagation();
      state.conversations = state.conversations.filter(c => c.id !== id);
      if (state.conversations.length === 0) {
        createNewChat();
      } else if (state.currentChatId === id) {
        selectChat(state.conversations[0].id);
      } else {
        persist();
        renderChatList();
      }
    }"""

new_delete_chat = """    async function deleteChat(id, e) {
      if (e) e.stopPropagation();
      state.conversations = state.conversations.filter(c => c.id !== id);
      await StorageManager.deleteConversation(id);
      if (state.conversations.length === 0) {
        createNewChat();
      } else if (state.currentChatId === id) {
        selectChat(state.conversations[0].id);
      } else {
        renderChatList();
      }
    }"""

content = content.replace(old_delete_chat, new_delete_chat)

old_clear_all = """    btnClearAll.addEventListener("click", () => {
      if (confirm("¿Eliminar todas las conversaciones guardadas?")) {
        state.conversations = [];
        createNewChat();
      }
    });"""

new_clear_all = """    btnClearAll.addEventListener("click", async () => {
      if (confirm("¿Eliminar todas las conversaciones guardadas de forma permanente?")) {
        state.conversations = [];
        await StorageManager.clearAllConversations();
        localStorage.removeItem("agy_conversations");
        localStorage.removeItem("agy_conversations_index");
        createNewChat();
      }
    });"""

content = content.replace(old_clear_all, new_clear_all)

# 4. Update init() to be async and load from StorageManager
old_init = """    function init() {
      initSidebarControls();
      initSidebarResizers();
      selectedModelText.textContent = state.model;
      badgeModel.textContent = state.model.toUpperCase();
      badgeTemp.textContent = `TEMP: ${state.temperature}`;

      cfgApiKey.value = state.apiKey;
      cfgSystemPrompt.value = state.systemPrompt;
      cfgTemp.value = state.temperature;
      tempValLabel.textContent = state.temperature;

      renderCustomDropdown();
      fetchAvailableModels();

      if (state.conversations.length === 0) {
        createNewChat();
      } else {
        const lastId = localStorage.getItem("agy_last_chat_id");
        const found = state.conversations.find(c => c.id === lastId);
        selectChat(found ? found.id : state.conversations[0].id);
      }
      renderChatList();
    }"""

new_init = """    async function init() {
      initSidebarControls();
      initSidebarResizers();
      selectedModelText.textContent = state.model;
      badgeModel.textContent = state.model.toUpperCase();
      badgeTemp.textContent = `TEMP: ${state.temperature}`;

      cfgApiKey.value = state.apiKey;
      cfgSystemPrompt.value = state.systemPrompt;
      cfgTemp.value = state.temperature;
      tempValLabel.textContent = state.temperature;

      renderCustomDropdown();
      fetchAvailableModels();

      // Load conversations from IndexedDB
      await StorageManager.init();
      const idbChats = await StorageManager.getAllConversations();
      if (idbChats && idbChats.length > 0) {
        state.conversations = idbChats;
      }

      if (state.conversations.length === 0) {
        createNewChat();
      } else {
        const lastId = localStorage.getItem("agy_last_chat_id");
        const found = state.conversations.find(c => c.id === lastId);
        selectChat(found ? found.id : state.conversations[0].id);
      }
      renderChatList();
    }"""

content = content.replace(old_init, new_init)

# 5. When DOMContentLoaded triggers:
content = content.replace('window.addEventListener("DOMContentLoaded", () => { init(); updateMetricsSidebar(); });',
                          'window.addEventListener("DOMContentLoaded", async () => { await init(); updateMetricsSidebar(); });')

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated index.html with IndexedDB storage manager successfully.")
