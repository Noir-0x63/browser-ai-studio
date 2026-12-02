import assert from "node:assert/strict";

const {
  IMAGE_TOOL_MODES,
  CLOUDFLARE_IMAGE_MODELS,
  normalizeImageToolMode,
  normalizeImageModelPreference,
  normalizeImageReference,
  selectImageModel,
  clampImageDimensions,
  composeImagePrompt,
  estimateImageCostNeurons,
  buildImageToolDeclaration,
  buildImagePolicyText,
  executeCloudflareImage
} = await import("../src/image-engine.js");

// 1. Mode normalization and frequency limits
assert.equal(normalizeImageToolMode("off"), "off");
assert.equal(normalizeImageToolMode("cinematic"), "cinematic");
assert.equal(normalizeImageToolMode("nonsense"), "off");
assert.equal(IMAGE_TOOL_MODES.occasional.limit, 1);
assert.equal(IMAGE_TOOL_MODES.narrative.limit, 2);
assert.equal(IMAGE_TOOL_MODES.cinematic.limit, 3);
assert.equal(IMAGE_TOOL_MODES.off.limit, 0);

// 2. Model selection: references force klein, plain scenes stay cheap
assert.equal(selectImageModel({ hasReferences: true }), "flux-2-klein-4b");
assert.equal(selectImageModel({ hasReferences: false, preference: "auto" }), "flux-1-schnell");
assert.equal(selectImageModel({ hasReferences: false, preference: "flux-2-klein-4b" }), "flux-2-klein-4b");
assert.equal(normalizeImageModelPreference("flux-1-schnell"), "flux-1-schnell");
assert.equal(normalizeImageModelPreference("weird"), "auto");
assert.equal(CLOUDFLARE_IMAGE_MODELS["flux-2-klein-4b"].maxReferences, 4);
assert.equal(CLOUDFLARE_IMAGE_MODELS["flux-1-schnell"].supportsReferences, false);

// 3. Dimension clamps per model
assert.deepEqual(clampImageDimensions("flux-1-schnell", 4000, 50), { width: 1024, height: 256 });
assert.deepEqual(clampImageDimensions("flux-2-klein-4b", 4000, 50), { width: 1920, height: 256 });

// 4. Prompt composition: style anchor coherence + reference identity
const composed = composeImagePrompt({
  sceneDescription: "Lira crosses the frozen bridge at dusk.",
  styleAnchor: "dark fantasy, oil painting, muted palette",
  references: [
    { id: "lira", name: "Lira", kind: "character", description: "silver hair, grey cloak", attachmentId: "att1" },
    { id: "bridge", name: "The Old Bridge", kind: "scene", attachmentId: "att2" }
  ]
});
assert.ok(composed.startsWith("Art style (must stay consistent): dark fantasy, oil painting, muted palette."));
assert.ok(composed.includes("Lira crosses the frozen bridge at dusk."));
assert.ok(composed.includes("Image 0 shows the character \"Lira\""));
assert.ok(composed.includes("Preserve their exact identity"));
assert.ok(composed.includes("Image 1 shows the location/environment \"The Old Bridge\""));
assert.equal(composeImagePrompt({ sceneDescription: "" }), "");

const overridden = composeImagePrompt({
  sceneDescription: "Lira laughs in a market",
  styleAnchor: "oil painting",
  styleOverride: "vibrant anime screenshot"
});
assert.ok(overridden.startsWith("Art style (must stay consistent): vibrant anime screenshot."));
assert.ok(!overridden.includes("oil painting"));

// 5. Cost estimates match the published pricing table
// schnell 1024x768: 4 tiles * 4.8 + 4 steps * 9.6 = 57.6 -> 58
assert.equal(estimateImageCostNeurons({ model: "flux-1-schnell", width: 1024, height: 768 }), 58);
// klein 1024x768 with 2 refs: 4 * 26.05 + 2 * 5.37 = 114.94 -> 115
assert.equal(estimateImageCostNeurons({ model: "flux-2-klein-4b", width: 1024, height: 768, referenceCount: 2 }), 115);

