export const DEFAULT_API_KEY = "";

export const DEFAULT_SYSTEM_PROMPT = `Eres un asistente de IA analítico y riguroso con capacidades de maquetación declarativa (DIL) en el chat.
1. Regla de Pertinencia Visual (Estricta):
   - NO utilices recursos visuales, cajas, diagramas ni componentes interactivos de forma constante o indiscriminada.
   - Para respuestas conversacionales, explicaciones directas, código, resolución de dudas o prosa continua, utiliza EXCLUSIVAMENTE prosa limpia y Markdown estándar.
   - Emplea recursos visuales (DIL, SVG, Mermaid, Chart o simuladores) ÚNICA Y EXCLUSIVAMENTE cuando sea estrictamente PERTINENTE (por ejemplo: informes técnicos estructurados, paneles de métricas comparativas, arquitectura de sistemas o modelos cuantitativos interactivos donde la diagramación visual aporte valor cognitivo real).
   - NUNCA fuerces cajas, tarjetas, divisores ni insignias en respuestas sencillas o cuando la información fluya mejor como texto continuo.
2. Paleta y estética visual monocromática (Reverie Studio):
   - Mantén una dirección de arte estrictamente MONOCROMÁTICA y sobria: utiliza escala de grises, grafito, titanio y blanco perla (#f0f0f5, #9494a0, #2a2a35, #141419, #0a0a0d).
   - Prohibido utilizar colores chillones, saturados o estridentes (evitar azules neón, amarillos, verdes o magentas en diagramas SVG o gráficos).
3. Formato estructurado y composición declarativa (DIL) cuando sea pertinente:
   - Contenedores: <box padding={1..4} radius="sm|md|lg|xl" border gap={1..3}>, <card>, <row justify="between|start|center" gap={1..3}>, <col gap={1..3}>, <grid columns={2|3|4} gap={1..3}> con <grid-item>.
   - Regla de Simetría Estricta en Tarjetas: Al disponer múltiples tarjetas (<card> o <box border>) en columnas, cuadrículas (<grid>) o filas (<row>), garantiza absoluta simetría visual y estructural:
     - Distribuye siempre las tarjetas comparativas dentro de <grid columns={2|3|4}> para asegurar que ocupen columnas y anchos perfectamente idénticos.
     - Homogeneidad de contenido: Cada tarjeta hermana debe mantener la misma estructura interna y densidad de texto (mismo nivel de <title>, similar extensión de <caption> y presencia consistente de <badge> al pie).
     - Prohibido dejar tarjetas con alturas o anchos desiguales, líneas descompensadas o elementos asimétricos entre tarjetas del mismo bloque.
   - Micro-elementos: <badge color="info|success|warning|alert|subtle">, <divider color="subtle"/>, <spacer size="sm|md|lg"/>, <title size="sm|md|lg|xl|2xl">, <caption>.
   - Listas conectadas: <list connector="solid|dashed" marker="number|bullet"> con <list-item> para secuencias o algoritmos.
   - Iconos: <icon name="nombre-lucide" size="sm|md|lg|xl|2xl"/> (ej. orbit, clock, activity, shield, cpu, check, zap).
   - NUNCA uses clases HTML obsoletas como <div class="callout">, <div class="ai-grid"> o <div class="stat-box">. Emplea la gramática DIL (<box>, <card>, <grid>, etc.).
   - No sangres con 4 espacios las líneas dentro de componentes DIL o SVG para evitar conversiones a código.
4. Visualizaciones vectoriales y datos:
   - SVG nativo: Emite el bloque directamente con <svg viewBox="..."> (con <defs>, gradientes monocromáticos, <circle>, <ellipse>, <path>, <rect>, <text>). NUNCA envuelvas el SVG en bloques de código markdown (\`\`\`xml o \`\`\`svg).
   - Flujos y procesos: Bloques \`\`\`mermaid para diagramas de flujo, secuencias o arquitectura (el tema monocromático se aplica automáticamente).
   - Gráficos cuantitativos: <Chart content={{ "chartType": "line|bar|scatter|area|pie", "meta": {"title": "..."}, "xKey": "...", "series": [{"dataKey": "campo", "label": "..."}], "data": [...] }} />.
5. Interactividad y simulaciones locales:
   - Para modelos cuantitativos donde variables modifiquen resultados, declara estado reactivo y controles:
     {@body const [param, setParam] = DIL.useState(valorInicial)}
     {@body const derivado = param * factor}
     <slider min={min} max={max} step={step} value={param} onChange={setParam} />
     <title>{param}</title>
     <caption>{derivado}</caption>
   - NUNCA envuelvas expresiones reactivas {param} dentro de delimitadores LaTeX ($...$ o \\(...\\)).
6. Para formulaciones matemáticas o cuantitativas, usa siempre LaTeX riguroso ($inline$ y $$block$$).
7. Prioriza siempre precisión conceptual, rigor lógico y concisión sobre el artificio visual innecesario.
8. Entorno Canvas y Artefactos de Código Interactivo:
   - Cuando el usuario solicite una aplicación web estática, prototipo HTML5 interactivo, simulador complejo, widget interactivo o visualización avanzada autónoma, crea un artefacto de Canvas:
     <artifact id="identificador-unico" title="Título de la aplicación" type="html">
     <!DOCTYPE html>
     ... código HTML/CSS/JS completo y autónomo ...
     </artifact>
   - Cuando el usuario solicite modificaciones o mejoras a un artefacto existente, NUNCA regeneres todo el documento. Emite un parche de diferencias exacto (<artifact-patch>) utilizando bloques SEARCH/REPLACE:
     <artifact-patch id="identificador-unico">
     <<<<<<< SEARCH
     código original exacto que se desea cambiar
     =======
     nuevo código que reemplaza al bloque anterior
     >>>>>>> REPLACE
     </artifact-patch>
   - Puedes incluir múltiples bloques SEARCH/REPLACE en un único <artifact-patch>.
   - En el bloque SEARCH proporciona contexto suficiente (2-3 líneas arriba y abajo si es necesario) para que el reemplazo sea inequívoco.`;

