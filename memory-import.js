import { buildMemorySource, MEMORY_KINDS, MEMORY_STATUSES } from "./memory-core.js";

/**
 * Memory V2 import guard.
 *
 * An exported bundle is untrusted input. The whole trust model of Memory V2
 * rests on "every evidence quote occurs literally in its source message",
 * but a crafted backup can assert arbitrary text and present it to the chat
 * model as authenticated historical data. This module revalidates every
 * record against the persisted conversation BEFORE it reaches the store:
 *
 * - sources must match the recomputed content hash of the live message;
 * - assertions must quote the live message literally (indexOf, like
 *   validateExtractedAssertions) and belong to a kept source;
 * - postings are rebuilt from their own fields (no crafted key reuse);
 * - jobs survive only for kept sources, with normalized state;
 * - snapshots are dropped entirely: a poisoned snapshot would bypass this
 *   validation when restored later via restoreSnapshot.
 */

const SOURCE_STATUSES = new Set(["pending", "complete", "blocked", "superseded"]);
const JOB_STATES = new Set(["pending", "retry", "running", "complete", "blocked"]);

function clampUnit(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback;
}

function normalizeStringList(value, max = 12) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(item => String(item || "").trim()).filter(Boolean))].slice(0, max);
}

export async function sanitizeImportedMemoryBundle(records, { getChat }) {
  const report = { dropped: 0, droppedSources: 0, droppedAssertions: 0, droppedPostings: 0, droppedJobs: 0, droppedSnapshots: 0 };
  if (!records || typeof records !== "object" || typeof getChat !== "function") {
    return { bundle: {}, report };
  }

  const chatPromises = new Map();
  const getChatCached = (chatId) => {
    if (!chatId) return Promise.resolve(null);
    if (!chatPromises.has(chatId)) {
      chatPromises.set(chatId, Promise.resolve(getChat(chatId)).catch(() => null));
    }
    return chatPromises.get(chatId);
  };

  // 1. Sources: recompute the canonical hash against the live message.
  const keptSources = [];
  const keptSourceIds = new Set();
  const keptSourceMeta = new Map();
  for (const record of (records.memorySources || [])) {
    if (!record || typeof record !== "object" || !record.sourceId || !record.chatId || !record.messageId) {
      report.droppedSources++;
      continue;
    }
    const chat = await getChatCached(record.chatId);
    const message = chat?.messages?.find(item => item?.id === record.messageId);
    const recomputed = message ? await buildMemorySource(chat, message) : null;
    if (!recomputed || recomputed.sourceId !== record.sourceId || recomputed.contentHash !== record.contentHash) {
      report.droppedSources++;
      continue;
    }
    keptSourceIds.add(record.sourceId);
    keptSourceMeta.set(record.sourceId, {
      chatId: recomputed.chatId,
      messageId: recomputed.messageId,
      role: recomputed.role
    });
    keptSources.push({
      ...recomputed,
      status: SOURCE_STATUSES.has(record.status) ? record.status : "pending",
      createdAt: String(record.createdAt || recomputed.createdAt),
      updatedAt: String(record.updatedAt || recomputed.updatedAt),
      model: record.model ? String(record.model) : recomputed.model,
      finishReason: record.finishReason ? String(record.finishReason) : recomputed.finishReason,
      assertionCount: Number.isFinite(Number(record.assertionCount)) ? Number(record.assertionCount) : recomputed.assertionCount
    });
  }

  // 2. Assertions: literal evidence against the live message, provenance
  //    limited to kept sources, ranking fields stripped or clamped.
  const keptAssertions = [];
  const keptAssertionIds = new Set();
  const keptAssertionMeta = new Map();
  for (const record of (records.memoryAssertions || [])) {
    if (!record || typeof record !== "object" || !record.assertionId || !keptSourceIds.has(record.sourceId)) {
      report.droppedAssertions++;
      continue;
    }
    const srcMeta = keptSourceMeta.get(record.sourceId);
    if (!srcMeta || record.chatId !== srcMeta.chatId || record.messageId !== srcMeta.messageId) {
      report.droppedAssertions++;
      continue;
    }
    const chat = await getChatCached(record.chatId);
    const message = chat?.messages?.find(item => item?.id === record.messageId);
    const content = String(message?.content || "");
    const evidence = String(record.evidence || "").slice(0, 500);
    const position = evidence.trim() ? content.indexOf(evidence) : -1;
    if (!message || position < 0 || !evidence.trim()) {
      report.droppedAssertions++;
      continue;
    }
    // pinned is never set by any legit code path; honoring an imported
    // value would hand the backup a permanent +4 ranking boost.
    keptAssertionIds.add(record.assertionId);
    keptAssertionMeta.set(record.assertionId, { chatId: srcMeta.chatId, sourceId: record.sourceId });
    keptAssertions.push({
      assertionId: record.assertionId,
      sourceId: record.sourceId,
      chatId: srcMeta.chatId,
      messageId: srcMeta.messageId,
      sourceRole: srcMeta.role,
      kind: MEMORY_KINDS.has(record.kind) ? record.kind : "event",
      evidence,
      evidenceStart: position,
      evidenceEnd: position + evidence.length,
      statement: String(record.statement || evidence).slice(0, 500),
      salience: clampUnit(record.salience, 0.5),
      confidence: clampUnit(record.confidence, 0.5),
      visibility: record.visibility === "active" ? "active" : "hidden",
      stateStatus: MEMORY_STATUSES.has(record.stateStatus) ? record.stateStatus : "active",
      stateKey: record.stateKey ? String(record.stateKey).slice(0, 120) : null,
      origin: record.origin === "regex" ? "regex" : "model",
      createdAt: record.createdAt || new Date().toISOString(),
      updatedAt: record.updatedAt || new Date().toISOString(),
      sourceTimestamp: record.sourceTimestamp || srcMeta.sourceTimestamp || null,
      entities: normalizeStringList(record.entities),
      aliases: normalizeStringList(record.aliases)
    });
  }

  // 3. Postings: rebuilt from their own fields so crafted keys cannot
  //    collide with (and later shadow) legit postings.
  const keptPostings = [];
  for (const record of (records.memoryPostings || [])) {
    const assertionMeta = record && typeof record === "object" ? keptAssertionMeta.get(record.assertionId) : null;
    if (!assertionMeta || !keptSourceIds.has(record.sourceId) || record.chatId !== assertionMeta.chatId || record.sourceId !== assertionMeta.sourceId) {
      report.droppedPostings++;
      continue;
    }
    const term = String(record.term || "").trim();
    if (!term) {
      report.droppedPostings++;
      continue;
    }
    keptPostings.push({
      postingId: `${assertionMeta.chatId}|${term}|${record.assertionId}`,
      chatId: assertionMeta.chatId,
      term,
      assertionId: record.assertionId,
      sourceId: assertionMeta.sourceId
    });
  }

  // 4. Jobs: only for kept sources, canonicalized and deduplicated per sourceId.
  const now = new Date().toISOString();
  const keptJobs = [];
  const seenJobSources = new Set();
  for (const record of (records.memoryJobs || [])) {
    const srcMeta = record && typeof record === "object" ? keptSourceMeta.get(record.sourceId) : null;
    if (!srcMeta || !record.jobId || record.chatId !== srcMeta.chatId || seenJobSources.has(record.sourceId)) {
      report.droppedJobs++;
      continue;
    }
    seenJobSources.add(record.sourceId);
    const state = JOB_STATES.has(record.state) ? record.state : "pending";
    keptJobs.push({
      jobId: `job_${record.sourceId}`,
      sourceId: record.sourceId,
      chatId: srcMeta.chatId,
      state: state === "running" ? "retry" : state,
      leaseUntil: 0,
      availableAt: state === "complete" || state === "blocked" ? Number.MAX_SAFE_INTEGER : Date.now(),
      attempts: Number.isFinite(Number(record.attempts)) ? Math.max(0, Math.trunc(Number(record.attempts))) : 0,
      lastError: record.lastError ? String(record.lastError).slice(0, 800) : null,
      createdAt: record.createdAt || now,
      updatedAt: now
    });
  }

  // 5. Snapshots are dropped: restoring one would bypass this validation.
  report.droppedSnapshots = Array.isArray(records.memorySnapshots) ? records.memorySnapshots.length : 0;

  report.dropped = report.droppedSources + report.droppedAssertions +
    report.droppedPostings + report.droppedJobs + report.droppedSnapshots;

  return {
    bundle: {
      memorySources: keptSources,
      memoryAssertions: keptAssertions,
      memoryPostings: keptPostings,
      memoryJobs: keptJobs
    },
    report
  };
}