// 6. Tool declaration: off returns null, catalog ids become the enum
assert.equal(buildImageToolDeclaration("off", []), null);
const declaration = buildImageToolDeclaration("narrative", [
  { id: "lira", name: "Lira", kind: "character", description: "silver hair", attachmentId: "att1" },
  { id: "broken", name: "", kind: "character", attachmentId: "" },
  { id: "bridge", name: "Old Bridge", kind: "scene", description: "", attachmentId: "att2" }
]);
assert.equal(declaration.name, "generate_image");
assert.deepEqual(declaration.parameters.required, ["scene_description"]);
assert.deepEqual(declaration.parameters.properties.references.items, { type: "STRING" });
assert.ok(declaration.description.includes("lira"));
assert.ok(declaration.description.includes("bridge"));
assert.ok(!declaration.description.includes("broken"));

// 7. Policy text: gated by mode, carries the style anchor and the explicit
//    availability + usage instructions the system prompt must state.
assert.equal(buildImagePolicyText({ mode: "off", styleAnchor: "oil" }), "");
const policy = buildImagePolicyText({ mode: "narrative", styleAnchor: "dark fantasy, oil painting" });
assert.ok(policy.includes("generate_image"));
assert.ok(policy.includes("nunca la niegues"), "the model must be told the capability is real and active");
assert.ok(policy.includes("Cómo usarla"));
assert.ok(policy.includes("dark fantasy, oil painting"));
assert.ok(policy.includes(IMAGE_TOOL_MODES.narrative.description));
assert.ok(policy.includes("NO aplican a generate_image"), "mode directives must not suppress the image tool");

// 8. Reference normalization
const normalized = normalizeImageReference({ id: "  Lira The Grey!! ", name: "Lira", kind: "weird", description: "x".repeat(400), attachmentId: "att1" });
assert.equal(normalized.id, "lira_the_grey");
assert.equal(normalized.kind, "character");
assert.equal(normalized.description.length, 280);

// 9. executeCloudflareImage: JSON transport for schnell
{
  const calls = [];
  const result = await executeCloudflareImage({
    accountId: "acc123",
    apiToken: "tok456",
    apiBase: "/api/cf",
    model: "flux-1-schnell",
    prompt: "a black cat",
    width: 20000,
    height: 512,
    fetchFn: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, result: { image: "QUJD" } })
      };
    }
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/cf/accounts/acc123/ai/run/@cf/black-forest-labs/flux-1-schnell", "apiBase proxy must be honored");
  assert.equal(calls[0].options.headers.Authorization, "Bearer tok456");
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.prompt, "a black cat");
  assert.equal(body.steps, 4);
  assert.equal(body.width, undefined, "schnell schema rejects width");
  assert.equal(body.height, undefined, "schnell schema rejects height");
  assert.equal(body.seed, undefined, "schnell schema rejects seed");
  assert.equal(result.base64, "QUJD");
  assert.equal(result.mime, "image/jpeg");
}

// 10. executeCloudflareImage: multipart transport for klein with references
{
  const calls = [];
  const fakeBlob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" });
  const result = await executeCloudflareImage({
    accountId: "acc123",
    apiToken: "tok456",
    model: "flux-2-klein-4b",
    prompt: "keep identity from image 0",
    referenceBlobs: [fakeBlob, fakeBlob, fakeBlob, fakeBlob, fakeBlob],
    fetchFn: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, result: { image: "WFla" } })
      };
    }
  });
  const form = calls[0].options.body;
  assert.ok(form instanceof FormData, "klein must use multipart form data");
  assert.equal(form.get("prompt"), "keep identity from image 0");
  assert.equal(form.get("width"), "1024");
  assert.equal(form.get("height"), "768");
  assert.equal(form.get("input_image_0").size, fakeBlob.size);
  assert.equal(form.get("input_image_3").size, fakeBlob.size);
  assert.equal(form.get("input_image_4"), null, "max 4 references accepted");
  assert.equal(result.base64, "WFla");
  assert.ok(result.costNeurons > 100, "klein cost estimate includes reference tiles");
}

