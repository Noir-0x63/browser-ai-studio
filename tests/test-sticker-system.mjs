import assert from "node:assert/strict";
import {
  STICKER_MAX_BYTES,
  buildStickerContextText,
  buildStickerPolicyText,
  buildStickerToolDeclaration,
  createStickerReference,
  detectStickerMime,
  isValidStickerId,
  normalizeStickerId,
  normalizeStickerMode,
  normalizeStickerTags
} from "../src/sticker-system.js";

assert.equal(normalizeStickerMode("roleplay"), "roleplay");
assert.equal(normalizeStickerMode("invalid"), "off");
assert.equal(normalizeStickerId("  Súper Feliz!!  "), "super_feliz");
assert.equal(isValidStickerId("happy_01"), true);
assert.equal(isValidStickerId("x"), false);
assert.deepEqual(normalizeStickerTags("Feliz, roleplay, feliz"), ["feliz", "roleplay"]);
assert.equal(detectStickerMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
assert.equal(detectStickerMime(new TextEncoder().encode("<svg></svg>")), "");
assert.ok(STICKER_MAX_BYTES >= 1024 * 1024);

const declaration = buildStickerToolDeclaration([
  { id: "happy_01", name: "Feliz", description: "Celebración alegre", tags: ["feliz"] }
], "expressive");
assert.equal(declaration.name, "send_sticker");
assert.deepEqual(declaration.parameters.properties.sticker_id.enum, ["happy_01"]);
assert.match(declaration.description, /Celebración alegre/);
assert.equal(buildStickerToolDeclaration([], "expressive"), null);
assert.match(buildStickerPolicyText("roleplay"), /tres stickers/);

const reference = createStickerReference({ id: "happy_01", name: "Feliz", description: "Celebración" }, "victoria");
assert.equal(reference.id, "happy_01");
assert.match(buildStickerContextText([reference]), /victoria/);

console.log("sticker-system: ok");
