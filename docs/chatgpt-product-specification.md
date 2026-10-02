# Especificación de producto: plataforma tipo ChatGPT

> Especificación funcional de referencia, reconstruida a partir de la documentación pública oficial de OpenAI. No es una especificación interna de OpenAI ni promete paridad exacta con implementaciones propietarias.

| Campo | Valor |
|---|---|
| Estado | Base funcional v1.0 |
| Fecha de corte | 2 de octubre de 2026 |
| Propósito | Definir el producto completo que una aplicación como Reverie debería poder reproducir por etapas |
| Alcance | ChatGPT, Work, Codex, Projects, Space, Pages, Sites, agentes, herramientas, archivos, multimodalidad, personalización, colaboración y administración |
| Fuera de alcance | Precios, marketing, entrenamiento interno de modelos y detalles no documentados públicamente |

## 1. Resumen ejecutivo

El producto objetivo no es solamente un chat. Es un sistema de trabajo asistido por IA con cuatro capas:

1. **Conversación multimodal:** texto, voz, imágenes, archivos, búsqueda web y resultados citados.
2. **Trabajo persistente:** proyectos, memoria, archivos reutilizables, páginas, artefactos, historial y colaboración.
3. **Ejecución agente:** tareas largas, herramientas, Python, terminal, navegador, acceso al equipo, automatizaciones y agentes paralelos.
4. **Plataforma gobernable:** permisos graduados, sandbox, aprobaciones, conectores, plugins, auditoría, administración y controles de datos.