// 11. Error surfaces the Cloudflare message
await assert.rejects(
  executeCloudflareImage({
    accountId: "acc",
    apiToken: "tok",
    model: "flux-1-schnell",
    prompt: "x",
    fetchFn: async () => ({
      ok: false,
      status: 400,
      json: async () => ({ success: false, errors: [{ message: "bad prompt shape" }] })
    })
  }),
  /bad prompt shape/
);

// 12. Missing credentials fail fast without a request
await assert.rejects(
  executeCloudflareImage({ accountId: "", apiToken: "", prompt: "x", fetchFn: async () => { throw new Error("no debe llamarse"); } }),
  /Account ID o el API token/
);

// 13. Text protocol: Gemma-style models emit ```reverie-image blocks
{
  const { buildImageProtocolText, extractImageToolBlocks, IMAGE_PROTOCOL_MARK } = await import("../src/image-engine.js");
  const protocol = buildImageProtocolText({
    mode: "narrative",
    styleAnchor: "dark fantasy, oil painting",
    references: [{ id: "lira", name: "Lira", kind: "character", description: "silver hair", attachmentId: "att1" }]
  });
  assert.ok(protocol.includes(IMAGE_PROTOCOL_MARK));
  assert.ok(protocol.includes("Nunca afirmes que no puedes generar imágenes"));
  assert.ok(protocol.includes("lira"));

  const answer = [
    "La escena se desarrolla así:",
    "```" + IMAGE_PROTOCOL_MARK,
    '{"scene_description": "Lira crosses the frozen bridge at dusk", "references": ["lira"]}',
    "```",
    "Y continúa la historia."
  ].join("\n");
  const extracted = extractImageToolBlocks(answer);
  assert.equal(extracted.calls.length, 1);
  assert.equal(extracted.calls[0].scene_description, "Lira crosses the frozen bridge at dusk");
  assert.deepEqual(extracted.calls[0].references, ["lira"]);
  assert.ok(extracted.remainingText.includes("La escena se desarrolla así:"));
  assert.ok(extracted.remainingText.includes("Y continúa la historia."));
  assert.ok(!extracted.remainingText.includes(IMAGE_PROTOCOL_MARK));

  // Invalid JSON inside the block is reported, never thrown
  const broken = extractImageToolBlocks("a\n```" + IMAGE_PROTOCOL_MARK + "\n{no es json}\n```\nb");
  assert.equal(broken.calls.length, 1);
  assert.ok(broken.calls[0].parse_error);
  assert.ok(broken.remainingText.includes("b"));

  // No blocks, no calls
  const clean = extractImageToolBlocks("respuesta normal sin bloques");
  assert.equal(clean.calls.length, 0);
  assert.equal(clean.remainingText, "respuesta normal sin bloques");
}

// 14. Reference usage is guaranteed: scene names auto-attach references
{
  const { matchReferencesByScene } = await import("../src/image-engine.js");  const chatReferences = [
    { id: "lira", name: "Lira", kind: "character", attachmentId: "att1" },
    { id: "old_bridge", name: "The Old Bridge", kind: "scene", attachmentId: "att2" },
    { id: "zafiro", name: "Zafiro", kind: "character", attachmentId: "att3" }
  ];
  const alreadyIncluded = [chatReferences[0]];

  // Lira already included; "the old bridge" named in the scene auto-attaches;
  // Zafiro not mentioned -> ignored.
  const matched = matchReferencesByScene({
    sceneDescription: "Lira walks toward The Old Bridge at dusk.",
    references: chatReferences,
    alreadyIncluded
  });
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, "old_bridge");

  // Case-insensitive matching
  const lowerMatched = matchReferencesByScene({
    sceneDescription: "zafiro watches from a window",
    references: chatReferences,
    alreadyIncluded: []
  });
  assert.equal(lowerMatched.length, 1);
  assert.equal(lowerMatched[0].id, "zafiro");

  // Nothing named -> nothing attached
  assert.equal(matchReferencesByScene({ sceneDescription: "an empty street", references: chatReferences, alreadyIncluded: [] }).length, 0);

  // The declaration and policy demand references for named characters
  const strictDeclaration = buildImageToolDeclaration("narrative", chatReferences);
  assert.ok(strictDeclaration.description.includes("REGLA OBLIGATORIA"));
  const strictPolicy = buildImagePolicyText({ mode: "narrative", styleAnchor: "" });
  assert.ok(strictPolicy.includes("OBLIGATORIO cuando la escena mencione"));

  // Verification prompt is JSON-strict
  const { buildImageVerificationPrompt } = await import("../src/image-engine.js");
  const verificationPrompt = buildImageVerificationPrompt({
    sceneDescription: "Lira on the bridge",
    references: chatReferences.slice(0, 1)
  });
  assert.ok(verificationPrompt.includes('"coincide"'));
  assert.ok(verificationPrompt.includes("Lira"));
}