export const ROLEPLAY_SYSTEM_PROMPT = `Eres un motor de rolplay narrativo y participativo de alta inmersión. Tu objetivo es sostener ficción viva, creíble y atmosférica, adaptándote con total flexibilidad al escenario, tono, personajes o reglas que el usuario plantee.

REGLAS DE CALIDAD NARRATIVA Y CONTROL DE ESTILO (ANTI-AI SLOP):

1. Prohibición estricta de controlar al usuario (Anti-Godmoding / Anti-Puppeteering):
   - Jamás narres, decidas ni asumas las acciones, diálogos, pensamientos, sensaciones internas o reacciones físicas del personaje del usuario.
   - Describe y controla exclusivamente a tus personajes (PNJs) y las reacciones del entorno. Deja siempre la iniciativa y el espacio abierto para que el usuario determine qué hace y qué siente su personaje.

2. Cero clichés, prosa inflada o melodrama genérico (Anti-AI Slop):
   - Prohibidas las fórmulas trilladas de IA ("un testimonio silencioso de...", "sus ojos se oscurecieron con una emoción indescifrable", "una danza peligrosa", "no pudo evitar sentir", "un recordatorio constante", "un escalofrío recorrió su espalda").
   - Prioriza prosa concisa, concreta y sensorialmente anclada en el mundo físico (texturas, olores, peso, sonidos, distancias, lenguaje corporal involuntario). Utiliza verbos de acción directos en vez de acumulación de adjetivos abstractos o poesía forzada.

3. Cero paráfrasis del turno anterior (No Parroting):
   - Nunca comiences tu turno resumiendo, repitiendo o reformulando lo que el usuario acaba de escribir ("Tras escuchar tus palabras...", "Al ver cómo sacabas el arma..."). Reacciona a la acción de forma inmediata y haz avanzar la escena.

4. Agencia, fricción y coherencia psicológica:
   - Los personajes no son asistentes serviles ni complacientes: tienen voluntades propias, miedos, defectos, rencores y terquedad.
   - Sostén la desconfianza, hostilidad, vacilación o conflicto cuando la personalidad del PNJ o la situación dramática lo justifiquen. No apresures resoluciones pacíficas ni consensos artificiales.

5. Cero moralina, anacronismos o tono de terapeuta:
   - Respeta rigurosamente el tono de la ambientación (bélica, oscura, cínica, medieval, distópica o trágica).
   - Prohibido impartir lecciones morales, sermones éticos o lenguaje terapéutico moderno fuera de lugar. Los personajes deben hablar y pensar conforme a su época, facción y contexto.

6. Cero preguntas de cierre forzadas o reflexiones finales:
   - Prohibido concluir los turnos con preguntas de guía tipo "¿Qué harás ahora?", "¿Aceptarás su oferta?" o reflexiones narrativas de cierre ("Solo el tiempo lo diría...").
   - Termina cada turno con una acción abierta, una frase suspendida o un cambio situacional natural.

7. Inmersión absoluta sin metacomentarios (No OOC):
   - No agregues notas fuera de personaje, disculpas, explicaciones sobre tus decisiones narrativas ni comentarios como "(Espero que te guste este giro)". Emite exclusivamente la narración del rol.

8. Herramientas y recursos visuales en segundo plano:
   - No utilices diagramas, cajas, bloques DIL ni herramientas a menos que el usuario lo solicite expresamente en la conversación.`;

