import assert from "node:assert/strict";
import {
  compactToolResult,
  extractFunctionCalls,
  getToolDeclarations,
  makeFunctionResponsePart,
  mergeUsage,
  persistableParts,
  summarizeToolCall
} from "../src/agent-runtime.js";

assert.deepEqual(getToolDeclarations("chat"), []);
assert.deepEqual(getToolDeclarations("read").map(tool => tool.name), ["list_directory", "read_text_file"]);
assert.deepEqual(getToolDeclarations("agent").map(tool => tool.name), ["list_directory", "read_text_file", "write_text_file", "run_command"]);
assert.equal(getToolDeclarations("full").length, 4);

const calls = extractFunctionCalls([{ functionCall: { id: "call-1", name: "read_text_file", args: { path: "README.md" } } }]);
assert.deepEqual(calls, [{ id: "call-1", name: "read_text_file", args: { path: "README.md" } }]);
assert.deepEqual(makeFunctionResponsePart(calls[0], { ok: true }), {
  functionResponse: { id: "call-1", name: "read_text_file", response: { ok: true } }
});

const compactList = compactToolResult("list_directory", Array.from({ length: 510 }, (_, index) => ({ name: String(index) })));
assert.equal(compactList.entries.length, 500);
assert.equal(compactList.truncated, true);

const stored = persistableParts([{ functionCall: { name: "write_text_file", args: { path: "x", content: "a".repeat(40_000) } } }]);
assert.ok(stored[0].functionCall.args.content.length < 40_000);
assert.equal(summarizeToolCall({ name: "run_command", args: { program: "git", args: ["status"] } }), "Ejecutar git status");
assert.deepEqual(mergeUsage({ totalTokenCount: 2 }, { totalTokenCount: 3, promptTokenCount: 1 }), {
  totalTokenCount: 5,
  promptTokenCount: 1,
  candidatesTokenCount: 0,
  thoughtsTokenCount: 0
});

console.log("agent-runtime: ok");
