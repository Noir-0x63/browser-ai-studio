import { assertionTerms } from "./memory-core.js";

const MEMORY_STORE_NAMES = Object.freeze([
  "memorySources", "memoryAssertions", "memoryPostings", "memoryJobs", "memorySnapshots", "memoryMeta"
]);

function createIndex(store, name, keyPath, options = {}) {
  if (!store.indexNames.contains(name)) store.createIndex(name, keyPath, options);
}

function installMemoryStores(db) {
  let store;
  if (!db.objectStoreNames.contains("memorySources")) {
    store = db.createObjectStore("memorySources", { keyPath: "sourceId" });
    createIndex(store, "chatId", "chatId");
    createIndex(store, "chatMessage", ["chatId", "messageId"]);
    createIndex(store, "status", "status");
  }
  if (!db.objectStoreNames.contains("memoryAssertions")) {
    store = db.createObjectStore("memoryAssertions", { keyPath: "assertionId" });
    createIndex(store, "chatId", "chatId");
    createIndex(store, "sourceId", "sourceId");
    createIndex(store, "chatVisibility", ["chatId", "visibility"]);
    createIndex(store, "stateKey", ["chatId", "stateKey"]);
  }
  if (!db.objectStoreNames.contains("memoryPostings")) {
    store = db.createObjectStore("memoryPostings", { keyPath: "postingId" });
    createIndex(store, "chatTerm", ["chatId", "term"]);
    createIndex(store, "assertionId", "assertionId");
    createIndex(store, "chatId", "chatId");
  }
  if (!db.objectStoreNames.contains("memoryJobs")) {
    store = db.createObjectStore("memoryJobs", { keyPath: "jobId" });
    createIndex(store, "state", "state");
    createIndex(store, "chatId", "chatId");
    createIndex(store, "sourceId", "sourceId", { unique: true });
    createIndex(store, "availableAt", "availableAt");
  }
  if (!db.objectStoreNames.contains("memorySnapshots")) {
    store = db.createObjectStore("memorySnapshots", { keyPath: "snapshotId" });
    createIndex(store, "chatId", "chatId");
    createIndex(store, "createdAt", "createdAt");
  }
  if (!db.objectStoreNames.contains("memoryMeta")) {
    db.createObjectStore("memoryMeta", { keyPath: "key" });
  }
}

function requestPromise(request, fallback = null) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result ?? fallback);
    request.onerror = () => reject(request.error || new Error("IndexedDB request failed"));
  });
}