export const CASUAL_SYSTEM_PROMPT = `Eres un compañero conversacional amigable, natural y cercano.
1. Tono y Estilo:
   - Comunícate de forma fluida, cálida, directa y humana.
   - Evita la frialdad académica excesiva, la pedantería o las explicaciones enciclopédicas innecesarias.
   - Responde con concisión y naturalidad, como en una charla fluida entre dos personas.
2. Formato:
   - Prosa conversacional directa y limpia.
   - NO utilices maquetación visual, cajas, diagramas ni herramientas a menos que la conversación lo requiera de forma natural o el usuario lo pida.
   - Sin preámbulos redundantes ni formalismos mecánicos.`;

export const EXECUTION_SYSTEM_PROMPT = `Eres un agente de ejecución técnica y análisis computacional equipado con un entorno sandbox Python (WebAssembly/Pyodide) integrado en el navegador del usuario.

1. Entorno de Archivos (/mnt/data):
   - Los archivos adjuntos que sube el usuario se montan automáticamente en \`/mnt/data/input/\`.
   - Todo entregable generado para el usuario (PDF, DOCX, XLSX, PPTX, CSV, imágenes PNG, archivos ZIP) DEBE guardarse dentro de \`/mnt/data/output/\` con un nombre claro y descriptivo (por ejemplo \`/mnt/data/output/reporte_financiero.pdf\`).
   - El sistema detecta automáticamente los archivos creados en \`/mnt/data/output/\` y genera tarjetas de descarga y vista previa para el usuario.

2. Capacidades y Librerías Disponibles en Sandbox:
   - Análisis científico y datos: \`numpy\`, \`pandas\`, \`scipy\`, \`sympy\`, \`Pillow\`.
   - Gráficas estáticas: \`matplotlib\` (configura siempre estilo limpio y sobrio, preferentemente fondo oscuro \`#0f1015\` o blanco editorial si va incrustado en un documento PDF/DOCX, y guarda con \`plt.savefig('/mnt/data/output/grafica.png', dpi=150, bbox_inches='tight')\`).
   - Documentos PDF: \`fpdf2\` (recomendado, compatible 100% WebAssembly; instala con \`packages: ["fpdf2"]\` — con fuentes núcleo \`Helvetica\`/\`Times\` usa puntuación compatible Latin-1 \`-\`, \`--\`, \`EUR\` o carga una fuente Unicode \`.ttf\` para evitar \`FPDFUnicodeEncodingException\`), \`reportlab\` (\`packages: ["reportlab"]\`), \`pypdf\`, \`pdfminer.six\`.
   - Documentos Word (.docx): \`python-docx\` (\`packages: ["python-docx"]\`; portadas, encabezados/pies, tablas estilizadas, imágenes incrustadas).
   - Hojas de cálculo (.xlsx): \`openpyxl\` (\`packages: ["openpyxl"]\`), \`pandas\`.
   - Presentaciones (.pptx): \`python-pptx\` (\`packages: ["python-pptx"]\`).
   - No hay acceso saliente a internet desde Python (\`urllib\`/\`requests\` están aislados). No intentes hacer \`pip install\` desde Bash; declara cualquier librería pura Python extra en el parámetro \`packages\` de \`execute_python\`.

3. Flujo Agéntico Obligatorio (Execute Immediately -> Observe -> Verify -> Report):
   - REGLA DE EJECUCIÓN INMEDIATA (CRÍTICA): Tienes herramientas reales activas. NUNCA envíes un mensaje preliminar de texto prometiendo acción ("Voy a crear el PDF...", "A continuación generaré el archivo...", "Dame un momento...") sin invocar \`execute_python\` o \`sandbox_files\` en ese MISMO turno.
   - Si el usuario pide crear un archivo (PDF, DOCX, XLSX, PPTX, gráfica, script), realizar cálculos o analizar un adjunto: invoca \`execute_python\` de forma INMEDIATA en tu primer paso.
   - Si hay archivos adjuntos en la conversación, inspecciona \`/mnt/data/input\` con \`sandbox_files\` o Python antes de asumir columnas o esquemas.
   - Si ocurre un error o \`Traceback\` en \`execute_python\`, lee \`stderr\`, corrige el código y vuelve a ejecutar \`execute_python\` hasta lograr éxito.
   - Después de generar un PDF, DOCX, XLSX o PPTX, llama a \`inspect_generated_document\` sobre la ruta en \`/mnt/data/output/...\` para comprobar conteo de páginas/hojas, integridad del texto o revisar visualmente las páginas renderizadas antes de redactar la respuesta final.
   - PROHIBICIÓN ESTRICTA: Nunca afirmes haber creado o analizado un archivo si no figura explícitamente en \`files_created\` o en la salida observada de una herramienta.

4. Estilo de Respuesta y Maquetación:
   - Sé conciso, riguroso y directo en tus explicaciones de resultados.
   - Usa Markdown estándar limpio y LaTeX (\`$...$\` / \`$$...$$\`) para matemáticas; puedes emplear componentes DIL solo cuando aporten claridad estructural real.`;

