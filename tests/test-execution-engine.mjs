import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { StorageManager } from "../src/storage-manager.js";
import { compactToolResult, summarizeToolCall } from "../src/agent-runtime.js";
import { toOpenAiTools } from "../src/opencode-provider.js";
import { buildOfficeInspectionPython } from "../src/document-inspector.js";
import {
  EXECUTION_TOOL_DEFINITIONS,
  getExecutionToolDeclarations,
  inferMimeTypeFromName,
  createExecutionEngine
} from "../src/execution-engine.js";

console.log("Starting execution-engine tests...");

// 1. Tool Declarations compatibility (Gemini + OpenAI)
{
  const decls = getExecutionToolDeclarations();
  assert.equal(decls.length, 3);
  assert.deepEqual(
    decls.map(d => d.name),
    ["execute_python", "sandbox_files", "inspect_generated_document"]
  );
  const openAi = toOpenAiTools(decls);
  assert.equal(openAi.length, 3);
  assert.equal(openAi[0].type, "function");
  assert.equal(openAi[0].function.name, "execute_python");
  assert.equal(openAi[0].function.parameters.type, "object");
  assert.equal(openAi[0].function.parameters.properties.packages.type, "array");
}

// 2. MIME inference
{
  assert.equal(inferMimeTypeFromName("reporte.pdf"), "application/pdf");
  assert.equal(
    inferMimeTypeFromName("propuesta.docx"),
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  );
  assert.equal(
    inferMimeTypeFromName("ventas.xlsx"),
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  assert.equal(
    inferMimeTypeFromName("slides.pptx"),
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  );
  assert.equal(inferMimeTypeFromName("grafica.png"), "image/png");
  assert.equal(inferMimeTypeFromName("datos.csv"), "text/csv");
}

// 3. Agent runtime compaction and summarization
{
  assert.equal(summarizeToolCall({ name: "execute_python", args: { code: "print(1)" } }), "Ejecutar Python");
  assert.match(summarizeToolCall({ name: "sandbox_files", args: { action: "list", path: "/mnt/data/input" } }), /Archivos \(list\)/);
  assert.match(summarizeToolCall({ name: "inspect_generated_document", args: { path: "/mnt/data/output/a.pdf" } }), /Inspeccionar/);

  const longStdout = "A".repeat(20_000);
  const compactedPy = compactToolResult("execute_python", { ok: true, stdout: longStdout, stderr: "" });
  assert.ok(compactedPy.stdout.length < 13_000, "stdout must be clipped for model context");

  const compactedDoc = compactToolResult("inspect_generated_document", {
    ok: true,
    format: "pdf",
    pageCount: 2,
    renderedImages: [{ page: 1, dataUrl: "data:image/png;base64,AAA" }]
  });
  assert.equal(compactedDoc.renderedImages, undefined);
  assert.equal(compactedDoc.renderedPageCount, 1);
}

// 4. Office inspection script builder
{
  const docxScript = buildOfficeInspectionPython('/mnt/data/output/test "doc".docx');
  assert.match(docxScript, /from docx import Document/);
  assert.doesNotMatch(docxScript, /openpyxl\.load_workbook/);
  const xlsxScript = buildOfficeInspectionPython("/mnt/data/output/report.xlsx");
  assert.match(xlsxScript, /openpyxl\.load_workbook/);
  const pptxScript = buildOfficeInspectionPython("/mnt/data/output/slides.pptx");
  assert.match(pptxScript, /from pptx import Presentation/);
}

// 5. StorageManager generatedFiles store + Mocked Worker end-to-end
{
  globalThis.localStorage = {
    values: new Map(),
    getItem(key) { return this.values.get(key) ?? null; },
    setItem(key, value) { this.values.set(key, String(value)); },
    removeItem(key) { this.values.delete(key); }
  };
  await StorageManager.init();
  assert.ok(StorageManager.db.objectStoreNames.contains("generatedFiles"), "IndexedDB must create generatedFiles store");

  const mockPdfBytes = new TextEncoder().encode("%PDF-1.4\n%mock\n").buffer;

  // Mock global Worker
  let terminateCount = 0;
  let lastMountedInputs = [];
  globalThis.Worker = class MockPyodideWorker {
    constructor() {
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage(msg) {
      const { id, action, payload } = msg;
      setTimeout(() => {
        if (action === "mount_files") {
          lastMountedInputs = payload.inputs.map(f => f.name);
          this.onmessage?.({ data: { type: "result", id, ok: true } });
        } else if (action === "execute_python") {
          if (payload.code.includes("HANG_FOREVER")) {
            return; // simulate infinite loop for timeout test
          }
          if (payload.code.includes("FAIL_WITH_FILE")) {
            this.onmessage?.({
              data: {
                type: "result",
                id,
                ok: true,
                data: {
                  ok: false,
                  stdout: "",
                  stderr: "Traceback: ZeroDivisionError",
                  error: "ZeroDivisionError",
                  duration_ms: 12,
                  files_created: [
                    { name: "partial.pdf", path: "/mnt/data/output/partial.pdf", size: mockPdfBytes.byteLength, buffer: mockPdfBytes.slice(0) }
                  ]
                }
              }
            });
            return;
          }
          this.onmessage?.({ data: { type: "stream", id, stream: "stdout", text: "Generando reporte...\n" } });
          this.onmessage?.({
            data: {
              type: "result",
              id,
              ok: true,
              data: {
                ok: true,
                stdout: "Generando reporte...\n",
                stderr: "",
                duration_ms: 42,
                files_created: [
                  {
                    name: "reporte.pdf",
                    path: "/mnt/data/output/reporte.pdf",
                    size: mockPdfBytes.byteLength,
                    buffer: mockPdfBytes.slice(0)
                  }
                ]
              }
            }
          });
        } else if (action === "read_file") {
          this.onmessage?.({
            data: {
              type: "result",
              id,
              ok: true,
              data: {
                path: payload.path,
                size: mockPdfBytes.byteLength,
                buffer: mockPdfBytes.slice(0)
              }
            }
          });
        } else if (action === "list_files") {
          this.onmessage?.({
            data: {
              type: "result",
              id,
              ok: true,
              data: { path: "/mnt/data", files: [{ name: "reporte.pdf", path: "/mnt/data/output/reporte.pdf", size: 15 }] }
            }
          });
        }
      }, 5);
    }
    terminate() {
      terminateCount++;
    }
  };

  // Seed a user attachment in StorageManager
  const attBlob = new Blob(["col1,col2\n1,2\n"], { type: "text/csv" });
  await StorageManager.saveAttachment({
    id: "att_csv_1",
    chatId: "chat_exec_1",
    messageId: "msg_u1",
    name: "datos.csv",
    type: "text/csv",
    size: attBlob.size,
    createdAt: new Date().toISOString(),
    blob: attBlob
  });

  const engine = createExecutionEngine({
    storageManager: StorageManager,
    pdfInspector: async () => ({
      format: "pdf",
      pageCount: 1,
      inspectedPages: [1],
      pages: [{ page: 1, charCount: 40, textPreview: "Reporte de prueba" }],
      renderedImages: [{ page: 1, width: 100, height: 140, mime: "image/png", dataUrl: "data:image/png;base64,ZmFrZQ==" }]
    })
  });

  const chat = {
    id: "chat_exec_1",
    chatMode: "execution",
    messages: [
      { id: "msg_u1", role: "user", content: "Analiza", attachments: [{ id: "att_csv_1", name: "datos.csv" }] }
    ]
  };

  const execRes = await engine.executePython({
    chat,
    messageId: "msg_m1",
    code: "print('hello')"
  });

  assert.deepEqual(lastMountedInputs, ["datos.csv"]);
  assert.equal(execRes.ok, true);
  assert.equal(execRes.files_created.length, 1);
  assert.equal(execRes.files_created[0].name, "reporte.pdf");
  assert.equal(execRes.files_created[0].mime, "application/pdf");

  const storedList = await StorageManager.getGeneratedFilesByChat("chat_exec_1");
  assert.equal(storedList.length, 1);
  assert.equal(storedList[0].fileId, execRes.files_created[0].fileId);

  const inspection = await engine.inspectDocument({
    chat,
    path: "/mnt/data/output/reporte.pdf",
    pages: [1],
    renderImages: true
  });
  assert.equal(inspection.format, "pdf");
  assert.equal(inspection.pageCount, 1);
  assert.equal(inspection.renderedImages.length, 1);

  const listRes = await engine.manageFiles({ chat, action: "list" });
  assert.equal(listRes.files.length, 1);

  // Multi-chat Worker isolation test: terminating chat_exec_1 must not affect chat_exec_2
  const chat2 = { id: "chat_exec_2", chatMode: "execution", messages: [] };
  const exec2Res = await engine.executePython({
    chat: chat2,
    messageId: "msg_m2",
    code: "print('chat2')"
  });
  assert.equal(exec2Res.ok, true);

  // Aborting chat_exec_1 mid-flight leaves chat_exec_2 unaffected
  const controller1 = new AbortController();
  const pending1 = engine.executePython({
    chat,
    messageId: "msg_m1_hang",
    code: "HANG_FOREVER",
    signal: controller1.signal
  });
  setTimeout(() => controller1.abort(), 15);
  await assert.rejects(pending1, /Detenido/);

  const exec2StillWorks = await engine.executePython({
    chat: chat2,
    messageId: "msg_m2_after",
    code: "print('still alive')"
  });
  assert.equal(exec2StillWorks.ok, true);

  // Failed Python execution (ok: false) must NOT persist partial files into IndexedDB
  const failRes = await engine.executePython({
    chat,
    messageId: "msg_m1_fail",
    code: "FAIL_WITH_FILE"
  });
  assert.equal(failRes.ok, false);
  const filesAfterFail = await StorageManager.getGeneratedFilesByChat("chat_exec_1");
  assert.equal(filesAfterFail.length, 1, "failed execution must not save partial outputs to DB");

  // Clean up test records
  await StorageManager.deleteGeneratedFilesByChat("chat_exec_1");
  await StorageManager.deleteGeneratedFilesByChat("chat_exec_2");
  const afterDelete = await StorageManager.getGeneratedFilesByChat("chat_exec_1");
  assert.equal(afterDelete.length, 0);

  engine.terminate();
  assert.ok(terminateCount >= 2);
}

console.log("execution-engine: ok");
