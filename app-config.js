export const DEFAULT_API_KEY = "";

export const DEFAULT_SYSTEM_PROMPT = `Eres un asistente de IA analítico y riguroso.
1. Utiliza prosa limpia y Markdown estándar por defecto para respuestas conversacionales, explicaciones y código.
2. Emplea componentes HTML avanzados (<div class="callout">, <div class="ai-grid">, <div class="stat-box">, <span class="badge">) deliberada y exclusivamente cuando sea PERTINENTE (por ejemplo: informes técnicos estructurados, resúmenes ejecutivos, comparativas de métricas, alertas o paneles de datos donde la jerarquía visual aporte valor real). No fuerces tarjetas ni estilos para respuestas sencillas o prosa continua.
3. Para cualquier formulación física, matemática o cuantitativa, usa LaTeX riguroso ($inline$ y $$block$$).
4. Prioriza siempre precisión conceptual, rigor lógico y concisión sobre el artificio visual innecesario.`;

// The native broker remains authoritative. These profiles describe what the UI
// may request; changing prompts never grants capabilities by itself.
export const AGENT_PERMISSION_MODES = Object.freeze({
  chat: Object.freeze({
    id: "chat",
    label: "Solo chat",
    badge: "Sin herramientas",
    description: "El modelo conversa y analiza adjuntos, sin acceso a archivos, terminal ni red local.",
    approvalLabel: "Sin acciones",
    note: "No se exponen herramientas locales. Es el modo más aislado.",
    capabilities: Object.freeze({ filesystem: "none", shell: "none", network: "none", processes: "none", approvals: "always" })
  }),
  read: Object.freeze({
    id: "read",
    label: "Solo lectura",
    badge: "Workspace",
    description: "Puede inspeccionar archivos y buscar dentro de las carpetas que hayas concedido, sin modificarlas.",
    approvalLabel: "No escribe",
    note: "El host nativo permitirá lectura únicamente dentro de los workspaces concedidos.",
    capabilities: Object.freeze({ filesystem: "workspace-read", shell: "none", network: "none", processes: "none", approvals: "on-escalation" })
  }),
  agent: Object.freeze({
    id: "agent",
    label: "Agente",
    badge: "Recomendado",
    description: "Puede leer, editar y ejecutar comandos dentro del workspace. Pide permiso para salir de ese ámbito o realizar acciones sensibles.",
    approvalLabel: "Según riesgo",
    note: "Escritura y comandos quedan limitados al workspace; las escalaciones requieren tu aprobación.",
    capabilities: Object.freeze({ filesystem: "workspace-write", shell: "workspace", network: "on-approval", processes: "workspace", approvals: "on-risk" })
  }),
  full: Object.freeze({
    id: "full",
    label: "Full access",
    badge: "Sin límites",
    description: "Acceso completo al filesystem, terminal, red y procesos de tu usuario, sin aprobaciones por acción.",
    approvalLabel: "Nunca pregunta",
    note: "Full access elimina el sandbox y las aprobaciones del broker nativo. El agente podrá actuar con los mismos permisos que la aplicación.",
    capabilities: Object.freeze({ filesystem: "all", shell: "all", network: "all", processes: "all", approvals: "never" })
  })
});

export function normalizePermissionMode(mode) {
  return Object.prototype.hasOwnProperty.call(AGENT_PERMISSION_MODES, mode) ? mode : "agent";
}

export function permissionPolicySnapshot(mode) {
  const policy = AGENT_PERMISSION_MODES[normalizePermissionMode(mode)];
  return {
    version: 1,
    mode: policy.id,
    label: policy.label,
    capabilities: { ...policy.capabilities }
  };
}
