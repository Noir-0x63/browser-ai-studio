import assert from "node:assert/strict";
import {
  buildGeminiWebTools,
  buildWebEvidenceContextText,
  extractWebEvidence,
  extractWebUrls,
  isPublicWebUrl,
  mergeWebEvidence,
  normalizeWebToolMode,
  supportsGeminiWebTools,
  supportsWebAndFunctionTools
} from "../src/web-tools.js";

assert.equal(normalizeWebToolMode("search"), "search");
assert.equal(normalizeWebToolMode("invalid"), "off");
assert.deepEqual(buildGeminiWebTools("urls"), [{ url_context: {} }]);
assert.deepEqual(buildGeminiWebTools("search"), [{ url_context: {} }, { google_search: {} }]);
assert.equal(supportsGeminiWebTools("gemini-2.5-flash"), true);
assert.equal(supportsGeminiWebTools("gemma-4-31b-it"), false);
assert.equal(supportsWebAndFunctionTools("gemini-3.8-flash"), true);
assert.equal(supportsWebAndFunctionTools("gemini-2.5-flash"), false);
assert.equal(isPublicWebUrl("https://example.com/docs"), true);
assert.equal(isPublicWebUrl("http://127.0.0.1:8080/private"), false);
assert.equal(isPublicWebUrl("http://192.168.1.2/status"), false);
assert.equal(isPublicWebUrl("http://100.64.0.1/cgnat"), false);
assert.equal(isPublicWebUrl("http://[::]/unspecified"), false);
assert.equal(isPublicWebUrl("http://[::ffff:127.0.0.1]/loopback"), false);
assert.equal(isPublicWebUrl("http://[::ffff:169.254.169.254]/meta"), false);

const urls = extractWebUrls("Lee https://example.com/a, https://example.com/a y http://localhost:3000/x");
assert.deepEqual(urls.urls, ["https://example.com/a"]);
assert.equal(urls.blockedUrls.length, 1);

const evidence = extractWebEvidence({
  mode: "search",
  groundingMetadata: {
    webSearchQueries: ["prueba web"],
    groundingChunks: [{ web: { uri: "https://example.com/source", title: "Example" } }]
  },
  urlContextMetadata: {
    urlMetadata: [{ retrievedUrl: "https://example.org/doc", urlRetrievalStatus: "URL_RETRIEVAL_STATUS_SUCCESS" }]
  }
});
assert.equal(evidence.sources.length, 2);
assert.deepEqual(evidence.queries, ["prueba web"]);
assert.match(buildWebEvidenceContextText(evidence), /https:\/\/example\.com\/source/);

const merged = mergeWebEvidence(evidence, {
  mode: "urls",
  sources: [{ url: "https://example.com/source", title: "Duplicada", kind: "url" }],
  queries: []
});
assert.equal(merged.sources.length, 2);
assert.equal(merged.mode, "search");

console.log("web-tools: ok");
