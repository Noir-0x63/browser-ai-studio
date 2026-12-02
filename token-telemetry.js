const TELEMETRY_VERSION = 1;

function tokenInteger(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.trunc(number) : 0;
}

function firstTokenInteger(...values) {
  for (const value of values) {
    const number = Number(value);
    if (Number.isFinite(number) && number >= 0) return Math.trunc(number);
  }
  return 0;
}

function normalizeModalityDetails(details) {
  if (!Array.isArray(details)) return [];
  return details
    .map(item => ({
      modality: String(item?.modality || item?.type || "unknown").toLowerCase(),
      tokens: firstTokenInteger(item?.tokenCount, item?.token_count, item?.tokens)
    }))
    .filter(item => item.tokens > 0);
}

export function emptyUsage() {
  return {
    inputTokens: 0,
    outputTokens: 0,
    reasoningTokens: 0,
    cachedTokens: 0,
    cacheWriteTokens: 0,
    toolUseInputTokens: 0,
    totalTokens: 0,
    inputByModality: [],
    outputByModality: [],
    cacheByModality: [],
    exact: false,
    source: "unavailable"
  };
}

export function normalizeUsage(usage = {}, provider = "google-gemini") {
  const providerName = typeof provider === "object" ? String(provider?.provider || "google-gemini") : String(provider || "google-gemini");
  if (!usage || typeof usage !== "object") return emptyUsage();
  if (typeof usage.exact === "boolean" && typeof usage.source === "string" &&
      Object.prototype.hasOwnProperty.call(usage, "inputTokens")) {
    return {
      ...emptyUsage(),
      ...usage,
      inputTokens: tokenInteger(usage.inputTokens),
      outputTokens: tokenInteger(usage.outputTokens),
      reasoningTokens: tokenInteger(usage.reasoningTokens),
      cachedTokens: tokenInteger(usage.cachedTokens),
      cacheWriteTokens: tokenInteger(usage.cacheWriteTokens),
      toolUseInputTokens: tokenInteger(usage.toolUseInputTokens),
      totalTokens: tokenInteger(usage.totalTokens),
      inputByModality: normalizeModalityDetails(usage.inputByModality),
      outputByModality: normalizeModalityDetails(usage.outputByModality),
      cacheByModality: normalizeModalityDetails(usage.cacheByModality),
      exact: usage.exact,
      source: usage.source
    };
  }

  const inputTokens = firstTokenInteger(
    usage.promptTokenCount,
    usage.prompt_token_count,
    usage.inputTokens,
    usage.input_tokens
  );
  const outputTokens = firstTokenInteger(
    usage.candidatesTokenCount,
    usage.candidates_token_count,
    usage.outputTokens,
    usage.output_tokens,
    usage.completionTokens,
    usage.completion_tokens
  );
  const reasoningTokens = firstTokenInteger(
    usage.thoughtsTokenCount,
    usage.thoughts_token_count,
    usage.outputTokensDetails?.reasoningTokens,
    usage.output_tokens_details?.reasoning_tokens,
    usage.reasoningTokens,
    usage.reasoning_tokens
  );
  const cachedTokens = firstTokenInteger(
    usage.cachedContentTokenCount,
    usage.cached_content_token_count,
    usage.inputTokensDetails?.cachedTokens,
    usage.input_tokens_details?.cached_tokens,
    usage.cachedTokens,
    usage.cached_tokens
  );
  const cacheWriteTokens = firstTokenInteger(
    usage.inputTokensDetails?.cacheWriteTokens,
    usage.input_tokens_details?.cache_write_tokens,
    usage.cacheWriteTokens,
    usage.cache_write_tokens
  );
  const toolUseInputTokens = firstTokenInteger(
    usage.toolUsePromptTokenCount,
    usage.tool_use_prompt_token_count,
    usage.toolUseInputTokens,
    usage.tool_use_input_tokens
  );
  const reportedTotal = firstTokenInteger(
    usage.totalTokenCount,
    usage.total_token_count,
    usage.totalTokens,
    usage.total_tokens
  );
  const isOpenAI = /^(?:openai|opencode)/i.test(providerName);
  const derivedTotal = inputTokens + toolUseInputTokens + outputTokens + (isOpenAI ? 0 : reasoningTokens);
  const hasProviderCount = [
    "promptTokenCount", "prompt_token_count", "input_tokens", "inputTokens",
    "totalTokenCount", "total_token_count", "total_tokens", "totalTokens"
  ].some(key => Object.prototype.hasOwnProperty.call(usage, key));

  const normalized = usage && usage.exact === false
    ? {
      inputTokens,
      outputTokens,
      reasoningTokens,
      cachedTokens,
      cacheWriteTokens,
      toolUseInputTokens,
      totalTokens: reportedTotal || derivedTotal,
      inputByModality: normalizeModalityDetails(usage.promptTokensDetails || usage.prompt_tokens_details || usage.inputTokensDetails?.byModality),
      outputByModality: normalizeModalityDetails(usage.candidatesTokensDetails || usage.candidates_tokens_details || usage.outputTokensDetails?.byModality),
      cacheByModality: normalizeModalityDetails(usage.cacheTokensDetails || usage.cache_tokens_details),
      exact: false,
      source: String(usage.source || "estimated")
    }
    : {
      inputTokens,
      outputTokens,
      reasoningTokens,
      cachedTokens,
      cacheWriteTokens,
      toolUseInputTokens,
      totalTokens: reportedTotal || derivedTotal,
      inputByModality: normalizeModalityDetails(usage.promptTokensDetails || usage.prompt_tokens_details || usage.inputTokensDetails?.byModality),
      outputByModality: normalizeModalityDetails(usage.candidatesTokensDetails || usage.candidates_tokens_details || usage.outputTokensDetails?.byModality),
      cacheByModality: normalizeModalityDetails(usage.cacheTokensDetails || usage.cache_tokens_details),
      exact: hasProviderCount,
      source: hasProviderCount ? "provider" : "unavailable"
    };
  return normalized;
}

