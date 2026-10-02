import assert from "node:assert/strict";
import {
  AGENT_PERMISSION_MODES,
  DEFAULT_API_KEY,
  DEFAULT_SYSTEM_PROMPT,
  normalizePermissionMode,
  permissionPolicySnapshot
} from "../app-config.js";

assert.equal(DEFAULT_API_KEY, "", "el repositorio no debe incluir una API key predeterminada");
assert.match(DEFAULT_SYSTEM_PROMPT, /asistente de IA analítico/);
assert.equal(normalizePermissionMode("read"), "read");
assert.equal(normalizePermissionMode("desconocido"), "agent");
assert.equal(Object.isFrozen(AGENT_PERMISSION_MODES), true);
assert.equal(Object.isFrozen(AGENT_PERMISSION_MODES.full.capabilities), true);

const snapshot = permissionPolicySnapshot("full");
assert.deepEqual(snapshot, {
  version: 1,
  mode: "full",
  label: "Full access",
  capabilities: { filesystem: "all", shell: "all", network: "all", processes: "all", approvals: "never" }
});
snapshot.capabilities.filesystem = "none";
assert.equal(AGENT_PERMISSION_MODES.full.capabilities.filesystem, "all", "el snapshot no muta la política canónica");

console.log("app-config: ok");
