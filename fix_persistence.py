import re

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# Replace StorageManager implementation with the ultra-robust non-blocking version
old_sm_pattern = r"// ==========================================\s*// ROBUST INDEXEDDB STORAGE MANAGER\s*// ==========================================.*?const INTERNAL_SYSTEM_PROMPT ="

new_sm_code = """// ==========================================
    // ROBUST DUAL-TIER STORAGE MANAGER (IndexedDB + Synchronous Cache)
    // ==========================================
    const StorageManager = {
      dbName: "StudioAI_DB",
      dbVersion: 1,
      db: null,

      init() {
        return new Promise((resolve) => {
          if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
          }

          try {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onupgradeneeded = (e) => {
              const db = e.target.result;
              if (!db.objectStoreNames.contains("conversations")) {
                const store = db.createObjectStore("conversations", { keyPath: "id" });
                store.createIndex("updatedAt", "updatedAt", { unique: false });
              }
            };

            request.onsuccess = (e) => {
              this.db = e.target.result;
              resolve(this.db);
            };

            request.onerror = (e) => {
              console.warn("[Storage] Error en IndexedDB, usando fallback:", e);
              resolve(null);
            };
          } catch (e) {
            console.warn("[Storage] Excepción al abrir IndexedDB:", e);
            resolve(null);
          }
        });
      },

      getAllConversations() {
        if (!this.db) return Promise.resolve([]);
        return new Promise((resolve) => {
          try {
            const tx = this.db.transaction("conversations", "readonly");
            const store = tx.objectStore("conversations");
            const req = store.getAll();
            req.onsuccess = () => {
              const list = req.result || [];
              list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
              resolve(list);
            };
            req.onerror = () => resolve([]);
          } catch (e) {
            resolve([]);
          }
        });
      },

      saveConversation(chat) {
        if (!chat || !chat.id) return Promise.resolve();
        chat.updatedAt = new Date().toISOString();
        if (!this.db) return Promise.resolve();

        return new Promise((resolve) => {
          try {
            const tx = this.db.transaction("conversations", "readwrite");
            const store = tx.objectStore("conversations");
            const clone = JSON.parse(JSON.stringify(chat));
            const req = store.put(clone);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      },

      deleteConversation(id) {
        if (!this.db) return Promise.resolve();
        return new Promise((resolve) => {
          try {
            const tx = this.db.transaction("conversations", "readwrite");
            tx.objectStore("conversations").delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      },

      clearAllConversations() {
        if (!this.db) return Promise.resolve();
        return new Promise((resolve) => {
          try {
            const tx = this.db.transaction("conversations", "readwrite");
            tx.objectStore("conversations").clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      }
    };

    const INTERNAL_SYSTEM_PROMPT ="""

content = re.sub(old_sm_pattern, new_sm_code, content, flags=re.DOTALL)

# Replace persist()
old_persist_pattern = r"function persist\(\) \{.*?\n    \}"
new_persist_code = """function persist() {
      const currentChat = getCurrentChat();
      if (currentChat) {
        StorageManager.saveConversation(currentChat);
      }
      localStorage.setItem("agy_last_chat_id", state.currentChatId);
      try {
        localStorage.setItem("agy_conversations", JSON.stringify(state.conversations));
      } catch (e) {
        console.warn("[Storage] localStorage saturado, persistiendo prioritariamente en IndexedDB:", e);
      }
    }"""

content = re.sub(old_persist_pattern, new_persist_code, content, flags=re.DOTALL)

# Replace deleteChat
old_delete_pattern = r"async function deleteChat\(id, e\) \{.*?\n    \}"
new_delete_code = """async function deleteChat(id, e) {
      if (e) e.stopPropagation();
      state.conversations = state.conversations.filter(c => c.id !== id);
      await StorageManager.deleteConversation(id);
      persist();
      if (state.conversations.length === 0) {
        createNewChat();
      } else if (state.currentChatId === id) {
        selectChat(state.conversations[0].id);
      } else {
        renderChatList();
      }
    }"""

content = re.sub(old_delete_pattern, new_delete_code, content, flags=re.DOTALL)

# Replace init()
old_init_pattern = r"async function init\(\) \{.*?\n      renderChatList\(\);\n    \}"
new_init_code = """async function init() {
      initSidebarControls();
      initSidebarResizers();
      selectedModelText.textContent = state.model;
      badgeModel.textContent = state.model.toUpperCase();
      badgeTemp.textContent = `TEMP: ${state.temperature}`;

      cfgApiKey.value = state.apiKey;
      cfgSystemPrompt.value = state.customSystemPrompt;
      cfgTemp.value = state.temperature;
      tempValLabel.textContent = state.temperature;

      renderCustomDropdown();
      fetchAvailableModels();

      // FASE 1: Carga síncrona instantánea desde memoria / localStorage
      if (state.conversations.length === 0) {
        const localSaved = localStorage.getItem("agy_conversations");
        if (localSaved) {
          try {
            state.conversations = JSON.parse(localSaved);
          } catch(e) {}
        }
      }

      if (state.conversations.length === 0) {
        createNewChat();
      } else {
        const lastId = localStorage.getItem("agy_last_chat_id");
        const found = state.conversations.find(c => c.id === lastId);
        selectChat(found ? found.id : state.conversations[0].id);
      }
      renderChatList();

      // FASE 2: Sincronización asíncrona de IndexedDB (almacenamiento masivo y persistente)
      try {
        await StorageManager.init();
        const idbChats = await StorageManager.getAllConversations();
        if (idbChats && idbChats.length > 0) {
          const existingMap = new Map(state.conversations.map(c => [c.id, c]));
          let shouldReRender = false;

          for (const idbChat of idbChats) {
            const localChat = existingMap.get(idbChat.id);
            if (!localChat) {
              state.conversations.push(idbChat);
              existingMap.set(idbChat.id, idbChat);
              shouldReRender = true;
            } else if ((idbChat.messages?.length || 0) > (localChat.messages?.length || 0)) {
              // Si la versión de IndexedDB tiene más mensajes, actualizar
              Object.assign(localChat, idbChat);
              shouldReRender = true;
            }
          }

          if (shouldReRender) {
            state.conversations.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
            renderChatList();
            const current = getCurrentChat();
            if (current) renderMessages();
            persist();
          }
        } else if (state.conversations.length > 0) {
          // Migrar historial existente hacia IndexedDB
          for (const chat of state.conversations) {
            await StorageManager.saveConversation(chat);
          }
        }
      } catch (err) {
        console.warn("[Storage] Error en sincronización con IndexedDB:", err);
      }
    }"""

content = re.sub(old_init_pattern, new_init_code, content, flags=re.DOTALL)

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Applied dual-tier robust storage architecture.")