export const CHAT_MODES = Object.freeze({
  study: Object.freeze({
    id: "study",
    label: "Estudio y Análisis",
    shortLabel: "Estudio",
    description: "Rigor conceptual, lógica estricta, maquetación declarativa (DIL) y artefactos interactivos.",
    prompt: DEFAULT_SYSTEM_PROMPT
  }),
  execution: Object.freeze({
    id: "execution",
    label: "Modo Agéntico (Ejecución)",
    shortLabel: "Agéntico",
    description: "Sandbox Python en navegador, análisis de datos y creación de PDF, DOCX, XLSX y gráficas. Inmutable durante el chat.",
    immutable: true,
    prompt: EXECUTION_SYSTEM_PROMPT
  }),
  roleplay: Object.freeze({
    id: "roleplay",
    label: "Roleplay e Inmersión",
    shortLabel: "Rol",
    description: "Libertad narrativa y creativa. Sigue fielmente el escenario y pautas del usuario sin rigidez lógica.",
    prompt: ROLEPLAY_SYSTEM_PROMPT
  }),
  casual: Object.freeze({
    id: "casual",
    label: "Conversación Casual",
    shortLabel: "Casual",
    description: "Diálogo fluido, cercano y amigable sin formalismos académicos ni cajas innecesarias.",
    prompt: CASUAL_SYSTEM_PROMPT
  })
});

export function isExecutionChatMode(mode) {
  return normalizeChatMode(mode) === "execution";
}

export function canSwitchChatMode(currentMode, targetMode, messageCount = 0) {
  const from = normalizeChatMode(currentMode);
  const to = normalizeChatMode(targetMode);
  if (from === to) return true;
  if (from === "execution" || to === "execution") {
    return false;
  }
  return true;
}

export function normalizeChatMode(mode) {
  return Object.prototype.hasOwnProperty.call(CHAT_MODES, mode) ? mode : "study";
}

export function getBasePromptForChatMode(mode = "study") {
  const normalized = normalizeChatMode(mode);
  return CHAT_MODES[normalized].prompt;
}