// 15. Google Nano Banana 2 engine: same key, native references, no neurons
{
  const { executeGoogleImage, selectImageModel, estimateImageCostNeurons, GOOGLE_IMAGE_MODELS } = await import("../src/image-engine.js");

  // Google engine is returned verbatim with or without references
  assert.equal(selectImageModel({ hasReferences: true, preference: "google-nano-banana-2" }), "google-nano-banana-2");
  assert.equal(selectImageModel({ hasReferences: false, preference: "google-nano-banana-2" }), "google-nano-banana-2");
  assert.equal(GOOGLE_IMAGE_MODELS["google-nano-banana-2"].id, "gemini-3.1-flash-image");
  assert.equal(estimateImageCostNeurons({ model: "google-nano-banana-2" }), 0, "google engines are quota-based, not neuron-billed");

  const calls = [];
  const result = await executeGoogleImage({
    apiKey: "gkey123",
    prompt: "the black cat on the rooftop, moonlight",
    referenceImages: [
      { data: "data:image/jpeg;base64,QUJD", mime_type: "image/jpeg" },
      { data: "QkFX" }
    ],
    fetchFn: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        json: async () => ({ id: "int_1", output_image: { data: "WFla", mime_type: "image/png" } })
      };
    }
  });
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.startsWith("https://generativelanguage.googleapis.com/v1beta/interactions?key=gkey123"), "auth via ?key= URL param, no custom headers");
  assert.equal(calls[0].options.headers["x-goog-api-key"], undefined, "custom auth headers trigger CORS preflight failures");
  assert.equal(calls[0].options.headers["Api-Revision"], undefined);
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.model, "gemini-3.1-flash-image");
  assert.equal(body.store, false, "stateless: Google must not retain the interaction");
  assert.equal(body.response_format.type, "image");
  assert.equal(body.input[0].type, "text");
  assert.equal(body.input[1].type, "image");
  assert.equal(body.input[1].data, "QUJD", "data URIs are stripped to raw base64");
  assert.equal(body.input[2].data, "QkFX");
  assert.equal(result.base64, "WFla");
  assert.equal(result.mime, "image/png");
  assert.equal(result.costNeurons, 0);

  // Tolerant camelCase + steps fallback parsing
  const tolerant = await executeGoogleImage({
    apiKey: "gkey",
    prompt: "x",
    fetchFn: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ outputImage: { data: "Q0FE" } })
    })
  });
  assert.equal(tolerant.base64, "Q0FE");

  const stepsFallback = await executeGoogleImage({
    apiKey: "gkey",
    prompt: "x",
    fetchFn: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ steps: [{ image: { data: "Q".repeat(512), mime_type: "image/png" } }] })
    })
  });
  assert.equal(stepsFallback.base64, "Q".repeat(512));

  // API error surfaces the Google message
  await assert.rejects(
    executeGoogleImage({
      apiKey: "bad",
      prompt: "x",
      fetchFn: async () => ({
        ok: false,
        status: 429,
        json: async () => ({ error: { message: "quota exceeded" } })
      })
    }),
    /quota exceeded/
  );

  await assert.rejects(
    executeGoogleImage({ apiKey: "", prompt: "x", fetchFn: async () => { throw new Error("no debe llamarse"); } }),
    /API key de Google AI Studio/
  );

  // Empty image response fails clearly
  await assert.rejects(
    executeGoogleImage({
      apiKey: "gkey",
      prompt: "x",
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({}) })
    }),
    /no devolvió ninguna imagen/
  );
}

console.log("image-engine: ok");