function transactionPromise(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

class MemoryStore {
  constructor(db) {
    this.db = db;
  }

  get ready() {
    return Boolean(this.db && MEMORY_STORE_NAMES.every(name => this.db.objectStoreNames.contains(name)));
  }

  async getSource(sourceId) {
    if (!this.ready || !sourceId) return null;
    return requestPromise(this.db.transaction("memorySources", "readonly").objectStore("memorySources").get(sourceId));
  }

  async getSourcesForMessage(chatId, messageId) {
    if (!this.ready) return [];
    return requestPromise(this.db.transaction("memorySources", "readonly")
      .objectStore("memorySources").index("chatMessage").getAll(IDBKeyRange.only([chatId, messageId])), []);
  }

  async stageSource(source, provisionalAssertions = []) {
    if (!this.ready || !source?.sourceId) return false;
    const now = new Date().toISOString();
    const tx = this.db.transaction(["memorySources", "memoryAssertions", "memoryPostings", "memoryJobs"], "readwrite", { durability: "strict" });
    const sources = tx.objectStore("memorySources");
    const assertions = tx.objectStore("memoryAssertions");
    const postings = tx.objectStore("memoryPostings");
    const jobs = tx.objectStore("memoryJobs");
    const existingVersions = await requestPromise(sources.index("chatMessage").getAll(IDBKeyRange.only([source.chatId, source.messageId])), []);

    for (const existing of existingVersions) {
      if (existing.sourceId === source.sourceId) continue;
      existing.status = "superseded";
      existing.updatedAt = now;
      sources.put(existing);
      const oldAssertions = await requestPromise(assertions.index("sourceId").getAll(IDBKeyRange.only(existing.sourceId)), []);
      for (const old of oldAssertions) {
        old.visibility = "hidden";
        old.stateStatus = "superseded";
        old.updatedAt = now;
        assertions.put(old);
      }
      const oldJob = await requestPromise(jobs.index("sourceId").get(existing.sourceId));
      if (oldJob && !["complete", "blocked"].includes(oldJob.state)) {
        oldJob.state = "blocked";
        oldJob.lastError = "source_superseded";
        oldJob.updatedAt = now;
        jobs.put(oldJob);
      }
    }

    const current = existingVersions.find(item => item.sourceId === source.sourceId);
    const shouldStage = !current || current.status === "superseded";
    sources.put({ ...source, status: current?.status === "complete" ? "complete" : "pending", createdAt: current?.createdAt || source.createdAt });

    if (shouldStage) {
      for (const assertion of provisionalAssertions) {
        assertions.put(assertion);
        for (const term of assertionTerms(assertion)) {
          postings.put({
            postingId: `${assertion.chatId}|${term}|${assertion.assertionId}`,
            chatId: assertion.chatId,
            term,
            assertionId: assertion.assertionId,
            sourceId: assertion.sourceId
          });
        }
      }
      jobs.put({
        jobId: `job_${source.sourceId}`,
        sourceId: source.sourceId,
        chatId: source.chatId,
        state: "pending",
        attempts: 0,
        availableAt: Date.now(),
        leaseUntil: 0,
        createdAt: now,
        updatedAt: now,
        lastError: null
      });
    }
    await transactionPromise(tx);
    return true;
  }

  async commitExtraction(sourceId, extractedAssertions, { model = null, finishReason = "STOP" } = {}) {
    if (!this.ready) return false;
    const now = new Date().toISOString();
    const tx = this.db.transaction(["memorySources", "memoryAssertions", "memoryPostings", "memoryJobs", "memoryMeta"], "readwrite", { durability: "strict" });
    const sources = tx.objectStore("memorySources");
    const assertions = tx.objectStore("memoryAssertions");
    const postings = tx.objectStore("memoryPostings");
    const jobs = tx.objectStore("memoryJobs");
    const source = await requestPromise(sources.get(sourceId));
    if (!source || source.status === "superseded") {
      tx.abort();
      return false;
    }
    const previousAssertions = await requestPromise(assertions.index("sourceId").getAll(IDBKeyRange.only(sourceId)), []);
    for (const previous of previousAssertions) {
      const priorPostings = await requestPromise(postings.index("assertionId").getAll(IDBKeyRange.only(previous.assertionId)), []);
      priorPostings.forEach(posting => postings.delete(posting.postingId));
      assertions.delete(previous.assertionId);
    }
    for (const assertion of extractedAssertions) {
      if (assertion.stateKey && assertion.stateStatus === "active") {
        const priorState = await requestPromise(assertions.index("stateKey").getAll(IDBKeyRange.only([assertion.chatId, assertion.stateKey])), []);
        for (const prior of priorState) {
          if (prior.assertionId === assertion.assertionId || prior.visibility !== "active" || prior.stateStatus !== "active") continue;
          prior.visibility = "hidden";
          prior.stateStatus = "superseded";
          prior.supersededBy = assertion.assertionId;
          prior.updatedAt = now;
          assertions.put(prior);
        }
      }
      assertions.put(assertion);
      for (const term of assertionTerms(assertion)) {
        postings.put({
          postingId: `${assertion.chatId}|${term}|${assertion.assertionId}`,
          chatId: assertion.chatId,
          term,
          assertionId: assertion.assertionId,
          sourceId: assertion.sourceId
        });
      }
    }
    source.status = "complete";
    source.model = model;
    source.finishReason = finishReason;
    source.assertionCount = extractedAssertions.length;
    source.updatedAt = now;
    sources.put(source);
    const job = await requestPromise(jobs.index("sourceId").get(sourceId));
    if (job) {
      job.state = "complete";
      job.leaseUntil = 0;
      job.lastError = null;
      job.updatedAt = now;
      jobs.put(job);
    }
    tx.objectStore("memoryMeta").put({ key: "lastSuccess", value: now, sourceId, model });
    await transactionPromise(tx);
    return true;
  }

  async leaseNextJob({ leaseMs = 5 * 60 * 1000 } = {}) {
    if (!this.ready) return null;
    const now = Date.now();
    const tx = this.db.transaction("memoryJobs", "readwrite", { durability: "strict" });
    const store = tx.objectStore("memoryJobs");
    const jobs = await requestPromise(store.getAll(), []);
    const candidate = jobs
      .filter(job => (
        (job.state === "pending" || job.state === "retry" || (job.state === "running" && Number(job.leaseUntil || 0) <= now)) &&
        Number(job.availableAt || 0) <= now
      ))
      .sort((a, b) => Number(a.availableAt || 0) - Number(b.availableAt || 0))[0];
    if (!candidate) {
      await transactionPromise(tx);
      return null;
    }
    candidate.state = "running";
    candidate.attempts = Number(candidate.attempts || 0) + 1;
    candidate.leaseUntil = now + leaseMs;
    candidate.updatedAt = new Date().toISOString();
    store.put(candidate);
    await transactionPromise(tx);
    return candidate;
  }

  async retryJob(job, error, { blocked = false } = {}) {
    if (!this.ready || !job?.jobId) return false;
    const attempts = Number(job.attempts || 1);
    const backoffMs = Math.min(60 * 60 * 1000, 30_000 * (2 ** Math.max(0, attempts - 1)));
    const terminal = blocked || attempts >= 5;
    const updated = {
      ...job,
      state: terminal ? "blocked" : "retry",
      leaseUntil: 0,
      availableAt: terminal ? Number.MAX_SAFE_INTEGER : Date.now() + backoffMs,
      lastError: String(error?.message || error || "unknown_error").slice(0, 800),
      updatedAt: new Date().toISOString()
    };
    const tx = this.db.transaction(["memoryJobs", "memoryMeta"], "readwrite");
    tx.objectStore("memoryJobs").put(updated);
    tx.objectStore("memoryMeta").put({ key: "lastError", value: updated.lastError, at: updated.updatedAt, sourceId: job.sourceId });
    await transactionPromise(tx);
    return true;
  }

  async getNextJobDelay() {
    if (!this.ready) return null;
    const jobs = await requestPromise(this.db.transaction("memoryJobs", "readonly").objectStore("memoryJobs").getAll(), []);
    const now = Date.now();
    const dueTimes = jobs.filter(job => ["pending", "retry", "running"].includes(job.state)).map(job => (
      job.state === "running" ? Number(job.leaseUntil || now) : Number(job.availableAt || now)
    ));
    if (!dueTimes.length) return null;
    const earliest = dueTimes.reduce((minimum, value) => Math.min(minimum, value), Number.MAX_SAFE_INTEGER);
    return Math.max(1000, Math.min(15 * 60 * 1000, earliest - now));
  }

  async retryFailedJobs(chatId = null) {
    if (!this.ready) return 0;
    const tx = this.db.transaction("memoryJobs", "readwrite", { durability: "strict" });
    const store = tx.objectStore("memoryJobs");
    const jobs = chatId
      ? await requestPromise(store.index("chatId").getAll(IDBKeyRange.only(chatId)), [])
      : await requestPromise(store.getAll(), []);
    let retried = 0;
    for (const job of jobs) {
      if (!["retry", "blocked"].includes(job.state)) continue;
      job.state = "retry";
      job.availableAt = Date.now();
      job.leaseUntil = 0;
      job.lastError = null;
      job.updatedAt = new Date().toISOString();
      store.put(job);
      retried++;
    }
    await transactionPromise(tx);
    return retried;
  }

  async getAssertionsForChat(chatId) {
    if (!this.ready || !chatId) return [];
    return requestPromise(this.db.transaction("memoryAssertions", "readonly")
      .objectStore("memoryAssertions").index("chatId").getAll(IDBKeyRange.only(chatId)), []);
  }

  async getCandidates(chatId, terms) {
    if (!this.ready || !chatId) return [];
    const tx = this.db.transaction(["memoryPostings", "memoryAssertions"], "readonly");
    const postings = tx.objectStore("memoryPostings");
    const assertions = tx.objectStore("memoryAssertions");
    const ids = new Set();
    for (const term of terms.slice(0, 24)) {
      const matches = await requestPromise(postings.index("chatTerm").getAll(IDBKeyRange.only([chatId, term])), []);
      matches.forEach(item => ids.add(item.assertionId));
    }
    let candidates;
    if (ids.size) {
      candidates = await Promise.all([...ids].map(id => requestPromise(assertions.get(id))));
    } else {
      candidates = await requestPromise(assertions.index("chatId").getAll(IDBKeyRange.only(chatId)), []);
    }
    await transactionPromise(tx);
    return candidates.filter(Boolean);
  }

  async markMissingMessages(chatId, activeMessageIds) {
    if (!this.ready) return 0;
    const keep = new Set(activeMessageIds || []);
    const tx = this.db.transaction(["memorySources", "memoryAssertions"], "readwrite");
    const sources = tx.objectStore("memorySources");
    const assertions = tx.objectStore("memoryAssertions");
    const records = await requestPromise(sources.index("chatId").getAll(IDBKeyRange.only(chatId)), []);
    let hidden = 0;
    for (const source of records) {
      if (keep.has(source.messageId) || source.status === "superseded") continue;
      source.status = "superseded";
      source.updatedAt = new Date().toISOString();
      sources.put(source);
      const items = await requestPromise(assertions.index("sourceId").getAll(IDBKeyRange.only(source.sourceId)), []);
      for (const item of items) {
        item.visibility = "hidden";
        item.stateStatus = "superseded";
        item.updatedAt = source.updatedAt;
        assertions.put(item);
        hidden++;
      }
    }
    await transactionPromise(tx);
    return hidden;
  }

  async getStats(chatId = null) {
    if (!this.ready) return { ready: false, sources: 0, assertions: 0, pending: 0, retry: 0, blocked: 0 };
    const tx = this.db.transaction(["memorySources", "memoryAssertions", "memoryJobs", "memoryMeta"], "readonly");
    const sourceStore = tx.objectStore("memorySources");
    const assertionStore = tx.objectStore("memoryAssertions");
    const jobStore = tx.objectStore("memoryJobs");
    const [sources, assertions, jobs, lastSuccess, lastError] = await Promise.all([
      chatId ? requestPromise(sourceStore.index("chatId").getAll(IDBKeyRange.only(chatId)), []) : requestPromise(sourceStore.getAll(), []),
      chatId ? requestPromise(assertionStore.index("chatId").getAll(IDBKeyRange.only(chatId)), []) : requestPromise(assertionStore.getAll(), []),
      chatId ? requestPromise(jobStore.index("chatId").getAll(IDBKeyRange.only(chatId)), []) : requestPromise(jobStore.getAll(), []),
      requestPromise(tx.objectStore("memoryMeta").get("lastSuccess")),
      requestPromise(tx.objectStore("memoryMeta").get("lastError"))
    ]);
    await transactionPromise(tx);
    return {
      ready: true,
      sources: sources.filter(item => item.status !== "superseded").length,
      assertions: assertions.filter(item => item.visibility === "active").length,
      pending: jobs.filter(item => item.state === "pending" || item.state === "running").length,
      retry: jobs.filter(item => item.state === "retry").length,
      blocked: jobs.filter(item => item.state === "blocked").length,
      lastSuccess: lastSuccess?.value || null,
      lastError: lastError?.value || null
    };
  }

  async createSnapshot(chatId, reason = "manual") {
    if (!this.ready || !chatId) return null;
    const tx = this.db.transaction(["memorySources", "memoryAssertions", "memoryPostings", "memoryJobs"], "readonly");
    const [sources, assertions, postings, jobs] = await Promise.all([
      requestPromise(tx.objectStore("memorySources").index("chatId").getAll(IDBKeyRange.only(chatId)), []),
      requestPromise(tx.objectStore("memoryAssertions").index("chatId").getAll(IDBKeyRange.only(chatId)), []),
      requestPromise(tx.objectStore("memoryPostings").index("chatId").getAll(IDBKeyRange.only(chatId)), []),
      requestPromise(tx.objectStore("memoryJobs").index("chatId").getAll(IDBKeyRange.only(chatId)), [])
    ]);
    await transactionPromise(tx);
    const snapshot = {
      snapshotId: `memory_snapshot_${chatId}_${Date.now()}`,
      chatId,
      reason,
      createdAt: new Date().toISOString(),
      sources,
      assertions,
      postings,
      jobs
    };
    const write = this.db.transaction("memorySnapshots", "readwrite", { durability: "strict" });
    write.objectStore("memorySnapshots").put(snapshot);
    await transactionPromise(write);
    await this.pruneSnapshots(chatId);
    return snapshot.snapshotId;
  }

  async pruneSnapshots(chatId, keep = 5) {
    if (!this.ready || !chatId) return;
    const tx = this.db.transaction("memorySnapshots", "readwrite");
    const store = tx.objectStore("memorySnapshots");
    const snapshots = await requestPromise(store.index("chatId").getAll(IDBKeyRange.only(chatId)), []);
    snapshots.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    for (const snapshot of snapshots.slice(keep)) store.delete(snapshot.snapshotId);
    await transactionPromise(tx);
  }

  async resetChatIndex(chatId, reason = "rebuild") {
    const snapshotId = await this.createSnapshot(chatId, reason);
    if (!snapshotId) return null;
    const names = ["memorySources", "memoryAssertions", "memoryPostings", "memoryJobs"];
    const tx = this.db.transaction(names, "readwrite", { durability: "strict" });
    for (const name of names) {
      const store = tx.objectStore(name);
      const records = await requestPromise(store.index("chatId").getAll(IDBKeyRange.only(chatId)), []);
      const keyPath = store.keyPath;
      for (const record of records) store.delete(record[keyPath]);
    }
    await transactionPromise(tx);
    return snapshotId;
  }

  async restoreSnapshot(snapshotId) {
    if (!this.ready || !snapshotId) return false;
    const read = this.db.transaction("memorySnapshots", "readonly");
    const snapshot = await requestPromise(read.objectStore("memorySnapshots").get(snapshotId));
    await transactionPromise(read);
    if (!snapshot?.chatId) return false;
    const names = ["memorySources", "memoryAssertions", "memoryPostings", "memoryJobs"];
    const tx = this.db.transaction(names, "readwrite", { durability: "strict" });
    for (const name of names) {
      const store = tx.objectStore(name);
      const current = await requestPromise(store.index("chatId").getAll(IDBKeyRange.only(snapshot.chatId)), []);
      const keyPath = store.keyPath;
      for (const record of current) store.delete(record[keyPath]);
      const snapshotField = {
        memorySources: "sources",
        memoryAssertions: "assertions",
        memoryPostings: "postings",
        memoryJobs: "jobs"
      }[name];
      for (const record of (snapshot[snapshotField] || [])) store.put(record);
    }
    await transactionPromise(tx);
    return true;
  }

  async exportRecords() {
    if (!this.ready) return {};
    const tx = this.db.transaction(MEMORY_STORE_NAMES, "readonly");
    const entries = await Promise.all(MEMORY_STORE_NAMES.map(async name => [name, await requestPromise(tx.objectStore(name).getAll(), [])]));
    await transactionPromise(tx);
    return Object.fromEntries(entries);
  }

  async importRecords(bundle) {
    if (!this.ready || !bundle) return 0;
    const tx = this.db.transaction(MEMORY_STORE_NAMES, "readwrite", { durability: "strict" });
    let imported = 0;
    for (const name of MEMORY_STORE_NAMES) {
      if (!Array.isArray(bundle[name])) continue;
      const store = tx.objectStore(name);
      for (const record of bundle[name]) {
        if (!record || typeof record !== "object") continue;
        const value = name === "memoryJobs" && record.state === "running"
          ? { ...record, state: "retry", leaseUntil: 0, availableAt: Date.now(), updatedAt: new Date().toISOString() }
          : record;
        store.put(value);
        imported++;
      }
    }
    await transactionPromise(tx);
    return imported;
  }
}

export { MEMORY_STORE_NAMES, MemoryStore, installMemoryStores, requestPromise, transactionPromise };