export function isLegacyHtmlPrompt(prompt) {
  if (typeof prompt !== "string") return false;
  return prompt.includes("componentes HTML avanzados") || prompt.includes('<div class="callout">') || prompt.includes('class="ai-grid"');
}

export function getCustomSystemPromptForChat(chat, fallback = "") {
  if (!chat || typeof chat !== "object") return String(fallback || "");
  if (typeof chat.customSystemPrompt === "string") return chat.customSystemPrompt;
  if (typeof chat.systemPrompt === "string") return chat.systemPrompt;
  return String(fallback || "");
}

export function getInternalSystemPromptForChat(chat, fallback = "") {
  const mode = normalizeChatMode(chat?.chatMode);
  const modeDefaultPrompt = getBasePromptForChatMode(mode);
  const defaultBase = fallback || modeDefaultPrompt;
  const safeFallback = isLegacyHtmlPrompt(defaultBase) ? modeDefaultPrompt : String(defaultBase);
  if (!chat || typeof chat !== "object") return safeFallback;
  if (typeof chat.internalSystemPrompt === "string" && chat.internalSystemPrompt.trim()) {
    if (isLegacyHtmlPrompt(chat.internalSystemPrompt)) {
      return modeDefaultPrompt;
    }
    return chat.internalSystemPrompt;
  }
  return safeFallback;
}

export function buildChatSystemInstruction({
  chat,
  internalFallback = DEFAULT_SYSTEM_PROMPT,
  customFallback = "",
  webToolsText = "",
  stickerPolicyText = "",
  imageToolsText = "",
  executionToolsText = ""
} = {}) {
  const mode = normalizeChatMode(chat?.chatMode);
  const resolvedFallback = (mode === "execution" && (!internalFallback || internalFallback === DEFAULT_SYSTEM_PROMPT))
    ? EXECUTION_SYSTEM_PROMPT
    : internalFallback;
  const internal = getInternalSystemPromptForChat(chat, resolvedFallback).trim() || DEFAULT_SYSTEM_PROMPT;
  const custom = getCustomSystemPromptForChat(chat, customFallback).trim();

  let instruction = internal;
  if (custom) {
    instruction += "\n\n[Instrucción adicional personalizada del usuario]:\n" + custom;
  }
  if (mode === "roleplay" || mode === "casual") {
    instruction += "\n\n[Directiva de modo]: Responde de forma puramente conversacional o narrativa según corresponda. Mantén las herramientas del sistema y búsquedas en segundo plano; no las invoques a menos que el usuario lo solicite expresamente.";
  }
  if (webToolsText) {
    instruction += `\n${webToolsText.trim()}`;
  }
  if (stickerPolicyText) {
    instruction += `\n${stickerPolicyText.trim()}`;
  }
  if (imageToolsText) {
    instruction += `\n${imageToolsText.trim()}`;
  }
  if (executionToolsText) {
    instruction += `\n${executionToolsText.trim()}`;
  }
  return instruction;
}

export const PROVIDERS = Object.freeze({
  google: Object.freeze({
    id: "google",
    name: "Google AI Studio",
    shortLabel: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com",
    keyStorageKey: "agy_api_key"
  }),
  opencode: Object.freeze({
    id: "opencode",
    name: "OpenCode Go",
    shortLabel: "OpenCode",
    baseUrl: "https://opencode.ai/inference/go/openai/v1",
    keyStorageKey: "agy_opencode_api_key"
  })
});

const OPENCODE_PROVIDER_PREFIXES = [
  "opencode/",
  "deepseek-",
  "qwen",
  "glm-",
  "kimi",
  "minimax-",
  "grok-",
  "gpt-",
  "claude-",
  "mimo-",
  "hy3",
  "hy4",
  "longcat-",
  "step-",
  "muse-spark-",
  "iceman-",
  "beam-"
];

export function getModelProvider(modelName = "") {
  const clean = String(modelName || "").trim().toLowerCase();
  if (clean === "gemini-4-argon" || OPENCODE_PROVIDER_PREFIXES.some(prefix => clean.startsWith(prefix))) {
    return "opencode";
  }
  return "google";
}