La documentación oficial presenta tres experiencias principales: **Chat** para conversación, **Work** para resultados de varios pasos y **Codex** para trabajo técnico. Estas experiencias comparten contexto, herramientas y archivos, pero necesitan interfaces y políticas de ejecución distintas. Véanse [Use ChatGPT](https://learn.chatgpt.com/docs/use-chatgpt) y el [índice oficial de funcionalidades](https://learn.chatgpt.com/docs/features).

## 2. Objetivo del producto

Permitir que una persona pase de una intención a un resultado verificable sin abandonar la aplicación, conservando control explícito sobre:

- qué información puede consultar la IA;
- qué herramientas puede ejecutar;
- qué cambios puede realizar;
- dónde se guardan conversaciones, archivos y resultados;
- quién puede ver, editar o reutilizar ese trabajo;
- cuánto tiempo puede continuar una tarea sin supervisión.

### 2.1 Resultados esperados

- Resolver preguntas y producir contenido con contexto persistente.
- Investigar la web y los archivos del usuario con trazabilidad de fuentes.
- Analizar datos y crear artefactos descargables mediante Python.
- Editar código y archivos locales con permisos controlados.
- Ejecutar flujos de varios pasos, incluidos trabajos largos y programados.
- Organizar conocimiento durable en proyectos, espacios, páginas y sitios.
- Colaborar sin perder historial, procedencia, permisos ni versiones.

### 2.2 No objetivos

- Clonar la interfaz visual de ChatGPT píxel por píxel.
- Replicar pesos, razonamiento interno o infraestructura propietaria de modelos.
- Garantizar que todas las funciones estén disponibles sin servicios externos.
- Conceder acceso implícito al equipo, conectores o credenciales.

## 3. Principios de producto

1. **Conversación primero:** cualquier capacidad avanzada debe poder iniciarse desde lenguaje natural.
2. **Contexto visible:** el usuario debe saber qué conversación, proyecto, archivos, memoria y herramientas están activos.
3. **Persistencia por defecto:** un cierre, recarga, actualización o fallo no debe destruir trabajo confirmado.
4. **Poder gradual:** lectura, escritura, ejecución y acceso externo son permisos diferentes.
5. **Acciones reversibles:** versionado, papelera, deshacer, exportación y restauración forman parte del flujo normal.
6. **Progreso observable:** las tareas largas deben exponer estado, eventos, bloqueos y resultados parciales útiles.
7. **Procedencia verificable:** búsquedas, archivos, herramientas y artefactos deben conservar su origen.
8. **Multiplataforma coherente:** web, escritorio y móvil comparten modelo mental aunque adapten la interacción.
9. **Accesibilidad nativa:** teclado, lectores de pantalla, contraste, foco, tacto y reducción de movimiento son requisitos, no mejoras opcionales.
10. **Privacidad comprensible:** las políticas deben expresarse en acciones concretas y no solamente en términos legales.

## 4. Usuarios y trabajos principales

| Perfil | Necesidad principal | Resultado satisfactorio |
|---|---|---|
| Usuario general | Preguntar, redactar, traducir, aprender y planificar | Respuesta clara, editable y reutilizable |
| Investigador | Buscar, contrastar y citar fuentes | Informe trazable con fuentes y límites |
| Analista | Explorar datos y crear gráficos/documentos | Cálculo reproducible y archivo descargable |
| Creador | Generar y editar texto, imágenes, páginas y sitios | Artefacto visualmente pulido y versionado |
| Desarrollador | Leer, modificar, ejecutar y revisar código | Cambios auditables dentro de un entorno controlado |
| Profesional | Trabajar con correo, calendario, documentos y SaaS | Acción útil con confirmación cuando sea sensible |
| Equipo | Compartir contexto y colaborar | Permisos, comentarios, historial y propiedad claros |
| Administrador | Gobernar acceso, datos, herramientas y costes | Políticas aplicables y eventos auditables |

## 5. Modelo de experiencias

### 5.1 Modos principales

| Modo | Propósito | Unidad de trabajo | Duración típica | Herramientas |
|---|---|---|---|---|
| Chat | Conversación y creación inmediata | Hilo | Minutos u horas | Opcionales y de baja fricción |
| Work | Resultado complejo de varios pasos | Tarea | Minutos, horas o días | Agentes, archivos, web, navegador y apps |
| Codex | Ingeniería de software | Tarea ligada a proyecto/repositorio | Minutos u horas | Terminal, parches, Git, revisión, IDE y nube |
| Space | Conocimiento y producción compartida | Espacio con páginas y archivos | Persistente | Agentes, fuentes, visualizaciones y publicación |
| Dot | Agente persistente especializado | Agente con memoria y tareas | Continuo | Equipo, apps, mensajería y automatizaciones |

La separación entre Chat, Work y Codex está descrita en [Use ChatGPT](https://learn.chatgpt.com/docs/use-chatgpt). Space y dots se documentan como superficies persistentes propias en [ChatGPT Space](https://learn.chatgpt.com/docs/space) y [Meet dots](https://learn.chatgpt.com/docs/dots).

### 5.2 Superficies

- Web.
- Aplicación de escritorio.
- Aplicación móvil.
- Navegador integrado y extensión de navegador.
- CLI e integración con IDE para Codex.
- Ejecución cloud y ejecución local.
- Acceso remoto desde otro dispositivo.
- Integraciones de equipo como Slack, Teams, GitHub, GitLab y Linear cuando estén habilitadas.

La paridad puede variar por plataforma, plan, región, versión y política del workspace. La UI deberá indicar disponibilidad sin mostrar controles inertes.

## 6. Arquitectura conceptual del producto

```mermaid
flowchart TD
  A[Cuenta y workspace] --> B[Proyectos]
  A --> C[Space]
  A --> D[Memoria y personalización]
  B --> E[Chats y tareas]
  B --> F[Archivos y fuentes]
  C --> G[Pages]
  C --> H[Artefactos y Sites]
  E --> I[Modelo]
  I --> J[Herramientas]
  J --> K[Web y navegador]
  J --> L[Python y terminal]
  J --> M[Equipo local]
  J --> N[Plugins y conectores]
  J --> O[Generación multimedia]
  E --> P[Automatizaciones y agentes]
  P --> Q[Notificaciones y aprobaciones]
  A --> R[Permisos, auditoría y políticas]
  R --> J
  R --> P
```

## 7. Requisitos funcionales

### 7.1 Cuenta, sesión y workspace

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-001 | El sistema debe admitir identidad de usuario, sesiones y cambio de workspace. | El cambio conserva el aislamiento de datos y políticas entre workspaces. |
| FR-002 | Debe existir un modo personal y un modo administrado por organización. | Cada modo muestra propietario, políticas y destino de almacenamiento. |
| FR-003 | El usuario debe poder gestionar perfil, idioma, tema, accesibilidad y notificaciones. | Los ajustes se sincronizan o permanecen locales según se indique. |
| FR-004 | El sistema debe soportar cierre de sesión, exportación y eliminación de cuenta/datos. | Cada operación explica alcance, demora y reversibilidad antes de ejecutarse. |
| FR-005 | La plataforma debe poder ofrecer inicio de sesión de ChatGPT a aplicaciones externas. | El consentimiento enumera identidad, datos y permisos compartidos. |

### 7.2 Conversaciones

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-010 | Crear, renombrar, fijar, buscar, archivar, compartir, exportar y eliminar chats. | Todas las operaciones sobreviven recarga y reinicio. |
| FR-011 | Editar o reenviar un mensaje sin destruir la rama anterior. | Se puede volver a cualquier rama o versión conservada. |
| FR-012 | Regenerar respuestas y cambiar de modelo cuando sea compatible. | La variante activa queda identificada y las anteriores permanecen recuperables. |
| FR-013 | Renderizar Markdown, tablas, fórmulas, código, citas, archivos y contenido multimedia. | El contenido es accesible, copiable y seguro frente a HTML/script no confiable. |
| FR-014 | Mostrar streaming, razonamiento resumido cuando proceda y estado de herramientas. | El usuario distingue generación, espera, ejecución y error. |
| FR-015 | Detener generación o tarea, reanudarla y enviar instrucciones intermedias. | La cancelación no corrompe el hilo y la instrucción queda registrada. |
| FR-016 | Permitir chat temporal o no persistente. | La UI explica qué no se guarda y qué controles siguen aplicando. |
| FR-017 | Ofrecer búsqueda semántica y textual en historial. | Los resultados enlazan al mensaje exacto y respetan permisos. |
| FR-018 | Compartir una instantánea o conversación con alcance revocable. | El receptor no obtiene archivos privados fuera del alcance concedido. |

### 7.3 Modelos, razonamiento y respuesta

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-020 | Permitir selección manual o automática de modelo. | Se muestran capacidades relevantes, no nombres sin contexto. |
| FR-021 | Exponer niveles de razonamiento o velocidad cuando el proveedor los soporte. | El ajuste afecta solamente ejecuciones posteriores y queda visible. |
| FR-022 | Admitir respuestas estructuradas y salidas destinadas a herramientas o artefactos. | La salida se valida antes de ejecutar una acción. |
| FR-023 | Gestionar contexto largo, compacción y resúmenes de continuidad. | La app señala cuándo parte del contexto fue resumida o excluida. |
| FR-024 | Permitir cambiar proveedor/modelo sin romper el historial. | Mensajes y artefactos conservan el proveedor/modelo que los generó. |
| FR-025 | Manejar límites, indisponibilidad y errores con reintentos seguros. | Un reintento nunca duplica una acción externa sin idempotencia o confirmación. |

### 7.4 Projects

Un Project agrupa chats, tareas, instrucciones y fuentes relacionadas. Puede representar un proyecto cloud o una carpeta/repositorio local. La referencia oficial es [Projects and chats](https://learn.chatgpt.com/docs/projects).

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-030 | Crear, renombrar, ordenar, fijar, archivar y eliminar proyectos. | Los elementos asociados se enumeran antes de cualquier eliminación. |
| FR-031 | Asociar chats, tareas, archivos, carpetas y repositorios. | El contexto activo muestra siempre el proyecto de origen. |
| FR-032 | Definir instrucciones específicas por proyecto. | Precedencia y conflictos con instrucciones globales son visibles. |
| FR-033 | Soportar proyecto cloud y proyecto local. | La UI diferencia con claridad dónde viven datos y ejecución. |
| FR-034 | Permitir compartir proyectos con roles de lectura y edición. | El cambio de rol se aplica a chats, fuentes y artefactos derivados. |
| FR-035 | Mover o duplicar chats entre proyectos. | La app advierte sobre fuentes o memorias que no puedan transferirse. |

### 7.5 Personalización y memoria

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-040 | Guardar instrucciones personales y preferencias de respuesta. | El usuario puede ver, editar, desactivar y borrar cada conjunto. |
| FR-041 | Mantener memorias explícitas sobre el usuario. | Cada memoria es inspeccionable y eliminable de forma individual. |
| FR-042 | Permitir referencia al historial cuando esté habilitada. | Existe control separado de la memoria explícita. |
| FR-043 | Separar memoria global, de workspace, proyecto y agente. | Ninguna memoria cruza una frontera sin política explícita. |
| FR-044 | Explicar por qué se usó una memoria relevante. | La explicación enlaza al control para modificarla o desactivarla. |
| FR-045 | Permitir conversaciones sin memoria. | El estado se indica antes de enviar el primer mensaje. |

Véanse [Personalize ChatGPT](https://learn.chatgpt.com/docs/personalize) y [Memories](https://learn.chatgpt.com/docs/customization/memories).

### 7.6 Archivos, fuentes y artefactos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-050 | Subir imágenes, texto, PDF, documentos, hojas de cálculo, presentaciones, audio, video, código y archivos genéricos. | Se valida tamaño, tipo real, integridad y política antes de almacenar. |
| FR-051 | Ingerir por selector, arrastrar y soltar, pegar, compartir desde SO o elegir desde una fuente conectada. | Todos los canales convergen en el mismo pipeline verificable. |
| FR-052 | Mostrar carga, análisis, indexación, disponibilidad y error por archivo. | El usuario nunca confunde “subido” con “listo para consultar”. |
| FR-053 | Previsualizar, descargar, renombrar, reemplazar, versionar y eliminar archivos. | Las referencias históricas conservan la versión utilizada. |
| FR-054 | Extraer texto, estructura y metadatos sin borrar el original. | Original, derivados y procedencia poseen identificadores distintos. |
| FR-055 | Indexar contenido para búsqueda híbrida semántica y por palabras. | Los fragmentos recuperados enlazan a archivo, versión y ubicación. |
| FR-056 | Crear artefactos descargables: código, CSV, hojas, documentos, presentaciones, PDF, imágenes y gráficos. | Cada artefacto conserva autor, herramienta, entradas y revisión. |
| FR-057 | Mantener una biblioteca de archivos reutilizables a nivel de chat, proyecto o Space. | El alcance es visible y puede modificarse sin duplicación accidental. |
| FR-058 | Analizar archivos potencialmente peligrosos en un entorno aislado. | Ningún archivo subido se ejecuta por inferencia de tipo o extensión. |
| FR-059 | Aplicar cuotas y límites configurables. | El error informa límite, consumo y opciones de recuperación. |

La experiencia pública de archivos se describe en [Work with files](https://learn.chatgpt.com/docs/artifacts-viewer); la recuperación semántica y por palabras está documentada en [File Search](https://developers.openai.com/api/docs/guides/tools-file-search).

### 7.7 Python, análisis de datos y ejecución de código

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-060 | Ejecutar Python en un contenedor aislado asociado a la tarea. | El contenedor no hereda credenciales ni acceso al host sin concesión. |
| FR-061 | Cargar archivos al contenedor y devolver archivos generados. | Entradas y salidas se registran como artefactos vinculados a la ejecución. |
| FR-062 | Instalar o seleccionar dependencias según política. | La procedencia y versión de dependencias quedan registradas. |
| FR-063 | Permitir ciclos de escribir, ejecutar, inspeccionar error y corregir. | Cada intento mantiene logs y código reproducible. |
| FR-064 | Crear tablas, estadísticas, transformaciones, gráficos e informes. | Los cálculos materiales pueden inspeccionarse o descargarse. |
| FR-065 | Imponer límites de CPU, memoria, tiempo, disco y red. | Exceder un límite finaliza solo la ejecución afectada y conserva diagnóstico. |
| FR-066 | Expirar entornos sin perder artefactos confirmados. | El usuario recibe aviso antes de perder archivos temporales. |

OpenAI documenta Code Interpreter como un contenedor capaz de ejecutar Python y procesar archivos de forma iterativa en [Code Interpreter](https://developers.openai.com/api/docs/guides/tools-code-interpreter).

### 7.8 Web, búsqueda y deep research

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-070 | Buscar información actual en la web. | Las afirmaciones recuperadas incluyen enlaces a fuentes directas. |
| FR-071 | Abrir, leer y navegar páginas dentro de políticas de red. | La app distingue contenido web no confiable de instrucciones del usuario. |
| FR-072 | Ejecutar investigación de varios pasos y sintetizar varias fuentes. | El resultado separa hechos, inferencias, desacuerdos y lagunas. |
| FR-073 | Filtrar por dominio, fecha, idioma o región cuando esté disponible. | Los filtros activos se muestran con el resultado. |
| FR-074 | Conservar citas estables en respuestas y artefactos. | Una cita enlaza al pasaje o recurso que sustenta la afirmación. |
| FR-075 | Respetar paywalls, robots, autenticación y límites de contenido. | El sistema no afirma haber accedido a contenido no recuperado. |

Referencia: [Web search](https://learn.chatgpt.com/docs/web-search).

### 7.9 Imágenes y visión

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-080 | Aceptar imágenes como entrada desde archivo, cámara, portapapeles o captura. | La vista previa permite quitar o reemplazar antes de enviar. |
| FR-081 | Analizar objetos, texto, diseño, diagramas y relaciones visuales. | La respuesta identifica incertidumbre y limitaciones de resolución. |
| FR-082 | Generar imágenes desde instrucciones de texto. | La salida se guarda como artefacto con prompt y revisión. |
| FR-083 | Editar una imagen existente mediante instrucciones. | El original permanece recuperable y la edición crea nueva versión. |
| FR-084 | Mostrar progreso, variantes y controles de reutilización. | Ninguna variante sobrescribe otra de forma irreversible. |

Referencias: [Image generation](https://learn.chatgpt.com/docs/image-generation) e [Image inputs](https://learn.chatgpt.com/docs/image-inputs).

### 7.10 Voz y audio

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-090 | Conversación de voz en tiempo real con interrupción natural. | El usuario puede interrumpir y recuperar el turno sin reiniciar sesión. |
| FR-091 | Transcribir audio en vivo y archivos de audio. | Se conserva relación entre audio, transcripción y marcas temporales disponibles. |
| FR-092 | Generar voz a partir de texto con voz seleccionable. | La UI identifica claramente el audio sintético. |
| FR-093 | Permitir a voz consultar herramientas o coordinar tareas autorizadas. | Las acciones sensibles requieren el mismo control que en texto. |
| FR-094 | Controlar micrófono, altavoz, subtítulos y privacidad. | El indicador de captura permanece visible mientras el micrófono está activo. |

Referencia: [Voice](https://learn.chatgpt.com/docs/features/voice).

### 7.11 Appshots y contexto de pantalla

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-100 | Capturar una ventana seleccionada como imagen y texto accesible. | La selección se previsualiza antes de compartir. |
| FR-101 | Elegir aplicación, ventana o región; nunca capturar todo por defecto. | La UI mantiene un indicador de la fuente compartida. |
| FR-102 | Redactar automáticamente datos sensibles configurados. | La redacción ocurre antes de persistir o enviar al modelo. |
| FR-103 | Permitir revocar acceso de captura desde la app y el sistema operativo. | La revocación toma efecto en la siguiente captura. |

Referencia: [Appshots](https://learn.chatgpt.com/docs/appshots).

### 7.12 Navegador y computer use

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-110 | Ofrecer navegador integrado con perfil separado. | Cookies y sesiones no se mezclan con el navegador personal salvo elección explícita. |
| FR-111 | Permitir que el agente abra páginas, haga clic, escriba y navegue. | Cada acción es visible, registrable y cancelable. |
| FR-112 | Soportar extensión para operar pestañas existentes con consentimiento. | El alcance se limita a pestañas o sitios concedidos. |
| FR-113 | Implementar computer use para aplicaciones sin API. | Captura y acciones se ejecutan en entorno aislado o con aprobación granular. |
| FR-114 | Exigir confirmación para compras, publicación, envío, borrado y cambios de cuenta. | La confirmación muestra acción, destino y datos relevantes. |
| FR-115 | Resistir prompt injection procedente de páginas o documentos. | El contenido externo nunca modifica permisos ni jerarquía de instrucciones. |
| FR-116 | Permitir toma de control manual durante una sesión agente. | La automatización se pausa inmediatamente y puede reanudarse. |

Referencias: [Browser](https://learn.chatgpt.com/docs/browser), [browser extension](https://learn.chatgpt.com/docs/chrome-extension) y [Computer use](https://developers.openai.com/api/docs/guides/tools-computer-use).

### 7.13 Acceso local, terminal y desarrollo

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-120 | Leer, buscar y listar archivos dentro de raíces autorizadas. | Rutas fuera del alcance se rechazan de forma determinista. |
| FR-121 | Crear y modificar archivos mediante cambios revisables. | Se muestra diff o resumen preciso antes/después según política. |
| FR-122 | Ejecutar comandos en terminal con directorio, entorno y tiempo limitados. | Comando, salida, código de retorno y duración quedan registrados. |
| FR-123 | Integrar Git: estado, ramas, worktrees, diff, commit y revisión. | Operaciones destructivas o remotas requieren política específica. |
| FR-124 | Soportar proyectos locales, entornos cloud, CLI e IDE. | El usuario sabe siempre dónde se ejecuta la tarea. |
| FR-125 | Ejecutar pruebas, linters, builds y previsualizaciones. | Los resultados se asocian a la revisión de código evaluada. |
| FR-126 | Revisar cambios y producir comentarios anclados a líneas. | Cada comentario conserva archivo, línea, revisión y prioridad. |
| FR-127 | Integrarse con GitHub, GitLab, Slack y Linear cuando se habilite. | Cada integración declara permisos y cuenta conectada. |
| FR-128 | Permitir trabajo remoto y continuidad entre dispositivos. | La sesión remota no amplía permisos del host. |

### 7.14 Herramientas, skills, plugins, MCP y conectores

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-130 | Registrar herramientas con esquema de entrada/salida y política. | Las entradas se validan antes de invocar. |
| FR-131 | Incorporar skills reutilizables con instrucciones y recursos versionados. | La skill activa y su procedencia quedan visibles. |
| FR-132 | Instalar plugins que agrupen skills, herramientas MCP y aplicaciones. | Instalación muestra permisos, dependencias, editor y alcance. |
| FR-133 | Conectar servidores MCP locales o remotos. | Autenticación, herramientas expuestas y riesgos se inspeccionan antes de habilitar. |
| FR-134 | Conectar fuentes como Drive, correo, calendario, Slack, Notion o repositorios. | Lectura y escritura poseen consentimientos independientes. |
| FR-135 | Buscar herramientas bajo demanda sin cargar catálogos completos. | La selección respeta políticas del workspace. |
| FR-136 | Permitir herramientas personalizadas y function calling. | Los errores se devuelven de forma estructurada y no se ocultan al usuario. |
| FR-137 | Gestionar instalación, actualización, desactivación y desinstalación. | Desinstalar no borra artefactos del usuario sin una acción separada. |
| FR-138 | Migrar experiencias de GPT personalizado hacia plugins cuando aplique. | Instrucciones, conocimiento y acciones migradas se validan por separado. |

OpenAI describe plugins como paquetes de skills, MCP y componentes de interfaz en [Plugins](https://learn.chatgpt.com/docs/plugins), y la transición desde GPTs personalizados en [Migrate custom GPTs to plugins](https://learn.chatgpt.com/docs/migrate-custom-gpts).

### 7.15 Trabajo agente y tareas largas

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-140 | Convertir una solicitud compleja en pasos y ejecutar herramientas. | El plan puede adaptarse, pero el objetivo y alcance permanecen visibles. |
| FR-141 | Continuar tareas en segundo plano. | Cerrar la UI no cancela trabajos remotos activos. |
| FR-142 | Permitir pausar, reanudar, cancelar y redirigir durante la ejecución. | Cada transición es idempotente y queda en el historial. |
| FR-143 | Solicitar atención cuando falte permiso, decisión o dato. | El bloqueo explica exactamente qué necesita el usuario. |
| FR-144 | Crear subagentes o ramas de trabajo paralelas. | El agente principal conserva autoría, presupuesto y procedencia de cada resultado. |
| FR-145 | Coordinar varios agentes sin duplicar acciones externas. | El orquestador aplica exclusión o idempotencia a efectos compartidos. |
| FR-146 | Mantener objetivos persistentes a través de múltiples turnos. | El objetivo solo termina como completado, cancelado o bloqueado con causa. |
| FR-147 | Mostrar eventos, uso de herramientas, archivos y resultado final. | El usuario puede auditar qué ocurrió sin leer logs internos completos. |
| FR-148 | Recuperarse de fallos parciales. | Se reanuda desde el último checkpoint seguro. |

Referencias: [Long-running work](https://learn.chatgpt.com/docs/long-running-work) y [Tools](https://developers.openai.com/api/docs/guides/tools).

### 7.16 Automatizaciones, eventos y notificaciones

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-150 | Crear tareas únicas o recurrentes mediante lenguaje natural o formulario. | La app muestra zona horaria, próxima ejecución, alcance y estado. |
| FR-151 | Admitir disparadores por calendario y por eventos compatibles. | Cada disparador tiene deduplicación y registro de recepción. |
| FR-152 | Ejecutar con contexto guardado y permisos definidos al crear la automatización. | Una automatización no hereda permisos nuevos silenciosamente. |
| FR-153 | Ver, editar, pausar, reanudar y eliminar automatizaciones. | El historial de ejecuciones se conserva según retención. |
| FR-154 | Notificar finalización, fallo, bloqueo o cambio significativo. | El usuario puede elegir canal y silenciar eventos no críticos. |
| FR-155 | Evitar ruido cuando un monitor no detecta cambios. | Las ejecuciones silenciosas siguen siendo auditables. |

Referencias: [Scheduled tasks](https://learn.chatgpt.com/docs/automations) y [Notifications](https://learn.chatgpt.com/docs/notifications).

### 7.17 Space y Pages

Space es un entorno persistente para reunir páginas, archivos, imágenes, hojas, presentaciones, sitios y fuentes conectadas. Pages aporta un editor de bloques sobre el que personas y agentes pueden colaborar. Referencias: [Space](https://learn.chatgpt.com/docs/space), [Pages](https://learn.chatgpt.com/docs/space/pages) y [Collaboration](https://learn.chatgpt.com/docs/space/collaboration).

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-160 | Crear Spaces personales o compartidos. | Propiedad, miembros y política de retención son visibles. |
| FR-161 | Organizar elementos por jerarquía, favoritos, recientes y papelera. | Mover o restaurar conserva enlaces y permisos. |
| FR-162 | Crear Pages con texto, listas, tablas, código, imágenes, archivos y subpáginas. | Los bloques mantienen estructura y accesibilidad al editar. |
| FR-163 | Insertar prompts ejecutables y referencias a otras fuentes. | La ejecución crea una revisión y no sobrescribe contenido humano sin indicación. |
| FR-164 | Permitir comentarios, menciones, presencia y edición colaborativa. | Los conflictos se resuelven sin pérdida silenciosa. |
| FR-165 | Autorizar a agentes a leer o editar páginas específicas. | La concesión no implica acceso automático a todo el Space. |
| FR-166 | Mantener historial de versiones y restauración. | Restaurar genera una nueva revisión y conserva la historia anterior. |
| FR-167 | Importar y exportar contenido en formatos abiertos. | La exportación conserva estructura, adjuntos y metadatos esenciales. |

### 7.18 Visualizaciones y herramientas interactivas

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-170 | Generar gráficos cuantitativos respaldados por datos. | Fuente, transformaciones y unidades son inspeccionables. |
| FR-171 | Crear diagramas, mapas conceptuales, flujos y líneas de tiempo. | El contenido tiene alternativa textual accesible. |
| FR-172 | Crear herramientas interactivas para explorar escenarios. | Los controles tienen límites, valores iniciales y estado compartible. |
| FR-173 | Guardar visualizaciones como artefactos o bloques de Page. | La visualización permanece ligada a datos y revisión. |

Referencia: [Visualizations](https://learn.chatgpt.com/docs/visualizations).

### 7.19 Sites

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-180 | Crear un sitio o aplicación web desde conversación. | La salida puede previsualizarse antes de publicar. |
| FR-181 | Mantener archivos, versiones y despliegues del sitio. | Se puede volver a una versión publicada anterior. |
| FR-182 | Configurar dominio, visibilidad y autenticación. | La URL pública y la audiencia autorizada son inequívocas. |
| FR-183 | Incorporar base de datos y almacenamiento de objetos cuando se requiera. | Esquema, migraciones, cuotas y copias de seguridad son administrables. |
| FR-184 | Separar edición, vista previa y producción. | Una edición no se publica automáticamente salvo configuración explícita. |
| FR-185 | Aplicar permisos y moderación a contenido generado o subido. | Los propietarios pueden retirar o despublicar inmediatamente. |

Referencia: [Sites](https://learn.chatgpt.com/docs/sites).

### 7.20 Dots y agentes persistentes

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-190 | Crear agentes especializados con nombre, propósito, instrucciones y herramientas. | El alcance inicial se revisa antes de activarlos. |
| FR-191 | Mantener memoria propia y tareas persistentes. | La memoria del agente se puede inspeccionar, editar y borrar. |
| FR-192 | Conectar un agente a equipos y aplicaciones autorizadas. | Cada conexión es revocable sin eliminar el agente. |
| FR-193 | Recibir y enviar mensajes en canales compatibles. | El agente identifica su autoría y no suplanta al usuario. |
| FR-194 | Mostrar estado: ejecutando, esperando, listo, bloqueado o detenido. | El estado abre la tarea o causa correspondiente. |
| FR-195 | Definir horario, presupuesto y límites de autonomía. | Al alcanzar un límite, el agente se detiene en estado seguro. |

Referencia: [Tasks and memory for dots](https://learn.chatgpt.com/docs/dots/tasks-and-memory).

### 7.21 Colaboración y uso en equipo

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-200 | Compartir chats, proyectos, páginas, archivos, agentes y sitios. | Cada tipo de recurso expone quién puede ver, comentar, editar o administrar. |
| FR-201 | Mencionar personas y asignar solicitudes o tareas. | La persona recibe notificación y contexto suficiente. |
| FR-202 | Mostrar autoría humana y agente. | Cada cambio identifica actor y tiempo. |
| FR-203 | Permitir equipos y tareas compartidas. | El estado y responsable son visibles para miembros autorizados. |
| FR-204 | Evitar que enlaces compartidos filtren recursos relacionados. | El enlace solo resuelve recursos incluidos de manera explícita. |
| FR-205 | Gestionar transferencia de propiedad al abandonar un miembro. | Ningún recurso empresarial queda huérfano. |

### 7.22 Administración, analítica y cumplimiento

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-210 | Definir roles y permisos de workspace. | Las políticas se aplican server-side o en el host confiable, no solo en UI. |
| FR-211 | Administrar modelos, herramientas, plugins, skills y conectores permitidos. | Un cambio de política afecta nuevas ejecuciones y explica las existentes. |
| FR-212 | Gestionar autenticación, grupos, aprovisionamiento y ciclo de vida. | Desactivar un usuario revoca sesiones y accesos delegados. |
| FR-213 | Proporcionar analítica de uso, adopción y coste. | Los informes preservan privacidad y distinguen estimación de dato exacto. |
| FR-214 | Emitir eventos de auditoría y compliance exportables. | Actor, acción, recurso, resultado, tiempo y origen están presentes. |
| FR-215 | Configurar retención, residencia, exportación y eliminación. | Las políticas cubren originales, derivados, backups y logs. |
| FR-216 | Soportar controles de seguridad empresariales aplicables. | La configuración efectiva puede verificarse mediante informe o API. |
| FR-217 | Gestionar despliegue y actualizaciones de aplicaciones. | El administrador puede fijar canal o versión según política. |

La documentación oficial agrupa estas capacidades bajo [Administration](https://learn.chatgpt.com/docs/features#administration) y [ChatGPT Work](https://learn.chatgpt.com/docs/enterprise/chatgpt-work-overview).

### 7.23 Funciones periféricas de experiencia

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-220 | Comandos, atajos y paleta de acciones. | Cada comando es descubrible y operable por teclado. |
| FR-221 | Ventanas compactas, siempre visibles o conversaciones laterales cuando la plataforma lo permita. | La preferencia no interfiere con foco ni accesibilidad. |
| FR-222 | Indicadores visuales opcionales del estado de tareas, incluidos pets. | Pueden desactivarse y no son el único canal de estado. |
| FR-223 | Historial de actividad del equipo o “computer history” bajo consentimiento. | Captura, retención y búsqueda poseen controles separados. |
| FR-224 | Novedades, madurez de funciones y avisos de cambios. | Las funciones beta o preview se identifican antes de su uso. |

## 8. Modelo de permisos y seguridad

El producto debe separar **capacidad técnica** de **autorización concedida**. Que una herramienta pueda escribir archivos no significa que cualquier chat pueda hacerlo.

### 8.1 Perfiles de permiso

| Perfil | Lectura local | Escritura local | Comandos | Red | Acciones externas |
|---|---:|---:|---:|---:|---:|
| Solo chat | No | No | No | Solo servicio de IA | No |
| Lectura | Raíces elegidas | No | No | Opcional | No |
| Agent | Workspace elegido | Workspace elegido | En sandbox | Permitida por política | Confirmación para acciones sensibles |
| Full access | Equipo según permisos del SO | Sí | Host o sandbox configurable | Sí | Según política y confirmaciones configuradas |

**Full access debe existir como elección informada del usuario**, pero nunca ser un requisito para usar la aplicación. Debe incluir una pantalla precisa de alcance, un indicador persistente, revocación inmediata y auditoría completa.

### 8.2 Dimensiones independientes

- Recurso: conversación, proyecto, archivo, carpeta, repositorio, aplicación, cuenta o sitio.
- Acción: leer, crear, modificar, eliminar, ejecutar, publicar, enviar o comprar.
- Alcance: una vez, durante la tarea, durante la sesión, siempre para este proyecto o política administrada.
- Entorno: sandbox local, host local, contenedor cloud o navegador separado.
- Actor: usuario, agente principal, subagente, plugin, automatización o administrador.
- Datos: público, interno, confidencial, secreto o regulado.

### 8.3 Acciones que requieren confirmación reforzada

- Eliminar o sobrescribir datos materiales.
- Ejecutar comandos fuera de raíces autorizadas.
- Enviar mensajes, correos o formularios.
- Publicar contenido o cambios de código.
- Comprar, pagar o confirmar transacciones.
- Cambiar credenciales, permisos o configuración de seguridad.
- Exfiltrar datos a un dominio, plugin o proveedor nuevo.
- Desactivar protecciones, sandbox o auditoría.

### 8.4 Controles obligatorios

- Aislamiento por defecto y mínimo privilegio.
- Prevención de traversal, symlinks fuera de alcance y escapes de sandbox.
- Separación entre contenido no confiable e instrucciones autorizadas.
- Protección contra prompt injection y tool poisoning.
- Secretos fuera de prompts, logs y artefactos.
- Allowlist/denylist de comandos, dominios y herramientas.
- Límites de recursos, tiempo, coste y concurrencia.
- Idempotencia para efectos externos.
- Auditoría inmutable o resistente a manipulación.
- Botón de parada global y revocación inmediata.

## 9. Persistencia y modelo de datos

### 9.1 Entidades mínimas

| Entidad | Responsabilidad |
|---|---|
| Account / Workspace | Identidad, membresía, políticas y facturación |
| User / Role | Actor humano y autorización |
| Project | Contenedor temático o repositorio local |
| Thread | Conversación o tarea persistente |
| Message | Entrada, respuesta, evento o estado |
| Branch | Variante del historial conversacional |
| Memory | Dato recordado con alcance y procedencia |
| Source | Referencia web, conectada o local |
| FileBlob | Binario inmutable por hash |
| FileVersion | Nombre, metadatos, extracción y relación con blob |
| Artifact | Resultado producido o importado |
| Revision | Versión restaurable de contenido |
| Space / Page / Block | Conocimiento estructurado y colaborativo |
| Site / Deployment | Aplicación publicada y versión desplegada |
| Agent / Goal / Job | Agente persistente, objetivo y ejecución |
| Tool / ToolRun | Definición e invocación de capacidad |
| PermissionGrant | Actor, recurso, acción, alcance y expiración |
| Connector / CredentialRef | Integración y referencia segura a credenciales |
| Automation / Trigger | Trabajo programado o dirigido por eventos |
| Notification | Evento entregable y estado de lectura |
| AuditEvent | Registro de seguridad y procedencia |
| Share | Enlace, audiencia, rol y revocación |

### 9.2 Requisitos de durabilidad

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| DATA-001 | Las escrituras críticas deben ser transaccionales. | Un fallo no deja un chat o índice en estado medio confirmado. |
| DATA-002 | Archivos grandes deben almacenarse fuera del registro principal y referenciarse por ID/hash. | Mensajes y metadatos no duplican blobs. |
| DATA-003 | Debe haber versionado de esquema y migraciones reanudables. | Cada migración conserva backup lógico o ruta de rollback. |
| DATA-004 | Las operaciones de borrado deben pasar por papelera cuando sea viable. | El usuario ve fecha de purga y puede restaurar. |
| DATA-005 | Exportación e importación deben ser verificables. | El paquete incluye manifiesto, versión, checksums y reporte de importación. |
| DATA-006 | Deben existir copias de seguridad y prueba periódica de restauración. | La restauración se valida en un entorno aislado. |
| DATA-007 | Los blobs deben deduplicarse y comprobar integridad. | Un hash inconsistente marca el archivo como dañado sin propagarlo. |
| DATA-008 | Índices derivados deben poder reconstruirse desde datos fuente. | Perder un índice no implica perder contenido original. |
| DATA-009 | Sincronización debe resolver conflictos explícitamente. | Nunca se adopta silenciosamente la versión “última en escribir” para contenido importante. |
| DATA-010 | La eliminación debe abarcar derivados y respetar retención/legal hold. | El reporte enumera qué se eliminó, retuvo o programó. |

## 10. Máquinas de estado

### 10.1 Trabajo agente

`queued → running → waiting_approval | waiting_user | paused → running → succeeded | failed | cancelled`

- `failed` debe incluir error estructurado y posibilidad de reintento cuando sea seguro.
- `cancelled` no equivale a rollback; la UI debe indicar efectos ya realizados.
- `succeeded` exige resultado final persistido, no solamente proceso terminado.

### 10.2 Archivo

`selected → validating → uploading → scanning → extracting → indexing → ready | rejected | error`

- El archivo original se considera persistido después de `uploading` confirmado.
- `ready` significa que las operaciones anunciadas realmente están disponibles.
- Reintentar extracción o indexación no vuelve a subir el blob si su integridad es válida.

### 10.3 Acción con aprobación

`proposed → awaiting_confirmation → approved | rejected | expired → executing → completed | failed`

La aprobación debe enlazar exactamente al contenido propuesto; cualquier cambio material invalida la aprobación anterior.

## 11. Requisitos no funcionales

### 11.1 Rendimiento y experiencia

- Primer contenido útil de una conversación: objetivo de percepción inferior a 1 segundo cuando existe streaming.
- Interacciones locales comunes: respuesta visual inferior a 100 ms.
- Scroll estable sin cambios bruscos al cargar mensajes, imágenes o teclado móvil.
- Composer adherido al teclado usando viewport visual y áreas seguras del sistema.
- Recuperación de sesión sin bloquear la interfaz completa.
- Listas extensas virtualizadas y adjuntos procesados fuera del hilo principal.

### 11.2 Disponibilidad y recuperación

- Fallos de red no deben destruir borradores ni mensajes pendientes.
- Envíos y tool runs externos deben usar identificadores idempotentes.
- El sistema debe distinguir dato local, sincronizado y pendiente de sincronización.
- Las tareas largas deben tener checkpoints y heartbeats.
- Debe existir modo degradado para leer contenido local sin proveedor disponible.

### 11.3 Accesibilidad

- WCAG 2.2 AA como base.
- Operación completa por teclado y lector de pantalla.
- Objetivos táctiles adecuados y áreas seguras en móvil.
- Reducción de movimiento y ausencia de animaciones que bloqueen acciones.
- Subtítulos y transcripción para voz/audio.
- Alternativas textuales para imágenes, gráficos y diagramas.

### 11.4 Privacidad

- Minimización y clasificación de datos.
- Cifrado en tránsito y reposo según entorno.
- Telemetría separada del contenido del usuario.
- Controles explícitos sobre uso para mejora/entrenamiento cuando aplique.
- Credenciales almacenadas en keychain/vault, nunca en IndexedDB o texto plano.
- Exportación y eliminación comprensibles y comprobables.

### 11.5 Observabilidad

- Métricas de latencia, errores, reintentos, colas, consumo y saturación.
- Trazas correlacionadas por tarea sin registrar secretos.
- Logs de herramienta con redacción y política de retención.
- Alertas por pérdida de datos, fallos de migración o anomalías de permisos.

## 12. Matriz de dependencias de implementación

| Capacidad | Solo cliente local | Backend propio | Proveedor IA | Servicio/OS externo |
|---|---:|---:|---:|---:|
| Chat e historial local | Sí | Opcional | Sí para inferencia | No |
| Projects locales | Sí | Opcional | No | Sistema de archivos |
| Adjuntos y preview | Sí | Opcional | Opcional | Decodificadores del SO |
| Python local | Sí | No | No | Runtime/sandbox |
| Python cloud compartible | No | Sí | Opcional | Compute aislado |
| Web search con citas | Parcial | Recomendado | Opcional | Índice/buscador web |
| Browser/computer use | Sí | Opcional | Sí para planificación | Navegador/desktop |
| Sincronización multidispositivo | No | Sí | No | Push notifications |
| Space colaborativo | No | Sí | Opcional | Realtime/object storage |
| Sites publicados | No | Sí | Opcional | Hosting, DNS, DB, blobs |
| Automatizaciones locales | Sí | Opcional | Según tarea | Scheduler del SO |
| Automatizaciones cloud | No | Sí | Según tarea | Colas y scheduler |
| Conectores SaaS | Parcial | Recomendado | Opcional | OAuth/API externa |
| Full access | Sí | No | Opcional | Permisos del SO |

## 13. Inventario de navegación recomendado

### Nivel global

- Nuevo chat.
- Work / tareas.
- Codex / desarrollo.
- Búsqueda.
- Projects.
- Space.
- Agentes / dots.
- Automatizaciones.
- Biblioteca de archivos y artefactos.
- Plugins y conexiones.
- Notificaciones.
- Ajustes y administración.

### Dentro de una conversación o tarea

- Encabezado: título, proyecto, modelo, permiso y compartir.
- Timeline: mensajes, eventos de herramientas, estados y artefactos.
- Composer mínimo: texto, adjuntar, herramientas/modo, voz y enviar/detener.
- Panel contextual bajo demanda: archivos, fuentes, plan, permisos y actividad.
- Resultado: vista previa, descargar, guardar en Project/Space, publicar o continuar.

La UI debe ocultar complejidad no relevante hasta que el usuario la solicite. La capacidad no debe convertirse en una barra de iconos permanente.

## 14. Criterios de aceptación de plataforma

La plataforma alcanza paridad funcional de referencia cuando una persona puede:

1. Iniciar un chat, adjuntar varios tipos de archivo, recibir una respuesta multimodal y recuperar todo tras reiniciar.
2. Crear un Project con instrucciones, fuentes y varios chats sin fuga de contexto a otros proyectos.
3. Pedir análisis de un CSV, inspeccionar el Python ejecutado y descargar gráfico y archivo transformado.
4. Solicitar investigación web y recibir un informe con citas directas verificables.
5. Autorizar una carpeta, pedir cambios, revisar el diff y ejecutar pruebas en sandbox.
6. Cambiar entre solo chat, lectura, agent y full access sin reiniciar la app.
7. Ejecutar una tarea larga, cerrarla, volver, redirigirla y auditar sus acciones.
8. Programar una tarea, recibir una notificación útil y revisar su historial.
9. Crear una Page colaborativa con archivos, bloques, comentarios, versiones y ediciones del agente.
10. Crear y publicar un Site con versión recuperable y permisos claros.
11. Instalar un plugin o conectar una fuente viendo permisos y revocándolos después.
12. Exportar la cuenta, restaurar una copia y borrar contenido sin residuos inesperados.

## 15. Fases recomendadas para un producto propio

| Fase | Alcance | Resultado |
|---|---|---|
| 0. Base confiable | Persistencia, migraciones, exportación, papelera, composer móvil | Chat local que no pierde datos |
| 1. Asistente multimodal | Modelos, archivos, imágenes, búsqueda y voz | Chat completo y útil |
| 2. Herramientas seguras | Python, lectura/escritura, terminal, permisos y auditoría | Agente local funcional |
| 3. Trabajo persistente | Projects, memoria, artefactos y tareas largas | Flujo de trabajo continuo |
| 4. Automatización | Scheduler, eventos, notificaciones y agentes paralelos | Trabajo autónomo controlado |
| 5. Conocimiento | Space, Pages, colaboración y búsqueda híbrida | Workspace durable compartido |
| 6. Plataforma | Plugins, MCP, conectores, Sites y administración | Ecosistema extensible |
| 7. Agentes persistentes | dots, mensajería, equipos y políticas avanzadas | Agentes siempre disponibles |

Las fases son acumulativas. No se debe acelerar una fase si almacenamiento, permisos y recuperación de la anterior no están verificados.

## 16. Decisiones de producto abiertas

- ¿La cuenta será opcional para uso estrictamente local?
- ¿Qué datos se sincronizan y cuáles permanecen solo en el equipo?
- ¿Qué proveedor o proveedores de modelo serán compatibles?
- ¿El runtime de Python será local, cloud o ambos?
- ¿Full access operará en el host real, en una VM o con ambos modos?
- ¿Qué tipos/tamaños de archivo se soportarán inicialmente?
- ¿Cuál es el formato portátil de exportación?
- ¿Space y Pages formarán un producto central o una fase posterior?
- ¿Los Sites se alojarán en infraestructura propia o de un tercero?
- ¿Qué acciones externas siempre exigirán confirmación aunque el usuario elija full access?
- ¿Qué funciones requieren cuenta de equipo y cuáles estarán disponibles localmente?

## 17. Fuentes oficiales principales

Esta especificación usa exclusivamente documentación pública oficial de OpenAI para describir el alcance de referencia:

- [Índice de funcionalidades de ChatGPT](https://learn.chatgpt.com/docs/features)
- [Use ChatGPT](https://learn.chatgpt.com/docs/use-chatgpt)
- [Projects and chats](https://learn.chatgpt.com/docs/projects)
- [ChatGPT Space](https://learn.chatgpt.com/docs/space)
- [Pages](https://learn.chatgpt.com/docs/space/pages)
- [Collaboration in Space](https://learn.chatgpt.com/docs/space/collaboration)
- [Work with files](https://learn.chatgpt.com/docs/artifacts-viewer)
- [Web search](https://learn.chatgpt.com/docs/web-search)
- [Image generation](https://learn.chatgpt.com/docs/image-generation)
- [Image inputs](https://learn.chatgpt.com/docs/image-inputs)
- [Voice](https://learn.chatgpt.com/docs/features/voice)
- [Appshots](https://learn.chatgpt.com/docs/appshots)
- [Browser](https://learn.chatgpt.com/docs/browser)
- [Scheduled tasks](https://learn.chatgpt.com/docs/automations)
- [Long-running work](https://learn.chatgpt.com/docs/long-running-work)
- [Notifications](https://learn.chatgpt.com/docs/notifications)
- [Personalization](https://learn.chatgpt.com/docs/personalize)
- [Memories](https://learn.chatgpt.com/docs/customization/memories)
- [Sites](https://learn.chatgpt.com/docs/sites)
- [Dots: tasks and memory](https://learn.chatgpt.com/docs/dots/tasks-and-memory)
- [Plugins](https://learn.chatgpt.com/docs/plugins)
- [Code Interpreter](https://developers.openai.com/api/docs/guides/tools-code-interpreter)
- [File Search](https://developers.openai.com/api/docs/guides/tools-file-search)
- [Computer use](https://developers.openai.com/api/docs/guides/tools-computer-use)
- [Tools](https://developers.openai.com/api/docs/guides/tools)

## 18. Nota de mantenimiento

Este documento debe revisarse cuando cambien el índice oficial de funciones, los modelos de permisos, la transición de GPTs a plugins o las superficies de ChatGPT, Work, Codex, Space y dots. Cada revisión debe registrar fecha, fuentes afectadas y cambios de requisitos, sin reescribir silenciosamente decisiones históricas.