export function normalizePreflight(count = {}) {
  if (!count || typeof count !== "object") {
    return { inputTokens: 0, cachedTokens: 0, inputByModality: [], cacheByModality: [], exact: false };
  }
  if (typeof count.exact === "boolean" && Object.prototype.hasOwnProperty.call(count, "inputTokens")) {
    return {
      inputTokens: tokenInteger(count.inputTokens),
      cachedTokens: tokenInteger(count.cachedTokens),
      inputByModality: normalizeModalityDetails(count.inputByModality),
      cacheByModality: normalizeModalityDetails(count.cacheByModality),
      exact: count.exact
    };
  }
  const hasCount = Object.prototype.hasOwnProperty.call(count, "totalTokens") ||
    Object.prototype.hasOwnProperty.call(count, "total_tokens");
  return {
    inputTokens: firstTokenInteger(count.totalTokens, count.total_tokens),
    cachedTokens: firstTokenInteger(count.cachedContentTokenCount, count.cached_content_token_count),
    inputByModality: normalizeModalityDetails(count.promptTokensDetails || count.prompt_tokens_details),
    cacheByModality: normalizeModalityDetails(count.cacheTokensDetails || count.cache_tokens_details),
    exact: hasCount
  };
}

export function normalizeModelInfo(model = {}, fallbackName = "") {
  const name = String(model.name || fallbackName || "").replace(/^models\//, "");
  return {
    name,
    displayName: String(model.displayName || model.display_name || name),
    inputTokenLimit: firstTokenInteger(model.inputTokenLimit, model.input_token_limit),
    outputTokenLimit: firstTokenInteger(model.outputTokenLimit, model.output_token_limit),
    thinking: Boolean(model.thinking),
    fetchedAt: String(model.fetchedAt || model.fetched_at || new Date().toISOString()),
    source: String(model.source || "models-api")
  };
}

export function createTelemetryEnvelope({ requestId, model, modelInfo, startedAt } = {}) {
  return {
    version: TELEMETRY_VERSION,
    provider: "google-gemini",
    requestId: String(requestId || ""),
    model: String(model || ""),
    startedAt: String(startedAt || new Date().toISOString()),
    completedAt: null,
    modelLimits: normalizeModelInfo(modelInfo || {}, model),
    requests: [],
    totals: emptyUsage(),
    complete: false
  };
}

export function createRequestRecord({ id, step, startedAt, preflight, status = "counting" } = {}) {
  const normalizedPreflight = normalizePreflight(preflight);
  return {
    id: String(id || ""),
    step: tokenInteger(step) || 1,
    startedAt: String(startedAt || new Date().toISOString()),
    completedAt: null,
    durationMs: 0,
    status,
    preflight: normalizedPreflight,
    usage: emptyUsage(),
    finishReason: "",
    blockReason: "",
    error: ""
  };
}

export function recalculateEnvelope(envelope) {
  if (!envelope || !Array.isArray(envelope.requests)) return envelope;
  const totals = emptyUsage();
  let allExact = envelope.requests.length > 0;

  for (const request of envelope.requests) {
    const usage = normalizeUsage(request.usage, envelope.provider);
    request.usage = usage;
    if (usage.exact) {
      totals.inputTokens += usage.inputTokens;
      totals.outputTokens += usage.outputTokens;
      totals.reasoningTokens += usage.reasoningTokens;
      totals.cachedTokens += usage.cachedTokens;
      totals.cacheWriteTokens += usage.cacheWriteTokens;
      totals.toolUseInputTokens += usage.toolUseInputTokens;
      totals.totalTokens += usage.totalTokens;
    } else if (request.preflight?.exact) {
      totals.inputTokens += tokenInteger(request.preflight.inputTokens);
      totals.totalTokens += tokenInteger(request.preflight.inputTokens);
      allExact = false;
    } else {
      allExact = false;
    }
  }

  totals.exact = allExact;
  totals.source = allExact ? "provider" : (totals.totalTokens > 0 ? "mixed" : "unavailable");
  envelope.totals = totals;
  return envelope;
}

export function completeRequestRecord(record, { usage, provider, finishReason, blockReason, error, completedAt, durationMs, status } = {}) {
  if (!record) return record;
  if (provider) record.provider = String(provider);
  record.usage = normalizeUsage(usage, provider || record.provider || "google-gemini");
  record.finishReason = String(finishReason || "");
  record.blockReason = String(blockReason || "");
  record.error = String(error || "");
  record.completedAt = String(completedAt || new Date().toISOString());
  record.durationMs = Math.max(0, Number(durationMs) || 0);
  record.status = String(status || (error ? "failed" : "completed"));
  return record;
}

export function getRequestContext(request, modelLimits = {}) {
  const usage = normalizeUsage(request?.usage, request?.provider || "google-gemini");
  const preflight = normalizePreflight(request?.preflight);
  const inputTokens = usage.exact
    ? usage.inputTokens + usage.toolUseInputTokens
    : preflight.inputTokens;
  const inputTokenLimit = tokenInteger(modelLimits.inputTokenLimit);
  const remainingTokens = inputTokenLimit ? Math.max(0, inputTokenLimit - inputTokens) : 0;
  const utilization = inputTokenLimit ? inputTokens / inputTokenLimit : 0;
  return {
    inputTokens,
    inputTokenLimit,
    remainingTokens,
    utilization,
    percentage: inputTokenLimit ? utilization * 100 : 0,
    exact: usage.exact || preflight.exact,
    source: usage.exact ? "usage" : (preflight.exact ? "preflight" : "unavailable")
  };
}

export function getEnvelopeContext(envelope) {
  const requests = Array.isArray(envelope?.requests) ? envelope.requests : [];
  const contexts = requests.map(request => getRequestContext(request, envelope?.modelLimits || {}));
  const latest = contexts.at(-1) || getRequestContext(null, envelope?.modelLimits || {});
  const peak = contexts.reduce((best, item) => item.inputTokens > best.inputTokens ? item : best, latest);
  return { latest, peak };
}

export function legacyMessageUsage(message = {}) {
  const inputTokens = tokenInteger(message.promptTokens);
  const outputTokens = tokenInteger(message.candidatesTokens);
  const reasoningTokens = tokenInteger(message.thoughtsTokens);
  const reportedTotal = tokenInteger(message.tokens);
  const totalTokens = reportedTotal || inputTokens + outputTokens + reasoningTokens;
  return {
    ...emptyUsage(),
    inputTokens,
    outputTokens,
    reasoningTokens,
    totalTokens,
    exact: totalTokens > 0,
    source: totalTokens > 0 ? "legacy-provider" : "unavailable"
  };
}

export function getMessageTelemetry(message = {}) {
  const envelope = message.tokenTelemetry;
  if (envelope && Array.isArray(envelope.requests)) {
    recalculateEnvelope(envelope);
    return {
      totals: envelope.totals,
      requests: envelope.requests,
      context: getEnvelopeContext(envelope),
      model: envelope.model || message.model || "",
      modelLimits: envelope.modelLimits || {},
      startedAt: envelope.startedAt || message.timestamp || "",
      completedAt: envelope.completedAt || "",
      complete: Boolean(envelope.complete),
      legacy: false
    };
  }
  return {
    totals: legacyMessageUsage(message),
    requests: [],
    context: { latest: getRequestContext(), peak: getRequestContext() },
    model: message.model || "",
    modelLimits: {},
    startedAt: message.timestamp || "",
    completedAt: "",
    complete: true,
    legacy: true
  };
}

export function summarizeConversation(messages = []) {
  const totals = emptyUsage();
  let requestCount = 0;
  let measuredMessages = 0;
  let partialMessages = 0;

  for (const message of messages) {
    if (message?.role !== "model") continue;
    const telemetry = getMessageTelemetry(message);
    if (telemetry.totals.totalTokens <= 0) continue;
    measuredMessages += 1;
    requestCount += telemetry.requests.length || 1;
    totals.inputTokens += telemetry.totals.inputTokens;
    totals.outputTokens += telemetry.totals.outputTokens;
    totals.reasoningTokens += telemetry.totals.reasoningTokens;
    totals.cachedTokens += telemetry.totals.cachedTokens;
    totals.cacheWriteTokens += telemetry.totals.cacheWriteTokens;
    totals.toolUseInputTokens += telemetry.totals.toolUseInputTokens;
    totals.totalTokens += telemetry.totals.totalTokens;
    if (!telemetry.totals.exact) partialMessages += 1;
  }

  totals.exact = measuredMessages > 0 && partialMessages === 0;
  totals.source = totals.exact ? "provider" : (measuredMessages > 0 ? "mixed" : "unavailable");
  return { totals, requestCount, measuredMessages, partialMessages };
}

export function cacheHitRate(usage = {}) {
  const input = tokenInteger(usage.inputTokens);
  return input ? tokenInteger(usage.cachedTokens) / input : 0;
}

export function outputTokensPerSecond(request = {}) {
  const usage = normalizeUsage(request.usage, request?.provider || "google-gemini");
  const seconds = Math.max(0, Number(request.durationMs) || 0) / 1000;
  return seconds > 0 ? usage.outputTokens / seconds : 0;
}

export function isGemmaModel(modelName = "") {
  return /^gemma(?:-|$)/i.test(String(modelName).replace(/^models\//i, ""));
}

export function resolveInputTpmLimit(modelName = "", configuredLimit = 0) {
  const configured = tokenInteger(configuredLimit);
  const providerHardLimit = isGemmaModel(modelName) ? 14_000 : 0;
  if (providerHardLimit && configured) return Math.min(providerHardLimit, configured);
  return providerHardLimit || configured;
}

export function planInputTpmReservation(events = [], modelName = "", requestTokens = 0, limit = 0, now = Date.now()) {
  const tokens = tokenInteger(requestTokens);
  const effectiveLimit = tokenInteger(limit);
  const cutoff = now - 60_000;
  const relevant = (Array.isArray(events) ? events : [])
    .filter(event => event?.model === modelName && Number(event.at) > cutoff && Number(event.inputTokens) >= 0)
    .map(event => ({ at: Number(event.at), inputTokens: tokenInteger(event.inputTokens) }))
    .sort((left, right) => left.at - right.at);
  const observedTokens = relevant.reduce((sum, event) => sum + event.inputTokens, 0);

  if (!effectiveLimit) {
    return { allowed: true, impossible: false, waitMs: 0, observedTokens, projectedTokens: observedTokens + tokens, limit: 0 };
  }
  if (tokens > effectiveLimit) {
    return { allowed: false, impossible: true, waitMs: 0, observedTokens, projectedTokens: observedTokens + tokens, limit: effectiveLimit };
  }
  if (observedTokens + tokens <= effectiveLimit) {
    return { allowed: true, impossible: false, waitMs: 0, observedTokens, projectedTokens: observedTokens + tokens, limit: effectiveLimit };
  }

  let remainingObserved = observedTokens;
  let availableAt = now;
  for (const event of relevant) {
    remainingObserved -= event.inputTokens;
    availableAt = Math.max(availableAt, event.at + 60_000);
    if (remainingObserved + tokens <= effectiveLimit) break;
  }
  return {
    allowed: false,
    impossible: false,
    waitMs: Math.max(1, availableAt - now + 150),
    observedTokens,
    projectedTokens: observedTokens + tokens,
    limit: effectiveLimit
  };
}

function contentWeight(content) {
  try {
    return Math.max(1, JSON.stringify(content).length);
  } catch (error) {
    return 1;
  }
}

export function selectRecentContents(contents = [], fullInputTokens = 0, targetInputTokens = 0, protectedTailCount = 1) {
  if (!Array.isArray(contents) || contents.length === 0) return { contents: [], omittedCount: 0 };
  const target = tokenInteger(targetInputTokens);
  const full = tokenInteger(fullInputTokens);
  if (!target || !full || full <= target) return { contents: [...contents], omittedCount: 0 };

  const protectedCount = Math.max(1, Math.min(contents.length, tokenInteger(protectedTailCount) || 1));
  const weights = contents.map(contentWeight);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const desiredWeight = Math.max(
    weights.slice(-protectedCount).reduce((sum, weight) => sum + weight, 0),
    Math.floor(totalWeight * Math.max(0.02, Math.min(0.95, target / full)) * 0.82)
  );

  let start = contents.length - protectedCount;
  let selectedWeight = weights.slice(start).reduce((sum, weight) => sum + weight, 0);
  while (start > 0 && selectedWeight + weights[start - 1] <= desiredWeight) {
    start -= 1;
    selectedWeight += weights[start];
  }
  while (start < contents.length - protectedCount && contents[start]?.role === "model") start += 1;

  return {
    contents: contents.slice(start),
    omittedCount: start
  };
}

const publicApi = Object.freeze({
  TELEMETRY_VERSION,
  emptyUsage,
  normalizeUsage,
  normalizePreflight,
  normalizeModelInfo,
  createTelemetryEnvelope,
  createRequestRecord,
  completeRequestRecord,
  recalculateEnvelope,
  getRequestContext,
  getEnvelopeContext,
  legacyMessageUsage,
  getMessageTelemetry,
  summarizeConversation,
  cacheHitRate,
  outputTokensPerSecond,
  isGemmaModel,
  resolveInputTpmLimit,
  planInputTpmReservation,
  selectRecentContents
});

if (typeof window !== "undefined") {
  window.ReverieTokenTelemetry = publicApi;
  document.documentElement.dataset.tokenTelemetry = "ready";
}