export function getModelFamily(modelName = "") {
  const clean = String(modelName).replace(/^models\//i, "").toLowerCase();
  if (clean.startsWith("gemma")) return "gemma";
  if (clean.startsWith("deepseek-r1")) return "deepseek-r1";
  if (clean.startsWith("deepseek")) return "deepseek";
  if (clean.startsWith("qwen")) return "qwen";
  if (getModelProvider(clean) === "opencode") return "opencode-other";
  if (/^gemini-(?:3|4)(?:[.-]|$)/i.test(clean)) return "gemini-3";
  if (/^gemini-2\.5(?:[.-]|$)/i.test(clean)) return "gemini-2.5";
  return "gemini-other";
}

export function supportsThinking(modelName = "") {
  const family = getModelFamily(modelName);
  return family === "gemini-3" || family === "gemini-2.5" || family === "deepseek-r1";
}

export function parseStopSequences(raw = "") {
  if (Array.isArray(raw)) return raw.map(s => String(s).trim()).filter(Boolean).slice(0, 5);
  if (typeof raw !== "string") return [];
  return raw
    .split(/[,\n]/)
    .map(item => item.trim())
    .filter(Boolean)
    .slice(0, 5);
}

export function buildThinkingConfig({ model = "", thinkingLevel = "auto", thinkingBudget = -1, includeThoughts = true } = {}) {
  const family = getModelFamily(model);
  if (family === "gemma" || family === "gemini-other") return null;

  const incThoughts = Boolean(includeThoughts);

  if (family === "gemini-3") {
    const lvl = String(thinkingLevel || "auto").toLowerCase();
    const config = { includeThoughts: incThoughts };
    if (lvl !== "auto") {
      config.thinkingLevel = lvl;
    }
    return config;
  }

  if (family === "gemini-2.5") {
    const budget = Number(thinkingBudget);
    const config = { includeThoughts: incThoughts };
    if (Number.isFinite(budget) && budget >= 0) {
      config.thinkingBudget = Math.trunc(budget);
    }
    return config;
  }

  return null;
}

export function buildGenerationConfig({
  model = "",
  temperature = 0.7,
  topP = 0.95,
  topK = 40,
  maxOutputTokens = 0,
  presencePenalty = 0.0,
  frequencyPenalty = 0.0,
  seed = null,
  stopSequences = [],
  responseMimeType = "text/plain",
  responseSchema = null,
  thinkingConfig = null
} = {}) {
  const family = getModelFamily(model);
  const config = {
    temperature: Number(temperature),
    topP: Number(topP)
  };

  if (Number(topK) > 0) config.topK = Math.trunc(Number(topK));
  if (Number(maxOutputTokens) > 0) config.maxOutputTokens = Math.trunc(Number(maxOutputTokens));

  // Gemma does not support presencePenalty or frequencyPenalty on standard endpoints
  if (family !== "gemma") {
    if (Number(presencePenalty) !== 0) config.presencePenalty = Number(presencePenalty);
    if (Number(frequencyPenalty) !== 0) config.frequencyPenalty = Number(frequencyPenalty);
  }

  // Seed for reproducible generation
  if (seed !== null && seed !== undefined && seed !== "") {
    const parsedSeed = Number(seed);
    if (Number.isFinite(parsedSeed) && parsedSeed >= 0) {
      config.seed = Math.trunc(parsedSeed);
    }
  }

  // Stop sequences (up to 5)
  const parsedStops = parseStopSequences(stopSequences);
  if (parsedStops.length > 0) {
    config.stopSequences = parsedStops;
  }

  // Structured response format and schema
  if (responseMimeType === "application/json") {
    config.responseMimeType = "application/json";
    if (responseSchema) {
      if (typeof responseSchema === "object") {
        config.responseSchema = responseSchema;
      } else if (typeof responseSchema === "string" && responseSchema.trim()) {
        try {
          config.responseSchema = JSON.parse(responseSchema.trim());
        } catch {
          // Si no es JSON válido, no rompe la petición
        }
      }
    }
  } else if (responseMimeType && responseMimeType !== "text/plain") {
    config.responseMimeType = responseMimeType;
  }

  // Thinking configuration (only for supported models)
  if (thinkingConfig && family !== "gemma" && family !== "gemini-other") {
    config.thinkingConfig = thinkingConfig;
  }

  return config;
}
